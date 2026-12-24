"""usage: python3 mapedit.py < patch ; patch lines: '+ ID | Leaf | path | symbol | note' adds, '- ID | Leaf' removes links of ID to Leaf, '= ID | status | reason' sets status, '# C ID | comment' comment."""
import sys,re,glob
PREFIX={'ACC':'accessibility','AAC':'agent-acceptance','AGI':'agent-integration','CLI':'cli','DED':'diagram-editor','DFI':'diagram-files','DSW':'diagram-swimlanes','DDC':'dodaf-document','DLB':'dodaf-library','DTB':'dodaf-tables','FMT':'formatter','LSP':'language-server','MDP':'markdown-preview','MED':'model-editing','MSY':'model-synchronization','MTV':'model-tree-view','PHM':'physical-model','PMF':'project-manifest','PSV':'project-servers','RQE':'requirements-editor','TFA':'text-first-authoring','WVW':'web-viewer','DLY':'diagram-layout','PLN':'planning','ARC':'architecture-constraints'}
import os
MAP=os.path.join(os.path.dirname(os.path.abspath(__file__)),'map')+'/'
def cap_of(i):
    if i.startswith('REQ:'): return CAPFOR[i[4:].strip()]
    return PREFIX[i.split(':')[0].split('-')[0]]
CAPFOR={'Less detail when zoomed out':'diagram-editor','Focus on the selected element':'diagram-editor','Files named on the command line':'cli'}
counts={'+':0,'-':0,'=':0,'C':0}
for ln in sys.stdin.read().split('\n'):
    ln=ln.rstrip()
    if not ln.strip(): continue
    op=ln[0]; body=ln[2:]
    parts=[x.strip() for x in body.split(' | ')]
    ident=parts[0]
    f=MAP+cap_of(ident)+'.txt'
    t=open(f).read().rstrip('\n').split('\n')
    if op=='+':
        t.append('L '+ident+' | '+' | '.join(parts[1:]+['']*(5-len(parts)))) if len(parts)<5 else t.append('L '+' | '.join(parts))
    elif op=='-':
        leaf=parts[1]; n0=len(t)
        t=[l for l in t if not (l.startswith('L '+ident+' |') and (l.split(' | ')[1].strip()==leaf or l.split(' | ')[2].strip().endswith(leaf)))]
        assert len(t)<n0,('nothing removed',ln)
    elif op=='=':
        t=[l for l in t if not l.startswith('S '+ident+' |')]; t.append('S '+' | '.join(parts))
    elif op=='C':
        t=[l for l in t if not l.startswith('C '+ident+' |')]; t.append('C '+' | '.join(parts))
    counts[op]+=1
    open(f,'w').write('\n'.join(t)+'\n')
print(counts)
