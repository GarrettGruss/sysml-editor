"""h: read openspec main specs + deltas into one structure (apply ADDED/MODIFIED/REMOVED/RENAMED)."""
import re,os,glob
W=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))   # the repository root (this folder is architecture/tools/requirements)
PREFIX={'accessibility':'ACC','agent-acceptance':'AAC','agent-integration':'AGI','cli':'CLI','diagram-editor':'DED','diagram-files':'DFI','diagram-swimlanes':'DSW','dodaf-document':'DDC','dodaf-library':'DLB','dodaf-tables':'DTB','formatter':'FMT','language-server':'LSP','markdown-preview':'MDP','model-editing':'MED','model-synchronization':'MSY','model-tree-view':'MTV','physical-model':'PHM','project-manifest':'PMF','project-servers':'PSV','requirements-editor':'RQE','text-first-authoring':'TFA','web-viewer':'WVW','diagram-layout':'DLY','planning':'PLN'}
REQ=W+'/architecture/logical/requirements'
def sources(cap):
    """The OpenSpec files of a capability: its spec and the specs of the changes that are not archived. Paths from the root."""
    return [f[len(W)+1:] for f in glob.glob(f'{W}/openspec/specs/{cap}/spec.md')+sorted(glob.glob(f'{W}/openspec/changes/*/specs/{cap}/spec.md'))]
def classify(text):
    """(number of requirements and scenarios, line numbers of the @SpecRef) of a requirements file; comments and `doc` texts do not count."""
    code=re.sub(r'/\*.*?\*/|//[^\n]*',lambda m:'\n'*m.group(0).count('\n'),text,flags=re.S)
    return len(re.findall(r'(?m)^[ \t]*(?:requirement|verification)\b(?!\s+def\b)',code)),[code.count('\n',0,m.start())+1 for m in re.finditer(r'@\s*(?:\w+::)*SpecRef\b',code)]
def survey():
    """(the capabilities that live in the model, the problems). Nothing is listed (D272, #1042): the generator writes a
    @SpecRef on every requirement and scenario, and to_model.py takes them away when it moves a capability. So a file with
    requirements and without @SpecRef lives in the model, and one with @SpecRef is generated and needs its source in
    openspec/. Everything between the two is a problem, never a guess."""
    mine=set(); bad=[]
    files={os.path.basename(f)[:-6]:open(f).read() for f in sorted(glob.glob(REQ+'/*.sysml'))}
    for cap in sorted(set(files)|set(PREFIX)):
        rel=f'architecture/logical/requirements/{cap}.sysml'; src=sources(cap); n,refs=classify(files.get(cap,''))
        if cap=='architecture-constraints': continue     # generated from arc.txt
        if n==0:
            if cap in PREFIX and not src: bad.append(f'{rel} '+('has no requirement' if cap in files else 'does not exist')+f', and openspec/ has no spec of {cap}: its requirements are lost. Restore the file from git')
        elif len(refs)*2<n:      # written by hand (the same majority as plan.py)
            mine.add(cap)
            if refs: bad.append(f'{rel} is written by hand, but line {", ".join(map(str,refs))} has a @SpecRef. Delete it')
            for f in src: bad.append(f'{f} exists, but {cap} lives in the model. '+(f'Delete openspec/specs/{cap}; a change of it that is not in the model yet is planned in {rel}' if f.startswith('openspec/specs/') else f'Plan the requirement in {rel} (status open) and delete that spec from the change'))
        elif not src: bad.append(f'{rel} has @SpecRef lines (generated from OpenSpec), but openspec/ has no spec of {cap}. A capability that lives in the model has no @SpecRef and no @Status: delete these lines')
    return mine,bad
def model_caps():
    """The capabilities that live in the model; stops with every problem of survey()."""
    mine,bad=survey()
    if bad: raise SystemExit('\n'.join('ERROR '+b for b in bad))
    return mine
WORDED={'DED-43','RQE-13','RQE-13.1'}
def doc_text(rid,t):
    """The text as it stands in a `doc` comment, which cannot hold a star followed by a slash."""
    if rid in WORDED:
        return t.replace('`*\\/`','`star-backslash-slash`').replace('`*/`','`star-slash`')
    return t.replace('*/','*\\/')
def norm(s): return re.sub(r'\s+',' ',s).strip()
def parse_reqs(text):
    """text after the header: list of (title, statement, [(scen title, scen text)])"""
    out=[];cur=None;scen=None;mode=None
    for line in text.split('\n'):
        m=re.match(r'### Requirement: (.*)$',line)
        if m:
            cur=[m.group(1).strip(),[],[]];out.append(cur);scen=None;mode='stmt';continue
        m=re.match(r'#### Scenario: (.*)$',line)
        if m and cur is not None:
            scen=[m.group(1).strip(),[]];cur[2].append(scen);mode='scen';continue
        if cur is None: continue
        if mode=='stmt': cur[1].append(line)
        elif mode=='scen':
            m=re.match(r'\s*- \*\*(WHEN|THEN|AND)\*\* (.*)$',line)
            if m: scen[1].append(m.group(1)+' '+m.group(2))
            elif line.strip(): raise SystemExit('odd scenario line: '+line)
    return [(t,norm(' '.join(st)),[(a,norm(' '.join(b))) for a,b in sc]) for t,st,sc in out]
def load_main(cap):
    t=open(f'{W}/openspec/specs/{cap}/spec.md').read()
    pur=re.search(r'## Purpose\n(.*?)\n## Requirements',t,re.S).group(1)
    body=t.split('\n## Requirements\n',1)[1]
    return norm(pur),parse_reqs(body)
def load_all():
    """returns {cap: dict(purpose, reqs=[(title,stmt,scens,change)], spec path)}"""
    caps={}
    mine=model_caps()
    for d in sorted(glob.glob(f'{W}/openspec/specs/*/spec.md')):
        cap=d.split('/')[-2]
        pur,reqs=load_main(cap)
        caps[cap]=dict(purpose=pur,reqs=[(a,b,c,None) for a,b,c in reqs],spec=f'openspec/specs/{cap}/spec.md')
    for d in sorted(glob.glob(f'{W}/openspec/changes/*/specs/*/spec.md')):
        change=d.split('/')[-4]; cap=d.split('/')[-2]
        t=open(d).read()
        parts=re.split(r'^## (ADDED|MODIFIED|REMOVED|RENAMED) Requirements\n',t,flags=re.M)
        if cap not in caps:
            pm=re.search(r'## Purpose\n(.*?)\n## ',t,re.S)
            if not pm: raise SystemExit(f'{d}: a new capability needs a Purpose')
            caps[cap]=dict(purpose=norm(pm.group(1)),purpose_spec=f'openspec/changes/{change}/specs/{cap}/spec.md',purpose_title='Purpose',reqs=[],spec=f'openspec/changes/{change}/specs/{cap}/spec.md',delta=True)
        for kind,body in zip(parts[1::2],parts[2::2]):
            if kind=='RENAMED' or kind=='REMOVED': raise SystemExit('delta kind not handled: '+kind)
            for a,b,c in parse_reqs(body):
                reqs=caps[cap]['reqs']
                idx=[i for i,r in enumerate(reqs) if r[0]==a]
                if kind=='MODIFIED':
                    assert len(idx)==1,a; reqs[idx[0]]=(a,b,c,change)
                else:
                    assert not idx,a; reqs.append((a,b,c,change))
    if mine: print('LEFT OUT (lives in the model, not generated or compared):',', '.join(sorted(mine)))
    return caps
if __name__=='__main__':
    c=load_all(); print(sum(len(v['reqs']) for v in c.values()),sum(len(r[2]) for v in c.values() for r in v['reqs']))
    for k,v in c.items(): print(k,len(v['reqs']),sum(len(r[2]) for r in v['reqs']))
