#!/usr/bin/env python3
"""logical/surfaces/mcp.sysml from schemas/mcp-tools.schema.json; each tool traced to the function that answers it: the function whose doc names the tool and whose code covers the file that handles the tool."""
import json,re,sys,os,glob,subprocess
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
tools=json.load(open(W+'/schemas/mcp-tools.schema.json'))['tools']
MODS=open(W+'/crates/sysml-core/src/tools/mod.rs').read().split('pub fn call(')[1]
def handler_file(t):
    """The source file that answers the tool, found by opening the dispatch (mod.rs) and then the module's own match."""
    m=re.search(r'((?:"sysml_\w+"\s*\|?\s*)+)=>\s*\{?\s*(\w+)::call',MODS)
    for m in re.finditer(r'((?:"sysml_\w+"\s*\|?\s*)+)=>\s*\{?\s*(\w+)::call',MODS):
        if '"%s"'%t in m.group(1):
            f='crates/sysml-core/src/tools/%s.rs'%m.group(2)
            body=open(W+'/'+f).read()
            r=re.search(r'"%s"\s*=>\s*\{?\s*super::(\w+)::'%t,body)
            if r: f='crates/sysml-core/src/tools/%s.rs'%r.group(1)
            else:
                r=re.search(r'"%s"\s*=>\s*\{?\s*(\w+)::\w+\('%t,body)
                sub=W+'/crates/sysml-core/src/tools/%s/%s.rs'%(m.group(2),r.group(1)) if r else None
                if sub and os.path.exists(sub): f=sub[len(W)+1:]
            return f
    if t.startswith('sysml_physical_'): return 'crates/sysml-physical/src/tools.rs'
    for f in glob.glob(W+'/src/agent-tools/*.ts')+glob.glob(W+'/src/diagram/agent/*.ts'):
        if f.endswith('.test.ts'): continue
        if re.search(r'name:\s*"%s"'%t,open(f).read()): return f[len(W)+1:]
    return None
CATS=[('McpReadTools','Tools that read the model: files, elements, trees, relations, validation and guides.',['sysml_list_files','sysml_get_element_tree','sysml_get_element','sysml_validate','sysml_relationship_kinds','sysml_related_elements','sysml_delete_impact','sysml_shown_in','sysml_guide']),
('McpEditTools','Tools that change the model: create, rename, delete, set, relate, repair and refactor.',['sysml_create_element','sysml_set_element_properties','sysml_create_relationship','sysml_rename_element','sysml_delete_element','sysml_duplicate_element','sysml_redefine_feature','sysml_repair_element','sysml_set_visibility','sysml_find_replace','sysml_export_package','sysml_set_expression']),
('McpBehaviourTools','Tools that edit states, transitions, cases and variations.',['sysml_set_transition','sysml_state_action','sysml_add_case_member','sysml_create_variation','sysml_set_variant']),
('McpRequirementsTools','Tools that read and write requirements and their documents.',['sysml_create_requirement','sysml_requirement_part','sysml_read_requirements_document','sysml_read_verification_matrix']),
('McpDiagramTools','Tools that read, build, lay out and style diagrams.',['sysml_list_diagrams','sysml_read_diagram','sysml_create_diagram','sysml_add_to_diagram','sysml_remove_from_diagram','sysml_layout_diagram','sysml_diagram_view','sysml_show_hide_diagram_members','sysml_apply_diagram_aspect','sysml_diagram_check','sysml_build_diagrams']),
('McpDodafAndPhysicalTools','Tools that generate DoDAF documents and extract, allocate and check the physical model.',['sysml_dodaf_generate','sysml_physical_extract','sysml_physical_allocate','sysml_physical_check']),
('McpEditorTools','Tools that drive and read the open editor: state, screenshots, commands, prompts and highlights.',['sysml_get_editor_context','sysml_ui_state','sysml_ui_diagram','sysml_ui_requirements','sysml_ui_tree','sysml_ui_screenshot','sysml_ui_command','sysml_ui_answer','sysml_ui_highlight','sysml_ui_wait_for_user'])]
cat={t:c[0] for c in CATS for t in c[2]}
if set(cat)!=set(tools):
    new=sorted(set(tools)-set(cat)); gone=sorted(set(cat)-set(tools))
    raise SystemExit(('New tool(s) not in a category: %s. ' % ', '.join(new) if new else '')+('Tool(s) no longer in the contract: %s. ' % ', '.join(gone) if gone else '')+'Edit the list CATS at the top of gen_surface_mcp.py: put each new tool name into one category (a container holds at most 20 tools) and delete the removed ones.')
def props(s):
    p=s.get('properties',{}); r=set(s.get('required',[]))
    return '; '.join(k+('*' if k in r else '') for k in p) or 'none'
def short(d):
    d=d.replace('\n',' '); m=re.match(r'(.+?[.!?])(\s|$)',d); return (m.group(1) if m else d)[:300]
MANUAL0={'sysml_get_editor_context':['ReadEditorContextTool' if fn('ReadEditorContextTool') else 'ServeAgentDiagramCall']}  # the handler is in src/diagram/agent/diagram-tools.ts
MANUAL={'sysml_dodaf_generate':['GenerateDodafTool','PlanDodafViewsTool','AddDodafLibraryTool','ServeDodafGenerateTool'],'sysml_build_diagrams':['BuildDiagramListTool','BuildDiagramsForAgent']}
MANUAL.update(MANUAL0)
EDITOR_FILE='src/diagram/agent/diagram-tools.ts'
EDITOR_TOOLS=set(re.findall(r'name:\s*"(sysml_\w+)"',open(W+'/'+EDITOR_FILE).read()))
DIAG_WRITE={t for t,dd in tools.items() if 'diagram' in t and dd['readOnly'] is False}
EDITOR_SERVED=DIAG_WRITE|{'sysml_read_diagram','sysml_get_editor_context'}   # isLocalTool and needsOpenEditor of src/client/tool-routing.ts
def runs_when(t):
    if t.startswith('sysml_ui_') or t=='sysml_get_editor_context': return 'always in the extension: the server does not serve it and hands it over to the editor'
    if t=='sysml_read_diagram': return 'the core function answers for a diagram that is not open and without an image; the editor function answers when the diagram is open in an editor, or an image is asked'
    if t=='sysml_layout_diagram': return 'the editor function lays the diagram out (VS Code, the bridge, language model tools); the core function only checks the request and refuses, because only an open editor computes a layout'
    if t=='sysml_build_diagrams': return 'with an editor attached (VS Code, or the command line while VS Code is open) the editor function builds, lays out and saves; without one the core function writes the files and names the diagrams that still need a layout'
    if t=='sysml_dodaf_generate': return 'called through VS Code (hosted server, bridge, language model tools) every call stays in the extension, plan and addLibrary too: ServeDodafGenerateTool does them; called over the local socket (sysml tool) the core answers plan and addLibrary (PlanDodafViewsTool, AddDodafLibraryTool), and generating, which draws images in the editor, is handed to ServeDodafGenerateTool when an editor is attached and done by GenerateDodafTool when none is'
    if t in DIAG_WRITE: return 'called through VS Code (hosted MCP server, bridge, language model tools) the editor function runs, on an open or a closed diagram; called through the command line (sysml tool, sysml apply) the core function runs on the files'
    if t=='sysml_list_diagrams': return 'always the core function; the extension marks which diagrams are open in the answer (RouteToolCall)'
    return ''
def trace(t):
    hf=handler_file(t)
    cands=[q for q,(p,d,c) in FUNCS.items() if re.search(r'\b%s\b'%t,d) and any(glob_match(g,hf) for g in c.split('|') if g)] if hf else []
    return hf,cands
entries={}
miss=[]
for t,d in tools.items():
    hf,c=trace(t)
    tr=MANUAL.get(t) or [x.split('::')[-1] for x in c]
    if t in EDITOR_TOOLS and t not in MANUAL and t in EDITOR_SERVED:
        tr+= [q.split('::')[-1] for q,(p,d,cg) in FUNCS.items() if re.search(r'\b%s\b'%t,d) and any(glob_match(g,EDITOR_FILE) for g in cg.split('|') if g) and q.split('::')[-1] not in tr]
    if not tr: miss.append((t,hf))
    outs=props(d.get('outputSchema',{}))
    entries[t]=Entry(t,'McpTool',short(d['description']),dict(category=cat[t].replace('Mcp','').replace('Tools','').lower() or 'x',inputs=props(d['inputSchema']),outputs=outs,readOnly='true' if d['readOnly'] else 'false',runsWhen=runs_when(t)),tr)
cs=[Container(n,dd,'mcp',[entries[t] for t in ts]) for n,dd,ts in CATS]
rec=[('McpTool','One tool of the agent interface: what it needs, what it returns and whether it leaves the model unchanged.',['category','inputs','outputs','readOnly','runsWhen'])]
text,m2=emit('SurfaceMcp','The agent tools served over MCP and as language model tools: every tool of the published contract, each traced to the function that answers it.',rec,cs)
if '--stdout' in sys.argv: print(text)
else: write(out_path('mcp'),text)
for t,hf in miss: print('NOFUNCTION',t,hf)
print(len(tools),'mcp tools',file=sys.stderr)
