package SurfaceFormats {
    private import Arch::*;
    private import ScalarValues::*;
    doc /* The file formats of the product: models, diagrams, project files, records between programs and published documents, each traced to the function that reads or writes it. */
    item def FileFormat {
        doc /* A file format the product reads or writes: its syntax and who writes and reads it. */
        attribute syntax : String;
        attribute writtenBy : String;
        attribute readBy : String;
    }
    item def FormatSourceFiles {
        doc /* The text files of a model: SysML, KerML and the files generated from code. */
        @Inventory { surface = "format"; }
        item '*.sysml' : FileFormat {
            doc /* A SysML v2 model file: the text the user writes and the tools edit. */
            :>> syntax = "SysML v2 textual notation (the full official grammar)";
            :>> writtenBy = "the user; the edit planners (applied by ApplyPlanToWorkspace or ApplyPlanToFiles); sysml physical extract; the DoDAF generator";
            :>> readBy = "ParseSource (sysml-core), every command and tool that reads the model";
        }
        item '*.kerml' : FileFormat {
            doc /* A KerML file: the kernel language the library packages are written in. */
            :>> syntax = "KerML textual notation (the full official grammar)";
            :>> writtenBy = "the user";
            :>> readBy = "ParseSource";
        }
        item 'allocations.sysml' : FileFormat {
            doc /* The allocation file: which code implements each logical element, kept as SysML text in a stable order. */
            :>> syntax = "SysML text: one allocation for each logical element, naming its physical targets or code globs";
            :>> writtenBy = "sysml physical allocate (AllocateLogicalElement)";
            :>> readBy = "ReadAllocations, ReadAllocationRecord, sysml physical check";
        }
        item 'physical/model.sysml' : FileFormat {
            doc /* The generated physical model: the files, symbols and calls of the source code, as SysML text in a stable order. */
            :>> syntax = "SysML text with code references and, for each element, a stable ID";
            :>> writtenBy = "sysml physical extract (RenderPhysicalModel)";
            :>> readBy = "sysml physical check, the architecture check";
        }
        dependency from '*.sysml' to FnRustCore::Reading::ParseSource;
        dependency from '*.sysml' to FnExtensionHost::Generation::WriteDodafFiles;
        dependency from '*.kerml' to FnRustCore::Reading::ParseSource;
        dependency from 'allocations.sysml' to FnSysmlPhysical::Allocation::AllocateLogicalElement;
        dependency from 'allocations.sysml' to FnSysmlPhysical::Allocation::ReadAllocations;
        dependency from 'allocations.sysml' to FnRustCore::Files::ReadAllocationRecord;
        dependency from 'physical/model.sysml' to FnSysmlPhysical::Extracting::RenderPhysicalModel;
        dependency from 'physical/model.sysml' to FnSysmlPhysical::Drift::CheckPhysicalDrift;
    }
    item def FormatDiagramFiles {
        doc /* The files of diagrams: the diagram file in both versions, its backups, layout groups and the diagram list. */
        @Inventory { surface = "format"; }
        item '*.sysmld version 1' : FileFormat {
            doc /* A diagram file of the first format, the one the editor reads and writes: layout and style of one diagram, with elements named by qualified name. */
            :>> syntax = "JSON; schemas/sysmld.schema.json";
            :>> writtenBy = "the diagram editor when it saves (SerialiseDiagramDocument, the editor WriteDiagramFile); the agent tools that create or change a diagram; sysml diagrams build (through sysml_build_diagrams); sysml diagram migrate --to 1";
            :>> readBy = "ParseDiagramDocument (the editor, the Markdown preview, the viewer data); ReadDiagramFile (the core, the language server, the command line)";
        }
        item '*.sysmld version 2' : FileFormat {
            doc /* A diagram file of the newer format, with elements named by stable ID. Only the command line and the language server handle it; the editor, the Markdown preview and the viewer refuse it with a message. */
            :>> syntax = "JSON, sorted keys, two-space indent; schemas/sysmld-v2.schema.json";
            :>> writtenBy = "sysml diagram migrate --allow-version-2 (MigrateDiagramVersion, with the core SerializeDiagramFile); nothing else writes it";
            :>> readBy = "ReadDiagramFile (the core, the language server, the command line); sysml diagram check";
        }
        item '*.sysmld.v1.bak and *.sysmld.v2.bak' : FileFormat {
            doc /* The backup that sysml diagram migrate keeps of a diagram file before it changes its version. */
            :>> syntax = "a copy of the original diagram file";
            :>> writtenBy = "sysml diagram migrate";
            :>> readBy = "the user (to restore)";
        }
        item 'layout groups' : FileFormat {
            doc /* The layout groups of a diagram: named sets of nodes that are placed together. They are stored in the diagram file under groups, with a layout strategy. */
            :>> syntax = "JSON array inside the diagram file: name, members, arrangement";
            :>> writtenBy = "the diagram editor (edit kind groups) and the group tools";
            :>> readBy = "ValidateLayoutGroups, ResolveLayoutGroups, the layout of the page";
        }
        item 'diagrams.toml' : FileFormat {
            doc /* The diagram list: which diagrams a project has, of which kind, rooted where, with which elements and lines, and the quality bar. */
            :>> syntax = "TOML: [defaults] and one [[diagram]] table for each diagram (path, kind, root, elements, exclude, lines, direction, strategy, limits)";
            :>> writtenBy = "sysml diagrams init; the user";
            :>> readBy = "ReadDiagramList; sysml diagrams check and build; sysml_build_diagrams";
        }
        dependency from '*.sysmld version 1' to FnExtensionHost::Format::SerialiseDiagramDocument;
        dependency from '*.sysmld version 1' to FnExtensionHost::Format::ParseDiagramDocument;
        dependency from '*.sysmld version 1' to FnExtensionHostDiagram::DiagramEditing::WriteDiagramFile;
        dependency from '*.sysmld version 1' to FnRustCore::Files::ReadDiagramFile;
        dependency from '*.sysmld version 2' to FnRustCore::Files::SerializeDiagramFile;
        dependency from '*.sysmld version 2' to FnRustCore::Files::MigrateDiagramVersion;
        dependency from '*.sysmld version 2' to FnRustCore::Files::ReadDiagramFile;
        dependency from '*.sysmld.v1.bak and *.sysmld.v2.bak' to FnRustCore::Files::MigrateDiagramVersion;
        dependency from 'layout groups' to FnRustCore::Files::ValidateLayoutGroups;
        dependency from 'layout groups' to FnExtensionHost::Format::ResolveLayoutGroups;
        dependency from 'layout groups' to FnRustCore::Files::JoinLayoutGroup;
        dependency from 'diagrams.toml' to FnRustCore::Listing::BuildDiagramListText;
        dependency from 'diagrams.toml' to FnCli::Diagrams::InitDiagramListCommand;
        dependency from 'diagrams.toml' to FnRustCore::Listing::ReadDiagramList;
    }
    item def FormatProjectFiles {
        doc /* The files of a project: the manifest, the lock, the ID file, the archive and the agent configuration. */
        @Inventory { surface = "format"; }
        item 'sysml.toml' : FileFormat {
            doc /* The project manifest: name, version, scope, dependencies, library flag, format and physical settings. */
            :>> syntax = "TOML: [project], [scope], [dependencies], [library], [format], [physical]";
            :>> writtenBy = "sysml init, sysml add, sysml remove; the user";
            :>> readBy = "ParseManifest, ReadPhysicalSettings; every command";
        }
        item 'sysml.lock' : FileFormat {
            doc /* The lock file: every resolved package with its version, source and a SHA-256 hash of its content. */
            :>> syntax = "TOML: version = 1 and one [[package]] table for each package";
            :>> writtenBy = "sysml lock, sysml sync, sysml add, sysml remove";
            :>> readBy = "ReadLockFile, CheckLockFresh (the lock-stale problem), sysml project check";
        }
        item '.sysml/ids.json' : FileFormat {
            doc /* The ID file: the stable ID of every element, kept in step with the files and committed to git. */
            :>> syntax = "JSON, one element on each line in the order of the model text: file, path, kind, ordinal (each entry still has \"contentHash\": \"\" for sysml 0.14.0; the real hashes are in the local, git-ignored .sysml/ids.local.json)";
            :>> writtenBy = "WriteIdFile (the server, sysml index, sysml check)";
            :>> readBy = "ReadIdFile";
        }
        item '.sysml/ids.local.json' : FileFormat {
            doc /* The local hash file: the content hash of each element text, recorded with the entry it belongs to, so an ID survives a rename or move made while no server ran. Git ignores it through .sysml/.gitignore, which the tool writes and which lists itself; a missing, old or damaged file is no error. */
            :>> syntax = "JSON, sorted keys, one ID on each line: [fingerprint of the entry, content hash]";
            :>> writtenBy = "WriteIdFile (with the ID file)";
            :>> readBy = "ReadIdFile";
        }
        item '.sysml/ids.json.bak' : FileFormat {
            doc /* The backup of the shared ID file that is kept when it is divided among the projects of a workspace. */
            :>> syntax = "a copy of the old ID file";
            :>> writtenBy = "SplitSharedIdFile";
            :>> readBy = "the user (to restore)";
        }
        item '*.kpar' : FileFormat {
            doc /* A KerML project archive: the model files of a project with a project record and metadata, for exchange. */
            :>> syntax = "zip archive with .project.json, .meta.json (with SHA-256 checksums) and the model files, optionally .sysmld files and .sysml/ids.json";
            :>> writtenBy = "sysml export --kpar (ExportKparArchive)";
            :>> readBy = "sysml import (ImportKparArchive)";
        }
        item '.mcp.json' : FileFormat {
            doc /* The agent configuration that sysml mcp install writes at the workspace root, so that an agent starts the sysml MCP bridge. */
            :>> syntax = "JSON: mcpServers with a sysml entry that runs sysml mcp";
            :>> writtenBy = "sysml mcp install";
            :>> readBy = "the agent (Claude Code and other MCP clients); sysml mcp status";
        }
        dependency from 'sysml.toml' to FnRustCore::Manifests::ParseManifest;
        dependency from 'sysml.toml' to FnCli::Manifests::InitProjectCommand;
        dependency from 'sysml.toml' to FnSysmlPhysical::Settings::ReadPhysicalSettings;
        dependency from 'sysml.lock' to FnRustCore::Manifests::WriteLockFile;
        dependency from 'sysml.lock' to FnRustCore::Manifests::ReadLockFile;
        dependency from 'sysml.lock' to FnRustCore::Manifests::CheckLockFresh;
        dependency from '.sysml/ids.json' to FnRustCore::Identity::WriteIdFile;
        dependency from '.sysml/ids.json' to FnRustCore::Identity::ReadIdFile;
        dependency from '.sysml/ids.local.json' to FnRustCore::Identity::WriteIdFile;
        dependency from '.sysml/ids.local.json' to FnRustCore::Identity::ReadIdFile;
        dependency from '.sysml/ids.json.bak' to FnRustCore::Identity::SplitSharedIdFile;
        dependency from '*.kpar' to FnRustCore::Archive::ExportKparArchive;
        dependency from '*.kpar' to FnRustCore::Archive::ImportKparArchive;
        dependency from '.mcp.json' to FnMcpServer::Bridging::RegisterMcpWithAgent;
        dependency from '.mcp.json' to FnMcpServer::Bridging::ShowMcpStatus;
    }
    item def FormatRecords {
        doc /* The records programs leave for each other: discovery records, the command envelope and the tool contract. */
        @Inventory { surface = "format"; }
        item '.sysml/server.json and .sysml/server.<pid>.json' : FileFormat {
            doc /* The discovery record that a running language server leaves in the workspace: process, socket, version and workspace. */
            :>> syntax = "JSON";
            :>> writtenBy = "the language server (WriteServerRecord)";
            :>> readBy = "the command line (RouteToLiveServer) and the MCP bridge";
        }
        item '~/.sysml-editor/servers/<hash>.json' : FileFormat {
            doc /* The discovery record of the MCP server that the extension hosts: port, token and workspace, one file for each workspace folder. */
            :>> syntax = "JSON";
            :>> writtenBy = "the extension (PublishServerDiscovery)";
            :>> readBy = "the stdio bridge (FindLiveServer)";
        }
        item 'command envelope' : FileFormat {
            doc /* The result of a command with --format json: one JSON object on standard output with the command, ok, the exit code, the data and the diagnostics. */
            :>> syntax = "JSON; architecture/logical/requirements/cli/cli.schema.json (schemaVersion 1.0)";
            :>> writtenBy = "every sysml command (WrapInEnvelope)";
            :>> readBy = "agents, scripts and CI";
        }
        item 'MCP tool contract' : FileFormat {
            doc /* The list of agent tools with their descriptions, input schemas, output schemas and read-only flag. It is the hand-kept source of truth: a person edits it when a tool is added or changed. */
            :>> syntax = "JSON; schemas/mcp-tools.schema.json (kept by hand, not generated)";
            :>> writtenBy = "people (nothing writes it)";
            :>> readBy = "LoadToolContract (the MCP server and the bridge); ValidateToolInput (the Rust core has it compiled in); GenerateToolManifest, which copies it into the languageModelTools section of package.json";
        }
        dependency from '.sysml/server.json and .sysml/server.<pid>.json' to FnCli::Access::WriteServerRecord;
        dependency from '.sysml/server.json and .sysml/server.<pid>.json' to FnCli::Access::RouteToLiveServer;
        dependency from '~/.sysml-editor/servers/<hash>.json' to FnMcpServer::Hosting::PublishServerDiscovery;
        dependency from '~/.sysml-editor/servers/<hash>.json' to FnMcpServer::Bridging::FindLiveServer;
        dependency from 'command envelope' to FnCli::Commands::WrapInEnvelope;
        dependency from 'MCP tool contract' to FnMcpServer::Hosting::LoadToolContract;
        dependency from 'MCP tool contract' to FnRustCoreEdit::Dispatch::ValidateToolInput;
        dependency from 'MCP tool contract' to FnBuildRelease::Packaging::GenerateToolManifest;
    }
    item def FormatPublishedFiles {
        doc /* The files made for people and for the viewer: documents, skills, Markdown with diagram links and the viewer data. */
        @Inventory { surface = "format"; }
        item 'requirements specification' : FileFormat {
            doc /* The requirements of a package as one Markdown document, or its verification matrix as a table. */
            :>> syntax = "Markdown with numbered sections, a table of contents and requirement texts; matrix as a Markdown or CSV table";
            :>> writtenBy = "sysml export requirements (ExportRequirementsCommand); the requirements editor (ExportRequirementsMarkdown, ExportVerificationMatrix)";
            :>> readBy = "people; sysml_read_requirements_document returns the same text as JSON";
        }
        item 'DoDAF document' : FileFormat {
            doc /* The DoDAF architecture description: Markdown with the tables and images of the views, written beside the model. */
            :>> syntax = "Markdown, SVG images and SysML table views";
            :>> writtenBy = "sysml_dodaf_generate and the command Generate DoDAF Document (WriteDodafDocument)";
            :>> readBy = "people";
        }
        item 'SKILL.md' : FileFormat {
            doc /* An agent skill: instructions that an AI agent loads to work with the model, bundled in the program. */
            :>> syntax = "Markdown with a header of name and description";
            :>> writtenBy = "sysml skills (InstallSkillsCommand), the build (GenerateSkillBundle)";
            :>> readBy = "AI agents (Claude Code and others)";
        }
        item '*.md with diagram links' : FileFormat {
            doc /* A Markdown file that links diagrams: a link to a .sysmld file is drawn in the Markdown preview. */
            :>> syntax = "Markdown with links to .sysmld files";
            :>> writtenBy = "the user";
            :>> readBy = "the Markdown preview plugin (MarkLinkedDiagrams, ResolveLinkedDiagram)";
        }
        item 'viewer/manifest.json' : FileFormat {
            doc /* The viewer data of a case: its diagrams, with the ID, title and kind of each. */
            :>> syntax = "JSON, in <site>/<version>/<case>/viewer/";
            :>> writtenBy = "ExportViewerData (the gallery build)";
            :>> readBy = "LoadViewerData (the viewer page)";
        }
        item 'viewer/diagrams/<id>.json' : FileFormat {
            doc /* The view model of one diagram for the viewer: nodes, lines and layout, ready to draw. */
            :>> syntax = "JSON, the same view model the editor draws";
            :>> writtenBy = "ExportViewerData";
            :>> readBy = "LoadViewerData";
        }
        item 'viewer/details/<id>.json' : FileFormat {
            doc /* The details of the items of one diagram for the viewer: what the element is and how it relates to others. */
            :>> syntax = "JSON, one entry for each item of the diagram";
            :>> writtenBy = "ExportViewerData";
            :>> readBy = "LoadViewerData, ShowElementDetails";
        }
        dependency from 'requirements specification' to FnCli::Manifests::ExportRequirementsCommand;
        dependency from 'requirements specification' to FnExtensionHost::Editor::ExportRequirementsMarkdown;
        dependency from 'requirements specification' to FnExtensionHost::Editor::ExportVerificationMatrix;
        dependency from 'DoDAF document' to FnExtensionHost::Generation::WriteDodafDocument;
        dependency from 'SKILL.md' to FnCli::Skills::InstallSkillsCommand;
        dependency from 'SKILL.md' to FnBuildRelease::Packaging::GenerateSkillBundle;
        dependency from '*.md with diagram links' to FnMarkdownPreview::Plugin::MarkLinkedDiagrams;
        dependency from '*.md with diagram links' to FnMarkdownPreview::Resolve::ResolveLinkedDiagram;
        dependency from 'viewer/manifest.json' to FnWebViewer::Build::ExportViewerData;
        dependency from 'viewer/manifest.json' to FnWebViewer::Data::LoadViewerData;
        dependency from 'viewer/diagrams/<id>.json' to FnWebViewer::Build::ExportViewerData;
        dependency from 'viewer/diagrams/<id>.json' to FnWebViewer::Data::LoadViewerData;
        dependency from 'viewer/details/<id>.json' to FnWebViewer::Build::ExportViewerData;
        dependency from 'viewer/details/<id>.json' to FnWebViewer::Data::LoadViewerData;
    }
}
