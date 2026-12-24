"""Shared helpers for the architecture tools: glob rules of `sysml physical`, the code universe, the model as data."""
import json,os,re,subprocess,fnmatch,sys
W=os.environ.get('SYSML_REPO') or os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))   # the repository root: this folder is architecture/tools
def expand_braces(p):
    o=p.find('{')
    if o<0: return [p]
    depth=0;commas=[];close=None
    for i in range(o,len(p)):
        c=p[i]
        if c=='{': depth+=1
        elif c=='}':
            depth-=1
            if depth==0: close=i;break
        elif c==',' and depth==1: commas.append(i)
    if close is None: return [p]
    head,tail=p[:o],p[close+1:]
    starts=[o+1]+[c+1 for c in commas]; ends=commas+[close]
    out=[]
    for s,e in zip(starts,ends): out+=expand_braces(head+p[s:e]+tail)
    return out
def _seg(p,s):
    if not p: return not s
    if p[0]=='*': return any(_seg(p[1:],s[i:]) for i in range(len(s)+1))
    if p[0]=='?': return bool(s) and _seg(p[1:],s[1:])
    return bool(s) and s[0]==p[0] and _seg(p[1:],s[1:])
def _segs(p,s):
    if not p: return not s
    if p[0]=='**': return any(_segs(p[1:],s[i:]) for i in range(len(s)+1))
    return bool(s) and _seg(p[0],s[0]) and _segs(p[1:],s[1:])
def _one(pat,path,anchored):
    pat=pat.replace('\\','/')
    if pat.startswith('./'): pat=pat[2:]; anchored=True
    if not anchored and '/' not in pat: pat='**/'+pat
    return _segs(pat.split('/'),[x for x in path.split('/') if x])
def glob_match(pat,path,anchor_dot=True):
    """sysml physical semantics; a pattern starting with ./ is anchored at the repository root (own extension, for non-code files)."""
    return any(_one(p,path,False) for p in expand_braces(pat))
def spec_match(spec,path):
    pos=neg=False
    for p in [x.strip() for x in spec.split(';') if x.strip()]:
        if p.startswith('!'): neg|=glob_match(p[1:],path)
        else: pos|=glob_match(p,path)
    return pos and not neg
def read_config(project):
    import tomllib
    cfg=tomllib.load(open(os.path.join(project,'sysml.toml'),'rb'))
    phys=cfg.get('physical',{})
    src=phys.get('source','.')
    srcdir=os.path.normpath(os.path.join(project,src))
    return phys,srcdir
DEFAULT_EXCLUDE=["**/node_modules/**","**/target/**","**/.git/**","**/dist/**","**/tests.rs","**/tests_*.rs","**/tests/**","**/*.test.ts","**/*.spec.ts","**/test/**"]
def universe(project):
    """Tracked files of the source repository that count as shipped code, build files and resources; tests and infrastructure left out."""
    phys,srcdir=read_config(project)
    infra=phys.get('infrastructure',[])
    files=subprocess.run(['git','-C',srcdir,'ls-files'],capture_output=True,text=True,check=True).stdout.split('\n')
    keep=[]
    inc=['crates/*/src/**','crates/*/Cargo.toml','crates/*/build.rs','src/**','scripts/**','tools/parser-reference/**','.github/workflows/*','schemas/*','syntaxes/*','media/**','resources/**',
         'esbuild.mjs','architecture/tools/plan.py','architecture/planning/library.sysml','package.json','Cargo.toml','rust-toolchain.toml','tsconfig.json','.vscodeignore','language-configuration.json']
    extra_excl=['**/__snapshots__/**','**/testdata/**','crates/*/tests/**','crates/*/benches/**','crates/*/examples/**','src/syntax/**','**/*.setup.ts','**/test-support.ts']
    for f in files:
        if not f or not os.path.exists(os.path.join(srcdir,f)): continue
        if not any(_one(p,f,True) for p in inc): continue
        if any(glob_match(p,f) for p in DEFAULT_EXCLUDE+extra_excl): continue
        if any(glob_match(p,f) for p in infra): continue
        keep.append(f)
    return keep
def model_documents(project):
    r=subprocess.run(['sysml','model','documents','--project',project,'--format','json'],capture_output=True,text=True)
    return json.loads(r.stdout)['data']['documents']
class El:
    __slots__=('uri','i','d','doc')
    def __init__(s,doc,i): s.doc=doc; s.i=i; s.d=doc['elements'][i]; s.uri=doc['uri']
    kind=property(lambda s:s.d['kind']); name=property(lambda s:s.d['name']); qn=property(lambda s:s.d['qualifiedName'])
    owner=property(lambda s:s.d['owner']); types=property(lambda s:s.d['types']); ends=property(lambda s:s.d['ends'])
    key=property(lambda s:(s.uri,s.i))
    @property
    def text(s):
        r=s.d['range']; return s.doc['text'][r['start']['offset']:r['end']['offset']]
    @property
    def rel(s): return s.uri.split('/logical/')[-1] if '/logical/' in s.uri else s.uri.split('/')[-1]
class Model:
    def __init__(s,project):
        s.docs=model_documents(project); s.by_key={}; s.els=[]
        for doc in s.docs:
            for i in range(len(doc['elements'])):
                e=El(doc,i); s.by_key[e.key]=e; s.els.append(e)
        s.docmap={d['uri']:d for d in s.docs}
    def owner_of(s,e): return s.by_key.get((e.uri,e.owner)) if e.owner is not None else None
    def resolve(s,e,name):
        r=e.d['resolved'].get(name)
        return s.by_key.get((r[0],r[1])) if r else None
    def members(s,e): return [s.by_key[(e.uri,m)] for m in e.d['members']]
    def type_of(s,e):
        return s.resolve(e,e.types[0].lstrip('~')) if e.types else None
