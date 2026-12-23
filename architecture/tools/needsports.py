"""needs.py --ports: leaves that import from each other must carry a port of the interface that joins their parts.
For each interface usage the leaves attached to each end are found by following the `bind` lines from the end port down to the leaves.
For each pair of leaves with a code edge (TypeScript edges that are only `import type` are left out: the physical model does not mark
them, the source is read for it; Rust edges are all counted) an interface must join the parts above them and both leaves must be
attached to its two ends. A pair that is not covered is listed; with --apply the port is added to the leaf and to the parts on the way,
with the bind in each of them, in the files of structure/ (read again right before it is written)."""
import re,os,collections
from urllib.parse import unquote

def run(m,pd,leaf_globs,mod_owner,edges,kids,apply,under=None):
    leaves=set(leaf_globs)
    nm=lambda k: pd[k].qn.split('::')[-1]
    ports_of={}; binds_of={}; usage_of={}
    for k,e in pd.items():
        ports_of[k]={}; binds_of[k]=[]; usage_of[k]={}
        for mem in m.members(e):
            if mem.kind=='port' and mem.name: ports_of[k][mem.name]=(mem.types[0] if mem.types else '')
            elif mem.kind=='bind' and len(mem.ends)==2:
                x,y=[t.replace("'",'') for t in mem.ends]
                if '.' in y and '.' not in x: binds_of[k].append((x,y.split('.')[0],y.split('.')[-1]))
                elif '.' in x and '.' not in y: binds_of[k].append((y,x.split('.')[0],x.split('.')[-1]))
            elif mem.kind=='part' and mem.name:
                t=m.type_of(mem)
                if t is not None and t.kind=='part def': usage_of[k][mem.name]=t.key
    sub_memo={}
    def sub(k):
        if k in sub_memo: return sub_memo[k]
        sub_memo[k]=set(); s={k} if k in leaves else set()
        for c in usage_of[k].values(): s|=sub(c)
        sub_memo[k]=s; return s
    def attached(k,q,seen=()):
        if (k,q) in seen: return set()
        if k in leaves: return {k} if q in ports_of[k] else set()
        out=set()
        for (x,u,p) in binds_of[k]:
            if x==q and u in usage_of[k]: out|=attached(usage_of[k][u],p,seen+((k,q),))
        return out
    ifaces=[]
    for e in m.els:
        if e.kind in('interface','connection','connect') and len(e.ends)>=2 and e.name:
            ends=[]
            for t in e.ends[:2]:
                segs=t.split('.'); hit=None
                for n in range(len(segs),0,-1):
                    r=m.resolve(e,'.'.join(segs[:n]))
                    if r is not None and r.kind=='part':
                        ty=m.type_of(r)
                        if ty is not None and ty.kind=='part def' and n==len(segs)-1: hit=(ty.key,segs[-1])
                        break
                ends.append(hit)
            if ends[0] and ends[1] and ends[0][0]!=ends[1][0]:
                ty=m.type_of(e)
                ifaces.append(dict(name=e.name,d=ty.name if ty is not None else '?',A=ends[0],B=ends[1],attA=attached(*ends[0]),attB=attached(*ends[1])))
    # leaf pairs with a real code edge
    from archlib import W
    srcroot=W
    typeonly_cache={}
    def typeonly(ma,mb):
        k=(ma,mb)
        if k in typeonly_cache: return typeonly_cache[k]
        res=False
        if ma.endswith('.ts'):
            try: t=open(os.path.join(srcroot,ma),errors='ignore').read()
            except OSError: t=''
            stmts=[]
            base=re.sub(r'\.ts$','',mb)
            for mm in re.finditer(r'(?:import|export)\s+(type\s+)?(\{[^}]*\}|\*\s+as\s+\w+|\w+)\s+from\s+"([^"]+)"',t):
                spec=mm.group(3)
                if not spec.startswith('.'): continue
                tgt=re.sub(r'\.js$','',os.path.normpath(os.path.join(os.path.dirname(ma),spec)))
                if tgt==base or tgt+'/index'==base:
                    if mm.group(1): stmts.append(True)
                    else:
                        body=mm.group(2)
                        names=[x.strip() for x in body.strip('{} ').split(',') if x.strip()] if body.startswith('{') else ['value']
                        stmts.append(all(x.startswith('type ') for x in names))
            res=bool(stmts) and all(stmts)
        typeonly_cache[k]=res; return res
    pairs=collections.defaultdict(lambda: dict(real=0,types=0,ex=None))
    for (ma,mb,kind),n in edges.items():
        la,lb=mod_owner.get(ma),mod_owner.get(mb)
        if not la or not lb or la==lb: continue
        key=tuple(sorted((la,lb))); p=pairs[key]
        if kind=='import' and typeonly(ma,mb): p['types']+=n
        else: p['real']+=n; p['ex']=p['ex'] or (ma,mb)
    nopair=0; covered=0; types_only=0; todo=[]
    for (la,lb),p in sorted(pairs.items()):
        if p['real']==0: types_only+=1; continue
        cands=[]
        for i in ifaces:
            ina=la in sub(i['A'][0]) and lb in sub(i['B'][0]); inb=lb in sub(i['A'][0]) and la in sub(i['B'][0])
            if not (ina or inb): continue
            if ina: ok=(la in i['attA'] and lb in i['attB'])
            else: ok=(lb in i['attA'] and la in i['attB'])
            cands.append((i,ina,ok))
        if not cands: nopair+=1; continue
        if any(ok for _,_,ok in cands): covered+=1; continue
        def score(c):
            i,ina,_=c
            sa=(la in i['attA'] if ina else lb in i['attA']); sb=(lb in i['attB'] if ina else la in i['attB'])
            return (int(sa)+int(sb), len(i['attA'])*len(i['attB']))
        i,ina,_=max(cands,key=score)
        todo.append((la,lb,i,ina,p))
    if under: todo=[t for t in todo if pd[t[0]].qn.startswith(under) or pd[t[1]].qn.startswith(under)]
    print(f"{len(pairs)} leaf pairs with a code edge: {covered} have the ports, {types_only} are only types (left out), {nopair} have no interface yet (see --missing), {len(todo)} lack a port")
    # what to add
    add_ports=collections.OrderedDict()   # (def key, port) -> type
    add_binds=collections.OrderedDict()   # (def key, port, usage)
    def path_to(top,leaf,seen=()):
        if top==leaf: return []
        for u,c in usage_of[top].items():
            if c in seen: continue
            if leaf in sub(c):
                r=path_to(c,leaf,seen+(top,))
                if r is not None: return [(top,u,c)]+r
        return None
    for la,lb,i,ina,p in todo:
        ends=[(i['A'],i['attA'],la if ina else lb),(i['B'],i['attB'],lb if ina else la)]
        missing=[]
        for (t,q),att,leaf in ends:
            if leaf in att: continue
            ty=ports_of[t].get(q)
            pth=path_to(t,leaf)
            if ty is None or pth is None: print(f"  cannot place a port for {nm(leaf)} at {nm(t)}.{q}"); continue
            missing.append(nm(leaf))
            add_ports.setdefault((t,q),ty)
            for (par,u,c) in pth:
                add_binds[(par,q,u)]=True; add_ports.setdefault((c,q),ty)
        other=lambda: None
        print(f"  {i['d']} ({i['name']}): {', '.join(missing) or '-'} lack the port; edge {nm(la)} -- {nm(lb)} ({p['real']} edges, e.g. {p['ex'][0]} -> {p['ex'][1]})")
    # drop what exists
    add_ports={k:v for k,v in add_ports.items() if k[1] not in ports_of[k[0]]}
    add_binds={k:v for k,v in add_binds.items() if (k[1],k[2],k[1]) not in binds_of[k[0]]}
    print(f"to add: {len(add_ports)} ports, {len(add_binds)} binds")
    if not apply: return
    byfile=collections.defaultdict(lambda: collections.defaultdict(lambda: dict(ports=[],binds=[])))
    for (k,q),ty in add_ports.items(): byfile[unquote(pd[k].uri.replace('file://',''))][nm(k)]['ports'].append((q,ty))
    for (k,q,u) in add_binds: byfile[unquote(pd[k].uri.replace('file://',''))][nm(k)]['binds'].append((q,u))
    for f,defs in byfile.items():
        patch(f,defs)
    print('written:',len(byfile),'files')

def block_range(text,name):
    mm=re.search(r'^[ \t]*(?:#\w+\s+)*part def '+re.escape(name)+r'\b[^{;]*\{',text,re.M)
    if not mm: return None
    i=mm.end(); depth=1; n=len(text)
    while i<n and depth:
        c=text[i]
        if text.startswith('/*',i): i=text.index('*/',i)+2; continue
        if text.startswith('//',i): i=text.index('\n',i); continue
        if c=='"':
            i=text.index('"',i+1)+1; continue
        if c=='{': depth+=1
        elif c=='}': depth-=1
        i+=1
    return mm.start(),mm.end(),i   # i is just after the closing brace

def patch(path,defs):
    text=open(path).read()          # read again right before the write
    for name,ed in defs.items():
        r=block_range(text,name)
        if r is None: print('  not found',name,'in',path); continue
        s,b,e=r
        body=text[b:e-1]
        lines=body.split('\n')
        # top level statements: lines at the indentation of the first statement line
        def last_idx(prefix):
            idx=None
            for n,l in enumerate(lines):
                if re.match(r'^\s*'+prefix+r'\b',l): idx=n
            return idx
        def insert_after(idx,newl):
            nonlocal lines
            ind=re.match(r'\s*',lines[idx]).group(0) if idx is not None and idx>0 else '        '
            lines[idx+1:idx+1]=[ind+x for x in newl]
        have_ports={re.match(r'^\s*port\s+(\w+)',l).group(1) for l in lines if re.match(r'^\s*port\s+\w+',l)}
        newp=[f'port {q} : {ty};' for q,ty in ed['ports'] if q not in have_ports]
        if newp:
            idx=last_idx('port')
            if idx is None: idx=last_idx('part')
            if idx is None: idx=max(n for n,l in enumerate(lines) if l.strip()) 
            insert_after(idx,newp)
        qu=lambda u: f"'{u}'" if re.search(rf"part\s+'{u}'\s*:",body) else u
        newb=[f'bind {q} = {qu(u)}.{q};' for q,u in ed['binds'] if not any(re.match(rf"^\s*bind\s+{q}\s*=\s*'?{u}'?\.{q}\s*;",l) for l in lines)]
        if newb:
            idx=last_idx('bind')
            if idx is None: idx=last_idx('port')
            if idx is None: idx=last_idx('part')
            insert_after(idx,newb)
        text=text[:b]+'\n'.join(lines)+text[e-1:]
    open(path,'w').write(text)
