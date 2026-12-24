#!/usr/bin/env python3
"""Sets what the list cannot say in the diagram files that `diagram-titles.json` names: the frame (title, kind, legend with the
question), hidden compartments of nodes (`hide`) and layout groups (`groups`).

    python3 architecture/tools/apply_diagram_titles.py [--project architecture] [--titles FILE] [--only PATTERN] [--via-tool]

`diagrams.toml` has no key for them, so this is a second step: run it after `sysml diagrams build` has written the files and before the
layout in the editor (`draw_diagrams.sh files` does both). It writes the keys into the `.sysmld` file directly (format: openspec/specs/diagram-files,
docs/diagram-format.md): top-level keys in the order of the writer (crates/sysml-core/src/edit/diagrams.rs: version, kind, root, sources, nodes,
edges, derivedEdges, groups, frame, banner, style, then the others sorted), node keys id, ref, locator, x, y, w, h, then sorted, 2-space JSON.
That takes seconds and gives the same bytes as the tool `sysml_diagram_view` (checked for the frame). A file that is already right is not
written again. These are view state: a model edit does not change them and the next build keeps them.
- `frame`: title, kind and legend of the frame.
- `hide`: {qualified name of a node's element: [compartment titles]} -> `style.hiddenCompartments` of that node (the allocation views hide
  `ports` and `performs`, so that a leaf and its code are what one sees).
- `groups`: [{title, members: [qualified names]}] -> layout groups drawn as dashed hulls with their title (S0 "What runs where", c0); `arrange` (row, column ...) puts them in one more group without hull, side by side in the order listed.
`--via-tool` sets only the frames, with one `sysml apply` call of `sysml_diagram_view` (minutes). `--only` takes a path pattern (`flows/*`)."""
import sys, os, json, subprocess, argparse, fnmatch
HERE = os.path.dirname(os.path.abspath(__file__))
ORDER = ['version', 'kind', 'root', 'sources', 'nodes', 'edges', 'derivedEdges', 'groups', 'frame', 'banner', 'style']
NODE_ORDER = ['id', 'ref', 'locator', 'x', 'y', 'w', 'h']


def sort_deep(v):
    if isinstance(v, dict):
        return {k: sort_deep(v[k]) for k in sorted(v)}
    if isinstance(v, list):
        return [sort_deep(x) for x in v]
    return v


def canonical(d):
    out = {k: d[k] for k in ORDER if k in d}
    for k in sorted(k for k in d if k not in ORDER):
        out[k] = d[k]
    nodes = []
    for n in out.get('nodes', []):
        o = {k: n[k] for k in NODE_ORDER if k in n}
        for k in sorted(k for k in n if k not in NODE_ORDER):
            o[k] = sort_deep(n[k]) if k == 'style' else n[k]
        nodes.append(o)
    out['nodes'] = nodes
    if 'style' in out:
        out['style'] = sort_deep(out['style'])
    return json.dumps(out, indent=2, ensure_ascii=False) + '\n'


def norm(q):
    return (q or '').replace("'", '')


def apply(d, t):
    d['frame'] = {k: t[k] for k in sorted(('title', 'kind', 'legend'))}
    ids = {norm(n.get('ref')): n['id'] for n in d['nodes'] if n.get('ref')}
    for ref, comps in (t.get('hide') or {}).items():
        for n in d['nodes']:
            if norm(n.get('ref')) == norm(ref):
                st = dict(n.get('style') or {})
                st['hiddenCompartments'] = sorted(comps)
                n['style'] = st
    if t.get('groups'):
        gs, used = [], set()
        for i, g in enumerate(t['groups'], 1):
            mem = [ids[norm(m)] for m in g['members'] if norm(m) in ids and ids[norm(m)] not in used]
            used |= set(mem)
            if mem:
                gs.append({'id': f'g{i}', 'title': g['title'], 'members': mem, 'layout': {'algorithm': g.get('algorithm', 'grid')}, 'hull': 'dashed'})
        if gs and t.get('arrange'):
            # the groups side by side, in the order listed: one more group without title or hull holds them
            # (`row`, `column`, ...), or a list of columns: [[1], [2, 3]] is group 1 beside groups 2 and 3, which stand one below the other
            how, members, have = t['arrange'], [g['id'] for g in gs], {g['id'] for g in gs}
            if isinstance(how, list):
                members = []
                for k, col in enumerate(how, 1):
                    col = [f'g{i}' for i in col if f'g{i}' in have]
                    if len(col) > 1:
                        gs.append({'id': f'c{k}', 'members': col, 'layout': {'algorithm': 'column', 'order': 'given'}})
                        members.append(f'c{k}')
                    else:
                        members += col
                how = 'row'
            gs.append({'id': 'g0', 'members': members, 'layout': {'algorithm': how, 'order': 'given'}})
        if gs:
            d['groups'] = gs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default=os.path.join(os.path.dirname(HERE)))
    ap.add_argument('--titles', default=os.path.join(HERE, 'diagram-titles.json'))
    ap.add_argument('--only')
    ap.add_argument('--via-tool', action='store_true')
    ap.add_argument('--relayout-list', help='write the paths of laid-out files that were changed here, one per line (they need a new layout)')
    a = ap.parse_args()
    titles = json.load(open(a.titles))
    todo, missing = [], 0
    for path, t in sorted(titles.items()):
        if a.only and not fnmatch.fnmatch(path, a.only):
            continue
        if not os.path.exists(os.path.join(a.project, path)):
            missing += 1
            print('missing file', path)
            continue
        todo.append((path, t))
    if a.via_tool:
        ops = [{'tool': 'sysml_diagram_view', 'args': {'path': p, 'frame': {k: t[k] for k in ('title', 'kind', 'legend')}}} for p, t in todo]
        r = subprocess.run(['sysml', 'apply', '--project', a.project, '--ops', '-', '--format', 'json'], input=json.dumps(ops), capture_output=True, text=True)
        print(f'{len(ops)} frames {"set" if r.returncode == 0 else "NOT set"}, {missing} files missing')
        if r.returncode:
            print((r.stdout + r.stderr)[:600])
        return r.returncode
    changed = 0
    relayout = []
    for p, t in todo:
        fp = os.path.join(a.project, p)
        d = json.load(open(fp))
        apply(d, t)
        text = canonical(d)
        if open(fp).read() != text:
            if a.relayout_list and (t.get('hide') or t.get('groups')) and any('x' in n for n in d['nodes']):
                relayout.append(p)
            tmp = fp + '.tmp'
            open(tmp, 'w').write(text)
            os.replace(tmp, fp)
            changed += 1
    if a.relayout_list:
        open(a.relayout_list, 'w').write('\n'.join(relayout) + ('\n' if relayout else ''))
    print(f'{len(todo)} files checked ({changed} written), {missing} files missing' + (f', {len(relayout)} laid out already and changed' if relayout else ''))
    return 0


if __name__ == '__main__':
    sys.exit(main())
