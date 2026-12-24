#!/usr/bin/env python3
"""Planning in the model (#1042, D268 and D269): what is open, and the rules for planned work.

Usage:
  plan.py list  [--format text|md]      open requirements and scenarios by issue, and the ADRs that are `proposed`
  plan.py check [--since REF]           every error of the spec `planning`; exit 1 with one line each
Options: --project DIR (default: the architecture/ folder of this script), --repo DIR (default: the git root).

Which elements the rules hold for (D272): a requirement that is generated from OpenSpec carries `@SpecRef`
(itself or an owner) and uses `@Status`, not `@StatusInfo`; the rules do not apply to it. They hold for every
requirement and scenario without a `@SpecRef` on it or on an owner, that is, for what is written by hand. No list
of capabilities is kept: when a capability moves into the model its `@SpecRef` lines go and the rules begin.

How it works: the `sysml` of architecture/planning/SYSML_VERSION (D269) reads a temporary copy of the *.sysml
files, sysml.toml and sysml.lock; names, owners, links and `doc` come from `sysml model documents`, annotation
values from the SysML text (the model of 0.14.0 does not return them). Nothing is written in the repository.
For a local run `sysml` of that version comes from SYSML_BIN or the PATH.
Time on architecture/ (88 files): about 8 s, most of it `sysml model documents`.

`--since REF` adds the two checks that need an earlier state (`git show REF:path`): a requirement that is new or whose
text changed and has neither `open` nor `done`; an approved design (`done`) whose file changed. REF must be a commit
that is present in the clone (in CI: fetch the base commit first).
Exit codes: 0 no error, 1 errors found, 2 the script cannot run (no `sysml`, wrong version, bad REF).
"""
import argparse, concurrent.futures, json, os, re, shutil, subprocess, sys, tempfile, urllib.parse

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
ADR_STATUS = re.compile(r'(proposed|accepted|dropped|replaced by)\b', re.I)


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
    """`@Name { key = value; ... }` -> (name, {key: (value, line)}) or None."""
    m = re.match(r'\s*@\s*(\w+)', text)
    if not m: return None
    body_at = text.find('{', m.end())
    body = text[body_at + 1:] if body_at >= 0 else ''
    return m.group(1), assignments(body, base_line + text.count('\n', 0, max(body_at, 0)) if body_at >= 0 else base_line)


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

    def issue(self):
        e = self
        while e:
            for _, at, _ in e.anno('Issue'):
                if 'text' in at: return at['text'][0].strip()
            e = e.owner
        return None

    def generated(self):
        e = self
        while e:
            if e.anno('SpecRef'): return True
            e = e.owner
        return False


def slice_of(doc, raw):
    r = raw['range']
    s, e = r['start']['offset'], r['end']['offset']
    t = doc['text'][s:e]
    if not t.lstrip().startswith(('@', 'attribute', 'metadata')):
        try: t = doc['text'].encode('utf-8')[s:e].decode('utf-8')
        except UnicodeDecodeError: pass
    return t


class Model:
    def __init__(self, data, tmp):
        self.docs, self.byuri, self.els = [], {}, []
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
                    if a and e.owner: e.owner.annos.append((a[0], a[1], e.line))
            self.docs.append((rel, d, els)); self.byuri[d['uri']] = els; self.els += els
        self.tmpurl = None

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
    try: return json.loads(r.stdout)
    except ValueError: raise Fail(f'`sysml {" ".join(args)}` gave no JSON: {(r.stderr or r.stdout)[:300]}')


def load(project, repo):
    sysml = find_sysml(project)
    with tempfile.TemporaryDirectory(prefix='plan-') as tmp:
        make_copy(project, tmp)
        with concurrent.futures.ThreadPoolExecutor(2) as pool:   # two processes of `sysml`, side by side
            f1 = pool.submit(sysml_json, sysml, ['check'], tmp)
            f2 = pool.submit(sysml_json, sysml, ['model', 'documents'], tmp)
            chk, mdl = f1.result(), f2.result()
        if not mdl.get('ok', True) and 'documents' not in mdl.get('data', {}):
            raise Fail('`sysml model documents` failed: ' + str(mdl.get('error'))[:300])
        return chk, Model(mdl['data'], tmp)


# ---------------------------------------------------------------- ADRs

def fence_free(lines):
    """(number, text) of the lines outside ``` fences."""
    inside = False
    for n, l in enumerate(lines, 1):
        if l.lstrip().startswith('```'): inside = not inside; continue
        if not inside: yield n, l


DECISION = re.compile(r'^(?:#{2,4}\s+|\*\*)D(\d+)\b')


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
    """Decision numbers of the designs of OpenSpec changes, archived or not."""
    nums = set()
    base = os.path.join(repo, 'openspec', 'changes')
    for root, _, files in os.walk(base) if os.path.isdir(base) else []:
        if 'design.md' in files:
            for n, l in fence_free(open(os.path.join(root, 'design.md'), encoding='utf-8').read().split('\n')):
                m = DECISION.match(l)
                if m: nums.add(int(m.group(1)))
    return nums


# ---------------------------------------------------------------- git

def git_show(repo, ref, path):
    r = subprocess.run(['git', '-C', repo, 'show', f'{ref}:{path}'], capture_output=True)
    return r.stdout if r.returncode == 0 else None


def base_docs(text):
    """{key: normalised doc} of the requirements and scenarios in an earlier text (by number, else by name)."""
    out = {}
    for m in re.finditer(r"\b(?:requirement|verification)\s+(?:<'([^']+)'>\s*)?('[^']+'|\w+)?\s*\{\s*(?://[^\n]*\n\s*)*doc\s*/\*(.*?)\*/", text, re.S):
        key = m.group(1) or (m.group(2) or '').strip("'")
        out[key] = ' '.join(m.group(3).split())
    return out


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
    chk, model = load(project, repo)
    prel = os.path.relpath(project, repo)

    def real(rel): return os.path.normpath(os.path.join(prel, rel)).replace(os.sep, '/')

    # sysml's own errors, and a tag that no library defines
    for d in chk.get('diagnostics', []):
        msg = d.get('message', '')
        if d.get('severity') == 'error' or (d.get('severity') == 'warning' and msg.startswith('Unresolved metadata tag')):
            errs.append(Err(real(d['file']), d['range']['start']['line'] + 1, 'sysml check', msg,
                            d.get('hint') or 'Correct the SysML'))

    # the words of planning, on every annotation (D260, D274, D273)
    for e in model.els:
        for name, at, line in e.annos:
            f, who = real(e.doc), e.label
            if name in ATTRS:
                for k in at:
                    if k not in ATTRS[name]:
                        errs.append(Err(f, at[k][1], who, f'`{k}` is not an attribute of @{name}', f'Use one of: {", ".join(sorted(ATTRS[name]))}'))
            if name == 'StatusInfo' and 'status' in at:
                v, ln = at['status']
                w = v.split('::')[-1]
                if not v.startswith('StatusKind::') or w not in STATUS_WORDS:
                    errs.append(Err(f, ln, who, f'`{v}` is not a status word', f'Write StatusKind::<{"|".join(sorted(STATUS_WORDS))}>'))
            if name == 'VerificationMethod' and 'kind' in at:
                v, ln = at['kind']
                if not v.startswith('VerificationMethodKind::') or v.split('::')[-1] not in METHOD_WORDS:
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
        if 'role' in vals and vals['role'][0].split('::')[-1] not in roles:
            errs.append(Err(real(a.doc), vals['role'][1], a.label, f'`{vals["role"][0]}` is not an ArtifactRole', f'Write ArtifactRole::<{"|".join(sorted(roles))}>'))
        avals[a] = vals

    # decision numbers (D265, D262)
    adr_list = adrs(repo)
    seen = {}
    for f, status, dec in adr_list:
        base = os.path.basename(f)
        if not re.match(r'\d+-.+\.md$', base):
            errs.append(Err(f, 1, base, 'the name has no issue number', 'Name it docs/adr/<issue>-<name>.md'))
        if status is None:
            errs.append(Err(f, 1, base, 'no `Status:` line in the first lines', 'Add `Status: proposed`, `accepted <date>`, `dropped` or `replaced by <file>`'))
        elif not ADR_STATUS.match(status):
            errs.append(Err(f, 1, base, f'status `{status}` is not one of the status words', 'Use proposed, accepted <date>, dropped or replaced by <file>'))
        for n, lines in dec.items():
            for ln in lines: seen.setdefault(n, []).append((f, ln))
    for n, where in sorted(seen.items()):
        if len(where) > 1:
            for f, ln in where:
                others = ', '.join(f'{g}:{l}' for g, l in where if (g, l) != (f, ln))
                errs.append(Err(f, ln, f'D{n}', f'decision number D{n} is used twice (also {others})', 'Give one of them the next free number'))
    known = set(seen) | design_numbers(repo)
    for e in model.els:
        for _, at, _l in e.anno('Rationale'):
            for m in re.finditer(r'\bD(\d+)\b', at.get('text', ('', 0))[0]):
                if int(m.group(1)) not in known:
                    errs.append(Err(real(e.doc), at['text'][1], e.label, f'the Rationale names D{m.group(1)}, which no ADR and no design has', 'Correct the number or write the decision in an ADR'))

    # rules for what is written by hand
    mine = [e for e in model.els if e.kind in ('requirement', 'verification') and not e.generated()]
    satisfied = set()
    for e in model.els:
        if e.kind == 'satisfy' and e.raw['ends']:
            t = model.target(e, e.raw['ends'][0])
            if t: satisfied.add((t.doc, t.idx))
            if len(e.raw['ends']) == 1 and e.owner: satisfied.add((e.owner.doc, e.owner.idx))
    for e in mine:
        f, who = real(e.doc), e.label
        iss = e.issue()
        if e.status() == 'open' and not (e.owner and e.owner.status() == 'open'):   # the owner reports for what it holds
            if not iss:
                errs.append(Err(f, e.line, who, f'the status is `open` and no @Issue names the issue that delivers it', 'Add @Issue { text = "#N"; } to it or to its owner'))
        if iss and not re.fullmatch(r'#\d+', iss):
            errs.append(Err(f, e.line, who, f'@Issue text `{iss}` is not an issue number', 'Write the number as "#1042"'))
        if e.kind == 'requirement' and e.own_status() == 'done':
            if (e.doc, e.idx) not in satisfied:
                errs.append(Err(f, e.line, who, 'the status is `done` and no element satisfies it', f'Add `satisfy {e.label.split()[-1]} by <part>;` for the part that implements it, or set the status back to open'))
            cases = [k for k in e.kids if k.kind == 'verification']
            if not cases:
                errs.append(Err(f, e.line, who, 'the status is `done` and it has no scenario', 'Add a `verification` with its WHEN/THEN text'))
            for c in cases:
                vm = c.anno('VerificationMethod')
                kind = vm[0][1].get('kind', ('', 0))[0].split('::')[-1] if vm else None
                if not kind:
                    errs.append(Err(f, c.line, f'{who} / {c.label}', 'the scenario names no verification method', 'Add @VerificationMethod { kind = VerificationMethodKind::test; } (or inspect, analyze, demo)'))
                elif kind == 'test':
                    cr = c.anno('CodeRef')
                    at = cr[0][1] if cr else {}
                    p, s = at.get('path', ('', 0))[0], at.get('symbol', ('', 0))[0]
                    if not p or not s:
                        errs.append(Err(f, c.line, f'{who} / {c.label}', 'the method is `test` and @CodeRef gives no path and symbol', 'Add @CodeRef { path = "..."; symbol = "..."; \'language\' = "rust"; }'))
                    else:
                        fp = os.path.join(repo, p)
                        if not os.path.isfile(fp):
                            errs.append(Err(f, cr[0][2], f'{who} / {c.label}', f'the test file {p} does not exist', 'Correct the path of @CodeRef'))
                        elif not re.search(r'(?<!\w)' + re.escape(s) + r'(?!\w)', open(fp, encoding='utf-8', errors='replace').read()):
                            errs.append(Err(f, cr[0][2], f'{who} / {c.label}', f'the test {s} is not in {p}', 'Correct the symbol of @CodeRef or write the test'))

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
                    if fn.startswith('.'): continue
                    full = os.path.normpath(os.path.join(root, fn))
                    if full not in named:
                        errs.append(Err(real(rel), 1, os.path.relpath(full, repo), 'a file beside this SysML file is named by no Artifact',
                                        'Add an Artifact element for it, or delete the file'))

    # against the base revision (D261, D273)
    if since:
        if subprocess.run(['git', '-C', repo, 'rev-parse', '--verify', '-q', since + '^{commit}'], capture_output=True).returncode != 0:
            raise Fail(f'`{since}` is not a commit of this clone; fetch it (in CI: git fetch --depth=1 origin <base sha>)')
        cache = {}
        for e in mine:
            f = real(e.doc)
            if f not in cache:
                b = git_show(repo, since, f)
                cache[f] = base_docs(b.decode('utf-8', 'replace')) if b is not None else {}
            key = e.short or e.name
            now = ' '.join(e.text.split())
            old = cache[f].get(key)
            if (old is None or old != now) and e.status() not in ('open', 'done'):
                errs.append(Err(f, e.line, e.label, ('is new' if old is None else 'has a new text') + f' since {since} and its status is {e.status() or "none"}, not open or done',
                                'Add @StatusInfo { status = StatusKind::open; } and @Issue { text = "#N"; } (done only with evidence)'))
        for a in artifacts:
            vals = avals[a]
            if 'path' in vals and vals.get('role', ('', 0))[0].split('::')[-1] == 'design' and a.own_status() == 'done':
                full = os.path.normpath(os.path.join(project, os.path.dirname(a.doc), vals['path'][0]))
                if os.path.commonpath([repo, full]) != repo or not os.path.isfile(full): continue
                rel = os.path.relpath(full, repo).replace(os.sep, '/')
                b = git_show(repo, since, rel)
                if b is not None and b != open(full, 'rb').read():
                    errs.append(Err(real(a.doc), vals['path'][1], a.label, f'the approved design {vals["path"][0]} changed since {since}',
                                    'Set the status to tbc until the maintainer approves it again'))
    return sorted(errs, key=lambda x: (x.file, x.line, x.what))


# ---------------------------------------------------------------- list

def open_work(project, repo):
    _, model = load(project, repo)
    groups = {}
    for e in model.els:
        if e.kind in ('requirement', 'verification') and not e.generated() and e.own_status() == 'open':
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
    project = os.path.realpath(a.project)
    repo = os.path.realpath(a.repo) if a.repo else git_root(project)
    try:
        if a.cmd == 'list': return cmd_list(project, repo, a.format)
        errs = check(project, repo, a.since)
    except Fail as x:
        print(f'plan.py: {x}', file=sys.stderr)
        return 2
    for e in errs: print(e)
    print(f'plan.py check: {len(errs)} error(s)' if errs else 'plan.py check: no errors', file=sys.stderr)
    return 1 if errs else 0


if __name__ == '__main__':
    sys.exit(main())
