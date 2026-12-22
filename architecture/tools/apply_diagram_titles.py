#!/usr/bin/env python3
"""Sets the frame (title, kind, legend with the question) of every diagram file that `diagram-titles.json` names.

    python3 architecture/tools/apply_diagram_titles.py [--project architecture] [--titles FILE]

`diagrams.toml` has no key for a title, so this is a second step: run it after `sysml diagrams build` has written
the files (it needs no editor: `sysml_diagram_view` writes the frame to the file). The frame belongs to the view
state; a model edit does not change it and the next build keeps it. Files that do not exist are named and skipped."""
import sys, os, json, subprocess, argparse
HERE = os.path.dirname(os.path.abspath(__file__))
ap = argparse.ArgumentParser()
ap.add_argument('--project', default=os.path.join(os.path.dirname(HERE)))
ap.add_argument('--titles', default=os.path.join(HERE, 'diagram-titles.json'))
a = ap.parse_args()
titles = json.load(open(a.titles))
ops, missing = [], 0
for path, t in sorted(titles.items()):
    if not os.path.exists(os.path.join(a.project, path)):
        missing += 1
        print('missing file', path)
        continue
    ops.append({'tool': 'sysml_diagram_view', 'args': {'path': path, 'frame': {'title': t['title'], 'kind': t['kind'], 'legend': t['legend']}}})
r = subprocess.run(['sysml', 'apply', '--project', a.project, '--ops', '-', '--format', 'json'], input=json.dumps(ops), capture_output=True, text=True)
ok = r.returncode == 0
print(f'{len(ops)} frames {"set" if ok else "NOT set"}, {missing} files missing')
if not ok:
    print((r.stdout + r.stderr)[:600])
sys.exit(0 if ok else 1)
