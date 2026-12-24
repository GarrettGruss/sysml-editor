"""Shared by the surface generators (gen_surface_*.py) and verify_surfaces.py of the architecture project.

Run every script from the repository root: `python3 architecture/tools/gen_surface_cli.py`. Options common to all of them:
  --project DIR   the architecture project (default: the folder above this one); the repository is the folder above it (--repo to change it)
  --stdout        print the SysML text instead of writing logical/surfaces/<name>.sysml
  --out FILE      write to FILE instead
The `sysml` program is taken from the PATH (or from the environment variable SYSML)."""
import os,re,sys,json,subprocess,glob
HERE=os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0,HERE)
from archlib import Model, glob_match
def _opt(name,default):
    return sys.argv[sys.argv.index(name)+1] if name in sys.argv else default
PROJECT=os.path.abspath(_opt('--project',os.path.dirname(HERE)))
W=os.path.abspath(_opt('--repo',os.path.dirname(PROJECT)))      # the repository root: schemas/, src/, crates/, package.json
SYSML=os.environ.get('SYSML','sysml')
OUT=_opt('--out',None)
if '-h' in sys.argv or '--help' in sys.argv:
    print((getattr(sys.modules.get('__main__'),'__doc__',None) or 'Surface tool.').strip().split('\n')[0]); print(__doc__.split('\n\n',1)[1]); sys.exit(0)
def sysml(*a,**k): return subprocess.run([SYSML,*a],capture_output=True,text=True,**k)
def out_path(name): return OUT or PROJECT+'/logical/surfaces/'+name+'.sysml'
def rd(p): return open(W+'/'+p).read()

def _top(m,e):
    while m.owner_of(e) is not None: e=m.owner_of(e)
    return e
def load_funcs():
    """qualified name -> (performer, doc, code globs) of every function (action def in a package named Fn*)."""
    m=Model(PROJECT); perf={}
    for e in m.els:
        if e.kind=='perform':
            t=m.type_of(e);o=m.owner_of(e)
            if t is not None and o is not None and o.kind=='part def': perf[t.key]=o
    out={}
    for e in m.els:
        if e.kind=='action def' and _top(m,e).name and _top(m,e).name.startswith('Fn'):
            t=e.text; mm=re.search(r'doc\s*/\*(.*?)\*/',t,re.S); p=perf.get(e.key)
            code=re.findall(r'@Code\s*\{\s*glob\s*=\s*"([^"]*)"',t)
            owns=re.findall(r'@Owns\s*\{\s*glob\s*=\s*"([^"]*)"',p.text) if p is not None else []
            out[e.qn]=(p.name if p is not None else '-',(mm.group(1).strip() if mm else '').replace('\n',' ').replace('\t',' '),'|'.join(code or owns))
    return out

FUNCS=load_funcs()
BYSIMPLE={}
for q in FUNCS: BYSIMPLE.setdefault(q.split('::')[-1],[]).append(q)
PREFER=[]
MISSING=[]  # (entry, wanted)
def fn(name):
    """Qualified name of a function from its simple name (or a partly qualified one)."""
    if name in FUNCS: return name
    c=[q for q in FUNCS if q==name or q.endswith('::'+name)]
    if len(c)==1: return c[0]
    if len(c)>1:
        c2=[q for q in c if any(q.startswith(p+'::') for p in PREFER)]
        if len(c2)==1: return c2[0]
        raise SystemExit(f'ambiguous function {name}: {c}')
    return None
def esc(s): return s.replace('\\','\\\\').replace('"','\\"')
def qname(n): return "'"+n.replace("\\","\\\\").replace("'","\\'")+"'"
def docs(s): return s.replace('*/','* /')
class Entry:
    def __init__(s,name,rtype,doc,attrs,traces):
        s.name=name; s.rtype=rtype; s.doc=doc; s.attrs=attrs; s.traces=traces
class Container:
    def __init__(s,name,doc,surface,entries): s.name=name; s.doc=doc; s.surface=surface; s.entries=entries
def emit(pkg,pkgdoc,records,containers,imports=()):
    """records: [(name,doc,[attr names])]; containers: [Container]; returns (text, missing list)."""
    out=[f'package {pkg} {{','    private import Arch::*;','    private import ScalarValues::*;']
    for i in imports: out.append(f'    private import {i};')
    out.append(f'    doc /* {docs(pkgdoc)} */')
    for n,d,attrs in records:
        out.append(f'    item def {n} {{'); out.append(f'        doc /* {docs(d)} */')
        for a in attrs: out.append(f'        attribute {a} : String;')
        out.append('    }')
    missing=[]
    for c in containers:
        assert len(c.entries)<=20,(c.name,len(c.entries))
        names=[e.name for e in c.entries]; assert len(set(names))==len(names),('duplicate',c.name)
        out.append(f'    item def {c.name} {{'); out.append(f'        doc /* {docs(c.doc)} */')
        out.append(f'        @Inventory {{ surface = "{c.surface}"; }}')
        for e in c.entries:
            a=''.join(f' :>> {k} = "{esc(str(v))}";' for k,v in e.attrs.items() if v!='')
            out.append(f'        item {qname(e.name)} : {e.rtype} {{ doc /* {docs(e.doc)} */{a} }}')
        for e in c.entries:
            ok=0
            for t in e.traces:
                q=fn(t)
                if q is None: missing.append((c.name,e.name,t)); continue
                out.append(f'        dependency from {qname(e.name)} to {q};'); ok+=1
            if not ok and e.traces: pass
        out.append('    }')
    out.append('}')
    return '\n'.join(out)+'\n',missing
def chunk(items,size=20):
    return [items[i:i+size] for i in range(0,len(items),size)]
def write(path,text):
    open(path,'w').write(text)
    if path.startswith(PROJECT): sysml('fmt',path,'--project',PROJECT)
def covers(q,path):
    """Does the code of function q (its @Code, else the @Owns of its performer) contain the file?"""
    g=FUNCS[q][2]
    return any(glob_match(x,path) for x in g.split('|') if x)
def pick(entry_name,names,files,problems):
    """Resolve function names to qualified names and check that one of them covers one of the files the entry is answered in."""
    qs=[]
    for n in names:
        q=fn(n)
        if q is None: problems.append(('NOFUNCTION',entry_name,n,files)); continue
        qs.append(q)
    if qs and files and not any(covers(q,f) for q in qs for f in files):
        problems.append(('NOCODE',entry_name,[q.split('::')[-1] for q in qs],files))
    return qs

def first(*names):
    """The first of several alternative function names that exists in the model."""
    for n in names:
        if fn(n) is not None: return n
    return names[0]

# ---- TypeScript unions
def strip_comments(s):
    s=re.sub(r'/\*.*?\*/','',s,flags=re.S)
    s=re.sub(r'(?m)^\s*//.*$','',s)
    s=re.sub(r'(?<![:"\'])//[^\n]*','',s)
    return s
def union(src,name,disc):
    s=strip_comments(src)
    m=re.search(r'export type %s\s*=\s*'%re.escape(name),s)
    if not m: raise SystemExit('no union '+name)
    i=m.end(); depth=0; j=i
    s2=s.replace('=>','->')
    while j<len(s2):
        c=s2[j]
        if c in '{([<': depth+=1
        elif c in '})]>': depth-=1
        elif c==';' and depth==0: break
        j+=1
    body=s2[i:j]
    items=[];cur='';depth=0
    for c in body:
        if c in '{([<': depth+=1
        elif c in '})]>': depth-=1
        if c=='|' and depth==0: items.append(cur);cur=''
        else: cur+=c
    items.append(cur)
    out=[]
    for it in items:
        it=' '.join(it.split())
        if not it: continue
        d=re.search(r'\b%s:\s*"([^"]+)"'%disc,it)
        if not d: continue
        # fields: top-level of the first brace group
        k=it.index('{'); depth=0; fields=[];cur='';
        inner=''
        for c in it[k:]:
            if c=='{':
                depth+=1
                if depth==1: continue
            if c=='}':
                depth-=1
                if depth==0: break
            inner+=c
        depth=0; parts=[];cur=''
        for c in inner:
            if c in '{([<': depth+=1
            elif c in '})]>': depth-=1
            if c in ';,' and depth==0: parts.append(cur);cur=''
            else: cur+=c
        parts.append(cur)
        fl=[]
        for p in parts:
            p=p.strip()
            fm=re.match(r'(\w+)(\?)?\s*:',p)
            if fm and fm.group(1)!=disc: fl.append(fm.group(1)+('?' if fm.group(2) else ''))
        extra=re.findall(r'&\s*(?:Partial<)?(\w+)',it)
        out.append((d.group(1),fl,extra))
    return out

# ---- sysml -h
COMMON={'--format','--project','--no-project','--library-path','--quiet','--help'}
def run(path):
    r=subprocess.run([SYSML]+path.split()+['-h'],capture_output=True,text=True)
    return r.stdout
def parse(path,txt):
    lines=txt.split('\n'); summary=lines[0].strip()
    usage=next((l[len('Usage: '):] for l in lines if l.startswith('Usage:')),'')
    sec=None; subs=[]; args=[]; flags=[]; ex=[]
    for l in lines[1:]:
        if re.match(r'^[A-Z][A-Za-z ]*:$',l.strip()) and not l.startswith(' '):
            sec=l.strip()[:-1]; continue
        if not l.strip(): continue
        if sec=='Commands':
            m=re.match(r'^  (\S+)\s+(.*)$',l)
            if m and m.group(1)!='help': subs.append((m.group(1),m.group(2)))
        elif sec=='Arguments':
            m=re.match(r'^  (<\S+>|\[\S+\](?:\.\.\.)?(?: \[\S+\]\.\.\.)?)\s*(.*)$',l)
            if m: args.append((m.group(1),m.group(2).strip()))
        elif sec=='Options':
            m=re.match(r"^\s{2}(?:(-\w),\s)?\s*(--[\w-]+|-\w)(?: (<[^>]+>))?(?:\s+(.*))?$",l)
            if m:
                short,long_,val,desc=m.groups()
                if long_ in COMMON or long_ in('-q','-h','-V'): continue
                flags.append({"flag":long_,"short":short,"value":val,"desc":(desc or "").strip()})
        elif sec=='Examples':
            ex.append(l.strip())
    return dict(path=path,summary=summary,usage=usage,subs=subs,args=args,flags=flags,examples=ex)

def cli_tree():
    """Every command of `sysml -h`, recursively: [{path, summary, usage, subs, args, flags, examples}]."""
    out=[]
    def walk(path):
        d=parse(path,run(path)); out.append(d)
        for s,_ in d['subs']: walk((path+' '+s).strip())
    d=parse('',run(''))
    for s,_ in d['subs']: walk(s)
    return out
