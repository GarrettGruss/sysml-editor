#!/usr/bin/env python3
"""Which interfaces the code needs, by level, and which exist.
For every code dependency between two leaf components the tool finds the lowest common ancestor and the two children of it that the edge crosses;
an interface between those two children (or between components below them) is needed. Output is a to-do list per owner of a level.
Usage: needs.py [--project DIR] [--under QUALIFIED_NAME_OF_A_PART_DEF] [--missing] [--json] [--ports [--apply]]
--ports: every leaf with a code edge to a leaf in another part carries a port of the interface that joins the two (see needsports.py)."""
import sys,os,re,collections,argparse,json
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from archlib import *
from physdata import load
ap=argparse.ArgumentParser(); ap.add_argument('--project',default=W+'/architecture'); ap.add_argument('--under'); ap.add_argument('--missing',action='store_true'); ap.add_argument('--json',action='store_true'); ap.add_argument('--ports',action='store_true',help='leaves with a code edge must carry the port of the interface that joins their parts'); ap.add_argument('--apply',action='store_true',help='with --ports: write the missing ports and binds into the files of structure/')
a=ap.parse_args()
m=Model(a.project)
parts,edges=load(a.project+'/physical/model.sysml')
pd={e.key:e for e in m.els if e.kind=='part def'}
def owns(e):
    gl=[]
    for mem in m.members(e):
        if mem.kind=='metadata' and re.match(r'@\s*Owns\b',mem.text):
            g=re.search(r'glob\s*=\s*"([^"]*)"',mem.text); gl.append(g.group(1)) if g else None
    return gl
leaf_globs={k:owns(e) for k,e in pd.items() if owns(e)}
mod_owner={}
for path in set(parts.values()):
    for k,gl in leaf_globs.items():
        if any(spec_match(g,path) for g in gl): mod_owner[path]=k;break
parent={}  # def key -> set of parent def keys
def kids(e):
    out=[]
    for mem in m.members(e):
        if mem.kind=='part':
            t=m.type_of(mem)
            if t is not None and t.kind=='part def': out.append(t)
    return out
for k,e in pd.items():
    for c in kids(e): parent.setdefault(c.key,set()).add(k)
def chain(k):
    out=[k]
    while out[-1] in parent: out.append(sorted(parent[out[-1]])[0])
    return out
def nm(k): return pd[k].qn.split('::')[-1]
# existing interfaces: pairs of part defs
ifaces=[]
for e in m.els:
    if e.kind in('interface','connection','connect') and len(e.ends)>=2:
        o=m.owner_of(e)
        ends=[]
        for t in e.ends[:2]:
            segs=t.split('.')
            hit=None
            for n in range(len(segs),0,-1):
                r=m.resolve(e,'.'.join(segs[:n]))
                if r is not None and r.kind=='part':
                    ty=m.type_of(r); hit=ty.key if ty is not None and ty.kind=='part def' else None; break
            ends.append(hit)
        if ends[0] and ends[1] and ends[0]!=ends[1]:
            ty=m.type_of(e); proto=False
            d=ty
            if d is not None: proto=any(mm.kind=='metadata' and re.match(r'@\s*Protocol\b',mm.text) for mm in m.members(d))
            ifaces.append((ends[0],ends[1],e.qn,proto))
have=set(); 
for x,y,q,p in ifaces: have.add((x,y)); have.add((y,x))
need=collections.defaultdict(lambda: collections.Counter())  # (lca, c1,c2) -> counts
ex={}
for (ma,mb,kind),n in edges.items():
    la,lb=mod_owner.get(ma),mod_owner.get(mb)
    if not la or not lb or la==lb: continue
    ca,cb=chain(la),chain(lb)
    sa,sb=set(ca),set(cb)
    lca=next((x for x in ca if x in sb),None)
    if lca is None: continue
    if lca in (la,lb): continue
    c1=ca[ca.index(lca)-1]; c2=cb[cb.index(lca)-1]
    key=(lca,)+tuple(sorted((c1,c2)))
    need[key][kind]+=n
    ex.setdefault(key,(ma,mb))
def covered(key):
    lca,c1,c2=key
    def below(k): 
        c=chain(k); return set(c[:c.index(lca)])
    # any interface between a descendant-or-self of c1 and one of c2
    def sub(k): 
        s={k}; st=[k]
        while st:
            x=st.pop()
            for c in kids(pd[x]):
                if c.key not in s: s.add(c.key); st.append(c.key)
        return s
    s1,s2=sub(c1),sub(c2)
    return any((x in s1 and y in s2) or (x in s2 and y in s1) for x,y,q,p in ifaces)
if a.ports:
    import needsports
    needsports.run(m,pd,leaf_globs,mod_owner,edges,kids,a.apply,a.under)
    sys.exit(0)
rows=[]
for key,cnt in need.items():
    lca,c1,c2=key
    if a.under and pd[lca].qn!=a.under: continue
    rows.append(dict(under=pd[lca].qn,a=pd[c1].qn,b=pd[c2].qn,edges=sum(cnt.values()),covered=covered(key),example=[parts_ for parts_ in ex[key]]))
rows.sort(key=lambda r:(r['under'],r['a'],r['b']))
if a.json: print(json.dumps(rows,indent=1)); sys.exit(0)
cur=None;miss=0
for r in rows:
    if a.missing and r['covered']: continue
    if r['under']!=cur: cur=r['under']; print(f"\n{cur}")
    print(f"  {'ok     ' if r['covered'] else 'MISSING'} {r['a'].split('::')[-1]} -- {r['b'].split('::')[-1]}  ({r['edges']} code edges)")
    miss+= (not r['covered'])
tot=len(rows)
unr=[(pd[x].qn,pd[y].qn,q) for x,y,q,p in ifaces if not p and not any(((parent_ and True) for parent_ in []))]
print(f"\n{tot} interface pairs needed, {miss} missing")
# ports of a part def that has parts and that no bind inside it passes on
und=collections.defaultdict(list)
for k,e in pd.items():
    ms=m.members(e)
    if not any(x.kind=='part' for x in ms): continue
    bound={t.split('.')[0] for x in ms if x.kind=='bind' for t in x.ends}
    used={t.split('.')[0] for x in ms if x.kind in('interface','connection','connect') for t in x.ends}
    for x in ms:
        if x.kind=='port' and x.name not in bound and x.name not in used: und[e.qn].append(x.name)
if und and not a.missing is None:
    print(f"\nports not passed on to a part by a bind ({sum(len(v) for v in und.values())}):")
    for q,v in sorted(und.items()):
        if a.under and q!=a.under: continue
        print(f"  {q}: {', '.join(v)}")
