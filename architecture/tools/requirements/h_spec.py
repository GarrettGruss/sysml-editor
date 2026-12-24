"""h: read openspec main specs + deltas into one structure (apply ADDED/MODIFIED/REMOVED/RENAMED)."""
import re,os,glob
W=os.path.dirname(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))   # the repository root (this folder is architecture/tools/requirements)
PREFIX={'accessibility':'ACC','agent-acceptance':'AAC','agent-integration':'AGI','cli':'CLI','diagram-editor':'DED','diagram-files':'DFI','diagram-swimlanes':'DSW','dodaf-document':'DDC','dodaf-library':'DLB','dodaf-tables':'DTB','formatter':'FMT','language-server':'LSP','markdown-preview':'MDP','model-editing':'MED','model-synchronization':'MSY','model-tree-view':'MTV','physical-model':'PHM','project-manifest':'PMF','project-servers':'PSV','requirements-editor':'RQE','text-first-authoring':'TFA','web-viewer':'WVW','diagram-layout':'DLY','planning':'PLN'}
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
            if pm:
                caps[cap]=dict(purpose=norm(pm.group(1)),purpose_spec=f'openspec/changes/{change}/specs/{cap}/spec.md',purpose_title='Purpose',reqs=[],spec=f'openspec/changes/{change}/specs/{cap}/spec.md',delta=True)
            else: caps[cap]=dict(purpose='The goal is 80% less agent effort on layout. The capability covers automatic layout, groups, answers, diagram list, size limit, node size, benchmark.',purpose_spec=f'openspec/changes/{change}/proposal.md',purpose_title='Why and New Capabilities',reqs=[],spec=f'openspec/changes/{change}/specs/{cap}/spec.md',delta=True)
        for kind,body in zip(parts[1::2],parts[2::2]):
            if kind=='RENAMED' or kind=='REMOVED': raise SystemExit('delta kind not handled: '+kind)
            for a,b,c in parse_reqs(body):
                reqs=caps[cap]['reqs']
                idx=[i for i,r in enumerate(reqs) if r[0]==a]
                if kind=='MODIFIED':
                    assert len(idx)==1,a; reqs[idx[0]]=(a,b,c,change)
                else:
                    assert not idx,a; reqs.append((a,b,c,change))
    return caps
if __name__=='__main__':
    c=load_all(); print(sum(len(v['reqs']) for v in c.values()),sum(len(r[2]) for v in c.values() for r in v['reqs']))
    for k,v in c.items(): print(k,len(v['reqs']),sum(len(r[2]) for r in v['reqs']))
