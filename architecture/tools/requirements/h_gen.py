"""h: generate architecture/logical/requirements/<cap>.sysml from the specs (h_spec.py) and the judgement tables map/<cap>.txt.
Map lines (fields separated by ' | '):
  S ID | status | extra      status implemented | implemented with deviation | proposed | out of scope; extra = reason or change
  L ID | Leaf | path | symbol | note   one satisfy link; symbol must occur in the file (verified); Leaf may be SUB:Name (subsystem; then a C line is needed)
  C ID | comment             a // comment above the satisfy lines of ID
For architecture-constraints the ID is ARC:<Key> (Key = PascalCase of the title), never a position.
The leaf of a link is the leaf that owns the path today (so moves of code are followed); the generator stops if a name is not unique.
Writes the requirement files and evidence.tsv (next to this script) (requirement, leaf, path, symbol, line, note)."""
import re,os,sys,glob,json
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE); sys.path.insert(0,os.path.dirname(HERE))
from h_spec import *
A=W+'/architecture'; MAP=HERE+'/map'
EVID=HERE+'/evidence.tsv'
PROBLEMS=[]
def pascal(t):
    words=re.findall(r'[A-Za-z0-9]+',t)
    n=''.join(w[0].upper()+w[1:] for w in words)
    if not n: n='Unnamed'
    if n[0].isdigit(): n='N'+n
    return n
RESERVED={'flow','interface','state','entry','render','end','exit','do','part','port','item','action','event','first','then','accept','send','message','verify','return','include','import','alias','allocate','assert','assign','assume','bind','calc','case','comment','connect','constraint','decide','default','dependency','derived','doc','else','expose','false','filter','for','fork','frame','from','hastype','if','in','inout','join','language','loop','merge','metadata','multiplicity','out','package','perform','private','protected','public','readonly','ref','rep','require','requirement','satisfy','selector','snapshot','specializes','subject','succession','then','timeslice','to','transition','true','until','use','variant','variation','view','viewpoint','when','while','xor','not','or','and','all','abstract','attribute','concern','connection','enum','individual','occurrence','objective','stakeholder','actor','analysis','binding','body','class','classifier','conjugate','conjugates','conjugation','datatype','disjoining','disjoint','differences','expr','feature','featured','featuring','function','inv','inverse','inverting','istype','member','namespace','new','nonunique','of','ordered','redefines','redefinition','references','step','struct','subclassifier','subset','subsets','subtype','super','type','typed','typing','unions','usage','var','abstract','by','chains','crosses','intersects','istype','portion','standard','terminate','effect','then','def','exhibit','expression','flows','library','bind','variant','event','individual','locale','metaclass','metadata','multiplicity','predicate','result','succession','typed','view','verification','verify','use'}
WORDED={'DED-43','RQE-13','RQE-13.1'}
NOTE_ESC="A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them."
NOTE_WORDS="A comment cannot hold a star followed by a slash; in this text 'star-slash' names that pair and 'star-backslash-slash' names the pair with a backslash between."
def doc_text(rid,t):
    if rid in WORDED:
        return t.replace('`*\\/`','`star-backslash-slash`').replace('`*/`','`star-slash`')
    return t.replace('*/','*\\/')
def qstr(s): return s.replace('\\','\\\\').replace('"','\\"')
def leaf_index():
    idx={}
    for f in glob.glob(A+'/logical/structure/*.sysml'):
        t=open(f).read(); pkg=re.search(r'package (\w+)',t).group(1)
        for m in re.finditer(r'^\s*(?:#\w+\s+)*part def (\w+)',t,re.M): idx.setdefault(m.group(1),[]).append(pkg+'::'+m.group(1))
    return idx
def fresh_filemap():
    from archlib import universe,glob_match
    uni=universe(A); fm={}
    for f in glob.glob(A+'/logical/structure/*.sysml'):
        t=open(f).read(); pkg=re.search(r'package (\w+)',t).group(1)
        for m in re.finditer(r'#Leaf part def (\w+) \{(.*?)\n    \}\n',t,re.S):
            gl=re.findall(r'glob = "([^"]+)"',m.group(2).split('perform')[0])
            for u in uni:
                if any(glob_match(g,u) for g in gl): fm[u]=pkg+'::'+m.group(1)
    pass
    return fm
FM=fresh_filemap()
def find_symbol(path,sym):
    p=os.path.join(W,path)
    if not os.path.isfile(p): return None
    lines=open(p,errors='ignore').read().split('\n')
    ident=re.fullmatch(r'\w+',sym) is not None
    rx=re.compile(r'\b'+re.escape(sym)+r'\b') if ident else None
    first=None; imp=None
    for i,l in enumerate(lines,1):
        hit=rx.search(l) if ident else (sym in l)
        if hit:
            if re.match(r'\s*(import|use|export \{)\b',l) or re.match(r'\s*(import|use)\s',l):
                if imp is None: imp=i
                continue
            if first is None: first=i
            if ident and re.search(r'(fn|function|class|interface|type|const|let|enum|struct|trait)\s+'+re.escape(sym)+r'\b',l): return i
    return first or imp
def read_map(cap,keys,titles=None):
    st={};links={};comm={}
    p=f'{MAP}/{cap}.txt'
    def rid(x):
        if x.startswith('REQ:'):
            t=x[4:].strip()
            if titles is None or t not in titles: print(f'PENDING: requirement "{t}" is not in the spec of {cap} yet; its lines are skipped'); return None
            return titles[t]
        if x.startswith('ARC:'):
            if x[4:] not in keys: raise SystemExit('unknown constraint key '+x)
            return keys[x[4:]]
        return x
    if os.path.exists(p):
        for ln in open(p).read().split('\n'):
            if not ln.strip() or ln.startswith('#'): continue
            title=None
            if ' @@ ' in ln: ln,title=ln.rsplit(' @@ ',1); title=title.strip()
            a,*rest=[x.strip() for x in ln.split(' | ')]
            k0,i0=a.split(None,1); raw=i0; i0=rid(i0)
            if i0 is None: continue
            if title is None and not raw.startswith(('REQ:','ARC:')): raise SystemExit(f'{cap}.txt: line without the title of its requirement (@@ title): {ln[:70]}')
            if title is not None and ID_TITLE.get(i0)!=title: raise SystemExit(f'{cap}.txt: {i0} is "{ID_TITLE.get(i0)}" in ids.tsv, but the line says "{title}": {ln[:70]}')
            if k0=='S': st[i0]=(rest[0],rest[1] if len(rest)>1 else '')
            elif k0=='L':
                rest=(rest+['',''])[:4]
                links.setdefault(i0,[]).append(tuple(rest))
            elif k0=='C': comm[i0]=rest[0]
            else: raise SystemExit('bad map line '+ln)
    return st,links,comm


IDS=HERE+'/ids.tsv'
def natkey(rid):
    m=re.match(r'([A-Z]+)-(\d+)(?:\.(\d+))?$',rid)
    return (m.group(1),int(m.group(2)),int(m.group(3) or 0))
def load_ids():
    """ids.tsv: ID, capability, title (scenarios: '<requirement title> :: <scenario title>'), state ('' or 'retired')."""
    rows=[]
    for l in open(IDS).read().split('\n'):
        if not l.strip() or l.startswith('#'): continue
        f=(l.split('\t')+['',''])[:4]; rows.append(f)
    return rows
def save_ids(rows):
    head=[l for l in open(IDS).read().split('\n') if l.startswith('#')]
    rows=sorted(rows,key=lambda r:(r[1],natkey(r[0])))
    open(IDS,'w').write('\n'.join(head)+'\n'+''.join('\t'.join(r)+'\n' for r in rows))
ID_TITLE={}
def assign_ids(cap,v,pre,rows):
    """The number of every requirement and scenario of `cap` comes from ids.tsv; a new title gets the next free number; a title of the table that is gone from the spec is an error."""
    import difflib
    mine=[r for r in rows if r[1]==cap]
    byt={r[2]:r[0] for r in mine if '.' not in r[0]}
    retired={r[0] for r in mine if r[3]=='retired'}
    top=max([natkey(r[0])[1] for r in mine if '.' not in r[0]]+[0])
    spec_titles=[t for t,_,_,_ in v['reqs']]
    if len(set(spec_titles))!=len(spec_titles): raise SystemExit(f'{cap}: two requirements have the same title: {[t for t in spec_titles if spec_titles.count(t)>1]}')
    new=[t for t in spec_titles if t not in byt]
    gone=[(r[0],r[2]) for r in mine if '.' not in r[0] and r[2] not in spec_titles and r[3]!='retired']
    if gone:
        for rid,t in gone:
            hint=difflib.get_close_matches(t,new,n=1,cutoff=0.4)
            print(f'ERROR {rid} "{t}" is no longer in the spec of {cap}'+(f'; most similar new title: "{hint[0]}"' if hint else ''))
        raise SystemExit('change the title in ids.tsv by hand (renamed) or mark the row retired in its last column')
    rid_of={}
    for t in spec_titles:
        if t in byt: rid_of[t]=byt[t]
        else:
            top+=1; rid=f'{pre}-{top:02d}'; rows.append([rid,cap,t,'']); byt[t]=rid; rid_of[t]=rid; print(f'NEW {rid} "{t}" (next free number)')
    sc_of={}
    for t,_,scens,_ in v['reqs']:
        rid=rid_of[t]
        bys={r[2].split(' :: ',1)[1]:r[0] for r in rows if r[1]==cap and r[0].startswith(rid+'.')}
        topk=max([int(r[0].split('.')[1]) for r in rows if r[1]==cap and r[0].startswith(rid+'.')]+[0])
        stitles=[x for x,_ in scens]
        if len(set(stitles))!=len(stitles): raise SystemExit(f'{rid}: two scenarios have the same title')
        gone_s=[(r[0],r[2]) for r in rows if r[1]==cap and r[0].startswith(rid+'.') and r[2].split(' :: ',1)[1] not in stitles and r[3]!='retired']
        if gone_s:
            for sid,x in gone_s: print(f'ERROR {sid} "{x}" is no longer in the spec'+(f'; most similar: "{(difflib.get_close_matches(x.split(" :: ",1)[1],[y for y in stitles if y not in bys],n=1,cutoff=0.4) or ["-"])[0]}"'))
            raise SystemExit('change the scenario title in ids.tsv by hand or mark the row retired')
        for x in stitles:
            if x in bys: sc_of[(rid,x)]=bys[x]
            else:
                topk+=1; sid=f'{rid}.{topk}'; rows.append([sid,cap,f'{t} :: {x}','']); bys[x]=sid; sc_of[(rid,x)]=sid; print(f'NEW {sid} "{t} :: {x}"')
    for r in rows:
        if r[1]==cap and r[3]!='retired': ID_TITLE[r[0]]=r[2]
    return rid_of,sc_of

def subsystem_names():
    t=open(A+'/logical/structure/system.sysml').read()
    m=re.search(r'part def SysMLEditor \{(.*?)\n    \}',t,re.S)
    return re.findall(r'part \w+ : (\w+)\s*[;{]',m.group(1)) if m else []
def subsystem_of(target,idx):
    pkg,name=target.split('::')
    subs=subsystem_names()
    if name in subs: return target
    stem=pkg[:-len('Structure')] if pkg.endswith('Structure') else pkg
    cands=[x for x in subs if stem.startswith(x)]
    if not cands: return None
    best=max(cands,key=len)
    q=idx.get(best,[])
    if len(q)!=1: raise SystemExit(f'subsystem {best} is not unique: {q}')
    return q[0]
def derived_lines(capname,req_targets,m,idx):
    """The capability is satisfied by the subsystems whose leaves satisfy at least 3 of its requirements or a fifth of them (at least one, and the largest when none reaches that)."""
    if m==0: return []
    count={}
    for rid,ts in req_targets.items():
        for sub in {subsystem_of(t,idx) for t in ts}-{None}: count[sub]=count.get(sub,0)+1
    if not count: return []
    chosen=[s for s,n in count.items() if n>=3 or n*5>=m]
    if not chosen:
        top=max(count.values()); chosen=[s for s,n in count.items() if n==top]
    out=[]
    for sub in sorted(chosen,key=lambda x:(-count[x],x)):
        out.append(f'    // derived from {count[sub]} of {m} requirements (leaves of {sub.split("::")[1]} satisfy them); not a judgement of its own')
        out.append(f'    satisfy {capname} by {sub};')
    return out
def gen(cap,v,idx,evid):
    pre=PREFIX[cap]; cn=''.join(w.capitalize() for w in cap.split('-')); pkg='Req'+cn
    rid_of,sc_of=assign_ids(cap,v,pre,IDROWS)
    keys={pascal(t):rid_of[t] for t,_,_,_ in v['reqs']}
    titles=dict(rid_of)
    st,links,comm=read_map(cap,keys,titles)
    L=[]
    def name(t,seen):
        n=pascal(t)
        if n.lower() in RESERVED: n+='Item'
        b=n;i=2
        while n in seen: n=b+str(i);i+=1
        seen.add(n); return n
    capname=cn+'Capability'
    L.append(f'package {pkg} {{')
    L.append('    private import Arch::*;')
    L.append(f'    requirement <\'{pre}\'> {capname} {{')
    L.append(f'        doc /* {doc_text(pre,v["purpose"])} */')
    pspec=v.get('purpose_spec',v['spec']); ptitle=v.get('purpose_title','Architecture constraints' if v['spec']=='CLAUDE.md' else 'Purpose')
    L.append(f'        @SpecRef {{ spec = "{pspec}"; title = "{ptitle}"; }}')
    stat=[st.get(rid_of[t],('implemented',''))[0] for t,_,_,_ in v['reqs']]
    if stat and all(x=='out of scope' for x in stat):
        L.append(f'        @Status {{ value = "out of scope"; reason = "{qstr(st[rid_of[v["reqs"][0][0]]][1])}"; }}')
    elif stat and all(x=='proposed' for x in stat):   # also after the change is archived: nothing of it is built
        L.append(f'        @Status {{ value = "proposed"; change = "{qstr(st[rid_of[v["reqs"][0][0]]][1])}"; }}')
    elif v.get('delta'):
        ch=[c for _,_,_,c in v['reqs'] if c][0]
        L.append(f'        @Status {{ value = "implemented"; change = "{ch}"; }}')
    else:
        L.append('        @Status { value = "implemented"; }')
    seen=set(); sat=[]; ids=[]; req_targets={}; countable=0
    for n,(title,stmt,scens,change) in enumerate(v['reqs'],1):
        rid=rid_of[title]; ids.append(rid)
        rname=name(title,seen)
        sp=f'openspec/changes/{change}/specs/{cap}/spec.md' if change and not v.get('delta') else v['spec']
        status,extra=st.get(rid,('implemented',''))
        if status not in ('implemented','implemented with deviation','proposed','out of scope'): raise SystemExit(f'{rid}: unknown status {status!r}')
        L.append(f'        requirement <\'{rid}\'> {rname} {{')
        if rid in WORDED: L.append(f'            // {NOTE_WORDS}')
        elif '*/' in stmt: L.append(f'            // {NOTE_ESC}')
        L.append(f'            doc /* {doc_text(rid,stmt)} */')
        L.append(f'            @SpecRef {{ spec = "{sp}"; title = "{qstr(title)}"; }}')
        s=f'value = "{status}";'
        if status=='proposed': s+=f' change = "{qstr(extra)}";'
        elif status in('out of scope','implemented with deviation'):
            s+=f' reason = "{qstr(extra)}";'
            if change: s+=f' change = "{qstr(change)}";'
        elif change: s+=f' change = "{qstr(change)}";'
        L.append(f'            @Status {{ {s} }}')
        sseen=set()
        for k,(stitle,stext) in enumerate(scens,1):
            sn=name(stitle,sseen); sid=sc_of[(rid,stitle)]
            L.append(f'            requirement <\'{sid}\'> {sn} {{')
            if sid in WORDED: L.append(f'                // {NOTE_WORDS}')
            elif '*/' in stext: L.append(f'                // {NOTE_ESC}')
            L.append(f'                doc /* {doc_text(sid,stext)} */')
            L.append(f'                @SpecRef {{ spec = "{sp}"; title = "{qstr(title)}: {qstr(stitle)}"; }}')
            L.append('            }')
        L.append('        }')
        if rid in links:
            if status in('proposed','out of scope'): raise SystemExit(f'{rid}: links on a {status} requirement')
            if rid in comm: sat.append(f'    // {comm[rid]}')
            for leaf,path,sym,note in links[rid]:
                is_sub=leaf.startswith('SUB:')
                if is_sub: leaf=leaf[4:]
                if not os.path.exists(W+'/'+path): PROBLEMS.append(f'{rid}: path missing {path}'); continue
                if is_sub:
                    cands=idx.get(leaf,[])
                    if len(cands)!=1: raise SystemExit(f'{rid}: subsystem name {leaf} is not unique or unknown: {cands}')
                    target=cands[0]
                elif path in FM:
                    target=FM[path]
                    if target.split('::')[1]!=leaf: print(f'NOTE {rid}: {path} is owned by {target}, not {leaf}; using the owner')
                else:
                    cands=idx.get(leaf,[])
                    if len(cands)==0: print(f'PENDING {rid}: leaf {leaf} for {path} does not exist yet; link skipped'); continue
                    if len(cands)>1: raise SystemExit(f'{rid}: leaf name {leaf} is not unique: {cands}')
                    target=cands[0]
                ln=find_symbol(path,sym)
                if ln is None: PROBLEMS.append(f'{rid}: symbol {sym!r} not in {path}'); ln=0
                req_targets.setdefault(rid,set()).add(target)
                line=f'    satisfy {capname}::{rname} by {target};'
                if line not in sat: sat.append(line)
                evid.append((rid,target,path,sym,str(ln),note))
        elif status in('implemented','implemented with deviation'): sat.append(f'    // NO LINK YET: {rid}')
        if status in('implemented','implemented with deviation'): countable+=1
    L.append('    }')
    L.extend(sat)
    L.extend(derived_lines(capname,req_targets,countable,idx))
    L.append('}')
    for k in list(st)+list(links)+list(comm):
        if k not in ids: raise SystemExit(f'map {cap}: id {k} not in the spec')
    return pkg,'\n'.join(L)+'\n'
def main():
    global IDROWS
    IDROWS=load_ids()
    caps=load_all(); idx=leaf_index(); evid=[]
    PREFIX['architecture-constraints']='ARC'
    rows=[l.split(' | ',1) for l in open(HERE+'/arc.txt').read().split('\n') if l.strip()]
    caps['architecture-constraints']=dict(purpose='The constraints that CLAUDE.md puts on the architecture and the way of working of the SysML Editor.',reqs=[(t,x.strip(),[],None) for t,x in rows],spec='CLAUDE.md')
    only=sys.argv[1:]
    for c in only:
        if c not in caps: raise SystemExit(f'{c}: nothing to generate (it lives in the model, or it is no capability)')
    os.makedirs(A+'/logical/requirements',exist_ok=True)
    for cap,v in caps.items():
        if only and cap not in only: continue
        pkg,t=gen(cap,v,idx,evid)
        open(f'{A}/logical/requirements/{cap}.sysml','w').write(t)
    if not only:
        evid.sort(key=lambda e:(natkey(e[0]) if re.match(r'[A-Z]+-\d+',e[0]) else ('ZZZ',0,0),e[1],e[2],e[3]))
        save_ids(IDROWS)
        open(EVID,'w').write('requirement\tleaf\tpath\tsymbol\tline\tnote\n'+''.join('\t'.join(e)+'\n' for e in evid))
    for p in PROBLEMS: print('PROBLEM',p)
    print('written',len(caps) if not only else only,'links',len(evid),'problems',len(PROBLEMS))
main()
