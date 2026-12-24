#!/usr/bin/env python3
"""logical/surfaces/vscode.sysml from package.json (contributes) and the code that registers each entry."""
import json,re,sys,os,glob
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
pkg=json.load(open(W+'/package.json')); C=pkg['contributes']
PROBLEMS=[]
def js(v): return json.dumps(v,ensure_ascii=False,separators=(',',':')) if not isinstance(v,str) else v
# ---------- commands
cmds=C['commands']; ids=[c['command'] for c in cmds]
menus=C['menus']; keys=C['keybindings']
def menus_of(i):
    out=[]
    for loc,items in menus.items():
        for it in items:
            if it['command']==i:
                out.append(f"{loc}: {it.get('group','(no group)')}" + (f" when {it['when']}" if it.get('when') else ''))
    return '; '.join(out) or 'none'
def key_of(i):
    return '; '.join(f"{k['key']}{(' ('+k['mac']+' on Mac)') if 'mac' in k else ''} when {k['when']}" for k in keys if k['command']==i) or 'none'
# family table: container -> [(id, functions, files)]
D='src/diagram/'
ME='src/model-service/commands.ts'
fam=[]
def F(container,doc,items): fam.append((container,doc,items))
MC=[ME,'src/model-service/interactive.ts']
F('VsCodeModelEditCommands','Commands that change the model from the Model tree or the command palette.',
 [(i,[f],MC) for i,f in [('sysml.tree.addChild','AddChildCommand'),('sysml.tree.rename','RenameElementCommand'),('sysml.findReplace','FindReplaceCommand'),('sysml.tree.convert','ConvertKindCommand'),('sysml.tree.redefine','RedefineFeatureCommand'),('sysml.tree.replaceReference','ReplaceReferenceCommand'),('sysml.tree.setType','SetTypeCommand'),('sysml.tree.reverse','ReverseRelationshipCommand'),('sysml.tree.createRelationship','CreateRelationshipCommand'),('sysml.tree.editExpression','EditExpressionCommand'),('sysml.tree.duplicate','DuplicateElementsCommand'),('sysml.tree.delete','DeleteElementCommand'),('sysml.tree.exportPackage','ExportPackageCommand'),('sysml.tree.importPackage','ImportPackageCommand')]])
F('VsCodeTreeCommands','Commands of the Model tree and its search: files, folders, libraries, navigation and search.',
 [('sysml.tree.newFile',['StartNewFileOrFolder','CreateFileOrFolder'],['src/extension.ts']),('sysml.tree.newFolder',['StartNewFileOrFolder','CreateFileOrFolder'],['src/extension.ts']),
  ('sysml.tree.newFromTemplate',['NewFromTemplateCommand','OfferFileTemplates'],[ME]),('sysml.tree.deleteFile',['DeleteFileCommand'],[ME]),
  ('sysml.libraries.addFolder',['AddLibraryFolder'],['src/tree/library-commands.ts']),
  ('sysml.tree.refresh',['RefreshModel','RefreshModelTree'],['src/extension.ts']),('sysml.tree.changeView',['ChangeModelViewFilter'],['src/extension.ts']),
  ('sysml.goToDefinition',['OpenElementSource'],['src/extension.ts']),('sysml.tree.openRelated',['OpenElementSource'],['src/extension.ts']),
  ('sysml.searchUnder',['SearchWithinElement'],['src/extension.ts']),('sysml.search.next',['StepSearchResults'],['src/extension.ts']),('sysml.search.previous',['StepSearchResults'],['src/extension.ts']),('sysml.tree.clearSearch',['ClearSearch'],['src/extension.ts'])])
F('VsCodeDiagramFileCommands','Commands that create, open, navigate, save and build diagrams, and that act on the model from the open diagram.',
 [('sysml.newDiagram',['CreateNewDiagram'],[D+'commands.ts']),('sysml.showInDiagram',['ShowInDiagram'],[D+'commands.ts']),('sysml.shownIn',['ShowInDiagram','FindWhereElementIsShown'],[D+'commands.ts']),
  ('sysml.addToActiveDiagram',['AddElementsToDiagram'],[D+'commands.ts']),('sysml.diagrams.build',['BuildDiagramsCommand'],[D+'build-command.ts']),
  ('sysml.diagram.openInside',['NavigateDrillDown'],[D+'commands.ts']),('sysml.diagram.goUp',['NavigateDrillDown'],[D+'commands.ts']),('sysml.diagram.back',['NavigateDrillDown','NavigateDiagramHistory'],[D+'commands.ts']),('sysml.diagram.forward',['NavigateDrillDown','NavigateDiagramHistory'],[D+'commands.ts']),
  ('sysml.diagram.autoLayout',['RunDiagramPageCommand','LayoutDiagramNodes'],[D+'commands.ts']),('sysml.diagram.saveImage',['SaveDiagramAsImage','ExportDiagramImage'],[D+'diagram-editor.ts']),('sysml.diagram.copyImage',['SaveDiagramAsImage','ExportDiagramImage'],[D+'diagram-editor.ts']),
  ('sysml.diagram.duplicate',['DuplicateDiagramSelectionCommand','DuplicateDiagramSelection'],[ME,D+'diagram-editor.ts']),('sysml.diagram.deleteImpact',['ShowDeleteImpactCommand','DeleteDiagramSelectionFromModel'],[ME,D+'diagram-editor.ts']),('sysml.diagram.deleteFromModel',['DeleteFromModelCommand','DeleteDiagramSelectionFromModel'],[ME,D+'diagram-editor.ts'])])
PG='src/webview/diagram/main.ts'
F('VsCodeDiagramViewCommands','Commands that switch parts of the diagram view on and off.',
 [('sysml.diagram.toggleSnap',['RunDiagramPageCommand','HandleHostMessages'],[D+'commands.ts']),('sysml.diagram.toggleHelperLines',['RunDiagramPageCommand','HandleHostMessages'],[D+'commands.ts']),
  ('sysml.diagram.toggleFocus',['RunDiagramPageCommand','FocusOnSelection'],[D+'commands.ts']),('sysml.diagram.toggleZoomDetail',['RunDiagramPageCommand','ReduceDetailWhenZoomedOut'],[D+'commands.ts']),
  ('sysml.diagram.togglePalette',['RunDiagramPageCommand','HandleHostMessages'],[D+'commands.ts']),('sysml.diagram.toggleProperties',['RunDiagramPageCommand','HandleHostMessages'],[D+'commands.ts']),
  ('sysml.diagram.showShortcuts',['RunDiagramPageCommand','HandleHostMessages'],[D+'commands.ts']),('sysml.diagram.toggleLegend',['ToggleLegendAndSwimlanes'],[D+'diagram-editor.ts']),('sysml.diagram.toggleSwimlanes',['ToggleLegendAndSwimlanes','DrawSwimlanes'],[D+'diagram-editor.ts'])])
OPEN=[D+'commands.ts']
F('VsCodeDiagramVisibilityCommands','Commands that style nodes and decide which nodes and members the diagram shows.',
 [('sysml.diagram.'+n,[f],[D+'diagram-editor.ts',D+'style-commands.ts',D+'visibility-commands.ts']) for n,f in [('showHideParts','ApplyNodeCommand'),('displayRelated','ApplyNodeCommand'),('styleNodes','StyleDiagramNodes'),('setFrame','StyleDiagramNodes'),('setLegend','StyleDiagramNodes'),('setBanner','StyleDiagramNodes')]+[(x,'ControlNodeVisibility') for x in ['hideNodes','fadeNodes','unfadeNodes','pinNodes','unpinNodes','showHiddenNodes','hideContent','showValuedContent','resetContent','filterNodes','exposePackage','displayPaths','toggleIcons','toggleInherited']]])
grp=['groupForLayout','addToGroup','removeFromGroup','ungroup','renameGroup','setGroupLayout','setLayoutStrategy']
F('VsCodeDiagramGroupCommands','Commands that group nodes for layout, select alike nodes and copy and paste nodes.',[('sysml.diagram.'+n,['ManageLayoutGroups'],[D+'group-commands.ts']) for n in grp]+[('sysml.diagram.selectSameKind',['ControlNodeVisibility'],[D+'visibility-commands.ts']),('sysml.diagram.selectSameOwner',['ControlNodeVisibility'],[D+'visibility-commands.ts']),('sysml.diagram.copyNodes',['CopyPasteDiagramNodes'],[D+'clipboard.ts']),('sysml.diagram.pasteNodes',['CopyPasteDiagramNodes'],[D+'clipboard.ts'])])
al=['alignLeft','alignRight','alignTop','alignBottom','alignCenter','alignMiddle','distributeHorizontally','distributeVertically','arrangeRow','arrangeColumn','arrangeGrid','sameWidth','sameHeight','sameSize']
F('VsCodeDiagramAlignCommands','Commands that align, distribute, arrange and resize the selected nodes.',[('sysml.diagram.'+n,['RunDiagramPageCommand','AlignAndArrangeNodes'],OPEN) for n in al])
F('VsCodeDiagramAspectCommands','Commands that save, apply, clear and delete a named view of a diagram.',[('sysml.diagram.'+n,['ManageDiagramAspects'],[D+'diagram-editor.ts']) for n in ['saveAspect','applyAspect','clearAspect','deleteAspect']])
F('VsCodeProjectCommands','Commands that set up a project and format it.',[('sysml.initProject',['InitialiseProjectCommand'],['src/client/project-commands.ts']),('sysml.formatProject',['FormatProjectCommand'],['src/client/format-host.ts']),('sysml.listUnformattedFiles',['ListUnformattedFiles'],['src/client/format-host.ts'])])
F('VsCodeRequirementsAndDodafCommands','Commands that open the requirements editor and its tables and that add libraries and generate the DoDAF document.',
 [('sysml.openRequirementsEditor',['OpenRequirementsEditor'],['src/requirements/commands.ts']),('sysml.openConfigurationsTable',['OpenConfigurationsTable'],['src/requirements/commands.ts']),('sysml.copyDocumentAnnotations',['CopyDocumentAnnotations'],['src/requirements/commands.ts']),
  ('sysml.dodaf.generate',['RunGenerateCommand'],['src/dodaf/commands.ts']),('sysml.dodaf.addLibrary',['AddDodafLibrary'],['src/dodaf/commands.ts']),('sysml.nasaSe.addLibrary',['AddNasaSeLibrary'],['src/dodaf/commands.ts'])])
byid={c['command']:c for c in cmds}
seen=set(); cs=[]
for cont,doc,items in fam:
    es=[]
    for i,fnames,files in items:
        assert i in byid,i; assert i not in seen,i; seen.add(i); c=byid[i]
        tr=pick(i,fnames,files,PROBLEMS)
        es.append(Entry(i,'VsCodeCommand',c['title'].rstrip('.…').strip()+'.' if False else f"{c['title']}: command of the {c.get('category','SysML')} category.",dict(title=c['title'],category=c.get('category','(none)'),enablement=c.get('enablement','always'),menus=menus_of(i),keybinding=key_of(i)),[q for q in tr]))
    cs.append(Container(cont,doc,'vscode',es))
assert seen==set(ids),(set(ids)-seen,seen-set(ids))
# ---------- settings
props=C['configuration']['properties']
S={ # setting -> (functions, files)
 'sysml.server.path':(['LocateServerBinary'],['src/client/core-setting.ts']),
 'sysml.exclude':(['SelectModelFiles'],['src/client/workspace-files.ts']),
 'sysml.libraryPaths':(['PassServerOptions'],['src/client/project-options.ts']),
 'sysml.project.ignoreManifest':(['PassServerOptions'],['src/client/project-options.ts']),
 'sysml.project.separateModels':(['PassServerOptions'],['src/client/project-options.ts']),
 'sysml.libraries.folders':(['AddLibraryFolder','HideLibraryContent'],['src/tree/library-commands.ts','src/tree/filters.ts']),
 'sysml.agent.channels':(['RegisterAgentChannels'],['src/agent-channels.ts']),
 'sysml.agent.tutor':(['GateUiControl'],['src/agent-tools/ui-support.ts']),
 'sysml.agent.uiControl':(['DriveEditorUi','GateUiControl'],['src/agent-ui-driver.ts','src/agent-tools/ui-support.ts']),
 'sysml.tree.followCursor':(['FollowCursorInTree','FollowSelectionIntoTree'],['src/tree/tree-provider.ts',D+'diagram-editor.ts']),
}
for k in props:
    if k.startswith('sysml.inlayHints.'): S[k]=(['PassServerOptions','ShowInlayHints'],['src/client/index.ts','crates/sysml-ls/src/lib.rs'])
    if k.startswith('sysml.diagram.lint.') or k in('sysml.diagram.maxElements',): S[k]=(['LintDiagram'],[D+'lint.ts'])
    if k in('sysml.diagram.imageTheme','sysml.diagram.zoomDetail','sysml.diagram.focusSelected'): S[k]=(['SaveDiagramAsImage' if k=='sysml.diagram.imageTheme' else 'OpenDiagramEditor'],[D+'diagram-editor.ts'])
    if k=='sysml.diagram.quickHandles': S[k]=(['CreateNewDiagram'],[D+'commands.ts'])
    if k in('sysml.tree.sort','sysml.tree.qualifiedNames','sysml.tree.relations','sysml.tree.expressionInternals','sysml.tree.structure','sysml.tree.showMemberships','sysml.tree.showStandardLibraries','sysml.tree.showUserLibraries','sysml.tree.showRootNamespaces','sysml.tree.selectInDiagrams'): S[k]=(['BuildModelTree','FilterModelTree'],['src/tree/options.ts','src/tree/tree-model.ts','src/tree/filters.ts'])
assert set(S)==set(props),(set(props)-set(S),set(S)-set(props))
def sdoc(v): return v.get('description','').split('. ')[0].replace('\n',' ').rstrip('.')+'.'
sgroups=[('VsCodeProjectSettings','Settings of the server, the files of the model, libraries and the project manifest.',lambda k:k in('sysml.server.path','sysml.exclude','sysml.libraryPaths','sysml.libraries.folders') or k.startswith('sysml.project.')),
 ('VsCodeLanguageSettings','Settings of the editor features of the language server: inlay hints.',lambda k:k.startswith('sysml.inlayHints.')),
 ('VsCodeDiagramSettings','Settings of the diagram editor and its lint.',lambda k:k.startswith('sysml.diagram.')),
 ('VsCodeTreeSettings','Settings of the Model tree.',lambda k:k.startswith('sysml.tree.')),
 ('VsCodeAgentSettings','Settings that let agents use and drive the editor.',lambda k:k.startswith('sysml.agent.'))]
done=set()
for n,d,f in sgroups:
    es=[]
    for k,v in props.items():
        if f(k) and k not in done:
            done.add(k); fns,files=S[k]
            es.append(Entry(k,'VsCodeSetting',sdoc(v),dict(type=js(v.get('type')) + (f" of {js(v['items']['type'])}" if v.get('type')=='array' and 'items' in v else '') + (f" one of {js(v['enum'])}" if 'enum' in v else ''),defaultValue=js(v.get('default'))),pick(k,fns,files,PROBLEMS)))
    cs.append(Container(n,d,'vscode',es))
assert done==set(props),set(props)-done
# ---------- views, editors, menus, bindings, languages, walkthroughs, other contributions
views=C['views']['sysml']; vc=C['viewsContainers']['activitybar']
VF={'sysmlSearch':(['SearchTree'],['src/tree/search-view.ts']),'sysmlModel':(['BuildModelTree'],['src/tree/tree-provider.ts']),'sysmlDiagramOutline':(['ShowDiagramOutline'],['src/tree/outline-view.ts']),'sysmlProperties':(['ShowPropertiesPanel'],['src/tree/properties-view.ts'])}
ve=[]
for v in views:
    fns,files=VF[v['id']]
    ve.append(Entry(v['id'],'VsCodeView',f"The {v['name']} view in the SysML activity bar.",dict(name=v['name'],type=v.get('type','tree'),container='sysml',initialSize=v.get('initialSize',''),condition=v.get('when','always')),pick(v['id'],fns,files,PROBLEMS)))
for c in vc: ve.append(Entry(c['id'],'VsCodeView',f"The {c['title']} activity bar container that holds the views.",dict(name=c['title'],type='activity bar container',container='activity bar',initialSize='',condition='always'),pick(c['id'],['DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
for w in C['viewsWelcome']: ve.append(Entry('viewsWelcome '+w['view'],'VsCodeView',f"The text shown in the {w['view']} view when {w['when']}.",dict(name=w['view'],type='welcome text',container='sysml',initialSize='',condition=w['when']),pick('viewsWelcome',['DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
cs.append(Container('VsCodeViews','The views of the SysML activity bar, the container that holds them and the text of an empty view.','vscode',ve))
ed=[]
for e in C['customEditors']: ed.append(Entry(e['viewType'],'VsCodeEditor',f"The {e['displayName']} editor opens {', '.join(s['filenamePattern'] for s in e['selector'])} files.",dict(displayName=e['displayName'],selector=', '.join(s['filenamePattern'] for s in e['selector']),priority=e['priority']),pick(e['viewType'],['OpenDiagramEditor'],[D+'diagram-editor.ts'],PROBLEMS)))
cs.append(Container('VsCodeEditors','The custom editors of the extension.','vscode',ed))
# menu groups
mg={}
for loc,items in menus.items():
    for it in items:
        g=it.get('group','(no group)').split('@')[0]
        mg.setdefault((loc,g),[]).append(it)
mge=[]
for (loc,g),items in mg.items():
    cmdl='; '.join(f"{it['command']}" + (f" when {it['when']}" if it.get('when') else '') + (f" [{it['group'].split('@')[1]}]" if '@' in it.get('group','') else '') for it in items)
    cond=sorted({it.get('when','always') for it in items})
    nm=f"{loc} {g}"
    mge.append(Entry(nm,'VsCodeMenuGroup',f"The {g} group of the {loc} menu, with {len(items)} commands.",dict(location=loc,group=g,count=str(len(items)),commands=cmdl,conditions=' | '.join(cond)[:900]),pick(nm,['DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
for i in range(0,len(mge),20): cs.append(Container('VsCodeMenuGroups' if len(mge)<=20 else f'VsCodeMenuGroups{i//20+1}','The menu groups the extension adds to VS Code menus, with their commands and conditions.','vscode',mge[i:i+20]))
# keybindings
kb=[]
for k in keys:
    kb.append(Entry(f"{k['key']} {k['command']}",'VsCodeKeybinding',f"The key {k['key']} runs {k['command']}.",dict(key=k['key'],mac=k.get('mac',k['key']),command=k['command'],condition=k['when']),pick(k['command'],next(f for c,d,items in fam for i,f,fl in items if i==k['command']) if False else [[f for c,d,items in fam for i,f,fl in items if i==k['command']][0][0]],[[fl for c,d,items in fam for i,f,fl in items if i==k['command']][0][0]],PROBLEMS)))
cs.append(Container('VsCodeKeybindings','The keyboard shortcuts of the extension.','vscode',kb))
# languages, grammars, walkthroughs, other contributions
lg=[]
for l in C['languages']: lg.append(Entry('language '+l['id'],'VsCodeLanguage',f"The {l['aliases'][0]} language for {', '.join(l['extensions'])} files.",dict(id=l['id'],aliases=', '.join(l['aliases']),extensions=', '.join(l['extensions']),configuration=l.get('configuration','(none)')),pick(l['id'],['HighlightSyntax','DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
for g in C['grammars']: lg.append(Entry('grammar '+g['scopeName'],'VsCodeLanguage',f"The TextMate grammar that colours {g['language']} text.",dict(id=g['language'],aliases=g['scopeName'],extensions='',configuration=g['path']),pick(g['scopeName'],['HighlightSyntax','DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
cs.append(Container('VsCodeLanguages','The languages and syntax grammars of the extension.','vscode',lg))
wk=[]
for w in C['walkthroughs']:
    wk.append(Entry(w['id'],'VsCodeWalkthrough',w['description'],dict(title=w['title'],steps='; '.join(f"{s['id']}: {s['title']}" for s in w['steps']),stepCount=str(len(w['steps']))),pick(w['id'],['OfferWalkthroughs','DeclareContributions'],['package.json','src/extension.ts','media/walkthroughs/model-tree.md'],PROBLEMS)))
cs.append(Container('VsCodeWalkthroughs','The guided walkthroughs of the Get Started page.','vscode',wk))
oth=[]
mlt=C['languageModelTools']
oth.append(Entry('languageModelTools',  'VsCodeContribution','The agent tools offered to VS Code language model chat; they are the tools of the MCP surface.',dict(count=str(len(mlt)),names=', '.join(t['name'] for t in mlt),detail='each has a name, a model description, an input schema and a condition on sysml.agent.channels'),pick('languageModelTools',['ServeLanguageModelTools','DeclareContributions'],['src/agent-integration.ts','package.json','src/extension.ts'],PROBLEMS)))
for m in C['mcpServerDefinitionProviders']: oth.append(Entry('mcpServerDefinitionProviders '+m['id'],'VsCodeContribution',f"Lets VS Code find the SysML Editor MCP server ({m['label']}).",dict(count='1',names=m['id'],detail=m['label']),pick(m['id'],['RegisterHostedMcpServer'],['src/agent-integration.ts'],PROBLEMS)))
oth.append(Entry('markdown preview','VsCodeContribution','Adds linked diagrams to the built-in Markdown preview.',dict(count='3',names='markdown.markdownItPlugins; markdown.previewScripts; markdown.previewStyles',detail=js({'scripts':C['markdown.previewScripts'],'styles':C['markdown.previewStyles']})),pick('markdown preview',['MarkLinkedDiagrams','DeclareContributions'],['src/markdown/plugin.ts'],PROBLEMS)))
oth.append(Entry('configurationDefaults','VsCodeContribution','Turns on semantic highlighting for SysML and KerML text.',dict(count=str(len(C['configurationDefaults'])),names=', '.join(C['configurationDefaults']),detail=js(C['configurationDefaults'])),pick('configurationDefaults',['HighlightSyntax','DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
oth.append(Entry('activationEvents','VsCodeContribution','The events that start the extension.',dict(count=str(len(pkg['activationEvents'])),names='; '.join(pkg['activationEvents']),detail=''),pick('activationEvents',['DeclareContributions'],['package.json','src/extension.ts'],PROBLEMS)))
cs.append(Container('VsCodeOtherContributions','The contribution points that are not commands, settings, views or menus.','vscode',oth))
rec=[('VsCodeCommand','A command of the extension: its id, title and where VS Code offers it.',['title','category','enablement','menus','keybinding']),
 ('VsCodeSetting','A setting of the extension: its key, type and default.',['type','defaultValue']),
 ('VsCodeView','A view, view container or empty-view text of the SysML activity bar.',['name','type','container','initialSize','condition']),
 ('VsCodeEditor','A custom editor of the extension.',['displayName','selector','priority']),
 ('VsCodeMenuGroup','A group of commands in a VS Code menu, with the conditions under which they show.',['location','group','count','commands','conditions']),
 ('VsCodeKeybinding','A keyboard shortcut and the command it runs.',['key','mac','command','condition']),
 ('VsCodeLanguage','A language or syntax grammar the extension adds.',['id','aliases','extensions','configuration']),
 ('VsCodeWalkthrough','A guided walkthrough with its steps.',['title','steps','stepCount']),
 ('VsCodeContribution','A contribution point that has no entry of its own: agent tools, MCP provider, Markdown preview, defaults, activation events.',['count','names','detail'])]
# empty-string attributes are dropped
for c in cs:
    for e in c.entries: e.attrs={k:v for k,v in e.attrs.items() if v!=''}
text,m2=emit('SurfaceVscode','What the extension adds to VS Code, as read from package.json: commands, settings, views, editors, menus, keyboard shortcuts, languages, walkthroughs and other contributions, each traced to the function that answers it.',rec,cs)
if '--stdout' in sys.argv: print(text)
else: write(out_path('vscode'),text)
for p in PROBLEMS: print(*p)
print(sum(len(c.entries) for c in cs),'vscode entries',file=sys.stderr)
