#!/usr/bin/env python3
"""Move one capability out of OpenSpec into the model (#1042, D272, D274).

Usage:  python3 architecture/tools/requirements/to_model.py CAPABILITY [--dry-run]
Run from anywhere, with a `sysml` on the PATH or in SYSML_BIN (the 0.15 line: the matrix has to know "no method").
Needs a clean start: `h_gen.py` and `h_verify.py` report nothing for the capability, and `.sysml/ids.json` is committed.

What it does to architecture/logical/requirements/CAPABILITY.sysml (the file that h_gen.py generated):
  - deletes every `@SpecRef` and `@Status`; the reason of "out of scope" and "implemented with deviation" stays as `@Issue { text = "..."; }`
    (a requirement that is `proposed` stops the script: finish or drop it first, there is no issue number to give it);
  - turns every scenario (a requirement with a dot in its number) into a `verification` of its requirement with `objective { verify Requirement; }`;
  - deletes the generated links from the capability to subsystems (`// derived from ...` and the `satisfy Capability by ...` below it) and the
    `// NO LINK YET` comments; the `satisfy` lines of the requirements stay;
  - replaces `private import Arch::*;` by the imports that the hand-written form needs;
  - writes the evidence of each link (file, symbol and note of map/CAPABILITY.txt, from evidence.tsv) as a `// evidence when moved: ...` comment
    above its `satisfy`, and the retired numbers of ids.tsv as `comment retired /* ... */`, so that nothing is only in git.
Text, number and name of every requirement and scenario stay. Then it
  - proves the result by `sysml` (not by reading): same text, number and name as the spec had; no ID of a requirement changed in
    .sysml/ids.json; every `satisfy` is still there; `sysml check --strict` has no problem; the matrix shows no requirement as covered by
    a scenario that has no method;
  - only then deletes openspec/specs/CAPABILITY, tools/requirements/map/CAPABILITY.txt, and the rows of the capability in ids.tsv and evidence.tsv.
All or nothing: on a problem, an exception, Ctrl-C or SIGTERM every file is as before, and it exits 1. It starts only when these files are
committed, so after a kill that nothing can catch `git restore architecture openspec` is safe for them (h_verify.py names the half state).
`--dry-run` prints the converted file and proves nothing (the checks that need the model are skipped).
After it: `h_gen.py` and `h_verify.py` leave the capability out by themselves (it has no @SpecRef any more, see h_spec.model_caps).
What is left to do by hand: scenarios get their method and test when their requirement is next changed (D261); the diagrams that drew
the generated links (satisfaction/ of the subsystems, see gen_diagram_list.py) are drawn again (architecture/README.md, "Diagrams").
"""
import glob, json, os, re, shutil, signal, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import h_spec
from h_spec import W, PREFIX, doc_text, load_main, norm

A = W + '/architecture'
REQ = A + '/logical/requirements'
IMPORTS = ['private import Planning::*;', 'private import ModelingMetadata::*;', 'private import VerificationCases::*;', 'private import Physical::*;']
OPEN = re.compile(r"^(\s*)requirement <'([A-Z]+(?:-\d+(?:\.\d+)?)?)'> (\w+) \{$")
STATUS = re.compile(r'^\s*@Status \{ value = "([^"]*)";(.*)\}$')
REASON = re.compile(r'reason = "((?:[^"\\]|\\.)*)";')


def fail(msg):
    print('to_model.py:', msg, file=sys.stderr)
    sys.exit(1)


def one_line(s): return norm(s).replace('*/', '* /')


def convert(text, evidence=(), retired=()):
    """The converted text. Raises SystemExit for a `proposed` requirement.
    evidence: rows (requirement, satisfying element, path, symbol, line, note); retired: rows (number, title)."""
    number = {m.group(3): m.group(2) for m in map(OPEN.match, text.split('\n')) if m and '.' not in m.group(2)}
    where = {}
    for rid, leaf, path, symbol, _, note in evidence:
        where.setdefault((rid, leaf), []).append(f'{path} `{symbol}`' + (f' ({one_line(note)})' if note.strip() else ''))
    used = set()
    clash, req = set(), None       # requirements with a scenario of the same name: inside them the bare name means the scenario
    for m in filter(None, map(OPEN.match, text.split('\n'))):
        if '.' not in m.group(2): req = m.group(3)
        elif m.group(3) == req: clash.add(req)
    lines, out, stack = text.split('\n'), [], []     # stack: (indent, id, name, scenario)
    cap = re.search(r"requirement <'[A-Z]+'> (\w+) \{", text).group(1)
    skip_satisfy = False
    for ln in lines:
        m = OPEN.match(ln)
        if m:
            ind, rid, name = m.groups()
            scen = '.' in rid
            if scen:
                parent = next((s[2] for s in reversed(stack) if not s[3]), None)
                if parent is None: fail(f'the scenario {rid} has no requirement around it')
                stack.append((ind, rid, name, True, parent))
                out.append(f"{ind}verification <'{rid}'> {name} {{")
            else:
                stack.append((ind, rid, name, False, None))
                out.append(ln)
            continue
        if stack and ln.strip() == '}' and ln[:len(ln) - 1] == stack[-1][0]:
            top = stack.pop()
            if top[3]:
                goal = f'{cap}::{top[4]}' if top[4] in clash else top[4]
                out += [f'{top[0]}    objective {{', f'{top[0]}        verify {goal};', f'{top[0]}    }}']     # the layout of `sysml fmt`
            out.append(ln)
            continue
        if re.match(r'^\s*@SpecRef \{.*\}$', ln): continue
        s = STATUS.match(ln)
        if s:
            value, rest = s.groups()
            if value == 'proposed':
                fail(f'{stack[-1][1] if stack else cap} is `proposed`: finish or drop it in openspec/ first (it would need an issue number)')
            r = REASON.search(rest)
            if value in ('out of scope', 'implemented with deviation') and r and r.group(1):
                out.append(f'{re.match(r"^\s*", ln).group(0)}@Issue {{ text = "{r.group(1)}"; }}')
            continue
        if re.match(r'^\s*// derived from \d+ of \d+ requirements', ln):
            skip_satisfy = True
            continue
        if skip_satisfy:
            skip_satisfy = False
            if re.match(rf'^\s*satisfy {cap} by [\w:]+;$', ln): continue
            fail(f'the line after a "derived from" comment is not the link of the capability: {ln.strip()}')
        if re.match(r'^\s*// NO LINK YET:', ln): continue
        s = re.match(rf'^(\s*)satisfy {cap}::(\w+) by ([\w:]+);$', ln)
        if s:
            key = (number.get(s.group(2)), s.group(3))
            used.add(key)
            if key in where: out.append(f'{s.group(1)}// evidence when moved: {"; ".join(where[key])}')
        if ln.strip() == 'private import Arch::*;':
            out += [ln[:len(ln) - len(ln.lstrip())] + i for i in IMPORTS]
            if retired: out.append('    comment retired /* ' + '; '.join(f'{n} {one_line(title)}' for n, title in retired) + ': retired before the move, not used again */')
            continue
        out.append(ln)
    if set(where) - used: fail(f'evidence.tsv has links that the file does not have: {sorted(set(where) - used)}; run h_gen.py')
    return '\n'.join(out)


def sysml_bin():
    b = os.environ.get('SYSML_BIN') or shutil.which('sysml')
    if not b: fail('no `sysml` (SYSML_BIN or PATH)')
    return b


def run_json(args):
    r = subprocess.run([sysml_bin()] + args + ['--format', 'json', '--project', A], capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except ValueError: fail(f'`sysml {" ".join(args)}` gave no JSON: {(r.stderr or r.stdout)[:300]}')


def prove(cap, old_text, new_text, ids_before, rows):
    """Print what is proved; return the list of problems."""
    problems, pre = [], PREFIX[cap]
    pur, reqs = load_main(cap)
    num = {r[2]: r[0] for r in rows if r[1] == cap and r[3] != 'retired'}
    names = {m.group(2): m.group(3) for m in map(OPEN.match, old_text.split('\n')) if m}
    want = {pre: (pur, 'Purpose', names.get(pre))}
    for t, st, scs in reqs:
        rid = num[t]
        want[rid] = (st, t, names.get(rid))
        for s, tx in scs: want[num[f'{t} :: {s}']] = (tx, f'{t}: {s}', names.get(num[f'{t} :: {s}']))
    d = run_json(['model', 'documents'])['data']['documents']
    got, owner = {}, {}
    for doc in d:
        if not doc['uri'].endswith(f'/logical/requirements/{cap}.sysml'): continue
        for e in doc['elements']:
            if e['kind'] in ('requirement', 'verification') and e['shortName']:
                got[e['shortName']] = e
                if e['owner'] is not None: owner[e['shortName']] = doc['elements'][e['owner']]['shortName']
    nreq = sum(1 for k in want if '.' not in k and k != pre)
    nsc = sum(1 for k in want if '.' in k)
    for k, (text, title, name) in want.items():
        e = got.get(k)
        if e is None: problems.append(f'{k} "{title}" is missing in the model'); continue
        if norm(e['documentation'] or '') != norm(doc_text(k, text)): problems.append(f'{k}: the text differs')
        if e['name'] != name: problems.append(f'{k}: the name is {e["name"]}, it was {name}')
        if '.' in k:
            if e['kind'] != 'verification': problems.append(f'{k}: is a {e["kind"]}, not a verification')
            if owner.get(k) != k.rsplit('.', 1)[0]: problems.append(f'{k}: stands in {owner.get(k)}')
        elif e['kind'] != 'requirement': problems.append(f'{k}: is a {e["kind"]}')
    for k in got:
        if k not in want: problems.append(f'{k} is in the model and was not in the spec')
    # the IDs of the requirements
    ids_after = json.load(open(A + '/.sysml/ids.json'))['elements']
    f = f'logical/requirements/{cap}.sysml'
    def reqids(ids):       # by owner and name: a scenario can have the name of its requirement
        top = {k for k, v in ids.items() if v['file'] == f and v['kind'] == 'requirement' and v['path'][-1] == names[pre]}
        return {v['path'][-1]: k for k, v in ids.items() if v['file'] == f and v['kind'] == 'requirement' and (k in top or v['path'][-2] in top)}
    top = {n for k, n in names.items() if '.' not in k}
    b, a = reqids(ids_before), reqids(ids_after)
    kept = sum(1 for n in top if b.get(n) and a.get(n) == b[n])
    for n in sorted(top):
        if not b.get(n) or b[n] != a.get(n): problems.append(f'the ID of the requirement {n} changed: {b.get(n)} -> {a.get(n)}')
    # the objective of every scenario verifies the requirement around it
    good = set()
    for doc in d:
        if not doc['uri'].endswith('/' + f): continue
        els = doc['elements']
        for e in els:
            if e['kind'] != 'verify' or not e['ends']: continue
            t, o = e['resolved'].get(e['ends'][0]), e
            while o['kind'] != 'verification' and o['owner'] is not None: o = els[o['owner']]
            if t and t[0] == doc['uri'] and t[1] == o['owner']: good.add(o['shortName'])
    for k in want:
        if '.' in k and k not in good: problems.append(f'{k}: its objective does not verify the requirement around it')
    # every satisfy of the requirements
    sat = lambda t: set(re.findall(rf'^\s*satisfy ({re.escape(re.search(r"requirement <.[A-Z]+.> (\w+)", t).group(1))}::\w+) by ([\w:]+);', t, re.M))
    s_old, s_new = sat(old_text), sat(new_text)
    if s_old != s_new: problems.append(f'the satisfy lines differ: lost {sorted(s_old - s_new)}, new {sorted(s_new - s_old)}')
    n_sat = sum(1 for doc in d if doc['uri'].endswith(f'/{cap}.sysml') for e in doc['elements'] if e['kind'] == 'satisfy')
    if n_sat != len(s_old): problems.append(f'the model has {n_sat} satisfy elements, the file {len(s_old)}')
    # nothing is in the generated forms any more
    if '@SpecRef' in new_text or '@Status {' in new_text: problems.append('a @SpecRef or @Status is left')
    # sysml check
    chk = run_json(['check', '--strict'])
    bad = [x for x in chk.get('diagnostics', []) if x.get('severity') in ('error', 'warning')]
    for x in bad[:10]: problems.append(f'sysml check: {x["file"]}:{x["range"]["start"]["line"] + 1}: {x["message"]}')
    # the matrix
    pkg = re.search(r'package (\w+)', new_text).group(1)
    mx = run_json(['tool', 'sysml_read_verification_matrix', '--args', json.dumps({'package': pkg})])['data']
    if '@VerificationMethod' not in new_text and mx['summary']['covered']: problems.append(f'the matrix shows {mx["summary"]["covered"]} requirement(s) as covered, but no scenario has a method')
    print(f'proved: {nreq} requirements and {nsc} scenarios with the text, number and name of the spec; IDs of {kept}/{len(top)} requirements kept '
          f'(scenarios are verifications now, with new IDs); {len(s_old)} satisfy links kept')
    print('matrix:', json.dumps(mx['summary']))
    for r in mx['rows']:
        if r['kind'] == 'requirement': print(f'  {r["id"]:<8} {r["name"]:<40} {r["status"]}')
    return problems


def table(name):
    rows = [l.split('\t') for l in open(f'{HERE}/{name}').read().split('\n') if l.strip() and not l.startswith('#')]
    return [(r + [''] * 6)[:6 if name == 'evidence.tsv' else 4] for r in rows]


def rows_without(name, gone):
    """The file without the rows for which gone(first two fields) holds; every other line stays byte for byte."""
    return ''.join(l for l in open(f'{HERE}/{name}').read().splitlines(True) if l.startswith('#') or not gone((l.rstrip('\n').split('\t') + [''])[:2]))


def move(cap, old, new, rows):
    """Write, prove, delete; on any failure every file is as before. Returns the problems."""
    path, spec, mp, ids = f'{REQ}/{cap}.sysml', f'{W}/openspec/specs/{cap}', f'{HERE}/map/{cap}.txt', f'{A}/.sysml/ids.json'
    touched = [path, ids, mp, f'{HERE}/ids.tsv', f'{HERE}/evidence.tsv'] + [f for f in glob.glob(f'{spec}/**', recursive=True) if os.path.isfile(f)]
    before = {f: open(f, 'rb').read() for f in touched if os.path.exists(f)}
    ok = False
    try:
        with open(path, 'w') as f: f.write(new)
        problems = prove(cap, old, new, json.loads(before[ids])['elements'], rows)       # needs the old spec on disk
        if problems: return problems
        ids_tsv, ev = rows_without('ids.tsv', lambda r: r[1] == cap), rows_without('evidence.tsv', lambda r: r[0].startswith(PREFIX[cap] + '-'))
        with open(f'{HERE}/ids.tsv', 'w') as f: f.write(ids_tsv)
        with open(f'{HERE}/evidence.tsv', 'w') as f: f.write(ev)
        if os.path.exists(mp): os.remove(mp)
        shutil.rmtree(spec)
        ok = True
        return []
    finally:
        if not ok:
            for f, b in before.items():
                os.makedirs(os.path.dirname(f), exist_ok=True)
                with open(f, 'wb') as out: out.write(b)
            print('nothing is changed: every file is as before', file=sys.stderr)


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    if len(args) != 1 or args[0] not in PREFIX or set(sys.argv[1:]) - {args[0], '--dry-run'}: fail(f'usage: to_model.py CAPABILITY [--dry-run]; capabilities: {", ".join(sorted(PREFIX))}')
    cap = args[0]
    if cap in h_spec.model_caps(): fail(f'{cap} lives in the model already')
    path = f'{REQ}/{cap}.sysml'
    spec = f'{W}/openspec/specs/{cap}'
    for f in h_spec.sources(cap):
        if f.startswith('openspec/changes/'): fail(f'the open change {f} has a spec for {cap}: finish or archive it first')
    if not os.path.isfile(path) or not os.path.isdir(spec): fail(f'{cap}: needs {path} and {spec}')
    old = open(path).read()
    rows = table('ids.tsv')
    evidence = [r for r in table('evidence.tsv') if r[0].startswith(PREFIX[cap] + '-')]
    new = convert(old, evidence, [(r[0], r[2]) for r in rows if r[1] == cap and r[3] == 'retired'])
    print(f'{cap}: {len(re.findall(chr(10) + r" *requirement <", old))} requirement elements; file {len(old.encode())} -> {len(new.encode())} bytes')
    if dry:
        print(new); return 0
    mine = [path, spec, A + '/.sysml/ids.json', HERE]
    st = subprocess.run(['git', '-C', W, 'status', '--porcelain', '--'] + mine, capture_output=True, text=True)
    if st.returncode or st.stdout.strip(): fail('commit or undo these files first, the script changes or deletes them:\n' + (st.stdout or st.stderr))
    signal.signal(signal.SIGTERM, lambda *_: sys.exit(143))      # so that `finally` puts the files back
    problems = move(cap, old, new, rows)
    if problems:
        print('PROBLEMS:'); [print(' ', p) for p in problems]; return 1
    print(f'deleted openspec/specs/{cap}, map/{cap}.txt and the rows of {cap} in ids.tsv and evidence.tsv')
    return 0


if __name__ == '__main__':
    sys.exit(main())
