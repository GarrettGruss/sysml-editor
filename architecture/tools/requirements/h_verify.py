"""h: prove that the requirement tree of architecture/ equals the OpenSpec source word for word, both ways.
Independent of h_spec.py: parses the spec files again with its own code, and reads the model back from `sysml model documents`."""
import json,re,subprocess,sys,glob,os
W=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))   # the repository root (this folder is architecture/tools/requirements)
PRE={'accessibility':'ACC','agent-acceptance':'AAC','agent-integration':'AGI','cli':'CLI','diagram-editor':'DED','diagram-files':'DFI','diagram-swimlanes':'DSW','dodaf-document':'DDC','dodaf-library':'DLB','dodaf-tables':'DTB','formatter':'FMT','language-server':'LSP','markdown-preview':'MDP','model-editing':'MED','model-synchronization':'MSY','model-tree-view':'MTV','physical-model':'PHM','project-manifest':'PMF','project-servers':'PSV','requirements-editor':'RQE','text-first-authoring':'TFA','web-viewer':'WVW','diagram-layout':'DLY'}
def w(s): return ' '.join(s.split())
def blocks(path):
    """split a spec file at '### Requirement:' headers, then at '#### Scenario:' headers"""
    t=open(path).read()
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
exp={}   # id -> (text, kind)
def add(cap,reqs,purpose):
    p=PRE[cap]; exp[p]=w(purpose)
    for n,(h,s,sc) in enumerate(reqs,1):
        exp[f'{p}-{n:02d}']=s
        for k,(sh,st) in enumerate(sc,1): exp[f'{p}-{n:02d}.{k}']=st
for cap in PRE:
    if cap=='diagram-layout': continue
    path=f'{W}/openspec/specs/{cap}/spec.md'
    t=open(path).read(); pur=re.search(r'(?s)## Purpose\n(.*?)\n## Requirements',t).group(1)
    reqs=blocks(path)
    if cap=='diagram-editor':
        d=blocks(f'{W}/openspec/changes/refine-quick-handles/specs/diagram-editor/spec.md')
        mod=[x for x in d if x[0]=='Quick-connect handles']; assert len(mod)==1
        i=[j for j,x in enumerate(reqs) if x[0]=='Quick-connect handles']; assert len(i)==1
        reqs[i[0]]=mod[0]
        reqs+= [x for x in d if x[0]!='Quick-connect handles']
    add(cap,reqs,pur)
add('diagram-layout',blocks(f'{W}/openspec/changes/add-layout-groups/specs/diagram-layout/spec.md'),'The goal is 80% less agent effort on layout. The capability covers automatic layout, groups, answers, diagram list, size limit, node size, benchmark.')
r=subprocess.run(['sysml','model','documents','--project',W+'/architecture','--format','json'],capture_output=True,text=True)
docs=json.loads(r.stdout)['data']['documents']
got={};dup=[]
for d in docs:
    if '/logical/requirements/' not in d['uri']: continue
    for e in d['elements']:
        if e['kind']=='requirement' and e['shortName']:
            sid=e['shortName']
            if sid in got: dup.append(sid)
            got[sid]=(e['documentation'] or '')
WORDED={'DED-43','RQE-13','RQE-13.1'}
def want(k):
    t=exp[k]
    if k in WORDED: return t.replace('`*\\/`','`star-backslash-slash`').replace('`*/`','`star-slash`')
    return t.replace('*/','*\\/')
bad=0
for k in sorted(set(exp)|{g for g in got if not g.startswith('ARC')}):
    if k not in got: print('MISSING in model',k);bad+=1
    elif k not in exp: print('EXTRA in model',k);bad+=1
    elif w(got[k])!=want(k): print('TEXT DIFFERS',k,'\n  src:',exp[k][:200],'\n  mod:',got[k][:200]);bad+=1
for k in dup: print('DUPLICATE id',k);bad+=1
nreq=sum(1 for k in exp if re.fullmatch(r'[A-Z]+-\d+',k)); nsc=sum(1 for k in exp if '.' in k); ncap=sum(1 for k in exp if '-' not in k)
got={k:x for k,x in got.items() if not k.startswith('ARC')}
mreq=sum(1 for k in got if re.fullmatch(r'[A-Z]+-\d+',k)); msc=sum(1 for k in got if '.' in k); mcap=sum(1 for k in got if '-' not in k)
print(f'source: {ncap} capabilities, {nreq} requirements, {nsc} scenarios; model: {mcap}, {mreq}, {msc}; problems: {bad}')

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
