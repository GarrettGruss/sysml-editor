#!/usr/bin/env python3
"""Checks the conventions of functions and flows.
 - every function (action def in a package named Fn*) is performed by exactly one component (a perform line in a part def; a composite function by one lane of the flows that use it)
 - in a flow (an action def that owns part usages with perform steps): each step is a perform line typed by a function; the lane (the part usage that owns the step) is a component
   that is, or contains, the performer of the function; at most 12 steps and 6 lanes; a flow line with @Via names an interface that joins the two lanes
Usage: flowcheck.py [--project DIR]   Exit 1 on a violation."""
import sys,os,re,collections,argparse
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from archlib import *
ap=argparse.ArgumentParser(); ap.add_argument('--project',default=W+'/architecture'); a=ap.parse_args()
m=Model(a.project)
pd={e.key:e for e in m.els if e.kind=='part def'}
parent=collections.defaultdict(set)
for k,e in pd.items():
    if any(x.kind=='message' for x in m.members(e)): continue  # a sequence: its parts are lifelines, not a decomposition
    for mem in m.members(e):
        if mem.kind=='part':
            t=m.type_of(mem)
            if t is not None and t.kind=='part def': parent[t.key].add(k)
def chain(k):
    out=[k]
    while out[-1] in parent: out.append(sorted(parent[out[-1]])[0])
    return out
def top(e): 
    while m.owner_of(e) is not None: e=m.owner_of(e)
    return e
funcs={e.key:e for e in m.els if e.kind=='action def' and top(e).name and top(e).name.startswith('Fn')}
flows={e.key:e for e in m.els if e.kind=='action def' and e.key not in funcs and any(x.kind=='part' and any(y.kind=='perform' for y in m.members(x)) for x in m.members(e))}
declared=collections.defaultdict(set); used=collections.defaultdict(set)
for e in m.els:
    if e.kind!='perform': continue
    t=m.type_of(e); o=m.owner_of(e)
    if t is None or o is None: continue
    if o.kind=='part def': declared[t.key].add(o.key)
    elif o.kind=='part':
        ot=m.type_of(o)
        if ot is not None and ot.kind=='part def': used[t.key].add(ot.key)
bad=[]
def pf(k):
    if declared.get(k): return next(iter(declared[k])) if len(declared[k])==1 else None
    return next(iter(used[k])) if len(used.get(k,()))==1 else None
for k,e in funcs.items():
    if len(declared.get(k,()))>1: bad.append(f"{e.qn}: performed by {len(declared[k])} components")
    if not declared.get(k) and len(used.get(k,()))!=1: bad.append(f"{e.qn}: performed by no component" if not used.get(k) else f"{e.qn}: used as a step by {len(used[k])} different components and declared by none")

def decision_pairs(text):
    """(source, target) of every step that leads to a decision, and every branch of it: a line that carries something from the source to a target behind the decision must be a plain flow."""
    pairs=set()
    for dm in re.finditer(r'decide (\w+);',text):
        d=dm.group(1)
        srcs=re.findall(r'first ([\w.]+) then '+d+r';',text)
        tgts=[]
        rest=text[dm.end():]
        for lm in re.finditer(r'\s*(?:if \w+ then ([\w.]+);|else ([\w.]+);)',rest):
            if lm.start()!=len(''.join(tgts)) and False: pass
        pos=0
        while True:
            lm=re.match(r'\s*(?:if \w+ then ([\w.]+);|else ([\w.]+);)',rest[pos:])
            if not lm: break
            tgts.append(lm.group(1) or lm.group(2)); pos+=lm.end()
        for lm in re.finditer(r'first '+d+r' (?:if [^;]*? then ([\w.]+)|else ([\w.]+));',text): tgts.append(lm.group(1) or lm.group(2))
        for a in srcs:
            for b in tgts: pairs.add((a,b))
    return pairs

def control_graph(text):
    """Edges of order in the text of a flow: first a then b, the branches of the decisions. Returns (edges, decision names)."""
    edges=set(); decs=set(re.findall(r'decide (\w+);',text))
    for a,b in re.findall(r'first ([\w.]+) then ([\w.]+);',text): edges.add((a,b))
    for dm in re.finditer(r'decide (\w+);',text):
        d=dm.group(1); rest=text[dm.end():]; pos=0
        while True:
            lm=re.match(r'\s*(?:if [^;]*? then ([\w.]+);|else ([\w.]+);)',rest[pos:])
            if not lm: break
            edges.add((d,lm.group(1) or lm.group(2))); pos+=lm.end()
        for lm in re.finditer(r'first '+d+r' (?:if [^;]*? then ([\w.]+)|else ([\w.]+));',text): edges.add((d,lm.group(1) or lm.group(2)))
    return edges,decs
def passes_decision(edges,decs,a,b):
    """Can b be reached from a on a way (not the line itself) that passes a decision? Loops are allowed."""
    succ={}
    for x,y in edges: succ.setdefault(x,[]).append(y)
    seen=set(); stack=[(a,False)]
    while stack:
        n,f=stack.pop()
        for y in succ.get(n,[]):
            f2=f or y in decs or n in decs
            if y==b and f2: return True
            if (y,f2) not in seen: seen.add((y,f2)); stack.append((y,f2))
    return False
ifaces={}
for e_ in m.els:
    if e_.kind=='interface' and e_.name: ifaces.setdefault(e_.name,[]).append(e_)
def enddef(e,txt):
    segs=txt.split('.')
    for n in range(len(segs),0,-1):
        r=m.resolve(e,'.'.join(segs[:n]))
        if r is not None and r.kind=='part':
            ty=m.type_of(r); return ty.key if ty is not None else None
    return None
for k,e in flows.items():
    lanes=[x for x in m.members(e) if x.kind=='part' and any(y.kind=='perform' for y in m.members(x))]
    steps=[(x,y) for x in lanes for y in m.members(x) if y.kind=='perform']
    if len(steps)>12: bad.append(f"{e.qn}: {len(steps)} steps (more than 12): split it")
    if len(lanes)>6: bad.append(f"{e.qn}: {len(lanes)} performers (more than 6): split it")
    for lane,st in steps:
        lt=m.type_of(lane); ft=m.type_of(st)
        if lt is None or lt.kind!='part def': bad.append(f"{st.qn}: the lane {lane.name} is not typed by a component"); continue
        if ft is None and lt.qn.startswith('Context::'): continue   # an act of a person (actor lane): no function, no code
        if ft is None or ft.kind!='action def': bad.append(f"{st.qn}: the step is not typed by a function"); continue
        p=pf(ft.key)
        if p is None: continue
        if lt.key not in chain(p): bad.append(f"{st.qn}: lane {lt.qn.split('::')[-1]} does not contain the performer {pd[p].qn.split('::')[-1]} of {ft.qn.split('::')[-1]}")
    dp=decision_pairs(e.text)
    cg,cdec=control_graph(e.text)
    sflow={(x.ends[0],x.ends[1]) for x in m.members(e) if x.kind=='succession flow' and len(x.ends)>=2}
    for x in m.members(e):
        if x.kind=='succession flow' and len(x.ends)>=2 and ((x.ends[0],x.ends[1]) in dp or passes_decision(cg|(sflow-{(x.ends[0],x.ends[1])}),cdec,x.ends[0],x.ends[1])): bad.append(f"{e.qn}: the line {x.name} runs past a decision to {x.ends[1]}; make it a plain flow (the decision orders the steps)")
        if x.kind in('flow','flow connection','succession flow') and len(x.ends)>=2:
            via=[mm for mm in m.members(x) if mm.kind=='metadata' and re.match(r'@\s*Via\b',mm.text)]
            if not via: bad.append(f"{e.qn}: a flow line has no @Via"); continue
            n=re.search(r'interfaceName\s*=\s*"([^"]*)"',via[0].text); n=n.group(1) if n else ''
            cands=ifaces.get(n)
            if not cands: bad.append(f"{e.qn}: @Via names '{n}', no interface usage of that name"); continue
            def lane_def(end):
                ln=end.split('.')[0]
                for mem in m.members(e):
                    if mem.kind=='part' and mem.name==ln:
                        ty=m.type_of(mem); return ty.key if ty is not None else None
                return None
            d0,d1=lane_def(x.ends[0]),lane_def(x.ends[1])
            okany=False; unresolved=False
            for i in cands:
                ie=[enddef(i,t) for t in i.ends[:2]]
                if None in (d0,d1) or None in ie: unresolved=True; continue
                if (ie[0] in chain(d0) and ie[1] in chain(d1)) or (ie[0] in chain(d1) and ie[1] in chain(d0)): okany=True; break
            if not okany: bad.append(f"{e.qn}: interface {n} "+("cannot be checked for" if unresolved else "does not join the lanes of")+f" the flow line {x.ends[0]} -> {x.ends[1]}")
# inventories: every entry traces to a function by a dependency
inv=[e for e in m.els if e.kind=='item def' and any(x.kind=='metadata' and re.match(r'@\s*Inventory\b',x.text) for x in m.members(e))]
nent=0
for c in inv:
    deps=[x for x in m.members(c) if x.kind=='dependency' and len(x.ends)>=2]
    traced=collections.Counter()
    for d in deps:
        t=m.resolve(d,d.ends[1]); s_=m.resolve(d,d.ends[0])
        if t is None or t.key not in funcs: bad.append(f"{c.qn}: a dependency does not end at a function: {d.ends[1]}"); continue
        if s_ is not None: traced[s_.key]+=1
    for x in m.members(c):
        if x.kind=='item':
            nent+=1
            if not traced[x.key]: bad.append(f"{c.qn}: entry {x.name} traces to no function")
print(f"{len(inv)} inventories, {nent} entries")
for b in bad: print(b)
print(f"{len(funcs)} functions, {len(flows)} flows, {len(bad)} problems")
sys.exit(1 if bad else 0)
