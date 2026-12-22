#!/usr/bin/env python3
"""Sets the frame (title, kind, legend with the question) of every diagram file that `diagram-titles.json` names.

    python3 architecture/tools/apply_diagram_titles.py [--project architecture] [--titles FILE] [--only PATTERN] [--via-tool]

`diagrams.toml` has no key for a title, so this is a second step: run it after `sysml diagrams build` has written the files
and before the first look in the editor. It writes the `frame` key into the `.sysmld` file directly (format: openspec/specs/diagram-files,
docs/diagram-format.md: top-level keys in the order of the writer: version, kind, root, sources, nodes, edges, derivedEdges, groups, frame, banner, style, then the others sorted;
2-space JSON). That takes seconds; `--via-tool` makes one `sysml apply` call with `sysml_diagram_view` instead (minutes, same result:
checked byte for byte on a built file). A file that is already right is not written again. The frame is view state: a model
edit does not change it and the next build keeps it. Missing files are named and skipped. `--only` takes a path pattern (`flows/*`)."""
import sys, os, json, subprocess, argparse, fnmatch
HERE = os.path.dirname(os.path.abspath(__file__))
ORDER = ['version', 'kind', 'root', 'sources', 'nodes', 'edges', 'derivedEdges', 'groups', 'frame', 'banner', 'style']   # as crates/sysml-core/src/edit/diagrams.rs writes them


def canonical(d):
    out = {k: d[k] for k in ORDER if k in d}
    for k in sorted(k for k in d if k not in ORDER):
        out[k] = d[k]
    return json.dumps(out, indent=2, ensure_ascii=False) + '\n'


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--project', default=os.path.join(os.path.dirname(HERE)))
    ap.add_argument('--titles', default=os.path.join(HERE, 'diagram-titles.json'))
    ap.add_argument('--only')
    ap.add_argument('--via-tool', action='store_true')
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
        todo.append((path, {'title': t['title'], 'kind': t['kind'], 'legend': t['legend']}))
    if a.via_tool:
        ops = [{'tool': 'sysml_diagram_view', 'args': {'path': p, 'frame': f}} for p, f in todo]
        r = subprocess.run(['sysml', 'apply', '--project', a.project, '--ops', '-', '--format', 'json'], input=json.dumps(ops), capture_output=True, text=True)
        print(f'{len(ops)} frames {"set" if r.returncode == 0 else "NOT set"}, {missing} files missing')
        if r.returncode:
            print((r.stdout + r.stderr)[:600])
        return r.returncode
    changed = 0
    for p, f in todo:
        fp = os.path.join(a.project, p)
        d = json.load(open(fp))
        d['frame'] = {k: f[k] for k in sorted(f)}
        text = canonical(d)
        if open(fp).read() != text:
            tmp = fp + '.tmp'
            open(tmp, 'w').write(text)
            os.replace(tmp, fp)
            changed += 1
    print(f'{len(todo)} frames set ({changed} files written), {missing} files missing')
    return 0


if __name__ == '__main__':
    sys.exit(main())
