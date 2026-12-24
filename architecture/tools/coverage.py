#!/usr/bin/env python3
"""Every shipped file (code, build files, resources) belongs to exactly one leaf component.
Usage: coverage.py [--project DIR] [--verbose]    Exit 1 when a file is owned by none or by two, or a glob matches nothing.
Also prints the shape counts the architect asked for (parts per part definition, functions per leaf)."""
import sys,os,re,collections,argparse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from archlib import *
ap=argparse.ArgumentParser(); ap.add_argument('--project',default=W+'/architecture'); ap.add_argument('--verbose',action='store_true')
a=ap.parse_args()
m=Model(a.project)
files=universe(a.project)
leaves={}  # qn -> [globs]
for e in m.els:
    if e.kind=='part def':
        gl=[]
        for mem in m.members(e):
            if mem.kind=='metadata' and re.match(r'@\s*Owns\b',mem.text):
                g=re.search(r'glob\s*=\s*"([^"]*)"',mem.text)
                if g: gl.append(g.group(1))
        if gl: leaves[e.qn]=gl
owners=collections.defaultdict(list); hits=collections.Counter()
for f in files:
    for qn,gl in leaves.items():
        for g in gl:
            if spec_match(g,f): owners[f].append(qn); hits[(qn,g)]+=1; break
none=[f for f in files if not owners[f]]
multi={f:o for f,o in owners.items() if len(o)>1}
stale=[(qn,g) for qn,gl in leaves.items() for g in gl if hits[(qn,g)]==0]
print(f"{len(files)} files in scope, {len(leaves)} leaf components")
for f in none: print('OWNED BY NONE',f)
for f,o in multi.items(): print('OWNED BY MANY',f,o)
for qn,g in stale: print('GLOB MATCHES NOTHING',qn,g)
# shape
parts=collections.Counter(); perf=collections.Counter()
for e in m.els:
    if e.kind=='part def':
        parts[e.qn]=sum(1 for x in m.members(e) if x.kind=='part')
        perf[e.qn]=sum(1 for x in m.members(e) if x.kind=='perform')
big=[(q,n) for q,n in parts.items() if n>12]
for q,n in big: print('MORE THAN 12 PARTS',q,n)
if a.verbose:
    for q,n in sorted(perf.items()):
        if q in leaves: print(f"  {q}: {len(leaves[q])} globs, {n} functions")
bad=bool(none or multi or stale)
print('OK' if not bad else 'PROBLEMS')
sys.exit(1 if bad else 0)
