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
  - replaces `private import Arch::*;` by the imports that the hand-written form needs.
Text, number and name of every requirement and scenario stay. Then it
  - deletes openspec/specs/CAPABILITY, tools/requirements/map/CAPABILITY.txt, and the rows of the capability in ids.tsv and evidence.tsv;
  - proves the result by `sysml` (not by reading): same text, number and name as the spec had; no ID of a requirement changed in
    .sysml/ids.json; every `satisfy` is still there; `sysml check --strict` has no problem; the matrix shows no requirement as covered by
    a scenario that has no method.
On a problem it prints it and exits 1 with the files already changed (undo with `git checkout -- . ; git clean -fd openspec architecture`, or
`git restore`); `--dry-run` converts in memory and proves nothing on disk (the checks that need the model are skipped).
After it: `h_gen.py` and `h_verify.py` leave the capability out by themselves (it has no @SpecRef any more, see h_spec.model_caps).
What is left to do by hand: scenarios get their method and test when their requirement is next changed (D261); the diagrams that drew
the generated links (satisfaction/ of the subsystems, see gen_diagram_list.py) are drawn again (architecture/README.md, "Diagrams").
"""
import json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import h_spec
from h_spec import W, PREFIX, load_main, norm

A = W + '/architecture'
REQ = A + '/logical/requirements'
IMPORTS = ['private import Planning::*;', 'private import ModelingMetadata::*;', 'private import VerificationCases::*;', 'private import Physical::*;']
OPEN = re.compile(r"^(\s*)requirement <'([A-Z]+(?:-\d+(?:\.\d+)?)?)'> (\w+) \{$")
STATUS = re.compile(r'^\s*@Status \{ value = "([^"]*)";(.*)\}$')
REASON = re.compile(r'reason = "((?:[^"\\]|\\.)*)";')


def fail(msg):
    print('to_model.py:', msg, file=sys.stderr)
    sys.exit(1)


def convert(text):
    """The converted text. Raises SystemExit for a `proposed` requirement."""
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
            if top[3]: out.append(f'{top[0]}    objective {{ verify {top[4]}; }}')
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
        if ln.strip() == 'private import Arch::*;':
            out += [ln[:len(ln) - len(ln.lstrip())] + i for i in IMPORTS]
            continue
        out.append(ln)
    return '\n'.join(out)


def sysml_bin():
    b = os.environ.get('SYSML_BIN') or shutil.which('sysml')
    if not b: fail('no `sysml` (SYSML_BIN or PATH)')
    return b


def run_json(args):
    r = subprocess.run([sysml_bin()] + args + ['--format', 'json', '--project', A], capture_output=True, text=True)
    try: return json.loads(r.stdout)
    except ValueError: fail(f'`sysml {" ".join(args)}` gave no JSON: {(r.stderr or r.stdout)[:300]}')


def doc_text(t): return t.replace('*/', '*\\/')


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
        if norm(e['documentation'] or '') != norm(doc_text(text)): problems.append(f'{k}: the text differs')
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
    def reqids(ids, kind):
        return {v['path'][-1]: k for k, v in ids.items() if v['file'] == f and v['kind'] == kind and (v['path'][-1] in names.values())}
    top = {n for k, n in names.items() if '.' not in k}
    b, a = reqids(ids_before, 'requirement'), reqids(ids_after, 'requirement')
    kept = sum(1 for n in top if b.get(n) and a.get(n) == b[n])
    for n in sorted(top):
        if b.get(n) != a.get(n): problems.append(f'the ID of the requirement {n} changed: {b.get(n)} -> {a.get(n)}')
    scen_names = {n for k, n in names.items() if '.' in k}
    sb = {v['path'][-1] for v in ids_before.values() if v['file'] == f and v['kind'] == 'requirement'} & scen_names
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
          f'(scenarios: {len(sb)} elements had an ID as a requirement, they are verifications now with new IDs); {len(s_old)} satisfy links kept')
    print('matrix:', json.dumps(mx['summary']))
    for r in mx['rows']:
        if r['kind'] == 'requirement': print(f'  {r["id"]:<8} {r["name"]:<40} {r["status"]}')
    return problems


def main():
    args = [a for a in sys.argv[1:] if not a.startswith('--')]
    dry = '--dry-run' in sys.argv
    if len(args) != 1 or args[0] not in PREFIX: fail(f'usage: to_model.py CAPABILITY [--dry-run]; capabilities: {", ".join(sorted(PREFIX))}')
    cap = args[0]
    if cap in h_spec.model_caps(): fail(f'{cap} lives in the model already')
    path = f'{REQ}/{cap}.sysml'
    spec = f'{W}/openspec/specs/{cap}'
    if not os.path.isfile(path) or not os.path.isdir(spec): fail(f'{cap}: needs {path} and {spec}')
    for f in __import__('glob').glob(f'{W}/openspec/changes/*/specs/{cap}/spec.md'):
        if '/archive/' not in f: fail(f'the open change {f[len(W) + 1:]} has a spec for {cap}: finish or archive it first')
    old = open(path).read()
    new = convert(old)
    print(f'{cap}: {len(re.findall(chr(10) + r" *requirement <", old))} requirement elements; file {len(old.encode())} -> {len(new.encode())} bytes')
    if dry:
        print(new); return 0
    ids_before = json.load(open(A + '/.sysml/ids.json'))['elements']
    rows = [l.rstrip('\n').split('\t') for l in open(HERE + '/ids.tsv') if l.strip() and not l.startswith('#')]
    rows = [(r + ['', ''])[:4] for r in rows]
    open(path, 'w').write(new)
    problems = prove(cap, old, new, ids_before, rows)       # needs the old spec on disk
    if problems:
        print('PROBLEMS:'); [print(' ', p) for p in problems]; return 1
    shutil.rmtree(spec)
    mp = f'{HERE}/map/{cap}.txt'
    if os.path.exists(mp): os.remove(mp)
    pre = PREFIX[cap]
    head = [l for l in open(HERE + '/ids.tsv').read().split('\n') if l.startswith('#')]
    open(HERE + '/ids.tsv', 'w').write('\n'.join(head) + '\n' + ''.join('\t'.join(r) + '\n' for r in rows if r[1] != cap))
    ev = open(HERE + '/evidence.tsv').read().split('\n')
    open(HERE + '/evidence.tsv', 'w').write('\n'.join(l for l in ev if not re.match(rf'{pre}(-|\t)', l)))
    print(f'deleted openspec/specs/{cap}, map/{cap}.txt and the rows of {cap} in ids.tsv and evidence.tsv')
    return 0


if __name__ == '__main__':
    sys.exit(main())
