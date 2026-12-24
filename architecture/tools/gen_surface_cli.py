#!/usr/bin/env python3
"""logical/surfaces/cli.sysml from `sysml -h` (recursive) and architecture/logical/requirements/cli/cli.schema.json. Usage: gen_surface_cli.py [--stdout]"""
import json,re,subprocess,sys,os
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from surf_common import *
data=cli_tree()
schema=json.load(open(W+'/architecture/logical/requirements/cli/cli.schema.json'))['$defs']
# global options of the root command (read from `sysml -h`)
root=subprocess.run([SYSML,'-h'],capture_output=True,text=True).stdout
glob=[]
for l in root.split('\n'):
    m=re.match(r'^\s{2}(?:(-\w),\s)?\s*(--[\w-]+)(?: (<[^>]+>))?(?:\s+(.*))?$',l)
    if m:
        s,lg,v,d=m.groups(); glob.append(f"{(s+', ') if s else ''}{lg}{(' '+v) if v else ''}: {(d or '').strip()}")
RESULT={'parse':'ParseResult','validate':'ValidateResult','check':'CheckResult','apply':'CheckResult (ApplyFailure when an operation failed)','create':'CreateResult','fmt':'FormatResult','index':'IndexResult','query':'QueryResult','rename':'ToolResult','delete':'ToolResult','set':'ToolResult','relate':'ToolResult','tool':'ToolResult','diagram migrate':'DiagramResult','server':'ServerResult','server status':'ServerRecord list','mcp install':'McpResult','mcp status':'McpResult','skills':'SkillsResult'}
for k,v in RESULT.items():
    for n in v.split():
        if n.endswith('Result') and n not in schema and n!='ApplyFailure': raise SystemExit('schema lacks '+n)
assert 'ProjectsResult' in schema
# Exit codes of each command, read in the code of the command (crates/sysml-cli/src/*_cmd.rs, verbs.rs, commands.rs, mcp.rs).
# 0 ok and 2 usage error (clap, and the usage() of the commands) are listed for every command; the rest are the command's own.
EXITS={
 'parse':'1 a file has syntax errors; 3 a file cannot be read',
 'validate':'1 a problem at or above --fail-on; 3 files cannot be read; 4 the chosen server cannot be reached',
 'check':'1 an error, or with --strict any problem that is not a hint; 2 a named file is not in the project; 3 files cannot be read',
 'apply':'1 an operation failed or was refused (nothing written); 2 the operations are not valid input; 3 writing failed after files may have changed; 4 the server cannot be reached',
 'fmt':'1 a file cannot be formatted (syntax error), or with --check a file would change; 2 --stdin with a path, or a path that does not exist; 3 files cannot be read or written',
 'index':'1 with --check, IDs are ambiguous (two elements cannot be told apart); 3 files cannot be read or written',
 'query':'3 the project cannot be loaded; 4 the chosen server cannot be reached (a search with no match still exits 0)',
 'diagram migrate':'1 a file has references that could not be resolved; 2 version 2 asked for without --allow-version-2; 3 a file cannot be migrated',
 'diagram check':'1 an error, or with --strict a warning; 2 a path that does not exist',
 'diagrams init':'2 diagrams.toml or the --from list is not valid; 3 files cannot be read or written',
 'diagrams check':'1 a listed diagram fails or the list is refused; 2 diagrams.toml is missing or not valid; 3 files cannot be read',
 'diagrams build':'1 a diagram fails the check or the server refused; 2 diagrams.toml is missing or not valid; 3 a diagram needs a layout and no editor is open, or files cannot be written; 4 the editor server cannot be reached',
 'server':'1 the editor closed the connection, or sent exit without a shutdown; 3 the server could not start (after a clean shutdown it exits 0)',
 'server status':'always 0 (no live server is not an error)',
 'skills':'1 a skill is already installed and differs, and --force is not given; 3 the folder cannot be written',
 'init':'2 sysml.toml exists, the name or an extension is not valid, or the plan of an extension fails (nothing written); 3 a file cannot be written (the message names those written before)',
 'add':'1 the dependency cannot be resolved (sysml.toml not changed); 2 not a valid name or range, or no sysml.toml; 3 sysml.toml or sysml.lock cannot be written',
 'remove':'1 the manifest would not resolve (sysml.toml not changed); 2 the name is not a dependency, or no sysml.toml; 3 files cannot be written',
 'lock':'1 the dependencies do not resolve, or with --locked or --frozen sysml.lock is out of date; 2 no sysml.toml; 3 sysml.lock cannot be written',
 'sync':'1 the dependencies do not resolve, or with --locked or --frozen sysml.lock is out of date; 2 no sysml.toml; 3 sysml.lock cannot be written',
 'tree':'1 the dependencies do not resolve; 2 no sysml.toml',
 'export':'1 with requirements, the package cannot be exported; 2 no format given, or requirements without --format md; 3 the archive or document cannot be written',
 'import':'1 the archive fails its checks (nothing written); 2 the target folder is a file or is not empty; 3 the archive cannot be read or written',
 'project check':'1 the manifest, dependencies or lock file have an error; 2 no sysml.toml',
 'physical init':'2 no sysml.toml or it has an error (nothing written); 3 a file cannot be written',
 'planning init':'2 no sysml.toml or it has an error, or the folder .claude cannot be used (nothing written); 3 a file cannot be written',
 'physical extract':'1 with --check, the model file differs structurally; 2 not valid input; 3 source or model files cannot be read or written',
 'physical allocate':'2 not valid input (unknown element or target); 3 the allocation file cannot be read or written',
 'physical check':'1 an error, or with --strict a warning; 3 files cannot be read',
 'model documents':'1 a named path is missing from the model; 3 the model cannot be built',
 'mcp':'4 several servers match or the chosen one is gone (the bridge ends with 0 when the agent closes standard input)',
 'mcp install':'3 .mcp.json cannot be written (running it twice leaves it as it is)',
 'mcp status':'always 0 (no live server, or not registered, is not an error)',
}
for c in ('create','rename','delete','set','relate','tool'): EXITS[c]='1 the planner refused (nothing changed); 2 not valid input (unknown key, bad name or arguments); 3 files cannot be read or written; 4 the server cannot be reached or several match'
RUNS={
 'export':'--kpar runs ExportKparCommand; requirements PACKAGE --format md runs ExportRequirementsCommand',
 'model documents':'without --serve PrintModelDocuments prints one answer; with --serve ServeModelDocuments answers one request for each line of standard input',
 'diagrams build':'BuildDiagramListCommand runs the file steps here; with an editor open on the project the editor does the whole build and lays the diagrams out; a build with no FAIL ends with the line No further check is needed, or says how many diagrams still need the editor to measure them',
 'server':'with --stdio RunServerCommand serves; with status ListLiveServers (the server status entry) lists the live servers',
 'mcp':'ServeMcpOnStdio answers an agent with a live server of the workspace when there is one (CallLiveServerOnce), else on the files on disk (RunToolHeadless); at initialize it sends the server instructions, without the lines that need a running editor when none is live',
 'create':'the live server plans the edit when one is running (and the editor applies it); otherwise the verb plans it on the files on disk (RouteToLiveServer chooses)',
 'rename':'as create','delete':'as create','set':'as create','relate':'as create','tool':'as create; sysml_* tools that need the editor are handed to it',
 'apply':'with a live server the operations go to it as one request; otherwise they run on the files on disk',
 'query':'with a live server its unsaved text counts; otherwise the files on disk are read',
 'validate':'with a live server its unsaved text counts; otherwise the files on disk are read; run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject)',
 'check':'run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject), one summary for each project; the IDs of a file with syntax errors are left as they are and the report names it',
 'fmt':'run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject); a file that is not one of the project\'s own files is refused and nothing is formatted',
 'diagram check':'run from a folder that is in no project, each named file goes to its own project (RunFileCommandPerProject)',
}
OK='0 ok; 2 usage error (every command)'
TRACE={
 'parse':['RunParseCommand'],'validate':['RunValidateCommand'],'check':['RunCheckCommand'],'apply':['ApplyOperationsCommand'],'fmt':['RunFormatCommand'],
 'create':['RunEditVerb'],'rename':['RunEditVerb'],'delete':['RunEditVerb'],'set':['RunEditVerb'],'relate':['RunEditVerb'],
 'index':['BuildIdIndex'],'query':['QueryElements'],'diagram':['ParseCommandLine'],'diagram migrate':['MigrateDiagramFilesCommand'],'diagram check':['Diagrams::CheckDiagramFilesCommand'],
 'diagrams':['Diagrams::RunDiagramsCommand'],'diagrams init':['Diagrams::InitDiagramListCommand'],'diagrams check':['Diagrams::CheckDiagramListCommand'],'diagrams build':['Diagrams::BuildDiagramListCommand'],
 'tool':['RunToolCommand'],'server':['RunServerCommand'],'server status':['ListLiveServers'],'skills':['InstallSkillsCommand'],
 'init':['InitProjectCommand'],'add':['ChangeDependencyCommand'],'remove':['ChangeDependencyCommand'],'lock':['LockDependenciesCommand'],'sync':['LockDependenciesCommand'],
 'tree':['PrintDependencyTree'],'export':['ExportKparCommand','ExportRequirementsCommand'],'import':['ImportKparCommand'],'project':['ParseCommandLine'],'project check':['CheckProjectCommand'],
 'physical':['Physical::RunPhysicalCommand'],'physical init':['InitExtensionCommand'],'physical extract':['ExtractPhysicalCommand'],'physical allocate':['AllocatePhysicalCommand'],'physical check':['CheckPhysicalCommand'],
 'planning':['ParseCommandLine'],'planning init':['InitExtensionCommand'],
 'model':['ParseCommandLine'],'model documents':['PrintModelDocuments','ServeModelDocuments'],'mcp':['ServeMcpOnStdio'],'mcp install':['RegisterMcpWithAgent'],'mcp status':['ShowMcpStatus'],
}
S='crates/sysml-cli/src/'
FILE={'parse':'commands','validate':'commands','model documents':'commands','diagram migrate':'commands','diagram':'args','model':'args','project':'args','check':'check_cmd','apply':'apply_cmd','fmt':'fmt_cmd','create':'verbs','rename':'verbs','delete':'verbs','set':'verbs','relate':'verbs','tool':'verbs','index':'index_cmd','query':'query_cmd','diagram check':'diagram_check_cmd','diagrams':'diagrams_cmd','diagrams init':'diagrams_cmd','diagrams check':'diagrams_cmd','diagrams build':'diagrams_cmd','server':'server_cmd','server status':'server_cmd','skills':'skills_cmd','mcp':'mcp','mcp install':'mcp','mcp status':'mcp','physical':'physical_cmd','physical extract':'physical_cmd','physical allocate':'physical_cmd','physical check':'physical_cmd'}
for k in ('init','add','remove','lock','sync','tree','export','import','project check'): FILE[k]='project_cmd'
FILE['physical init']=FILE['planning init']='extension_init'; FILE['planning']='args'
CATS=[('CliReadCommands','The commands that read, check, format and query a model without changing its meaning.',['parse','validate','check','fmt','index','query','model','model documents']),
 ('CliEditCommands','The commands that change the model: the edit verbs, operation lists and model tools.',['apply','create','rename','delete','set','relate','tool']),
 ('CliProjectCommands','The commands that manage the project manifest, its dependencies and archives.',['init','add','remove','lock','sync','tree','export','import','project','project check']),
 ('CliDiagramCommands','The commands that check, migrate and build diagram files.',['diagram','diagram migrate','diagram check','diagrams','diagrams init','diagrams check','diagrams build']),
 ('CliServiceCommands','The commands that run servers, install skills and agent registration, check the physical model and set up planning.',['server','server status','mcp','mcp install','mcp status','skills','physical','physical init','physical extract','physical allocate','physical check','planning','planning init'])]
by={d['path']:d for d in data}
PROBLEMS=[]
def entry(d):
    p=d['path']; u=d['usage']
    alt=re.search(r'<((?:--[\w-]+ <[^>]+>\|?)+)>',u)
    oneof=re.findall(r'--[\w-]+',alt.group(1)) if alt else []
    req=set(re.findall(r'(--[\w-]+)(?= <)',re.sub(r'<(?:--[\w-]+ <[^>]+>\|?)+>','',re.sub(r'\[[^\]]*\]','',u))))
    args='; '.join(f"{a}: {t}".rstrip(': ') for a,t in d['args']) or ('one of: '+', '.join(s for s,_ in d['subs']) if d['subs'] else 'none')
    fl=[]
    for f in d['flags']:
        fl.append(f"{(f['short']+', ') if f['short'] else ''}{f['flag']}{(' '+f['value']) if f['value'] else ''}{' (required)' if f['flag'] in req else (' (one of '+', '.join(oneof)+' is required)' if f['flag'] in oneof else '')}: {f['desc']}".rstrip(': '))
    flags='; '.join(fl) or 'none'
    if p in RESULT: out=f"text lines; with --format json one envelope with data of type {RESULT[p]}"
    elif d['subs'] and not p in('server','mcp'): out='prints the help of its subcommands'
    else: out='text lines; with --format json one envelope (the schema has no data definition for this command)'
    if p=='fmt': out+='; with --stdin the formatted text'
    if p in ('check','validate','fmt','diagram check'): out+='; when the named files are in several projects the data is of type ProjectsResult (the data of each project, with its folder)'
    if p=='export': out='the archive entries, or with `requirements PACKAGE --format md` the Markdown document of the package; JSON envelope as for every command'
    ex=OK+('; '+EXITS[p] if p in EXITS else '')
    doc=d['summary'].rstrip('.')+'.'
    return Entry(p,'CliCommand',doc,dict(summary=d['summary'],arguments=args,flags=flags,output=out,exitCodes=ex,**({'runsWhen':RUNS[p]} if p in RUNS else {})),pick(p,TRACE[p],[S+FILE[p]+'.rs'],PROBLEMS))
ents={d['path']:entry(d) for d in data}
glob_e=Entry('sysml','CliCommand','The program itself: the options that every command takes.',dict(summary='SysML v2 command line tool',arguments='a command; help prints the help of a command',flags='; '.join(glob),output='help text; -V prints the version',exitCodes='0 ok; 1 findings; 2 usage error; 3 I/O or internal error; 4 server unavailable (these codes are the same for every command; the envelope in the CLI schema repeats them)'),pick('sysml',['ParseCommandLine','PrintHelpWithExamples'],[S+'main.rs',S+'args.rs'],PROBLEMS))
cs=[]
for n,d,keys in CATS:
    es=[ents[k] for k in keys]
    if n=='CliReadCommands': es=[glob_e]+es
    cs.append(Container(n,d,'cli',es))
assert sum(len(c.entries) for c in cs)==len(data)+1,(sum(len(c.entries) for c in cs),len(data)+1)
rec=[('CliCommand','One command or subcommand of the sysml program, with its arguments, flags, output and exit codes.',['summary','arguments','flags','output','exitCodes','runsWhen'])]
text,miss=emit('SurfaceCli','The command line of the sysml program: every command and subcommand as read from its own help, each traced to the function that runs it.',rec,cs)
if '--stdout' in sys.argv: print(text)
else: write(out_path('cli'),text)
for m in miss: print('MISSING',m)
for p in PROBLEMS: print(*p)
print(len(data)+1,'cli entries',file=sys.stderr)
