#!/usr/bin/env python3
"""Tests the diagram list in a copy of the project, before anybody draws:

    python3 architecture/tools/check_views.py [--project architecture] [--work DIR] [--keep]

1. copies the project (without diagrams) to a work folder, writes the list with `gen_diagram_list.py`
2. `sysml diagrams build` there (no editor: the files are written, nothing is laid out) and
   `sysml diagrams check`: names the diagrams with a missing element, an unknown name or a line that is
   not drawn (the `no-layout` message is the only one that is expected)
3. counts elements (nodes of the file, root frame included) and lines of every view, estimates the crossings
   (best of several circular orders of the nodes, straight lines: a lower bound; the editor decides), and
   lists the views over the bar
4. proves the drill-down: from the context views, by Open Inside (a node whose element, or the definition of
   its type, is the root of a diagram) and by Shown In (a node that two diagrams share), every diagram of
   the families structure, flows, sequences, states, surfaces, requirements, allocation and satisfaction is reached.
Exit code 1 when a view is over the bar of 20 elements, when the build names a problem other than
`no-layout`, or when a diagram is not reached by Open Inside from the context."""
import sys, os, re, json, shutil, subprocess, tempfile, random, argparse, collections, tomllib
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from archlib import W, Model
import gen_diagram_list as G


def sysml(args, cwd):
    r = subprocess.run(['sysml'] + args, cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout, r.stderr


def crossings(nodes, edges, tries=24, steps=120):
    """Straight-line crossings of the best circular order found (an estimate from below of what a layout needs)."""
    ids = sorted(nodes)
    es = sorted({tuple(sorted((a, b))) for a, b in edges if a != b and a in nodes and b in nodes})
    n = len(ids)
    if n < 4 or len(es) < 2:
        return 0
    rnd = random.Random(7)

    def cost(order):
        pos = {x: i for i, x in enumerate(order)}
        c = 0
        for i in range(len(es)):
            a, b = sorted((pos[es[i][0]], pos[es[i][1]]))
            for j in range(i + 1, len(es)):
                p, q = sorted((pos[es[j][0]], pos[es[j][1]]))
                if len({a, b, p, q}) == 4 and ((a < p < b) != (a < q < b)):
                    c += 1
        return c
    best = 10 ** 9
    for _ in range(tries):
        o = ids[:]
        rnd.shuffle(o)
        c = cost(o)
        for _ in range(steps):
            i, j = rnd.sample(range(n), 2)
            o[i], o[j] = o[j], o[i]
            c2 = cost(o)
            if c2 <= c:
                c = c2
            else:
                o[i], o[j] = o[j], o[i]
            if c == 0:
                break
        best = min(best, c)
        if best == 0:
            break
    return best


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default=os.path.join(W, 'architecture'))
    ap.add_argument('--work')
    ap.add_argument('--keep', action='store_true')
    ap.add_argument('--table', default=os.path.join(os.path.dirname(os.path.abspath(__file__)), 'views.toml'))
    ap.add_argument('--no-cross', action='store_true')
    a = ap.parse_args()
    work = a.work or tempfile.mkdtemp(prefix='views-')
    proj = os.path.join(work, 'architecture')
    if os.path.exists(proj):
        shutil.rmtree(proj)
    shutil.copytree(a.project, proj, ignore=shutil.ignore_patterns('diagrams', 'diagrams.toml', 'tools', '__pycache__'))
    table = tomllib.load(open(a.table, 'rb'))
    G.ACRONYMS.update({k.lower(): v for k, v in table.get('words', {}).items()})
    G.EXPLICIT_ALLOC = True
    g = G.Gen(proj, table).build()
    g.write(os.path.join(proj, 'diagrams.toml'), os.path.join(work, 'diagram-titles.json'))
    lim = table['limits']
    tel, tli = int(lim['target-elements']), int(lim['target-lines'])
    print(f'{len(g.entries)} diagrams in the list; work folder {proj}')
    rc, out, err = sysml(['diagrams', 'build', '--all', '--format', 'json', '--project', proj], proj)
    try:
        data = json.loads(out)['data']
    except Exception:
        print('build gave no JSON:', out[:500], err[:500])
        return 1
    bad = []
    for d in data['diagrams']:
        pr = [p for p in d.get('problems', []) if p['code'] != 'no-layout']
        if pr:
            bad.append((d['path'], pr))
    print(f"build: {data['summary']}; problems other than no-layout: {len(bad)}")
    for p, pr in bad[:40]:
        print('  ', p, [(x['code'], x['message'][:200]) for x in pr])
    rc, out, err = sysml(['diagrams', 'check', '--format', 'json', '--project', proj], proj)
    try:
        cd = json.loads(out)['data']['diagrams']
    except Exception:
        cd = []
    ck = [(d['path'], [x['code'] for x in d.get('problems', []) if x['code'] not in ('no-layout',)]) for d in cd]
    ck = [x for x in ck if x[1]]
    print(f'check: {len(ck)} diagrams with a problem other than no-layout', ck[:10])
    # measure
    rows = []
    ids_of = {}
    nodes_of = {}
    for e in g.entries:
        f = os.path.join(proj, e['path'])
        if not os.path.exists(f):
            rows.append((e['path'], None, None, None))
            continue
        dd = json.load(open(f))
        nodes = {n['id'] for n in dd['nodes']}
        root_ids = {n['id'] for n in dd['nodes'] if n.get('ref') == e['root'] or n.get('ref') == e['root'].replace("'", '')}
        edges = [(x['source'], x['target']) for x in dd['edges']]
        cr = None if a.no_cross else crossings(nodes - root_ids, edges)
        rows.append((e['path'], len(nodes), len(edges), cr))
        nodes_of[e['path']] = [n.get('ref') for n in dd['nodes'] if n.get('ref')]
    fam = {i['path']: i['family'] for i in g.info}
    print('\nSIZE by family: views, median/largest elements, median/largest lines, largest estimated crossings')
    byf = collections.defaultdict(list)
    for p, n, l, c in rows:
        if n is not None:
            byf[fam[p]].append((n, l, c or 0, p))
    import statistics as st
    for f, v in sorted(byf.items()):
        print(f"  {f:13s} {len(v):4d}   elements {st.median(x[0] for x in v):5.1f} / {max(x[0] for x in v):2d}   lines {st.median(x[1] for x in v):5.1f} / {max(x[1] for x in v):2d}   crossings<= {max(x[2] for x in v)}")
    allv = [x for v in byf.values() for x in v]
    print(f"  all           {len(allv):4d}   elements {st.median(x[0] for x in allv):5.1f} / {max(x[0] for x in allv):2d}   lines {st.median(x[1] for x in allv):5.1f} / {max(x[1] for x in allv):2d}")
    over = [(p, n, l, c) for p, n, l, c in rows if n is not None and (n > tel or l > tli or (c or 0) > 10)]
    notes = {i['path']: i['note'] for i in g.info}
    print(f'\nOVER the target ({tel} elements, {tli} lines, 10 crossings): {len(over)}')
    for p, n, l, c in sorted(over, key=lambda x: -x[1]):
        print(f'  {p}: elements {n}, lines {l}, crossings<= {c}' + (f'  [{notes[p]}]' if p.startswith('flows/') else ''))
    hard = [p for p, n, l, c in rows if n is not None and n > 20]
    # drill-down
    rc2 = reach(g, proj, nodes_of)
    for w in g.warn:
        print('WARNING', w)
    errs = [w for w in g.warn if w.startswith('ERROR')]
    shutil.copy(os.path.join(work, 'diagram-titles.json'), os.path.join(work, 'titles.json')) if False else None
    if not a.keep and not a.work:
        shutil.rmtree(work, ignore_errors=True)
    return 1 if (hard or bad or rc2 or errs) else 0


def reach(g, proj, nodes_of):
    m = g.m
    norm = G.unq
    byqn = {norm(k): v for k, v in g.byqn.items()}
    roots = collections.defaultdict(list)   # qn -> [paths]
    for e in g.entries:
        roots[norm(e['root'])].append(e['path'])
    shown = collections.defaultdict(set)    # qn -> {paths}
    for p, refs in nodes_of.items():
        for r in refs:
            shown[norm(r)].add(p)
    inside, sharing = collections.defaultdict(set), collections.defaultdict(set)
    for p, refs in nodes_of.items():
        for r in refs:
            q = norm(r)
            el = byqn.get(q)
            if el is None:
                continue
            tgt = set(roots.get(q, []))
            if not tgt and el.kind in ('part', 'item', 'action', 'perform', 'requirement', 'state'):
                t = m.type_of(el)
                if t is not None:
                    tgt = set(roots.get(norm(t.qn), []))
            inside[p] |= {x for x in tgt if x != p}
            sharing[p] |= {x for x in shown[q] if x != p}
    ch = []
    for p, refs in nodes_of.items():
        for r in refs:
            q = norm(r)
            el = byqn.get(q)
            if el is None:
                continue
            tgt = set(roots.get(q, []))
            if not tgt and el.kind in ('part', 'item', 'action', 'perform', 'requirement', 'state'):
                t = m.type_of(el)
                if t is not None:
                    tgt = set(roots.get(norm(t.qn), []))
            if len(tgt) > 1:
                ch.append((len(tgt), q))
    ch = sorted(set(ch), reverse=True)
    print('\nCHOOSER: elements that open more than one diagram (entries, element):', ch[:10])
    print('  more than 8 entries:', [c for c in ch if c[0] > 8])
    start = [e['path'] for e in g.entries if e['path'].startswith('context/c0-')]
    seen, todo, depth = {p: 0 for p in start}, list(start), {}
    while todo:
        x = todo.pop(0)
        for y in sorted(inside[x]):
            if y not in seen:
                seen[y] = seen[x] + 1
                todo.append(y)
    loose = dict(seen)
    todo = list(loose)
    while todo:
        x = todo.pop(0)
        for y in sorted(inside[x] | sharing[x]):
            if y not in loose:
                loose[y] = loose[x] + 1
                todo.append(y)
    fam = {i['path']: i['family'] for i in g.info}
    print('\nDRILL-DOWN from the context (Open Inside; in brackets: also by Shown In)')
    byf = collections.defaultdict(lambda: [0, 0, 0, 0])
    miss = []
    for e in g.entries:
        f = fam[e['path']]
        r = byf[f]
        r[0] += 1
        if e['path'] in seen:
            r[1] += 1
            r[3] = max(r[3], seen[e['path']])
        if e['path'] in loose:
            r[2] += 1
        else:
            pass
        if e['path'] not in seen:
            miss.append(e['path'])
    for f, r in sorted(byf.items()):
        print(f'  {f:13s} {r[0]:4d} diagrams, reached by Open Inside {r[1]:4d} ({r[2]:4d} with Shown In), deepest {r[3]} steps')
    print(f'  not reached by Open Inside: {len(miss)}')
    for p in miss[:60]:
        print('    ', p, '(Shown In only)' if p in loose else '(not reached)')
    return 1 if miss else 0


if __name__ == '__main__':
    sys.exit(main())
