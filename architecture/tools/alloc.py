#!/usr/bin/env python3
"""Allocations of the logical model to code, made from the model and never by hand.
  leaf component   -> its @Owns globs (those that match code)
  function         -> the code of its performer (the leaf, or the subtree of a component), narrowed by @Code globs
  flow (an action def that holds part usages with perform steps) -> the code of the functions of its steps
Usage: alloc.py [--project DIR] [--apply] [--require-place]    Without --apply it only prints the batch and the problems.
@Code { glob = "..."; symbol = "name"; place = "words"; }: `symbol` is an entry point (public function) of the physical model in a file of the glob;
  the function is then allocated to path::symbol and not to the whole glob; a symbol that the physical model does not hold is a PROBLEM.
  `place` is text that must occur in a file of the glob (a method, a handler, a message name) and names the place for a reader; the allocation stays the file.
  Several doors: several @Code lines. --require-place makes a function in a file of over 400 lines without symbol or place a PROBLEM.
--apply deletes allocations.sysml, runs `sysml check` (IDs), `sysml physical extract` when needed, then `sysml physical allocate --batch`."""
import sys,os,re,collections,argparse,subprocess,tempfile
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from archlib import *
from physdata import load
ap=argparse.ArgumentParser(); ap.add_argument('--project',default=W+'/architecture'); ap.add_argument('--apply',action='store_true'); ap.add_argument('--out'); ap.add_argument('--require-place',action='store_true'); ap.add_argument('--list',action='store_true')
a=ap.parse_args()
P=os.path.abspath(a.project)
if a.apply:
    subprocess.run(['sysml','check','--project',P],capture_output=True)
    if not os.path.exists(P+'/physical/model.sysml'): subprocess.run(['sysml','physical','extract','--project',P],check=True)
m=Model(P)
SRC=read_config(P)[1]
parts,_=load(P+'/physical/model.sysml')
phys=sorted(set(parts.values()))
_t=open(P+'/physical/model.sysml',encoding='utf8').read()
_mods={}   # path -> module symbol
_acts=collections.defaultdict(dict)   # path -> action name -> full symbol
for _p,_s in re.findall(r'@CodeRef \{ path = "([^"]+)"; symbol = "([^"]+)"',_t):
    if _p not in _mods or len(_s)<len(_mods[_p]): _mods[_p]=_s
for _p,_s in re.findall(r'@CodeRef \{ path = "([^"]+)"; symbol = "([^"]+)"',_t):
    _m=_mods[_p]
    if _s!=_m and _s.startswith(_m) and _s[len(_m):len(_m)+1] in '#:':
        _acts[_p][_s[len(_m):].lstrip('#:')]=_s
def pathof(g): return g.split('::',1)[0]
def usable(g):
    g=pathof(g)
    return any(spec_match(g,p) for p in phys)
def globs_of(e):
    gl=[]
    for mem in m.members(e):
        if mem.kind=='metadata' and re.match(r'@\s*Owns\b',mem.text):
            g=re.search(r'glob\s*=\s*"([^"]*)"',mem.text); gl.append(g.group(1)) if g else None
    return gl
def code_entries(e):
    out=[]
    for mem in m.members(e):
        if mem.kind=='metadata' and re.match(r'@\s*Code\b',mem.text):
            d={k:(re.search(k+r'\s*=\s*"([^"]*)"',mem.text) or [None,None])[1] for k in('glob','symbol','place')}
            if d['glob']: out.append(d)
    return out
problems=[]
def code_globs(e,name=None):
    """targets of the @Code lines: the glob, or path::symbol where a symbol names an entry point of the physical model"""
    gl=[]
    for d in code_entries(e):
        if d['symbol']:
            found=[]
            for p_ in phys:
                if spec_match(d['glob'],p_) and d['symbol'] in _acts.get(p_,{}): found.append(p_+'::'+_acts[p_][d['symbol']])
            if not found: problems.append(f"{e.qn}: symbol {d['symbol']} is no entry point of the physical model in {d['glob']}"); continue
            gl+=found
        else: gl.append(d['glob'])
    return gl
partdefs={e.key:e for e in m.els if e.kind=='part def'}
def children(e):  # part definitions of the part usages a definition owns
    out=[]
    for mem in m.members(e):
        if mem.kind=='part':
            t=m.type_of(mem)
            if t is not None and t.kind=='part def': out.append(t)
    return out
memo={}
def subtree_globs(e,seen=()):
    if e.key in memo: return memo[e.key]
    g=list(globs_of(e))
    for c in children(e):
        if c.key not in seen: g+=subtree_globs(c,seen+(e.key,))
    memo[e.key]=g; return g
actions={e.key:e for e in m.els if e.kind=='action def' and not (m.owner_of(e) is not None and m.owner_of(e).kind in('action def','action'))}
performers=collections.defaultdict(set)   # action key -> set of part def keys
lane_use=collections.defaultdict(set)
for e in m.els:
    if e.kind=='perform':
        t=m.type_of(e)
        if t is None or t.key not in actions: continue
        o=m.owner_of(e)
        if o is None: continue
        pd=o if o.kind=='part def' else (m.type_of(o) if o.kind=='part' else None)
        if pd is not None and pd.kind=='part def':
            (performers if o.kind=='part def' else lane_use)[t.key].add(pd.key)
for k_,v_ in lane_use.items():
    if not performers.get(k_): performers[k_]|=v_
def flow_steps(e):
    """performer definitions of the steps of a flow (an action def that owns part usages with perform steps)"""
    out=[]
    for mem in m.members(e):
        if mem.kind=='part' and any(x.kind=='perform' for x in m.members(mem)):
            t=m.type_of(mem)
            if t is not None and t.kind=='part def': out.append(t)
    return out
def step_functions(e):
    """the functions of the steps of a flow"""
    out=[]
    for mem in m.members(e):
        if mem.kind=='part':
            for x in m.members(mem):
                if x.kind=='perform':
                    t=m.type_of(x)
                    if t is not None and t.key in actions: out.append(t)
    return out
def function_code(e,seen=()):
    """where a function is in the code: its @Code globs, else the code of its performer; a flow or a composite function: the code of its steps"""
    steps=[t for t in step_functions(e) if t.key not in seen and t.key!=e.key]
    if steps: return [g for t in steps for g in function_code(t,seen+(e.key,))]
    n=[x for x in code_globs(e) if usable(x)]
    return n or [x for p_ in performers.get(e.key,()) for x in subtree_globs(partdefs[p_])]
batch=[]
for k,e in partdefs.items():
    g=[x for x in globs_of(e) if usable(x)]
    if g: batch.append((e.qn,g))
for k,e in actions.items():
    pf=performers.get(k)
    narrow=[x for x in code_globs(e) if usable(x)]
    if pf:
        if len(pf)>1: problems.append(f"{e.qn}: performed by {len(pf)} components: "+', '.join(partdefs[x].qn for x in pf))
        base=[x for p in pf for x in subtree_globs(partdefs[p])]
    else:
        if not flow_steps(e): problems.append(f"{e.qn}: performed by no component and not a flow"); continue
        base=function_code(e)
    if narrow:
        allowed=[p for p in phys if any(spec_match(pathof(x),p) for x in base)]
        for x in narrow:
            out=[p for p in phys if spec_match(pathof(x),p) and p not in allowed]
            if out: problems.append(f"{e.qn}: @Code {x} reaches code of other components, e.g. {out[0]}")
    if not narrow and step_functions(e): base=function_code(e)   # a composite function points to the code of its steps
    g=narrow or base
    g=[x for x in dict.fromkeys(g) if usable(x)]
    if not g: problems.append(f"{e.qn}: its performer owns no code that the physical model sees"); continue
    batch.append((e.qn,g))
def entry_files(e,g_):
    return [p_ for p_ in phys if any(spec_match(x.split('::',1)[0],p_) for x in g_)]
def nl(p_):
    try: return sum(1 for _ in open(os.path.join(SRC,p_),errors='ignore'))
    except Exception: return 0
unplaced=[]
for k,e in actions.items():
    ents=code_entries(e)
    for d in ents:
        if d['place']:
            fs=[p_ for p_ in phys if spec_match(d['glob'],p_)]
            if not any(d['place'] in open(os.path.join(SRC,p_),errors='ignore').read() for p_ in fs):
                problems.append(f"{e.qn}: place \"{d['place']}\" does not occur in {d['glob']}")
    if step_functions(e): continue
    if any(d['symbol'] or d['place'] for d in ents): continue
    if not performers.get(k): continue
    if ents and not any(usable(x) for x in code_globs(e)): continue   # its files are not code that the physical model sees (manifest, grammar, media)
    g_=function_code(e)
    if any(nl(p_)>400 for p_ in entry_files(e,g_)): unplaced.append(e.qn)
if a.require_place:
    for q in unplaced: problems.append(f"{q}: in a file of over 400 lines, no symbol and no place")
if a.list:
    for q in unplaced: print('UNPLACED',q)
print(f"{len(unplaced)} functions in files of over 400 lines without symbol or place")
for p in dict.fromkeys(problems): print('PROBLEM',p)
text=''.join(f"{q} {' '.join(g)}\n" for q,g in sorted(batch))
if a.out: open(a.out,'w').write(text)
print(f"{len(batch)} allocations ({sum(1 for q,_ in batch if q in {e.qn for e in partdefs.values()})} components, rest functions and flows)")
if a.apply:
    if problems: print('not applied: fix the problems first'); sys.exit(1)
    f=P+'/allocations.sysml'
    if os.path.exists(f): os.remove(f)
    with tempfile.NamedTemporaryFile('w',suffix='.txt',delete=False) as t: t.write(text); n=t.name
    r=subprocess.run(['sysml','physical','allocate','--batch',n,'--project',P],capture_output=True,text=True)
    print(r.stdout[-300:],r.stderr[-600:])
    sys.exit(r.returncode)
sys.exit(1 if problems else 0)
