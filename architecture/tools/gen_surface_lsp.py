#!/usr/bin/env python3
"""logical/surfaces/lsp.sysml: the messages of the language server protocol as the server code handles or sends them (crates/sysml-ls/src)."""
import re,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
import surf_common; surf_common.PREFER.append('FnLanguageServer')
L='crates/sysml-ls/src/lib.rs'; H='crates/sysml-ls/src/hub.rs'; P='crates/sysml-ls/src/projects.rs'
# method: (direction, kind, payload, functions, files)
c2s,s2c='clientToServer','serverToClient'
M={}
def m(method,d,k,payload,fns,files): M[method]=(d,k,payload,fns,files)
m('initialize',c2s,'request','options of the client (project mode, trust, bundled libraries) -> server capabilities',['RunLanguageServer'],[L])
m('initialized',c2s,'notification','none; the server then registers its file watchers',['RunLanguageServer','WatchWorkspaceFiles'],[L])
m('shutdown',c2s,'request','none -> null; the server saves the ID files',['RunLanguageServer'],[L])
m('exit',c2s,'notification','none; the server ends',['RunLanguageServer'],[L])
m('textDocument/didOpen',c2s,'notification','document uri, version and full text',['ApplyEditorTextChanges'],[L])
m('textDocument/didChange',c2s,'notification','document uri, version and the full new text',['ApplyEditorTextChanges'],[L])
m('textDocument/didClose',c2s,'notification','document uri',['ApplyEditorTextChanges'],[L])
m('textDocument/didSave',c2s,'notification','document uri; the server marks the file clean',['ApplyEditorTextChanges'],[L])
m('workspace/didChangeWorkspaceFolders',c2s,'notification','folders added and removed',['WatchWorkspaceFiles'],[L])
m('workspace/didChangeWatchedFiles',c2s,'notification','list of changed file uris with the kind of change',['WatchWorkspaceFiles'],[L])
m('sysml/trust',c2s,'notification','trusted: true or false, the trust of the workspace',['TrustWorkspace'],[L])
m('textDocument/definition',c2s,'request','document and position -> locations of the definition',['AnswerDefinition'],[L])
m('textDocument/references',c2s,'request','document and position -> locations that refer to the element',['AnswerReferences'],[L])
m('textDocument/prepareRename',c2s,'request','document and position -> range and placeholder, or a refusal',['RenameSymbol'],[L])
m('textDocument/rename',c2s,'request','document, position and new name -> workspace edit',['RenameSymbol'],[L])
m('textDocument/hover',c2s,'request','document and position -> markdown text',['AnswerHover'],[L])
m('textDocument/completion',c2s,'request','document and position -> completion items',['AnswerCompletion'],[L])
m('textDocument/formatting',c2s,'request','document -> text edits',['AnswerFormatRequest'],[L,'crates/sysml-ls/src/format.rs'])
m('textDocument/rangeFormatting',c2s,'request','document and range -> text edits',['AnswerFormatRequest'],[L,'crates/sysml-ls/src/format.rs'])
m('textDocument/inlayHint',c2s,'request','document and range -> inlay hints',['ShowInlayHints'],[L])
m('textDocument/semanticTokens/full',c2s,'request','document -> semantic tokens',['ColorSemanticTokens'],[L])
m('textDocument/semanticTokens/range',c2s,'request','document and range -> semantic tokens',['ColorSemanticTokens'],[L])
m('textDocument/documentSymbol',c2s,'request','document -> symbol outline',['AnswerSymbols'],[L])
m('workspace/symbol',c2s,'request','query text -> symbols of the workspace',['AnswerSymbols'],[L])
m('sysml/projects',c2s,'request','none -> projects and the folders of their dependencies',['ListProjects'],[L])
m('sysml/unsaved',c2s,'request','folder -> open documents that have unsaved edits',['ReportUnsavedText'],[L])
m('sysml/tool',c2s,'request','name, arguments, trusted, open diagrams -> text, isError, structured, plan, needsEditor, tsPlan',['RunToolRequest'],[L])
m('sysml/applyOps',c2s,'request','list of operations -> result and plan, all or nothing',['RunOperationsRequest'],[H,L])
m('sysml/format',c2s,'request','project root -> format edits of every own file and the files skipped',[first('AnswerProjectFormat','FormatProjectFiles')],[L,'crates/sysml-ls/src/format.rs'])
m('model/documents',c2s,'request','uris, library flag -> element model of the documents',['AnswerDocumentsRequest'],[L])
m('model/tree',c2s,'request','parent id (none for the roots) -> child nodes',['AnswerModelRequest'],[L])
m('model/element',c2s,'request','element id -> details of the element',['AnswerModelRequest'],[L])
m('model/validate',c2s,'request','document uri (none for all) -> problems',['AnswerModelRequest'],[L])
m('model/plan',c2s,'request','edit intent and the versions it is planned against -> plan of text edits',['PlanEditIntent'],['crates/sysml-ls/src/plan.rs'])
m('model/preview',c2s,'request','edit intent -> what the edit would change',['PreviewEditIntent'],['crates/sysml-ls/src/plan.rs'])
m('model/diagram',c2s,'request','diagram uri -> elements and relations the diagram shows',['ServeDiagramModel'],['crates/sysml-ls/src/plan.rs'])
m('textDocument/publishDiagnostics',s2c,'notification','document uri and its problems',['PublishDiagnostics'],[L])
m('model/changed',s2c,'notification','documents that changed, documents affected and the new revision',['AnnounceModelChange'],[L])
m('window/showMessage',s2c,'notification','type and message, to show the user',['AnswerFormatRequest','KeepProjectIds'],['crates/sysml-ls/src/format.rs',P])
m('window/logMessage',s2c,'notification','type and message, for the log',['KeepProjectIds'],[P])
m('client/registerCapability',s2c,'request','registration of the file watchers for .sysml, .kerml, sysml.toml and sysml.lock',['WatchWorkspaceFiles'],[L])
m('sysml/applyPlan',s2c,'request','tool name and plan of edits for the editor to apply',['RelayReverseRequest'],[H])
m('sysml/uiTool',s2c,'request','name and arguments of a tool only the editor serves',['RelayReverseRequest'],[H])
EXT='the extension (through the VS Code language client)'
SOCK='local socket clients (the command line and the MCP bridge)'
SENT={ # method: (sent by, carried on)
 'initialize':(EXT+'; '+SOCK,'both: the stdio session of the extension, and each local socket (the hub answers it there)'),
 'initialized':(EXT,'the stdio session of the extension (a socket client sends none)'),
 'shutdown':(EXT+'; '+SOCK,'both'),'exit':(EXT,'the stdio session of the extension'),
 'sysml/unsaved':(SOCK,'the local socket only; the extension never sends it'),
 'sysml/applyOps':(SOCK+': sysml apply and the bridge','the local socket only; the extension never sends it'),
 'sysml/tool':(EXT+' (the tool router and the requirements export); '+SOCK+' (sysml create, rename, delete, set, relate, tool, and sysml mcp)','both'),
 'sysml/trust':(EXT,'the stdio session of the extension'),'sysml/projects':(EXT,'the stdio session of the extension'),'sysml/format':(EXT,'the stdio session of the extension'),
 'model/documents':(EXT+' (the model mirror that every view reads)','the stdio session of the extension'),
 'model/tree':(EXT+' only through its test interface (rustTree, used by test/integration/rust-core.ts). The Model view is ModelTreeProvider over the mirror built from model/documents; the header of client/model-tree.ts that calls RustTreeProvider the Model view is out of date','the stdio session of the extension'),
 'model/element':(EXT+' only through its test interface (rustTree), as model/tree','the stdio session of the extension'),
 'model/validate':(EXT+' only through its test interface (rustTree), as model/tree','the stdio session of the extension'),
 'model/plan':(EXT,'the stdio session of the extension'),'model/preview':(EXT,'the stdio session of the extension'),
 'model/diagram':(EXT+' only to log how long the server took when a diagram opens','the stdio session of the extension'),
 'textDocument/publishDiagnostics':('the server','the stdio session of the extension'),'model/changed':('the server','the stdio session of the extension'),
 'window/showMessage':('the server','the stdio session of the extension'),'window/logMessage':('the server','the stdio session of the extension'),
 'client/registerCapability':('the server (it registers its file watchers)','the stdio session of the extension'),
 'sysml/applyPlan':('the server, for a local socket client whose edit the editor must apply','the stdio session of the extension (the request starts at a socket client)'),
 'sysml/uiTool':('the server, for a local socket client whose tool only the editor serves','the stdio session of the extension (the request starts at a socket client)'),
}
G=[('LspLifecycleMessages','The messages that start and stop a language server session.',['initialize','initialized','shutdown','exit']),
 ('LspDocumentSyncMessages','The messages by which the editor tells the server about open text, files and trust.',['textDocument/didOpen','textDocument/didChange','textDocument/didClose','textDocument/didSave','workspace/didChangeWorkspaceFolders','workspace/didChangeWatchedFiles','sysml/trust']),
 ('LspLanguageFeatureRequests','The standard requests that give the editor hover, completion, navigation, rename, formatting, hints and colours.',['textDocument/definition','textDocument/references','textDocument/prepareRename','textDocument/rename','textDocument/hover','textDocument/completion','textDocument/formatting','textDocument/rangeFormatting','textDocument/inlayHint','textDocument/semanticTokens/full','textDocument/semanticTokens/range','textDocument/documentSymbol','workspace/symbol']),
 ('LspModelRequests','The requests of this product that read, plan and change the model: sysml/* and model/*.',['sysml/projects','sysml/unsaved','sysml/tool','sysml/applyOps','sysml/format','model/documents','model/tree','model/element','model/validate','model/plan','model/preview','model/diagram']),
 ('LspServerMessages','The messages the server sends to the editor.',['textDocument/publishDiagnostics','model/changed','window/showMessage','window/logMessage','client/registerCapability','sysml/applyPlan','sysml/uiTool'])]
assert sorted(sum((g[2] for g in G),[]))==sorted(M)
PR=[]
cs=[]
for n,d,ms in G:
    es=[]
    for k in ms:
        dr,kd,pl,fns,files=M[k]
        es.append(Entry(k,'LspEntry',f"The {k} {kd}, sent by {SENT.get(k,(EXT,''))[0]}.",dict(direction=dr,kind=kd,payload=pl,sentBy=SENT.get(k,(EXT,'the stdio session of the extension'))[0],carriedOn=SENT.get(k,(EXT,'the stdio session of the extension'))[1]),pick(k,fns,files,PR)))
    cs.append(Container(n,d,'lsp',es))
rec=[('LspEntry','One message of the language server protocol that the server handles or sends.',['direction','kind','payload','sentBy','carriedOn'])]
text,_=emit('SurfaceLsp','The messages between the editor and the language server: the standard ones the server implements and the sysml/* and model/* ones of this product, each traced to the function that answers or sends it.',rec,cs)
if '--stdout' in sys.argv: print(text)
else: write(out_path('lsp'),text)
for p in PR: print(*p)
print(len(M),'lsp entries',file=sys.stderr)
