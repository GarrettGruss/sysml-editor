"""Shared loader: modules (path by part name) and module-level edges from a generated physical/model.sysml."""
import re,sys,collections
def load(model):
    t=open(model,encoding='utf8').read()
    parts={}   # name -> path
    cur=None
    for m in re.finditer(r'^    part (\w+) \{\n(?:.*\n)*?\s+@CodeRef \{ path = "([^"]+)"',t,re.M):
        parts[m.group(1)]=m.group(2)
    # action -> part name
    act={}
    for m in re.finditer(r'^    part (\w+) \{(.*?)^    \}',t,re.M|re.S):
        for a in re.finditer(r'^        action (\w+|\'[^\']+\') \{',m.group(2),re.M):
            act[(m.group(1),a.group(1))]=m.group(1)
    edges=collections.Counter()
    for m in re.finditer(r'dependency (\w+) from (\w+)(?:::\S+)? to (\w+)(?:::\S+)?;',t):
        kind='import' if m.group(1).startswith('import_') else 'call'
        a,b=m.group(2),m.group(3)
        if a in parts and b in parts and a!=b: edges[(parts[a],parts[b],kind)]+=1
    return parts,edges
if __name__=='__main__':
    p,e=load(sys.argv[1]); print(len(p),len(e))
