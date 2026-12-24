"""h: prove that the requirement tree of architecture/ equals the OpenSpec source word for word, both ways.
Independent of h_spec.py: parses the spec files again with its own code, and reads the model back from `sysml model documents`."""
import json,re,subprocess,sys,glob,os
W=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))   # the repository root (this folder is architecture/tools/requirements)
PRE={'accessibility':'ACC','agent-acceptance':'AAC','agent-integration':'AGI','cli':'CLI','diagram-editor':'DED','diagram-files':'DFI','diagram-swimlanes':'DSW','dodaf-document':'DDC','dodaf-library':'DLB','dodaf-tables':'DTB','formatter':'FMT','language-server':'LSP','markdown-preview':'MDP','model-editing':'MED','model-synchronization':'MSY','model-tree-view':'MTV','physical-model':'PHM','project-manifest':'PMF','project-servers':'PSV','requirements-editor':'RQE','text-first-authoring':'TFA','web-viewer':'WVW','diagram-layout':'DLY','planning':'PLN'}
def w(s): return ' '.join(s.split())
def blocks(path,text=None):
    """split a spec file at '### Requirement:' headers, then at '#### Scenario:' headers"""
    t=text if text is not None else open(path).read()
    res=[]
    for chunk in re.split(r'(?m)^### Requirement: ',t)[1:]:
        head,rest=chunk.split('\n',1)
        pieces=re.split(r'(?m)^#### Scenario: ',rest)
        stmt=w(pieces[0]); sc=[]
        for p in pieces[1:]:
            h,r=p.split('\n',1)
            lines=[re.sub(r'^\s*-\s*\*\*(\w+)\*\*\s*',r'\1 ',l) for l in r.split('\n') if l.strip().startswith('- **')]
            sc.append((h.strip(),w(' '.join(lines))))
        res.append((head.strip(),stmt,sc))
    return res
def model_caps():
    """Capabilities that live in the model (D272): a requirements file with requirements and no @SpecRef (written again here, independent of h_spec.py)."""
    out=set()
    for f in glob.glob(W+'/architecture/logical/requirements/*.sysml'):
        t=open(f).read()
        if re.search(r"(?m)^\s*requirement <'[A-Z]+'>",t) and '@SpecRef' not in t: out.add(os.path.basename(f)[:-6])
    return out
MINE=model_caps()&set(PRE)
print('left out, they live in the model:',', '.join(sorted(MINE)) or 'none')
spec={}   # capability -> (purpose, {requirement title: (statement, {scenario title: text})})
def add(cap,reqs,purpose):
    spec[cap]=(w(purpose),{h:(st,{sh:sx for sh,sx in sc}) for h,st,sc in reqs})
    if len({h for h,_,_ in reqs})!=len(reqs): print('DUPLICATE requirement title in',cap)
MINEBAD=0
dpurpose={}   # capability that has no main spec yet -> its Purpose, from the change
deltas={}   # capability -> requirements of changes that are not archived yet: (kind, blocks)
for path in sorted(glob.glob(f'{W}/openspec/changes/*/specs/*/spec.md')):
    if path.split('/')[-2] in MINE: print(f'MODEL {path.split("/")[-4]} has a spec for {path.split("/")[-2]}, which lives in the model');MINEBAD=1;continue
    dtext=open(path).read(); pm=re.search(r'(?s)## Purpose\n(.*?)\n## ',dtext)
    if pm: dpurpose[path.split('/')[-2]]=pm.group(1)
    parts=re.split(r'(?m)^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\n',dtext)
    for kind,body in zip(parts[1::2],parts[2::2]):
        if kind in ('REMOVED','RENAMED'): raise SystemExit(f'{path}: {kind} is not handled')
        deltas.setdefault(path.split('/')[-2],[]).append((kind,blocks(None,body)))
for cap in PRE:
    path=f'{W}/openspec/specs/{cap}/spec.md'
    if cap in MINE:
        if os.path.exists(path): print(f'MODEL openspec/specs/{cap} exists, but {cap} lives in the model');MINEBAD=1
        continue
    if not os.path.exists(path):   # a capability that only an open change has
        assert cap in dpurpose, cap+' has no main spec and no Purpose in a change'
        pur=dpurpose[cap]; reqs=[]
    else:
        t=open(path).read(); pur=re.search(r'(?s)## Purpose\n(.*?)\n## Requirements',t).group(1)
        reqs=blocks(path)
    for kind,more in deltas.get(cap,[]):
        for x in more:
            at=[k for k,y in enumerate(reqs) if y[0]==x[0]]
            if kind=='MODIFIED': assert len(at)==1,x[0]; reqs[at[0]]=x
            else: assert not at,x[0]; reqs.append(x)
    add(cap,reqs,pur)
assert set(deltas)<=set(PRE), 'a change adds a capability without a prefix in PRE: '+', '.join(set(deltas)-set(PRE))
HERE=os.path.dirname(os.path.abspath(__file__))
arc=[l.split(' | ',1) for l in open(HERE+'/arc.txt').read().split('\n') if l.strip()]
spec['architecture-constraints']=('The constraints that CLAUDE.md puts on the architecture and the way of working of the SysML Editor.',{t:(w(x),{}) for t,x in arc})
PRE['architecture-constraints']='ARC'
# the table of numbers: the only source of the IDs
table=[l.rstrip('\n').split('\t') for l in open(HERE+'/ids.tsv') if l.strip() and not l.startswith('#')]
table=[(r+['',''])[:4] for r in table]
tid={r[0]:r for r in table}
exp={}; extitle={}; bad=MINEBAD
for p in PRE.values(): pass
for cap,(pur,reqs) in spec.items():
    exp[PRE[cap]]=pur; extitle[PRE[cap]]={'architecture-constraints':'Architecture constraints'}.get(cap,'Purpose')
for rid,cap,title,state in table:
    if state=='retired': continue
    if cap not in spec: print('TABLE row of unknown capability',rid,cap);bad+=1;continue
    rt,_,st=title.partition(' :: ')
    if rt not in spec[cap][1]:
        print(f'TABLE {rid} "{rt}" is no longer in the spec of {cap}');bad+=1;continue
    if '.' in rid:
        if st not in spec[cap][1][rt][1]: print(f'TABLE {rid} scenario "{st}" is no longer in the spec');bad+=1;continue
        exp[rid]=spec[cap][1][rt][1][st]; extitle[rid]=f'{rt}: {st}'
    else:
        exp[rid]=spec[cap][1][rt][0]; extitle[rid]=rt
known={(r[1],r[2]) for r in table}
for cap,(pur,reqs) in spec.items():
    for rt,(stt,scs) in reqs.items():
        if (cap,rt) not in known: print(f'SPEC requirement "{rt}" of {cap} has no number in ids.tsv');bad+=1
        for sct in scs:
            if (cap,f'{rt} :: {sct}') not in known: print(f'SPEC scenario "{rt} :: {sct}" of {cap} has no number in ids.tsv');bad+=1
r=subprocess.run(['sysml','model','documents','--project',W+'/architecture','--format','json'],capture_output=True,text=True)
docs=json.loads(r.stdout)['data']['documents']
got={};dup=[]
for d in docs:
    if '/logical/requirements/' not in d['uri'] or os.path.basename(d['uri'])[:-6] in MINE: continue
    for e in d['elements']:
        if e['kind']=='requirement' and e['shortName']:
            sid=e['shortName']
            if sid in got: dup.append(sid)
            got[sid]=(e['documentation'] or '')
# the title behind each ID in the model (the SpecRef of the requirement), read from the text of the files
mtitle={}
for f in glob.glob(W+'/architecture/logical/requirements/*.sysml'):
    for m in re.finditer(r"requirement <'([A-Z]+(?:-\d+(?:\.\d+)?)?)'> \w+ \{(?:\s*//[^\n]*)*\s*doc /\*.*?\*/\s*@SpecRef \{ spec = \"[^\"]+\"; title = \"((?:[^\"\\]|\\.)*)\"",open(f).read(),re.S):
        mtitle[m.group(1)]=m.group(2).replace('\\"','"').replace('\\\\','\\')
WORDED={'DED-43','RQE-13','RQE-13.1'}
def want(k):
    t=exp[k]
    if k in WORDED: return t.replace('`*\\/`','`star-backslash-slash`').replace('`*/`','`star-slash`')
    return t.replace('*/','*\\/')
for k in sorted(set(exp)|set(got)):
    if k not in got: print('MISSING in model',k);bad+=1
    elif k not in exp: print('EXTRA in model',k);bad+=1
    elif w(got[k])!=want(k): print('TEXT DIFFERS',k,'\n  src:',exp[k][:200],'\n  mod:',got[k][:200]);bad+=1
    elif mtitle.get(k)!=extitle[k]: print(f'TITLE behind {k} in the model is "{mtitle.get(k)}", in the table and spec "{extitle[k]}"');bad+=1
for k in dup: print('DUPLICATE id',k);bad+=1
# every line of the map says which requirement it is about, and that is the one in the table
mapbad=0
for f in glob.glob(HERE+'/map/*.txt'):
    for n,ln in enumerate(open(f).read().split('\n'),1):
        m=re.match(r'^([LSC]) ([A-Z]+-\d+) \|',ln)
        if not m: continue
        if ' @@ ' not in ln: print(f'MAP {os.path.basename(f)}:{n} has no title: {ln[:60]}');mapbad+=1;continue
        t=ln.rsplit(' @@ ',1)[1].strip()
        if t!=tid.get(m.group(2),[0,0,None])[2]: print(f'MAP {os.path.basename(f)}:{n} {m.group(2)} is "{tid.get(m.group(2),[0,0,None])[2]}" in ids.tsv, the line says "{t}"');mapbad+=1
bad+=mapbad
# the status in the model is the one of the map, and nothing satisfies a requirement that is only proposed
mstat={}
for f in glob.glob(HERE+'/map/*.txt'):
    for m in re.finditer(r'(?m)^S ([A-Z]+-\d+) \| ([^|@]+?) *(?:\||@@)',open(f).read()): mstat[m.group(1)]=m.group(2)
for f in glob.glob(W+'/architecture/logical/requirements/*.sysml'):
    t=open(f).read()
    for rid,name,val in re.findall(r"requirement <'([A-Z]+-\d+)'> (\w+) \{.*?@Status \{ value = \"([^\"]+)\"",t,re.S):
        if rid.startswith('ARC'): continue   # its map lines name the requirement by title
        if val!=mstat.get(rid,'implemented'): print(f'STATUS of {rid} is "{val}" in the model and "{mstat.get(rid,"implemented")}" in the map');bad+=1
        if val=='proposed' and re.search(r'(?m)^\s*satisfy \w+::'+name+r' by ',t): print(f'SATISFY on {rid}, which is only proposed');bad+=1
nreq=sum(1 for k in exp if re.fullmatch(r'[A-Z]+-\d+',k) and not k.startswith('ARC')); nsc=sum(1 for k in exp if '.' in k); ncap=sum(1 for k in exp if '-' not in k and k!='ARC')
got={k:x for k,x in got.items() if not k.startswith('ARC')}
mreq=sum(1 for k in got if re.fullmatch(r'[A-Z]+-\d+',k)); msc=sum(1 for k in got if '.' in k); mcap=sum(1 for k in got if '-' not in k)
print(f'source: {ncap} capabilities, {nreq} requirements, {nsc} scenarios; model: {mcap}, {mreq}, {msc}; map lines with a wrong title: {mapbad}; problems: {bad}')

# the derived lines (capability by subsystem) must agree with the leaf links
import os
A=W+'/architecture'
sysdef=re.search(r'part def SysMLEditor \{(.*?)\n    \}',open(A+'/logical/structure/system.sysml').read(),re.S).group(1)
SUBS=re.findall(r'part \w+ : (\w+)\s*[;{]',sysdef)
def sub_of(target):
    pkg,name=target.split('::')
    if name in SUBS: return name
    stem=pkg[:-9] if pkg.endswith('Structure') else pkg
    c=[x for x in SUBS if stem.startswith(x)]
    return max(c,key=len) if c else None
dbad=0;dn=0
for f in sorted(glob.glob(A+'/logical/requirements/*.sysml')):
    t=open(f).read()
    if os.path.basename(f)[:-6] in MINE: continue
    capm=re.search(r"requirement <'[A-Z]+'> (\w+) \{",t)
    if not capm: continue
    cap=capm.group(1)
    m=0
    # status of each requirement: first @Status after each top-level requirement id (no dot in id)
    stat={}
    for mm in re.finditer(r"requirement <'([A-Z]+-\d+)'> (\w+) \{(.*?)@Status \{ value = \"([^\"]+)\"",t,re.S): stat[mm.group(2)]=mm.group(4)
    m=sum(1 for x in stat.values() if x in('implemented','implemented with deviation'))
    cnt={}
    byreq={}
    for mm in re.finditer(r'^    satisfy \w+::(\w+) by (\w+::\w+);',t,re.M): byreq.setdefault(mm.group(1),set()).add(mm.group(2))
    for r,ts in byreq.items():
        for s in {sub_of(x) for x in ts}-{None}: cnt[s]=cnt.get(s,0)+1
    chosen=[s for s,n in cnt.items() if n>=3 or n*5>=m]
    if not chosen and cnt:
        top=max(cnt.values()); chosen=[s for s,n in cnt.items() if n==top]
    got={}
    for mm in re.finditer(r'// derived from (\d+) of (\d+) requirements.*\n\s+satisfy '+cap+r' by \w+::(\w+);',t): got[mm.group(3)]=(int(mm.group(1)),int(mm.group(2)))
    want={s:(cnt[s],m) for s in chosen} if m else {}
    dn+=len(got)
    if got!=want:
        dbad+=1; print('DERIVED differs in',os.path.basename(f),'\n  file:',got,'\n  from leaf links:',want)
print(f'derived capability links: {dn}; files that disagree with the leaf links: {dbad}')
sys.exit(1 if (bad or dbad) else 0)
