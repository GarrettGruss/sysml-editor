#!/usr/bin/env python3
"""Planning in the model (#1042, D268 and D269): what is open, and the rules for planned work.

Usage:
  plan.py list  [--format text|md]      open requirements and scenarios by issue, and the ADRs that are `proposed`
  plan.py check [--since REF]           every error of the spec `planning`; exit 1 with one line each
Options: --project DIR (default: the architecture/ folder of this script), --repo DIR (default: the git root).

Which elements the rules hold for (D272): a requirement that is generated from OpenSpec carries `@SpecRef` itself
(the generator writes one on every requirement and scenario) and uses `@Status`; the rules do not apply to it. They
hold for every requirement and scenario without one. A file is one or the other: a hand-written requirement in a
generated file, a `@SpecRef` or `@Status` left behind in a converted file, and a `@StatusInfo` on a generated
requirement are errors, so nothing escapes the rules by mistake. No list of capabilities is kept: when a capability
moves into the model its `@SpecRef` lines go and the rules begin.

How it works: the `sysml` of architecture/planning/SYSML_VERSION (D269) reads a temporary copy of the *.sysml
files, sysml.toml and sysml.lock; names, owners, links and `doc` come from `sysml model documents`, annotation
values from the SysML text (the model of 0.14.0 does not return them). Nothing is written in the repository.
For a local run `sysml` of that version comes from SYSML_BIN or the PATH.
Time on architecture/ (88 files): about 8 s, most of it `sysml model documents`.

`--since REF` adds the checks that need an earlier state: a requirement that is new or whose text changed and has
neither `open` nor `done`; one that lost its status (`open`, `done` or the generated `proposed`); an approved design
(`done`) whose file changed, unless a commit between the merge base and HEAD has the Artifact as `tbc` with the file as it
is now (the approval goes through `tbc`; a shallow clone lacks such a commit, so CI fetches the history of the pull request). The comparison starts at the merge base of REF and HEAD, so work that was merged into
REF in the meantime is not taken for a change of this branch. The changed files of that state are read by `sysml` too.
A requirement is the same one when its number or its name and its text are the same, in whatever file and form it
stands: moving a file, changing a number and converting a generated capability (D272) are no changes of text. A text
that goes back to an earlier one of the file (dropped work, D263) needs no status; that is looked up in the history,
so the clone needs it (CI fetches it when a status `open` goes away).
REF must be a commit that is present in the clone.
Exit codes: 0 no error, 1 errors found, 2 the script cannot run (no `sysml`, wrong version, bad REF).
"""
import argparse, concurrent.futures, json, os, re, shutil, signal, subprocess, sys, tempfile, urllib.parse

HERE = os.path.dirname(os.path.abspath(__file__))
DEFAULT_PROJECT = os.path.dirname(HERE)

# The words of the libraries. StatusKind and VerificationMethodKind are standard (ModelingMetadata, VerificationCases);
# ArtifactRole is read from planning/library.sysml of the project when it is there.
STATUS_WORDS = {'open', 'tbd', 'tbr', 'tbc', 'done', 'closed'}
METHOD_WORDS = {'inspect', 'analyze', 'demo', 'test'}
ROLE_WORDS = {'contract', 'design'}
ATTRS = {  # annotation -> the attributes it has
    'StatusInfo': {'originator', 'owner', 'status'},
    'Rationale': {'text'}, 'Issue': {'text'},
    'VerificationMethod': {'kind'}, 'CodeRef': {'path', 'symbol', 'language'},
}
ARTIFACT_ATTRS = {'path', 'role', 'format'}
ISSUE = re.compile(r'#\d+')
ADR_STATUS = re.compile(r'(proposed|accepted|dropped|replaced by\s+\S+)', re.I)


class Fail(Exception):
    """The script cannot run (exit 2)."""


class Err:
    def __init__(self, file, line, element, what, todo):
        self.file, self.line, self.element, self.what, self.todo = file, line, element, what, todo

    def __str__(self):
        return f'{self.file}:{self.line}: {self.element}: {self.what}. {self.todo}'


# ---------------------------------------------------------------- annotation text

TOKEN = re.compile(r'''\s+|//[^\n]*|/\*.*?\*/|(?P<str>"(?:[^"\\]|\\.)*")|(?P<q>'(?:[^'\\]|\\.)*')|(?P<id>[A-Za-z_]\w*(?:::[A-Za-z_]\w*)*)|(?P<p>:>>|:>|::>|[={};:@#<>,\[\].*+-])|(?P<num>\d+(?:\.\d+)?)''', re.S)
ESC = {'n': '\n', 't': '\t', 'r': '\r', '"': '"', "'": "'", '\\': '\\'}


def unquote(s):
    return re.sub(r'\\(.)', lambda m: ESC.get(m.group(1), m.group(1)), s[1:-1])


def tokens(text):
    """(kind, value, offset): str, id (also a quoted name), p, num. Comments and spaces are skipped."""
    out, pos = [], 0
    while pos < len(text):
        m = TOKEN.match(text, pos)
        if not m:
            out.append(('p', text[pos], pos)); pos += 1; continue
        if m.group('str'): out.append(('str', unquote(m.group('str')), pos))
        elif m.group('q'): out.append(('id', unquote(m.group('q')), pos))
        elif m.group('id'): out.append(('id', m.group('id'), pos))
        elif m.group('p'): out.append(('p', m.group('p'), pos))
        elif m.group('num'): out.append(('num', m.group('num'), pos))
        pos = m.end()
    return out


def assignments(text, base_line):
    """`key = value;` in a piece of text: {key: (value, line)}. The key is the last name before `=`, the value one
    string or the names and numbers up to `;`."""
    res, toks, i = {}, tokens(text), 0
    while i < len(toks):
        if toks[i][0] == 'p' and toks[i][1] == '=':
            key = next((t for t in reversed(toks[:i]) if t[0] == 'id'), None)
            j, val = i + 1, []
            while j < len(toks) and not (toks[j][0] == 'p' and toks[j][1] in ';}'):
                val.append(toks[j][1]); j += 1
            if key:
                res[key[1]] = (''.join(val), base_line + text.count('\n', 0, key[2]))
            i = j
        i += 1
    return res


def annotation(text, base_line):
    """`@Name { key = value; ... }` -> (name, {key: (value, line)}, about) or None. Also `metadata Name {`,
    `@Package::Name {` and `@own : Name {`; `about` is True when it is about another element."""
    toks = tokens(text)
    if len(toks) < 2 or toks[0][1] not in ('@', 'metadata') or toks[1][0] != 'id': return None
    i = 1
    if len(toks) > 3 and toks[2][1] == ':' and toks[3][0] == 'id': i = 3
    name = toks[i][1].split('::')[-1]
    about = i + 1 < len(toks) and toks[i + 1][:2] == ('id', 'about')
    body = next((o for k, v, o in toks if k == 'p' and v in '{;'), len(text))
    if text[body:body + 1] != '{': return name, {}, about
    return name, assignments(text[body + 1:], base_line + text.count('\n', 0, body)), about


# ---------------------------------------------------------------- the model

class El:
    def __init__(self, doc, idx, raw):
        self.doc, self.idx, self.raw = doc, idx, raw
        self.kind, self.name, self.short = raw['kind'], raw['name'], raw['shortName']
        self.line = raw['range']['start']['line'] + 1
        self.owner, self.kids = None, []
        self.annos = []        # (name, attrs, line)
        self.text = raw.get('documentation') or ''

    @property
    def label(self):
        n = self.name or self.kind
        return f'{self.short} {n}' if self.short else n

    def anno(self, name):
        return [a for a in self.annos if a[0] == name]

    def own_status(self):
        for _, at, _ in self.anno('StatusInfo'):
            if 'status' in at: return at['status'][0].split('::')[-1]
        return None

    def status(self):
        e = self
        while e:
            s = e.own_status()
            if s: return s
            e = e.owner
        return None

    def issues(self):
        """The texts of its own @Issue. `#N` names the issue that delivers it, another text is an open question (D260)."""
        return [at['text'][0].strip() for _, at, _ in self.anno('Issue') if 'text' in at]

    def issue(self):
        """The `#N` of the element or of its nearest owner that has one."""
        e = self
        while e:
            for i in e.issues():
                if ISSUE.fullmatch(i): return i
            e = e.owner
        return None

    def generated(self):
        return bool(self.anno('SpecRef'))


def slice_of(doc, raw):
    """The text of an element. The offsets of `sysml` count UTF-16 units, so an emoji counts two."""
    if '_u16' not in doc: doc['_u16'] = doc['text'].encode('utf-16-le')
    r = raw['range']
    return doc['_u16'][2 * r['start']['offset']:2 * r['end']['offset']].decode('utf-16-le', 'replace')


class Model:
    def __init__(self, data, tmp):
        self.docs, self.byuri, self.els = [], {}, []
        self.about = []        # planning annotations that are about another element: (owner, name, line)
        tmp = os.path.realpath(tmp)
        for d in data['documents']:
            path = os.path.realpath(urllib.parse.unquote(re.sub(r'^file://', '', d['uri'])))
            rel = os.path.relpath(path, tmp)
            els = [El(rel, i, r) for i, r in enumerate(d['elements'])]
            for e in els:
                o = e.raw['owner']
                if o is not None: e.owner = els[o]; els[o].kids.append(e)
            for e in els:
                if e.kind == 'metadata':
                    a = annotation(slice_of(d, e.raw), e.line)
                    if a and a[2]: self.about.append((e, a[0], e.line))
                    elif a and e.owner: e.owner.annos.append((a[0], a[1], e.line))
            self.docs.append((rel, d, els)); self.byuri[d['uri']] = els; self.els += els

    def target(self, el, name):
        t = el.raw['resolved'].get(name)
        if t and t[0] in self.byuri: return self.byuri[t[0]][t[1]]
        return None


# ---------------------------------------------------------------- environment

def run(cmd, **kw):
    return subprocess.run(cmd, capture_output=True, text=True, **kw)


def git_root(project):
    r = run(['git', '-C', project, 'rev-parse', '--show-toplevel'])
    return os.path.realpath(r.stdout.strip()) if r.returncode == 0 else os.path.realpath(os.path.join(project, '..'))


def find_sysml(project):
    vf = os.path.join(project, 'planning', 'SYSML_VERSION')
    want = open(vf).read().strip() if os.path.exists(vf) else None
    cand = os.environ.get('SYSML_BIN') or shutil.which('sysml')
    how = (f'install the release into a folder of its own: SYSML_VERSION={want} SYSML_NO_EXTENSION=1 '
           f'SYSML_INSTALL_DIR=$HOME/.cache/sysml-{want} sh scripts/install.sh, then SYSML_BIN=$HOME/.cache/sysml-{want}/sysml')
    if not want: raise Fail(f'{vf} is missing: it names the release of `sysml` that planning runs on')
    if not cand: raise Fail(f'no `sysml` found (SYSML_BIN or PATH); planning needs version {want}; {how}')
    try: r = run([cand, '--version'])
    except OSError as x: raise Fail(f'`{cand}` cannot run ({x.strerror}); planning needs version {want}; {how}')
    got = re.search(r'\d+\.\d+\.\d+\S*', r.stdout + r.stderr)
    if not got or got.group(0) != want:
        raise Fail(f'`{cand}` is version {got.group(0) if got else "unknown"}, planning needs {want} (architecture/planning/SYSML_VERSION); {how}')
    return cand


def make_copy(project, tmp):
    """The *.sysml and *.kerml files, sysml.toml and sysml.lock: the only thing `sysml` is given."""
    for root, dirs, files in os.walk(project):
        dirs[:] = [d for d in dirs if not d.startswith('.') and d != 'node_modules']
        for f in files:
            if f.endswith(('.sysml', '.kerml')) or (root == project and f in ('sysml.toml', 'sysml.lock')):
                dst = os.path.join(tmp, os.path.relpath(os.path.join(root, f), project))
                os.makedirs(os.path.dirname(dst), exist_ok=True)
                shutil.copyfile(os.path.join(root, f), dst)
    toml = os.path.join(tmp, 'sysml.toml')
    if os.path.exists(toml):   # `[physical] source` points at the repository; the copy must not read it
        os.makedirs(os.path.join(tmp, '.empty'), exist_ok=True)
        t = open(toml).read()
        open(toml, 'w').write(re.sub(r'(?m)^(\s*source\s*=\s*)"[^"]*"', r'\1".empty"', t))


def sysml_json(sysml, args, tmp):
    r = run([sysml] + args + ['--format', 'json', '--project', tmp])
    what = f'`sysml {" ".join(args)}`'
    try: d = json.loads(r.stdout)
    except ValueError: raise Fail(f'{what} gave no JSON (exit {r.returncode}): {(r.stderr or r.stdout).strip()[:300]}')
    if d.get('error') or r.returncode not in (0, 1): raise Fail(f'{what} failed (exit {r.returncode}): {str(d.get("error") or r.stderr).strip()[:300]}')
    return d


def documents(sysml, tmp):
    d = sysml_json(sysml, ['model', 'documents'], tmp)
    if 'documents' not in (d.get('data') or {}): raise Fail('`sysml model documents` returned no documents')
    return Model(d['data'], tmp)


def load(project):
    sysml = find_sysml(project)
    with tempfile.TemporaryDirectory(prefix='plan-') as tmp:
        make_copy(project, tmp)
        with concurrent.futures.ThreadPoolExecutor(2) as pool:   # two processes of `sysml`, side by side
            f1 = pool.submit(sysml_json, sysml, ['check'], tmp)
            f2 = pool.submit(documents, sysml, tmp)
            return f1.result(), f2.result()


# ---------------------------------------------------------------- ADRs

def fence_free(lines):
    """(number, text) of the lines outside ``` and ~~~ fences. A fence ends with at least as many of its signs."""
    fence = None
    for n, l in enumerate(lines, 1):
        m = re.match(r'\s*(`{3,}|~{3,})(.*)', l)
        if fence:
            if m and m.group(1).startswith(fence) and not m.group(2).strip(): fence = None
        elif m: fence = m.group(1)
        else: yield n, l


DECISION = re.compile(r'^#{2,4}\s+D(\d+)\b')


def adrs(repo):
    """[(relpath, status or None, {decision: [line]})] for docs/adr/*.md except README.md."""
    d = os.path.join(repo, 'docs', 'adr')
    out = []
    for f in sorted(os.listdir(d)) if os.path.isdir(d) else []:
        if not f.endswith('.md') or f == 'README.md': continue
        lines = open(os.path.join(d, f), encoding='utf-8').read().split('\n')
        status, dec = None, {}
        for n, l in fence_free(lines):
            m = re.match(r'Status:\s*(.*\S)', l)
            if m and status is None and n <= 12: status = m.group(1)
            m = DECISION.match(l)
            if m: dec.setdefault(int(m.group(1)), []).append(n)
        out.append((f'docs/adr/{f}', status, dec))
    return out


def design_numbers(repo):
    """{decision: place} of the designs of OpenSpec changes, archived or not."""
    nums = {}
    base = os.path.join(repo, 'openspec', 'changes')
    for root, _, files in os.walk(base) if os.path.isdir(base) else []:
        if 'design.md' in files:
            for n, l in fence_free(open(os.path.join(root, 'design.md'), encoding='utf-8').read().split('\n')):
                m = DECISION.match(l)
                if m: nums.setdefault(int(m.group(1)), f'{os.path.relpath(root, repo)}/design.md:{n}')
    return nums


# ---------------------------------------------------------------- git

def git_show(repo, ref, path):
    r = subprocess.run(['git', '-C', repo, 'show', f'{ref}:{path}'], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def git_lines(repo, *args):
    r = run(['git', '-C', repo] + list(args))
    if r.returncode != 0: raise Fail(f'`git {" ".join(args)}` failed: {r.stderr.strip()[:300]}')
    return [x for x in r.stdout.split('\0' if '-z' in args else '\n') if x]


def norm(text):
    return ' '.join(text.split())


class Base:
    """The state to compare with: the requirements of the model files that differ from it."""
    def __init__(self, project, repo, ref):
        if run(['git', '-C', repo, 'rev-parse', '--verify', '-q', ref + '^{commit}']).returncode != 0:
            raise Fail(f'`{ref}` is not a commit of this clone; fetch it (in CI: git fetch --depth=1 origin <base sha>)')
        r = run(['git', '-C', repo, 'merge-base', ref, 'HEAD'])      # none in a shallow clone: then REF itself
        self.repo, self.ref = repo, r.stdout.strip() if r.returncode == 0 else ref
        prel = os.path.relpath(project, repo)
        self.changed = set(git_lines(repo, 'diff', '--name-only', '--no-renames', '-z', self.ref, '--', prel))
        self.changed |= set(git_lines(repo, 'ls-files', '--others', '--exclude-standard', '-z', '--', prel))
        self.reqs, self.files = [], []
        with tempfile.TemporaryDirectory(prefix='plan-') as tmp:
            for i, f in enumerate(sorted(x for x in self.changed if x.endswith('.sysml'))):
                b = git_show(repo, self.ref, f)
                if b is None: continue
                self.files.append(f)
                with open(os.path.join(tmp, f'{i}.sysml'), 'wb') as out: out.write(b)
            if self.files:
                with open(os.path.join(tmp, 'sysml.toml'), 'w') as out: out.write('[project]\nname = "base"\nversion = "0.0.0"\n')
                self.reqs = [e for e in documents(find_sysml(project), tmp).els if e.kind in ('requirement', 'verification')]

    def find(self, e):
        """(the same element before or None, whether its text is the same). Number first, then name with the same text."""
        num = [b for b in self.reqs if e.short and b.short == e.short]
        same = [b for b in num if norm(b.text) == norm(e.text)]
        named = [b for b in self.reqs if e.name and b.name == e.name and norm(b.text) == norm(e.text)]
        if same or named: return (same or named)[0], True
        if not e.short: num = [b for b in self.reqs if b.name == e.name and (b.owner and b.owner.name) == (e.owner and e.owner.name)]
        return (num[0], False) if num else (None, False)

    def was_earlier(self, e):
        """Whether an earlier commit of the files had this text (dropped work gets its earlier text back)."""
        if not self.files: return False
        want = '/* ' + norm(e.text) + ' */'
        for c in git_lines(self.repo, 'log', '--format=%H', self.ref, '--', *self.files):
            for f in self.files:
                b = git_show(self.repo, c, f)
                if b and want in norm(b.decode('utf-8', 'replace')): return True
        return False


def artifact_status(text, name):
    """The status word of the `item NAME : Artifact { ... }` in a SysML text, or None."""
    m = re.search(r"\bitem\s+(?:<[^>]*>\s*)?(?:'" + re.escape(name) + r"'|" + re.escape(name) + r")\s*:\s*Artifact\s*\{", text)
    if not m: return None
    depth, start = 1, m.end()
    for kind, v, off in tokens(text[start:]):
        if kind == 'p' and v == '{': depth += 1
        elif kind == 'p' and v == '}':
            depth -= 1
            if depth == 0:
                st = assignments(text[start:start + off], 0).get('status')
                return st[0].split('::')[-1] if st else None
    return None


def approved_since(repo, ref, design, sysml, artifact, now):
    """Whether some commit between REF and HEAD has the Artifact as `tbc` and the design file as it is now: the
    approval of a design that changes goes through `tbc` (D273). Only commits that changed one of the two files count."""
    r = run(['git', '-C', repo, 'rev-list', '--full-history', f'{ref}..HEAD', '--', design, sysml])
    if r.returncode != 0: return False
    for c in r.stdout.split():
        s = git_show(repo, c, sysml)
        if git_show(repo, c, design) == now and s is not None and artifact_status(s.decode('utf-8', 'replace'), artifact.name) == 'tbc':
            return True
    return False


# ---------------------------------------------------------------- evidence

RUST_SKIP = re.compile(r'''//[^\n]*|/\*.*?\*/|\bb?r(#*)".*?"\1|"(?:[^"\\]|\\.)*"|'(?:[^'\\\n]|\\[^\n]{1,9}?)[']''', re.S)
PY_SKIP = re.compile(r'''"""(?:[^\\]|\\.)*?"""|''' + r"""'''(?:[^\\]|\\.)*?'''|'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|#[^\n]*""", re.S)
# comment | string | regular expression (after a sign that no value ends with)
JS_TOKEN = re.compile(r'''(?P<c>//[^\n]*|/\*.*?\*/)|(?P<s>"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(?P<r>(?<=[(,=:\[!&|?{};])\s*/(?![/*])(?:[^/\\\n\[]|\\.|\[(?:[^\]\\\n]|\\.)*\])+/)''', re.S)
JS_CALL = re.compile(r'(?:\b(?:it|test|describe|suite)(?:\.\w+)*|\.each\b.*[)`]|\.(?:skipIf|runIf)\b.*\))\s*\(\s*$', re.S)


def js_titles(text):
    """The titles of the tests: it("..."), test.each(...)("..."), describe("..."), and ["...", async () => ...] of the integration tests."""
    code, strings, pos = '', [], 0
    for m in JS_TOKEN.finditer(text):
        code += text[pos:m.start()]; pos = m.end()
        if m.group('s'):
            strings.append((len(code), unquote(m.group('s')))); code += '""'
        else: code += ' '
    code += text[pos:]
    out = set()
    for at, s in strings:
        before, after = code[max(0, at - 2000):at], code[at + 2:at + 40]
        if JS_CALL.search(before) or (re.search(r'\[\s*$', before) and re.match(r'\s*,\s*(?:async\b|function\b|\()', after)): out.add(s)
    return out


def has_test(path, symbol):
    """Whether the file defines the test; a name in a comment or a string is none."""
    with open(path, encoding='utf-8', errors='replace') as f: text = f.read()
    ext = os.path.splitext(path)[1]
    if ext == '.rs':
        name = symbol.split('::')[-1]
        code = RUST_SKIP.sub('""', text)
        return bool(re.search(r'#\[[^\]]*\b\w*test\w*\b[^\]]*\]\s*(?:#\[[^\]]*\]\s*)*(?:pub(?:\([^)]*\))?\s+)?(?:async\s+)?fn\s+' + re.escape(name) + r'\s*[(<]', code))
    if ext in ('.ts', '.tsx', '.js', '.mjs', '.cjs'):
        titles = js_titles(text)
        return symbol in titles or (' > ' in symbol and all(p in titles for p in symbol.split(' > ')))
    if ext == '.py':
        code = PY_SKIP.sub('""', text)
        return all(re.search(r'(?m)^\s*(?:(?:async\s+)?def|class)\s+' + re.escape(p) + r'\b', code) for p in re.split(r'::|\.', symbol))
    lines = [l for l in text.split('\n') if not re.match(r'\s*(#|//)', l)]
    return bool(re.search(r'(?<!\w)' + re.escape(symbol) + r'(?!\w)', '\n'.join(lines)))


# ---------------------------------------------------------------- rules

def schema_problem(s, path='$'):
    """The first thing that is not a JSON Schema, with the place; None when there is none."""
    if isinstance(s, bool): return None
    if not isinstance(s, dict): return f'{path}: a schema is an object or true/false'
    types = {'string', 'number', 'integer', 'boolean', 'object', 'array', 'null'}
    t = s.get('type')
    if t is not None and not ((isinstance(t, str) and t in types) or (isinstance(t, list) and t and all(x in types for x in t))):
        return f'{path}/type: {t!r} is not a type of JSON Schema'
    if 'required' in s and not (isinstance(s['required'], list) and all(isinstance(x, str) for x in s['required'])):
        return f'{path}/required: a list of names'
    if 'enum' in s and not isinstance(s['enum'], list): return f'{path}/enum: a list'
    if '$ref' in s and not isinstance(s['$ref'], str): return f'{path}/$ref: a string'
    for k in ('properties', 'patternProperties', '$defs', 'definitions'):
        if k in s:
            if not isinstance(s[k], dict): return f'{path}/{k}: an object'
            for n, sub in s[k].items():
                p = schema_problem(sub, f'{path}/{k}/{n}')
                if p: return p
    for k in ('items', 'additionalProperties', 'not', 'if', 'then', 'else', 'contains', 'propertyNames'):
        if k in s and not (k == 'items' and isinstance(s[k], list)):
            p = schema_problem(s[k], f'{path}/{k}')
            if p: return p
    for k in ('allOf', 'anyOf', 'oneOf', 'items', 'prefixItems'):
        if k in s and isinstance(s[k], list) or (k in ('allOf', 'anyOf', 'oneOf') and k in s):
            if not isinstance(s[k], list) or not s[k]: return f'{path}/{k}: a list with at least one schema'
            for i, sub in enumerate(s[k]):
                p = schema_problem(sub, f'{path}/{k}/{i}')
                if p: return p
    for k in ('minimum', 'maximum', 'minLength', 'maxLength', 'minItems', 'maxItems', 'minProperties', 'maxProperties'):
        if k in s and (isinstance(s[k], bool) or not isinstance(s[k], (int, float))): return f'{path}/{k}: a number'
    return None


def check(project, repo, since):
    errs = []
    base = Base(project, repo, since) if since else None
    chk, model = load(project)
    prel = os.path.relpath(project, repo)

    def real(rel): return os.path.normpath(os.path.join(prel, rel)).replace(os.sep, '/')

    # sysml's own errors, a tag that no library defines, a link to a deleted requirement, a number used twice
    for d in chk.get('diagnostics', []):
        msg = d.get('message', '')
        if d.get('severity') == 'error' or (d.get('severity') == 'warning' and (d.get('code') in ('unresolved-name', 'duplicate-name') or msg.startswith('Unresolved metadata tag'))):
            errs.append(Err(real(d['file']), d['range']['start']['line'] + 1, 'sysml check', msg,
                            d.get('hint') or 'Correct the SysML'))

    # the words of planning, on every annotation (D260, D274, D273)
    for e, name, line in model.about:
        if name in ATTRS or name in ('SpecRef', 'Status'):
            errs.append(Err(real(e.doc), line, f'@{name}', 'the annotation is `about` another element, where the rules do not see it', 'Write it inside the element that it is about'))
    for e in model.els:
        for name, at, line in e.annos:
            f, who = real(e.doc), e.label
            need = {'StatusInfo': 'status', 'Issue': 'text', 'Rationale': 'text'}.get(name)
            if need and not at:
                errs.append(Err(f, line, who, f'@{name} gives no `{need}`', f'Write @{name} {{ {need} = ...; }}'))
            if name in ATTRS:
                for k in at:
                    if k not in ATTRS[name]:
                        errs.append(Err(f, at[k][1], who, f'`{k}` is not an attribute of @{name}', f'Use one of: {", ".join(sorted(ATTRS[name]))}'))
            if name == 'StatusInfo' and 'status' in at:
                v, ln = at['status']
                w = v.split('::')[-1]
                if v.split('::')[-2:-1] != ['StatusKind'] or w not in STATUS_WORDS:
                    errs.append(Err(f, ln, who, f'`{v}` is not a status word', f'Write StatusKind::<{"|".join(sorted(STATUS_WORDS))}>'))
            if name == 'VerificationMethod' and 'kind' in at:
                v, ln = at['kind']
                if v.split('::')[-2:-1] != ['VerificationMethodKind'] or v.split('::')[-1] not in METHOD_WORDS:
                    errs.append(Err(f, ln, who, f'`{v}` is not a verification method', f'Write VerificationMethodKind::<{"|".join(sorted(METHOD_WORDS))}>'))
    artifacts = [e for e in model.els if e.kind == 'item' and any(t.split('::')[-1] == 'Artifact' for t in e.raw['typeNames'])]
    roles = set(ROLE_WORDS)
    for e in model.els:
        if e.kind == 'enum def' and e.name == 'ArtifactRole':
            roles = {k.name for k in e.kids if k.kind == 'enum'} or roles
    avals = {}
    for a in artifacts:
        vals = {}
        for k in a.kids:
            if k.kind == 'attribute':
                for key, (v, ln) in assignments(slice_of(next(d for r, d, _ in model.docs if r == a.doc), k.raw), k.line).items():
                    vals[key] = (v, ln)
        for key, (v, ln) in vals.items():
            if key not in ARTIFACT_ATTRS:
                errs.append(Err(real(a.doc), ln, a.label, f'`{key}` is not an attribute of Artifact', f'Use one of: {", ".join(sorted(ARTIFACT_ATTRS))}'))
        if 'role' not in vals:
            errs.append(Err(real(a.doc), a.line, a.label, 'the Artifact has no role', f'Add `attribute :>> role = ArtifactRole::<{"|".join(sorted(roles))}>;`'))
        elif vals['role'][0].split('::')[-1] not in roles:
            errs.append(Err(real(a.doc), vals['role'][1], a.label, f'`{vals["role"][0]}` is not an ArtifactRole', f'Write ArtifactRole::<{"|".join(sorted(roles))}>'))
        avals[a] = vals

    # decision numbers (D265, D262)
    adr_list = adrs(repo)
    seen = {}
    for f, status, dec in adr_list:
        fname = os.path.basename(f)
        if not re.match(r'\d+-.+\.md$', fname):
            errs.append(Err(f, 1, fname, 'the name has no issue number', 'Name it docs/adr/<issue>-<name>.md'))
        if status is None:
            errs.append(Err(f, 1, fname, 'no `Status:` line in the first lines', 'Add `Status: proposed`, `accepted <date>`, `dropped` or `replaced by <file>`'))
        elif not ADR_STATUS.match(status):
            errs.append(Err(f, 1, fname, f'status `{status}` is not one of the status words', 'Use proposed, accepted <date>, dropped or replaced by <file>'))
        for n, lines in dec.items():
            for ln in lines: seen.setdefault(n, []).append((f, ln))
    for n, where in sorted(seen.items()):
        if len(where) > 1:
            for f, ln in where:
                others = ', '.join(f'{g}:{l}' for g, l in where if (g, l) != (f, ln))
                errs.append(Err(f, ln, f'D{n}', f'decision number D{n} is used twice (also {others})', 'Give one of them the next free number'))
    archived = design_numbers(repo)
    for n, where in sorted(seen.items()):
        if n in archived:
            errs.append(Err(*where[0], f'D{n}', f'decision number D{n} is used twice (also {archived[n]})', 'Take the next free number'))
    known = set(seen) | set(archived)
    for e in model.els:
        for _, at, _l in e.anno('Rationale'):
            for m in re.finditer(r'\bD(\d+)\b', at.get('text', ('', 0))[0]):
                if int(m.group(1)) not in known:
                    errs.append(Err(real(e.doc), at['text'][1], e.label, f'the Rationale names D{m.group(1)}, which no ADR and no design has', 'Correct the number or write the decision in an ADR'))

    # rules for what is written by hand
    reqs = [e for e in model.els if e.kind in ('requirement', 'verification')]
    mine = []
    for rel in sorted({e.doc for e in reqs}):
        here = [e for e in reqs if e.doc == rel]
        gen, hand = [e for e in here if e.generated()], [e for e in here if not e.generated()]
        f = real(rel)
        if gen and hand and len(gen) >= len(hand):      # a generated file: only the outermost is reported
            for e in hand:
                if e.owner not in hand:
                    errs.append(Err(f, e.line, e.label, 'it has no @SpecRef, but this file is generated from OpenSpec', 'Change the text in openspec/ and generate the file again, or move the whole capability into the model'))
        else:
            mine += here
            for e in here:
                left = ' and '.join('@' + n for n in ('SpecRef', 'Status') if e.anno(n))
                if hand and left: errs.append(Err(f, e.line, e.label, f'it still has {left}, but this file is written by hand', 'Delete the line; the status is @StatusInfo, and none when it is in force'))
            if not hand:
                mine = [e for e in mine if e.doc != rel]
        if len(gen) >= len(hand):
            for e in gen:
                if e.anno('StatusInfo'):
                    errs.append(Err(f, e.line, e.label, 'it is generated from OpenSpec (@SpecRef) and has @StatusInfo', 'Plan the change in openspec/, or move the whole capability into the model'))
    satisfied = set()
    texts = {rel: d for rel, d, _ in model.docs}
    for e in model.els:
        if e.kind == 'satisfy' and e.raw['ends'] and not re.match(r'(assert\s+)?not\b', slice_of(texts[e.doc], e.raw)):
            t = model.target(e, e.raw['ends'][0])
            if t: satisfied.add(t)
    for e in mine:
        f, who = real(e.doc), e.label
        if e.status() == 'open' and not (e.owner and e.owner.status() == 'open') and not e.issue():   # the owner reports for what it holds
            wrong = f'@Issue text `{e.issues()[0]}` is not an issue number' if e.issues() else 'no @Issue names the issue that delivers it'
            errs.append(Err(f, e.line, who, f'the status is `open` and {wrong}', 'Add @Issue { text = "#N"; } to it or to its owner'))
        if e.own_status() == 'done' and any(ISSUE.fullmatch(i) for i in e.issues()):
            errs.append(Err(f, e.line, who, 'the status is `done` and @Issue still names the issue that delivered it', 'Delete the @Issue'))
        if e.kind == 'requirement' and e.status() == 'done':
            if e not in satisfied:
                errs.append(Err(f, e.line, who, 'the status is `done` and no element satisfies it', f'Add `satisfy {e.name} by <part>;` for the part that implements it, or set the status back to open'))
            cases = [k for k in e.kids if k.kind == 'verification']
            built = [c for c in cases if c.own_status() != 'open']      # a planned scenario of a finished requirement is open by itself
            if not built:
                errs.append(Err(f, e.line, who, 'the status is `done` and it has no ' + ('built scenario' if cases else 'scenario'), 'Add a `verification` with its WHEN/THEN text'))
            for c in built:
                both = f'{who} / {c.label}'
                if not any(model.target(v, v.raw['ends'][0]) is e for o in c.kids for v in [o] + o.kids if v.kind == 'verify' and v.raw['ends']):
                    errs.append(Err(f, c.line, both, 'the scenario has no objective that verifies the requirement', f'Add `objective {{ verify {e.name}; }}`'))
                vm = c.anno('VerificationMethod')
                kind = vm[0][1].get('kind', ('', 0))[0].split('::')[-1] if vm else None
                if not kind:
                    errs.append(Err(f, c.line, both, 'the scenario names no verification method', 'Add @VerificationMethod { kind = VerificationMethodKind::test; } (or inspect, analyze, demo)'))
                elif kind == 'test':
                    refs = c.anno('CodeRef')
                    if not refs: refs = [('CodeRef', {}, c.line)]
                    for _, at, ln in refs:
                        p, s = at.get('path', ('', 0))[0], at.get('symbol', ('', 0))[0]
                        full = os.path.realpath(os.path.join(repo, p))
                        if not p or not s:
                            errs.append(Err(f, ln, both, 'the method is `test` and @CodeRef gives no path and symbol', 'Add @CodeRef { path = "..."; symbol = "..."; \'language\' = "rust"; }'))
                        elif os.path.isabs(p) or os.path.commonpath([repo, full]) != repo:
                            errs.append(Err(f, ln, both, f'the path {p} of @CodeRef lies outside the repository', 'Give the path from the root of the repository'))
                        elif not os.path.isfile(full):
                            errs.append(Err(f, ln, both, f'the test file {p} does not exist', 'Correct the path of @CodeRef'))
                        elif not has_test(full, s):
                            errs.append(Err(f, ln, both, f'the test `{s}` is not in {p}', 'Correct the symbol of @CodeRef (the name of the test function, or the title of the test as it is written) or write the test'))

    # artifacts (D273)
    named = {}
    for a in artifacts:
        vals = avals[a]
        f, who = real(a.doc), a.label
        if 'path' not in vals:
            errs.append(Err(f, a.line, who, 'the Artifact has no path', 'Add `attribute :>> path = "folder/file";`')); continue
        p, ln = vals['path']
        full = os.path.normpath(os.path.join(project, os.path.dirname(a.doc), p))
        inside = os.path.commonpath([repo, full]) == repo
        if not inside:
            errs.append(Err(f, ln, who, f'the path {p} lies outside the repository', 'Give the path from the folder of this SysML file, inside the repository')); continue
        named.setdefault(full, []).append((f, ln, who))
        if not os.path.isfile(full):
            errs.append(Err(f, ln, who, f'the file {p} does not exist', 'Correct the path (a renamed file needs the new name here) or delete the Artifact')); continue
        fmt = vals.get('format', ('', 0))[0]
        if vals.get('role', ('', 0))[0].split('::')[-1] == 'contract' and (fmt in ('json', 'json-schema') or (not fmt and p.endswith('.json'))):
            try: data = json.load(open(full, encoding='utf-8'))
            except (ValueError, UnicodeDecodeError) as x:
                errs.append(Err(f, ln, who, f'the contract {p} is not valid JSON ({x})', 'Correct the file')); continue
            if fmt == 'json-schema':
                pr = schema_problem(data)
                if pr: errs.append(Err(f, ln, who, f'the contract {p} is not a valid JSON Schema ({pr})', 'Correct the file'))
    for full, where in named.items():
        for f, ln, who in where[1:]:
            errs.append(Err(f, ln, who, f'the file {os.path.relpath(full, repo)} has another Artifact ({where[0][0]}:{where[0][1]})', 'One Artifact for one file'))
    for rel, _, _ in model.docs:
        folder = os.path.join(project, os.path.splitext(rel)[0])
        if os.path.isdir(folder) and not rel.startswith('.'):
            for root, dirs, files in os.walk(folder):
                dirs[:] = [d for d in dirs if not d.startswith('.')]
                for fn in files:
                    if fn.startswith('.') or fn.endswith(('.sysml', '.kerml', '.sysmld')): continue
                    full = os.path.normpath(os.path.join(root, fn))
                    if full not in named:
                        errs.append(Err(real(rel), 1, os.path.relpath(full, repo), 'a file beside this SysML file is named by no Artifact',
                                        'Add an Artifact element for it, or delete the file'))

    # against the base revision (D261, D273)
    if base:
        said = set()
        for e in mine:
            if real(e.doc) not in base.changed: continue
            now = e.status()
            if now in ('open', 'done'): continue
            old, same = base.find(e)
            before = old and (old.status() if not old.generated() else 'proposed' if (old.anno('Status') and old.anno('Status')[0][1].get('value', ('',))[0] == 'proposed') else None)
            if e.owner in said and (old is None or not same): said.add(e); continue      # its new or changed owner is reported
            if same and before in ('open', 'done', 'proposed'):
                if old.own_status() is None and not old.generated(): continue             # it had the status of its owner, which is reported
                what, todo = f'had the status `{before}` in {since} and has none now', 'Keep `open` until it is true, then write `done` with the evidence'
            elif same or (before == 'open' and base.was_earlier(e)): continue
            else:
                what = ('is new' if old is None else 'has a new text') + f' since {since} and its status is {now or "none"}, not open or done'
                todo = 'Add @StatusInfo { status = StatusKind::open; } and @Issue { text = "#N"; } (done only with evidence)'
            said.add(e)
            errs.append(Err(real(e.doc), e.line, e.label, what, todo))
        for a in artifacts:
            vals = avals[a]
            if 'path' in vals and vals.get('role', ('', 0))[0].split('::')[-1] == 'design' and a.own_status() == 'done':
                full = os.path.normpath(os.path.join(project, os.path.dirname(a.doc), vals['path'][0]))
                if os.path.commonpath([repo, full]) != repo or not os.path.isfile(full): continue
                rel = os.path.relpath(full, repo).replace(os.sep, '/')
                b, now = git_show(repo, base.ref, rel), open(full, 'rb').read()
                if b is not None and b != now and not approved_since(repo, base.ref, rel, real(a.doc), a, now):
                    shallow = run(['git', '-C', repo, 'rev-parse', '--is-shallow-repository']).stdout.strip() == 'true'
                    errs.append(Err(real(a.doc), vals['path'][1], a.label, f'the approved design {vals["path"][0]} changed since {since}, and no commit of this branch has the Artifact as tbc with the file as it is now',
                                    'Commit the status `tbc` with the file as it is; when the maintainer has approved it, write `done` in a later commit'
                                    + ('. This clone is shallow: fetch the commits of the pull request first (git fetch --unshallow)' if shallow else '')))
    summary = f'{len(mine)} requirements and scenarios written by hand, {len(reqs) - len(mine)} generated ones left out; '
    summary += f'compared with {since}' + (f' (merge base {base.ref[:12]})' if base.ref != since else '') if base else 'not compared with a base'
    return sorted(errs, key=lambda x: (x.file, x.line, x.what)), summary


# ---------------------------------------------------------------- list

def open_work(project, repo):
    _, model = load(project)
    groups = {}
    for e in model.els:
        if e.kind in ('requirement', 'verification') and not e.generated() and (e.own_status() if e.kind == 'verification' else e.status()) == 'open':
            scen = sum(1 for k in e.kids if k.kind == 'verification' and not k.own_status())
            groups.setdefault(e.issue() or '', []).append((os.path.relpath(os.path.join(project, e.doc), repo), e, scen))
    return groups


def cmd_list(project, repo, fmt):
    groups = open_work(project, repo)
    props = [(f, s) for f, s, _ in adrs(repo) if s and s.lower().startswith('proposed')]
    md = fmt == 'md'
    n = sum(len(v) for v in groups.values())
    out = [('## Open work' if md else 'Open work') + f': {n} open requirement(s) and scenario(s)']
    def num(k): return (0, int(k[1:])) if re.fullmatch(r'#\d+', k) else (1, 0)
    for iss in sorted(groups, key=lambda k: (num(k), k)):
        out.append(('' if md else '') + (f'### {iss or "No issue"}' if md else (iss or '(no issue)')))
        for f, e, scen in sorted(groups[iss], key=lambda x: (x[0], x[1].line)):
            kind = 'scenario' if e.kind == 'verification' else 'requirement'
            extra = f', {scen} scenario(s)' if scen else ''
            line = f'{e.label} ({kind}{extra}) {f}:{e.line}'
            out.append(f'- {line}' if md else f'  {line}')
    out.append(('## ' if md else '') + f'ADRs that are proposed: {len(props)}')
    for f, s in props: out.append(f'- {f}: {s}' if md else f'  {f}: {s}')
    print('\n'.join(out))
    return 0


def main(argv=None):
    ap = argparse.ArgumentParser(description='Open work and the planning rules of the model (#1042).')
    ap.add_argument('--project', default=DEFAULT_PROJECT, help='the architecture/ folder (default: the one of this script)')
    ap.add_argument('--repo', help='the repository root (default: the git root of the project)')
    sub = ap.add_subparsers(dest='cmd', required=True)
    l = sub.add_parser('list', help='open requirements and scenarios by issue, and proposed ADRs')
    l.add_argument('--format', choices=['text', 'md'], default='text')
    c = sub.add_parser('check', help='every error of the spec planning; exit 1 when there is one')
    c.add_argument('--since', metavar='REF', help='also compare with this commit (new or changed text without a status; approved design changed)')
    a = ap.parse_args(argv)
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))     # so that the temporary folder is deleted
    project = os.path.realpath(a.project)
    repo = os.path.realpath(a.repo) if a.repo else git_root(project)
    try:
        if a.cmd == 'list': return cmd_list(project, repo, a.format)
        errs, summary = check(project, repo, a.since)
    except Fail as x:
        print(f'plan.py: {x}', file=sys.stderr)
        return 2
    for e in errs: print(e)
    print(f'plan.py check: {len(errs)} error(s)' if errs else 'plan.py check: no errors', f'({summary})', flush=True)
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())
