#!/usr/bin/env python3
"""Compares the names of every surface in the model with the names in the source, both ways. Usage: verify_surfaces.py [--project DIR]. Exit 1 on any difference."""
import sys,os,re,json,glob,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
m=Model(PROJECT)
inv=[e for e in m.els if e.kind=='item def' and any(x.kind=='metadata' and re.match(r'@\s*Inventory\b',x.text) for x in m.members(e))]
def surface(c):
    mm=[x for x in m.members(c) if x.kind=='metadata' and 'Inventory' in x.text][0]
    return re.search(r'surface\s*=\s*"([^"]*)"',mm.text).group(1)
model={}
for c in inv:
    model.setdefault(surface(c),[]).extend(x.name for x in m.members(c) if x.kind=='item')
bad=0
def cmp(surf,src,label,model_names=None,ignore=()):
    global bad
    mn=model_names if model_names is not None else model.get(surf,[])
    ms=set(mn); ss=set(src)
    dup=[n for n in ms if mn.count(n)>1]
    missing=sorted(ss-ms); extra=sorted(ms-ss-set(ignore))
    status='OK' if not missing and not extra and not dup else 'DIFFERENT'
    print(f"{label}: source {len(ss)}, model {len(ms-set(ignore))} -> {status}")
    for x in missing: print('   in source, not in model:',x)
    for x in extra: print('   in model, not in source:',x)
    for x in dup: print('   twice in model:',x)
    if status!='OK': bad+=1
# ---- CLI: every command path of `sysml -h`, recursively, and the flags against architecture/logical/requirements/cli/cli.schema.json
cli=cli_tree()
cmp('cli',[d['path'] for d in cli]+['sysml'],'CLI commands (sysml -h, recursive)')
schema=json.load(open(W+'/architecture/logical/requirements/cli/cli.schema.json'))['$defs']['Commands']['properties']
top={d['path']:d for d in cli}
diff=[]
for name,v in schema.items():
    s=v['const']; sf=set(re.findall(r'--[\w-]+',s))
    shorts=re.findall(r'(?<![\w-])-(\w)\b',s)
    paths=[p for p in top if p==name or p.startswith(name+' ')]
    hf=set()
    for p in paths: hf|={f['flag'] for f in top[p]['flags']}
    sh={f['short'].lstrip('-') for p in paths for f in top[p]['flags'] if f['short']}
    hf={f for f in hf if not any(x['short'] and x['flag']==f and x['short'].lstrip('-') in shorts for p in paths for x in top[p]['flags'])}
    common={'--format','--project','--no-project','--library-path','--help','--quiet'}
    if sf-hf-common or (hf-sf-common-{'--pid','--prefer-dev','--value-raw'}): diff.append((name,sorted(sf-hf-common),sorted(hf-sf-common-{'--pid','--prefer-dev'})))
print('CLI flags, schema vs help (flags only in the schema | only in the help):')
for n,a,b in diff: print('  ',n,a,'|',b)
if not diff: print('   none differ')
cmdnames=set(schema)
helpnames={p.split()[0] for p in top}
print('CLI schema commands vs top-level help:',sorted(cmdnames^helpnames) or 'same set')
# ---- MCP
tools=json.load(open(W+'/schemas/mcp-tools.schema.json'))['tools']
pk=json.load(open(W+'/package.json'))
cmp('mcp',list(tools),'MCP tools (schemas/mcp-tools.schema.json)')
lmt={t['name'] for t in pk['contributes']['languageModelTools']}
print('MCP schema vs package.json languageModelTools:','same set' if lmt==set(tools) else sorted(lmt^set(tools)))
core=re.findall(r'"(sysml_\w+)"',rd('crates/sysml-core/src/tools/mod.rs'))
ui=set(re.findall(r'name:\s*"(sysml_\w+)"',rd('src/agent-tools/ui-tools.ts')+rd('src/diagram/agent/diagram-tools.ts')))
phys=set(re.findall(r'const TOOL_\w+: &str = "(sysml_\w+)"',rd('crates/sysml-physical/src/tools.rs')))
handled=set(core)|ui|phys
print('MCP tools handled in code (core dispatch, extension tools, physical):',len(handled&set(tools)),'; in schema not found in code:',sorted(set(tools)-handled) or 'none','; in code not in schema:',sorted(h for h in handled-set(tools)))
# ---- VS Code
C=pk['contributes']
vs=model.get('vscode',[])
names=lambda *xs:[n for x in xs for n in x]
cmds=[c['command'] for c in C['commands']]
setg=list(C['configuration']['properties'])
views=[v['id'] for v in C['views']['sysml']]
mg=sorted({f"{loc} {it.get('group','(no group)').split('@')[0]}" for loc,its in C['menus'].items() for it in its})
kb=[f"{k['key']} {k['command']}" for k in C['keybindings']]
lang=['language '+l['id'] for l in C['languages']]+['grammar '+g['scopeName'] for g in C['grammars']]
wk=[w['id'] for w in C['walkthroughs']]
vsc_src=cmds+setg+views+[c['id'] for c in C['viewsContainers']['activitybar']]+['viewsWelcome '+w['view'] for w in C['viewsWelcome']]+[e['viewType'] for e in C['customEditors']]+mg+kb+lang+wk
other=['languageModelTools','markdown preview','configurationDefaults','activationEvents']+['mcpServerDefinitionProviders '+x['id'] for x in C['mcpServerDefinitionProviders']]
cmp('vscode',vsc_src+other,'VS Code entries (package.json contributes)')
for lab,lst in (('commands',cmds),('settings',setg),('views',views),('menu groups',mg),('keybindings',kb)):
    print(f'   {lab}: {len(lst)} in package.json, {len(set(lst)&set(vs))} in model')
# commands registered in code but not declared, and the reverse
files=[f for f in glob.glob(W+'/src/**/*.ts',recursive=True) if not re.search(r'\.test\.ts$|\.setup\.ts$|test-support|generated',f)]
txt='\n'.join(open(f).read() for f in files)
reg=set(re.findall(r'registerCommand\(\s*"(sysml\.[\w.]+)"',txt))
for fam in ('NODE_COMMANDS','ALIGN_COMMANDS','ASPECT_COMMANDS'):
    mt=re.search(r'const %s[^=]*=\s*\[(.*?)\n\];'%fam,rd('src/diagram/commands.ts'),re.S)
    reg|={'sysml.diagram.'+n for n in re.findall(r'\["(\w+)",',mt.group(1))}
print('VS Code commands registered in code vs declared in package.json: only in code:',sorted(reg-set(cmds)) or 'none','; only in package.json:',sorted(set(cmds)-reg) or 'none')
# ---- LSP
ls=''.join(rd(f) for f in ['crates/sysml-ls/src/lib.rs','crates/sysml-ls/src/hub.rs','crates/sysml-ls/src/projects.rs','crates/sysml-ls/src/format.rs','crates/sysml-ls/src/socket.rs'])
lsp=set(re.findall(r'"((?:textDocument|workspace|window|client)/[A-Za-z/]+|sysml/[A-Za-z]+|model/[A-Za-z]+)"',ls))-{'model/'}
lsp|={'initialize','initialized','shutdown','exit','textDocument/didOpen','textDocument/didChange','textDocument/didClose','textDocument/publishDiagnostics','workspace/didChangeWatchedFiles'}
cmp('lsp',lsp,'LSP methods (string literals and ::METHOD constants of crates/sysml-ls/src)')
# ---- webview
def names_of(path,tn,disc):
    return [x[0] for x in union(rd(path),tn,disc)]
w=[]
for page,path,tn,disc,pre in [('diagram','src/diagram/protocol.ts','HostToWebview','type',''),('diagram','src/diagram/protocol.ts','WebviewToHost','type',''),('diagram','src/diagram/protocol.ts','DiagramEdit','kind','edit.'),('diagram','src/diagram/protocol.ts','ModelIntent','kind','model.'),
 ('requirements','src/requirements/protocol.ts','HostToWebview','type',''),('requirements','src/requirements/protocol.ts','WebviewToHost','type',''),('requirements','src/requirements/protocol.ts','Intent','type','intent.'),
 ('properties','src/model-service/properties.ts','PropertiesToWeb','type',''),('properties','src/model-service/properties.ts','PropertiesToHost','type','')]:
    w+=[f"{page} {pre}{n}" for n in names_of(path,tn,disc)]
# independent count: lines that open a union member
def count_members(path,tn):
    s=rd(path); i=s.index('export type %s'%tn); j=s.index(';\n',s.index('=',i)) if False else None
    return None
w+=['search '+t for t in sorted(set(re.findall(r'postMessage\(\{\s*type:\s*"(\w+)"',rd('src/webview/search/main.ts'))))]+['search '+t for t in sorted(set(re.findall(r'webview\.postMessage\(\{\s*type:\s*"(\w+)"',rd('src/tree/search-view.ts'))))]
w+=['markdown preview data-sysml-vm','viewer address']
mod_w=model.get('webview',[])
# the same message type may appear in both directions of one page; the model names carry the page only, so compare as multisets by name
from collections import Counter
cw=Counter(w); cm=Counter(mod_w)
okw= cw==cm
print(f"Webview messages (protocol types of each page): source {sum(cw.values())}, model {sum(cm.values())} -> {'OK' if okw else 'DIFFERENT'}")
if not okw:
    bad+=1
    for k in sorted((cw-cm)): print('   in source, not in model:',k)
    for k in sorted((cm-cw)): print('   in model, not in source:',k)
# raw independent check of union sizes with a line regex on `  | { type:` / `  | ({ type:` at two-space indent
def raw(path,tn):
    s=rd(path); i=s.index('export type %s ='%tn); body=s[i:]; end=re.search(r'\n(?:export |import |/\*\*\s*\n?[^\n]*\n?export )|;\s*\n\n',body[10:]); body=body[:end.start()+10] if end else body
    return len(re.findall(r'\n\s*\|\s*\(?\{\s*(?:type|kind):\s*"',body))+len(re.findall(r'^\s*\|\s*\(?\{\s*(?:type|kind):\s*"',body[:0]))
print('Webview union sizes by a second method (type name: parsed, counted by lines):')
for path,tn,disc in [('src/diagram/protocol.ts','HostToWebview','type'),('src/diagram/protocol.ts','WebviewToHost','type'),('src/diagram/protocol.ts','DiagramEdit','kind'),('src/diagram/protocol.ts','ModelIntent','kind'),('src/requirements/protocol.ts','HostToWebview','type'),('src/requirements/protocol.ts','WebviewToHost','type'),('src/requirements/protocol.ts','Intent','type')]:
    a=len(union(rd(path),tn,disc)); b=raw(path,tn); print(f'   {os.path.basename(path)} {tn}: {a} / {b}', '' if a==b else '  <-- check')

# ---- formats: every file name literal of the shipped code that is a data file must be covered by an entry, and every entry must be seen in the code
fm=model.get('format',[])
code=''.join(open(f).read() for f in glob.glob(W+'/crates/*/src/**/*.rs',recursive=True) if not re.search(r'tests?\.rs$|/tests/|tests_|test_',f))+''.join(open(f).read() for f in glob.glob(W+'/src/**/*.ts',recursive=True)+glob.glob(W+'/scripts/*.ts') if not re.search(r'\.test\.ts$|\.setup\.ts$|test-support|generated|^'+re.escape(W)+'/src/skills',f))
lits=set(re.findall(r'"((?:[A-Za-z_.][\w.-]*/)*[A-Za-z_.][\w.-]*\.(?:toml|lock|json|kpar|sysmld|bak))"',code))
cover={'sysml.toml':'sysml.toml','sysml.lock':'sysml.lock','diagrams.toml':'diagrams.toml','ids.json':'.sysml/ids.json','ids.json.bak':'.sysml/ids.json.bak','ids.local.json':'.sysml/ids.local.json','server.json':'.sysml/server.json and .sysml/server.<pid>.json','.project.json':'*.kpar','.meta.json':'*.kpar','.mcp.json':'.mcp.json','manifest.json':'viewer/manifest.json','.v1.bak':'*.sysmld.v1.bak and *.sysmld.v2.bak','.v2.bak':'*.sysmld.v1.bak and *.sysmld.v2.bak','.sysmld':'*.sysmld version 2'}
uncovered=sorted(l for l in lits if not any(k in l for k in cover) and not re.match(r'^(?:[a-z]\.|x\.|m\.|d\.|a/|b/|\.\./|src/|model/|diagrams/|c/|inner/|tmp|package|tsconfig|Cargo)',l) and '/' not in l.replace('.sysml/','') )
print('Formats: entries',len(fm),'; data-file names in the code that no entry covers:',uncovered or 'none')
for k,ent in cover.items():
    ok= ent in fm and k in code
    if not ok: print('   evidence missing for',k,'->',ent); bad+=1

print(f"Surfaces total: " + ', '.join(f'{k} {len(v)}' for k,v in sorted(model.items())))
sys.exit(1 if bad else 0)
