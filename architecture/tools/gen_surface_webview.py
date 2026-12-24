#!/usr/bin/env python3
"""logical/surfaces/webview.sysml: every message type of every page, read from the protocol types in the source.
Each entry traces to the function that does what the message asks (not to a catch-all), and the script checks that the receiving code has a case for the message."""
import re,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
PR=[]
DP='src/diagram/protocol.ts'; RP='src/requirements/protocol.ts'; PP='src/model-service/properties.ts'
DM='src/webview/diagram/main.ts'; DE='src/diagram/diagram-editor.ts'; DC='src/diagram/commands.ts'
RM='src/webview/requirements/main.ts'; RE='src/requirements/editor.ts'; RC='src/requirements/controller.ts'
# --- what the payload names mean (the names nobody explains)
GLOSS={'requestId':'pairs an answer with its request','generation':'the number of the render the page worked on; a stale one is dropped','viewModel':'the nodes, lines and lanes to draw',
 'whole':'lay out every node, not only the ones without a stored position','keepPlaced':'nodes placed by hand keep their box','turn':'the layout may run in another direction',
 'reveal':'scroll the selection into view','focus':'put the keyboard focus on it','quiet':'show the text but do not speak it','expected':'the text the page last saw; a different one means a conflict',
 'theme':'the colours of the image','svg':'answer with the SVG text instead of a PNG','label':'the name of the edit as it appears in undo','strategy':'the layout strategy, or none for automatic'}
EXTRA={'Turns':'Turns: chosen?, asked? (how many selections of the page and of the extension the sender has counted or seen, so that the newest wins)',
 'InsideState':'InsideState: markers (nodes that have a diagram of their own), path (the levels above the canvas), canGoUp, unsaved',
 'RelationsState':'RelationsState: node, inside (what Open Inside would do), groups (rows of Connected to, Flows and Shown in)',
 'DiagramMetrics':'DiagramMetrics: the measures of the drawn diagram (nodes, edges, overlaps, overflows, diagonal segments and other counts the tests and the agent read)'}
def pay(fl,extra):
    gl=[f"{f.rstrip('?')} = {GLOSS[f.rstrip('?')]}" for f in fl if f.rstrip('?') in GLOSS]
    s=', '.join(fl+[EXTRA.get(e,e) for e in extra]) or 'none'
    return s+(' ('+'; '.join(gl)+')' if gl else '')
def present(path,t,kind):
    """The receiving code has a case for the message."""
    txt=rd(path); return re.search(r'case "%s"|(?:type|kind) === "%s"|(?:type|kind) !== "%s"'%(t,t,t),txt) is not None
NOTES={'requirements viewChanged':' The host only keeps the view, which the agent UI driver reads.','requirements announced':' The host only keeps the last announcement, which sysml_ui_state reports.','requirements error':' The host only keeps the error, to explain a timeout of an agent request.',
 'diagram typeSuggestionsResult':' It fills the choice list of the type field in the Properties panel.','diagram nameCheck':' The host answers whether a name is free and suggests one.'}
def mk(page,dr,items,over,default,prefix='',recv=None):
    es=[]
    for t,fl,ex in items:
        fns,files,*note=over.get(t,default)
        nm=prefix+t
        doc=f"The {nm} message of the {page} page ({'host to page' if dr=='hostToPage' else 'page to host'})."+NOTES.get(f"{page} {nm}",'')
        if recv and not present(recv,t,None): PR.append(('NOCASE',f"{page} {nm}",recv,t))
        es.append(Entry(f"{page} {nm}",'WebviewMessage',doc,dict(page=page,direction=dr,payload=pay(fl,ex)),pick(f"{page} {nm}",fns,files,PR)))
    return es
cs=[]
def add(name,doc,es):
    assert len(es)<=20,(name,len(es))
    cs.append(Container(name,doc,'webview',es))
def part(items,names,keep=True): return [x for x in items if (x[0] in names)==keep]
d_h2p=union(rd(DP),'HostToWebview','type'); d_p2h=union(rd(DP),'WebviewToHost','type')
d_edit=union(rd(DP),'DiagramEdit','kind'); d_intent=union(rd(DP),'ModelIntent','kind')
P='src/webview/diagram/'
# --- diagram page: messages the page handles (src/webview/diagram/main.ts) -> the function that does the work
dpage={'viewSettings':(['KeepViewChoices'],[DM]),'panels':(['ResizeAndHidePanels'],[P+'panels.ts']),'render':(['DrawDiagram'],[P+'renderer.ts']),
 'copyImage':(['ExportPageAsPng','ExportDiagramImage'],[DM]),'exportPng':(['ExportPageAsPng','ExportDiagramImage'],[DM]),'getMetrics':(['ReportDrawnMetrics'],[DM]),
 'command':(['HandleHostMessages'],[DM]),'layoutGroups':(['PlaceLayoutGroups'],[P+'layout-groups.ts']),'resetHover':(['HandleHostMessages'],[DM]),'select':(['SelectAndMoveNodes'],[P+'interaction.ts']),
 'inside':(['ShowDrillDownPath'],[P+'path-strip.ts']),'relations':(['ShowNodeProperties'],[P+'relations.ts']),'testGesture':(['RunTestGesture'],[DM]),
 'highlight':(['HighlightForTutor'],['src/webview/shared/highlight.ts']),'clearHighlights':(['HighlightForTutor'],['src/webview/shared/highlight.ts']),
 'typeSuggestionsResult':(['ShowNodeProperties'],[P+'tools.ts']),'nameCheckResult':(['EditLabelInline'],[P+'inline-input.ts']),
 'notice':(['AnnounceToScreenReader'],['src/webview/shared/announce.ts']),'editDone':(['AnnounceToScreenReader'],['src/webview/shared/announce.ts']),
 'editApplied':(['AnnounceToScreenReader','DrawDiagram'],['src/webview/shared/announce.ts',P+'renderer.ts']),'editRejected':(['AnnounceToScreenReader','DrawDiagram'],['src/webview/shared/announce.ts',P+'renderer.ts'])}
# --- messages the host handles (src/diagram/diagram-editor.ts)
dhost={'ready':(['OpenDiagramEditor'],[DE]),'panels':(['RememberPanelChoices'],[DE]),'openInside':(['NavigateDrillDown'],[DC]),'goUp':(['NavigateDrillDown'],[DC]),'openLevel':(['NavigateDrillDown'],[DC]),
 'saveDiagram':(['SaveDiagram'],[DE]),'openRelation':(['ShowInDiagram'],[DC]),'openShown':(['ShowInDiagram'],[DC]),'rendered':(['TimeDiagramOpen'],['src/diagram/open-phases.ts']),
 'layoutChanged':(['TrackDiagramDirtyState'],['src/diagram/session.ts']),'crossings':(['StoreDrawnCrossings'],['src/diagram/crossing-store.ts']),
 'edit':(['RejectStaleEdit','EditDiagramLayout'],[DE,'src/diagram/edits.ts']),'selection':(['FollowSelectionIntoTree'],['src/diagram/selection-follow.ts']),
 'model':(['CheckPageIntent','EditModelFromDiagram'],['src/diagram/intent-check.ts',DE]),'nameCheck':(['NameNewElement'],['src/diagram/naming.ts']),
 'draft':(['KeepOpenFieldDraft'],[DE]),'nodeCommand':(['ApplyNodeCommand'],[DE]),'relink':(['RelinkUnresolvedEntry'],[DE]),'dropElements':(['AddElementsToDiagram'],[DC]),
 'pngResult':(['SaveDiagramAsImage','RenderDiagramImage'],[DE,'src/diagram/agent-service.ts']),'copyResult':(['SaveDiagramAsImage'],[DE]),
 'metricsResult':(['ServeAgentDiagramCall'],['src/diagram/agent-service.ts']),'gestureResult':(['RunGestureForAgent'],['src/diagram/gesture-drop.ts'])}
HD=(['HandleWebviewIntent'],[DE])
H_DRAW=['render','viewSettings','panels','select','inside','relations','layoutGroups','resetHover','command']
P_NAV=['ready','panels','openInside','goUp','saveDiagram','openLevel','openRelation','openShown','openAsText','error','rendered','layoutChanged','crossings','announced','hover','selection']
add('DiagramHostToPageDrawMessages','Messages the extension sends to the diagram page to draw, select, lay out and run a command.',mk('diagram','hostToPage',part(d_h2p,H_DRAW),dpage,(['HandleHostMessages'],[DM]),recv=DM))
add('DiagramHostToPageReplyMessages','Messages the extension sends to the diagram page to ask for images, metrics and test gestures, to answer its questions and to tell it the result of an edit.',mk('diagram','hostToPage',part(d_h2p,H_DRAW,False),dpage,(['HandleHostMessages'],[DM]),recv=DM))
add('DiagramPageToHostReportMessages','Messages the diagram page sends to the extension to open, navigate, save and report what it drew and what the user selected.',mk('diagram','pageToHost',part(d_p2h,P_NAV),dhost,HD,recv=DE))
add('DiagramPageToHostRequestMessages','Messages the diagram page sends to the extension to ask for an edit, a name check, suggestions, a dropped element and the results of image and test requests.',mk('diagram','pageToHost',part(d_p2h,P_NAV,False),dhost,HD,recv=DE))
dedit={'layout':(['EditDiagramLayout'],['src/diagram/edits.ts']),'autoLayout':(['EditDiagramLayout'],['src/diagram/edits.ts']),'edgeLayout':(['EditDiagramLayout'],['src/diagram/edits.ts']),'remove':(['EditDiagramLayout'],['src/diagram/edits.ts']),
 'style':(['ApplyStyleAndVisibility'],['src/diagram/style.ts']),'compartments':(['ApplyStyleAndVisibility'],['src/diagram/style.ts']),'frameText':(['ApplyStyleAndVisibility'],['src/diagram/style.ts']),'groups':(['EditLayoutGroups'],['src/diagram/groups.ts'])}
add('DiagramEditKinds','The kinds of layout edit a diagram page sends in an edit message; each one changes the diagram file only, never the model.',mk('diagram','pageToHost',d_edit,dedit,HD,prefix='edit.',recv=DE))
# the 19 model intents: each to the function that does it
EM=(['EditModelFromDiagram'],[DE])
dint={k:EM for k in ['add','connect','relate','connectNew','connectNewLifeline','reconnect','setTransition','redefine','addItem','stateAction','addTransition','setDirection','rename','setProperties','nest']}
dint.update({'deleteFromModel':(['DeleteDiagramSelectionFromModel'],[DE]),'duplicate':(['DuplicateDiagramSelection'],[DE]),'shownIn':(['ShowInDiagram'],[DC]),'goToDefinition':(['HandleWebviewIntent'],[DE])})
add('DiagramModelIntentKinds','The kinds of model edit a diagram page asks for in a model message; the host asks for missing values, runs the edit and saves the text at once.',mk('diagram','pageToHost',d_intent,dint,EM,prefix='model.',recv=DE))
# --- requirements page
r_h2p=union(rd(RP),'HostToWebview','type'); r_p2h=union(rd(RP),'WebviewToHost','type'); r_int=union(rd(RP),'Intent','type')
ra=lambda *n: first(*n)
RS='src/webview/requirements/selection.ts'
rpage={'render':(['DrawRequirementsDocument','DrawVerificationMatrix','DrawConfigurationsTable','DrawRequirementsTable'],[RM,'src/webview/requirements/matrix-view.ts','src/webview/requirements/configurations-view.ts']),
 'notice':(['AnnounceRequirementsChanges'],[RM]),'editDone':(['AnnounceRequirementsChanges'],[RM]),
 'reveal':(['ReportRequirementSelection','KeepRequirementsPageState'],[RS,RM]),
 'getMetrics':(['ReportRequirementsPageMetrics'],[RM]),'exportPng':(['ExportRequirementsPagePng'],[RM]),'testGesture':(['PerformRequirementsPageGesture'],[RM]),
 'highlight':(['SpotlightRequirementsElement'],[RM]),'clearHighlights':(['SpotlightRequirementsElement'],[RM]),'setView':(['KeepRequirementsPageState'],[RM]),
 'testWidth':(['PerformRequirementsPageGesture'],[RM]),'conflict':(['EditRequirementFields'],[RM])}
# page to host: what each one does in editor.ts (onMessage): ready renders; selected is followed into the tree and remembered for the agent; the others are kept for the agent tools
rhost={'ready':(['PublishRequirementsState'],[RE]),
 'viewChanged':(['KeepRequirementsPageState'],[RM]),   # the host only stores the view (read by the agent UI driver)
 'announced':(['AnnounceRequirementsChanges','ReadUiState'],[RM,'src/agent-tools/ui-tools.ts']),   # the host keeps the last announcement for sysml_ui_state
 'selected':(['ReportRequirementSelection','FollowSelectionAcrossViews','TrackEditorSelection'],[RS,'src/extension.ts']),
 'error':(['DriveEditorUi'],['src/agent-ui-driver.ts']),   # the host keeps the page errors to explain a timeout of an agent request
 'intent':(['GuardRequirementsMessage','ApplyRequirementIntent'],['src/requirements/intent-guard.ts',RC]),
 'metricsResult':(['ReportRequirementsPageMetrics','ReadUiState'],[RM,'src/agent-tools/ui-tools.ts']),
 'pngResult':(['ExportRequirementsPagePng','TakeScreenshot'],[RM,'src/agent-tools/ui-tools.ts']),
 'gestureResult':(['PerformRequirementsPageGesture','DriveEditorUi'],[RM,'src/agent-ui-driver.ts'])}
add('RequirementsHostToPageMessages','Messages the extension sends to the requirements page.',mk('requirements','hostToPage',r_h2p,rpage,(['DrawRequirementsDocument'],[RM]),recv=RM))
add('RequirementsPageToHostMessages','Messages the requirements page sends to the extension.',mk('requirements','pageToHost',r_p2h,rhost,(['OpenRequirementsEditor'],[RE]),recv=RE))
R_DOC=['setHeading','setParagraph','addSection','addParagraph','moveSection','deleteSection','exportDocument']
rint={'exportMatrix':(['ExportVerificationMatrix'],[RE]),'exportDocument':(['ExportRequirementsMarkdown'],[RE]),'navigate':(['OpenElementSource','ShowInDiagram'],['src/extension.ts','src/diagram/commands.ts']),'openArtifact':(['OpenRequirementArtifact'],[RC])}
RI=(['ApplyRequirementIntent'],[RC])
add('RequirementsDocumentIntentKinds','The kinds of intent a requirements page sends to edit the sections and paragraphs of the document view.',mk('requirements','pageToHost',part(r_int,R_DOC),rint,RI,prefix='intent.',recv=RC))
add('RequirementsTableIntentKinds','The kinds of intent a requirements page sends to edit requirements, their relations and parts, and to export the matrix; the host checks each one and changes the model through the model service.',mk('requirements','pageToHost',part(r_int,R_DOC,False),rint,RI,prefix='intent.',recv=RC))
# --- properties and search
PH='src/tree/properties-view.ts'; PM='src/webview/properties/main.ts'
p_h2p=union(rd(PP),'PropertiesToWeb','type'); p_p2h=union(rd(PP),'PropertiesToHost','type')
pover={'ready':(['ShowPropertiesPanel'],[PH]),'navigate':(['OpenElementSource'],['src/extension.ts']),'openShown':(['ShowInDiagram'],['src/diagram/commands.ts'])}
pes=mk('properties','hostToPage',p_h2p,{},(['BuildPropertiesState'],[PP]))+mk('properties','pageToHost',p_p2h,pover,(['ApplyPropertiesEdit'],[PP]))
s_p2h=sorted(set(re.findall(r'postMessage\(\{\s*type:\s*"(\w+)"',rd('src/webview/search/main.ts'))))
s_h2p=sorted(set(re.findall(r'webview\.postMessage\(\{\s*type:\s*"(\w+)"',rd('src/tree/search-view.ts'))))
SP='src/tree/search-view.ts'
ses=mk('search','hostToPage',[(t,['text'],[]) for t in s_h2p],{},(['SearchTree'],[SP]))+mk('search','pageToHost',[(t,['text'] if t=='query' else [],[]) for t in s_p2h],{},(['SearchTree'],[SP]))
add('PropertiesAndSearchMessages','Messages of the Properties panel and the search box of the sidebar, in both directions.',pes+ses)
ome=[Entry('markdown preview data-sysml-vm','WebviewMessage','The Markdown preview page receives its diagrams as attributes in the page, not as messages.',dict(page='markdown preview',direction='pluginToPage',payload='the placeholder element carries data-sysml-vm (the diagram view model) and data-sysml-report; the page posts no message'),pick('markdown preview',['DrawPreviewDiagrams'],['src/webview/markdown/preview.ts'],PR)),
 Entry('viewer address','WebviewMessage','The viewer page is addressed by the part of the web address after #; it exchanges no messages.',dict(page='viewer',direction='addressToPage',payload='#/<case>/<diagram>/<item>, each part one percent-encoded segment; the data is fetched from ../<case>/viewer/'),pick('viewer address',['ResolveViewerAddress'],['src/webview/viewer/router.ts'],PR))]
add('PagesWithoutMessages','The Markdown preview page and the viewer page: how they get their input, as they post no messages.',ome)
rec=[('WebviewMessage','One message type between the extension and a page (a webview), or the input of a page that has no messages.',['page','direction','payload'])]
text,_=emit('SurfaceWebview','The messages between the extension and its pages, in both directions, as defined by the protocol types of each page, each traced to the function that does what the message asks.',rec,cs)
if '--stdout' in sys.argv: print(text)
else: write(out_path('webview'),text)
for p in PR: print(*p)
print(sum(len(c.entries) for c in cs),'webview entries',file=sys.stderr)
