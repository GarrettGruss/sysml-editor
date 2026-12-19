/* File formats and the CLI envelope. */
package SysMLEditorFormats {
    private import ScalarValues::*;
    private import SysMLEditorMetadata::*;
    private import SysMLEditorData::*;
    private import SysMLEditorFunctions::*;

    doc /* The formats the system reads and writes: .sysml and .kerml, .sysmld (v2), sysml.toml, sysml.lock, .sysml/ids.json, .kpar, allocation records and the CLI envelope, plus the three discovery and generated files of the physical model and the servers. One item def per format, tagged FileFormat, with the top-level fields as attributes and the nested records as item usages; the doc of each says which component reads and writes it. */

    /* ---------------- .sysml and .kerml ---------------- */

    item def SysmlSourceFile {
        doc /* A SysML v2 (.sysml) or KerML (.kerml) text file in UTF-8, the model of record. Read by Lexer and SyntaxTreeParser through IncrementalEngine and by TsParser; written by the modeler, by EditApplier (one workspace edit, saved at once), by LspRouter when no editor is attached, by HeadlessModel for the command line and by NewEntryFlow and PackageExporter for new files. The full official grammar is accepted. */
        @FileFormat { extension = ".sysml, .kerml"; }
        attribute encoding : String = "UTF-8";
        attribute rootMembers : String [0..*]; /* top-level packages, library packages, imports, definitions, usages, comments and doc, in file order */
        attribute dialect : String; /* sysml for .sysml, kerml for .kerml, chosen by the extension */
    }

    /* ---------------- .sysmld ---------------- */

    item def ElementReference {
        doc /* How a diagram names a model element: a stable ID with a hint to recover when the ID is unknown, or a structural locator for unnamed statements; an item without an ID is unresolved and is kept. */
        attribute id : String [0..1]; /* e_ or lib_ plus 12 lowercase Crockford base32 characters */
        attribute hint : String [0..1]; /* the last known qualified name */
        attribute locator : ElementLocator [0..1];
    }
    item def ElementLocator {
        doc /* Structural locator of an unnamed element: its owner, kind, the names of its ends and the index among siblings. */
        attribute owner : String;
        attribute kind : String;
        attribute ends : String [0..*];
        attribute index : Integer [0..1];
    }
    item def DiagramNodeEntry {
        doc /* One node of a diagram: a diagram-local key, the element it shows, its box, its parent node and its style. */
        attribute key : String; /* diagram-local; parent, source and target refer to it */
        attribute element : ElementReference;
        attribute x : Real [0..1];
        attribute y : Real [0..1];
        attribute w : Real [0..1];
        attribute h : Real [0..1];
        attribute collapsed : Boolean [0..1];
        attribute parent : String [0..1]; /* key of the parent node */
        attribute style : String [0..1]; /* free object: hidden compartments, fade, pin and the like */
    }
    item def DiagramEdgeEntry {
        doc /* One edge of a diagram: its key, the element it shows, the keys of its two end nodes, the stored route and label placement and its style. */
        attribute key : String;
        attribute element : ElementReference;
        attribute source : String; /* node key */
        attribute target : String; /* node key */
        attribute points : String [0..*]; /* route points {x, y}, at most 1000 */
        attribute label : String [0..1]; /* offset dx, dy and optional w, h and wrap of the label */
        attribute style : String [0..1];
    }
    item def SysmldDiagramFile {
        doc /* Diagram document, version 2 (schemas/sysmld-v2.schema.json): the presentation state of one diagram, referring to model elements by stable ID. Read and written by DiagramFileStore (atomic writes) and DiagramFileCodec; version 1 files (qualified names, schemas/sysmld.schema.json) are read and converted on save by DiagramMigrator; kept in step with model edits by DiagramSyncEditor; read by LinkDiagramResolver for the Markdown preview and by the DoDAF generator; layout and style stay in memory until the user saves. */
        @FileFormat { extension = ".sysmld"; }
        attribute version : Integer = 2;
        attribute kind : String; /* general, interconnection, requirements, actionFlow, stateTransition or sequence */
        attribute root : ElementReference; /* the root element; the hint is required */
        attribute sources : String [0..*]; /* workspace-relative paths of the .sysml files the diagram draws from */
        attribute nodes : DiagramNodeEntry [0..*];
        attribute edges : DiagramEdgeEntry [0..*];
        attribute style : String [0..1]; /* diagram-wide style: legend toggle, aspects, frame and banner */
    }

    /* ---------------- sysml.toml ---------------- */

    item def ManifestDependency {
        doc /* One entry of [dependencies]: the key is the project name, the value a semver range or a table with version and path. */
        attribute name : String;
        attribute version : String [0..1]; /* semver range such as ^2.2.0 */
        attribute path : String [0..1]; /* folder relative to the manifest */
    }
    item def SysmlTomlFile {
        doc /* The project manifest. Parsed and validated by ManifestParser (unknown keys are warnings); created by InitProject in ProjectScope; edited by sysml add and remove; the [physical] table is read by PhysicalConfigReader; mapped to .project.json by ProjectArchive. */
        @FileFormat { extension = "sysml.toml"; }
        attribute projectName : String; /* [project] name, required */
        attribute projectVersion : String; /* [project] version, required semver */
        attribute projectDescription : String [0..1]; /* [project] description */
        attribute projectLicense : String [0..1];
        attribute projectMaintainers : String [0..*];
        attribute projectWebsite : String [0..1];
        attribute projectTopics : String [0..*];
        attribute scopeInclude : String [0..*]; /* [scope] include globs, default all .sysml and .kerml files */
        attribute scopeExclude : String [0..*]; /* [scope] exclude globs */
        attribute dependencies : ManifestDependency [0..*]; /* [dependencies] */
        attribute libraryStandard : Boolean = true; /* [library] standard: use the bundled standard library */
        attribute physicalSource : String [0..1]; /* [physical] source: repository root relative to the project folder */
        attribute physicalLanguages : String [0..*]; /* [physical] languages: python, typescript, rust */
        attribute physicalRoots : String [0..*]; /* [physical] roots */
        attribute physicalInclude : String [0..*]; /* [physical] include globs */
        attribute physicalExclude : String [0..*]; /* [physical] exclude globs */
        attribute physicalInfrastructure : String [0..*]; /* [physical] infrastructure globs: code that implements no logical function */
        attribute physicalDepth : String [0..1]; /* [physical] depth: module, public (default) or all */
        attribute physicalCallEdgeLimit : Integer [0..1]; /* [physical] call-edge-limit, default 20 */
        attribute physicalUntraced : String [0..1]; /* [physical] untraced: error makes untraced code an error */
        attribute physicalArchitectureCheck : Boolean [0..1]; /* [physical] architecture-check, default false */
    }

    /* ---------------- sysml.lock ---------------- */

    item def LockedPackage {
        doc /* One [[package]] entry of sysml.lock, sorted by name. */
        attribute name : String;
        attribute version : String;
        attribute source : String; /* path, library or bundled */
        attribute hash : String [0..1]; /* sha256: and the hex digest of the package files; absent for bundled projects */
        attribute extension : String [0..1]; /* extension version that bundled the package; bundled packages only */
    }
    item def SysmlLockFile {
        doc /* The lock file of resolved packages. Written by LockFileManager (sysml lock, sysml sync and the server after a dependency change), read for the lock-stale check; committed, not edited by hand. */
        @FileFormat { extension = "sysml.lock"; }
        attribute version : Integer = 1;
        attribute packages : LockedPackage [0..*];
    }

    /* ---------------- .sysml/ids.json ---------------- */

    item def IdEntry {
        doc /* The record of one element in the ID sidecar: where it is and a hash of its content to match it after an edit. */
        attribute file : String; /* project-relative path */
        attribute path : String [1..*]; /* owner ID chain followed by the element name; the name is empty for unnamed elements */
        attribute kind : String;
        attribute ordinal : Integer; /* index among siblings with the same kind and name */
        attribute contentHash : String;
    }
    item def IdTombstone {
        doc /* A deleted element, kept for 30 days so a diagram node pointing at it shows as unresolved instead of dangling. */
        attribute 'entry' : IdEntry;
        attribute deletedAt : Integer; /* Unix seconds */
    }
    item def IdsJsonFile {
        doc /* The sidecar of stable element IDs, keys sorted and one element per line so diffs and merges stay clean; committed to git. Read and written by IdSidecarStore; reconciled by IdReconciler across re-parses, renames and moves; held live by LiveIdTable; saved by LspRouter after a quiet moment and on shutdown and by HeadlessModel after a plan; written also by sysml index. */
        @FileFormat { extension = ".sysml/ids.json"; }
        attribute version : Integer = 1;
        attribute elements : IdEntry [0..*]; /* keyed by element ID, e_ or lib_ plus 12 base32 characters */
        attribute tombstones : IdTombstone [0..*]; /* keyed by element ID */
    }

    /* ---------------- .kpar ---------------- */

    item def KparProjectJson {
        doc /* .project.json inside the archive, mapped from sysml.toml; a dependency becomes a usage with a urn:sysml-editor:project: resource and its version constraint, and the standard library adds its resource IRIs. */
        attribute name : String;
        attribute version : String;
        attribute description : String [0..1];
        attribute license : String [0..1];
        attribute website : String [0..1];
        attribute maintainer : String [0..*];
        attribute topic : String [0..*];
        attribute usage : String [0..*]; /* resource and versionConstraint of each usage */
    }
    item def KparMetaJson {
        doc /* .meta.json inside the archive, generated: an index of the root namespaces of each model file, the creation time, the metamodel IRI (KerML when every file is .kerml), SHA256 checksums per file when asked, and the flags includesDerived and includesImplied, both false. */
        attribute index : String [0..*]; /* root namespace name or short name to the model file that declares it */
        attribute created : String;
        attribute metamodel : String;
        attribute checksum : String [0..*]; /* per file a list of value and algorithm SHA256 */
        attribute includesDerived : Boolean = false;
        attribute includesImplied : Boolean = false;
    }
    item def KparArchive {
        doc /* A KerML project archive: a deterministic ZIP with the project's own model files, .project.json and .meta.json, and optionally the .sysmld diagrams with .sysml/ids.json. Written by sysml export --kpar and read by sysml import through ProjectArchive, which verifies index paths and checksums. */
        @FileFormat { extension = ".kpar"; }
        attribute modelFiles : SysmlSourceFile [0..*];
        attribute projectJson : KparProjectJson; /* .project.json */
        attribute 'meta' : KparMetaJson; /* .meta.json */
        attribute diagrams : SysmldDiagramFile [0..*]; /* optional */
        attribute ids : IdsJsonFile [0..1]; /* optional, with the diagrams */
    }

    /* ---------------- allocation records ---------------- */

    item def AllocationRecord {
        doc /* One allocation in allocations.sysml: an allocation element named a_<source>_<hash> that carries the Allocation metadata (Physical::Allocation), linking a logical function or component to a physical element by element ID, or to every physical element under a folder glob. The only hand-maintained part of the physical side; read and written by AllocationFileCodec, edited by AllocationEditor (sysml physical allocate, sysml_physical_allocate) and read by DriftChecker. */
        @FileFormat { extension = "allocations.sysml"; }
        attribute source : String; /* e_ ID of the logical element */
        attribute target : String [0..1]; /* e_ ID of the physical element; empty when a glob is used */
        attribute targetGlob : String [0..1]; /* glob over CodeRef paths, such as src/dodaf/** */
        attribute targetPath : String [0..1]; /* CodeRef path at allocation time, to name a removed target */
        attribute targetSymbol : String [0..1]; /* CodeRef symbol at allocation time */
    }

    /* ---------------- the CLI envelope ---------------- */

    item def EnvelopeDiagnostic {
        doc /* One problem in the envelope: file, range, severity, code and message. */
        attribute file : String; /* path relative to the workspace root, forward slashes */
        attribute range : String; /* start and end line and character, 0-based */
        attribute severity : String; /* error, warning, information or hint */
        attribute code : String;
        attribute 'message' : String;
        attribute elementId : String [0..1];
        attribute hint : String [0..1]; /* how to fix it; set by check and apply */
    }
    item def CliEnvelope {
        doc /* The JSON result of every sysml command with --format json (schemas/cli.schema.json, $defs/Envelope). Written by CliEnvelope (WriteEnvelope); read by agents, CI jobs and the extension. Exit codes: 0 ok, 1 diagnostics at or above the fail level, 2 usage error, 3 I/O or internal error, 4 server unavailable. */
        @FileFormat { extension = "--format json (stdout)"; }
        attribute schemaVersion : String = "1.0";
        attribute cliVersion : String [0..1];
        attribute command : String; /* parse, validate, check, apply, create, format, index, query, rename, delete, set, relate, tool, diagram, server, mcp, skills, init, add, remove, lock, sync, tree, export, import, project or physical */
        attribute ok : Boolean; /* exitCode is 0 */
        attribute exitCode : Integer; /* 0 to 4 */
        attribute data : String; /* object whose shape depends on the command */
        attribute diagnostics : EnvelopeDiagnostic [0..*];
        attribute error : String [0..1]; /* present when exitCode is 2, 3 or 4 */
    }

    /* ---------------- discovery and generated files ---------------- */

    item def ServerDiscoveryRecord {
        doc /* .sysml/server.json: one record per live language server of a workspace, written by write_record of ServerDiscovery (crates/sysml-cli/src/discovery.rs) when the server listens (SocketListener reports the endpoint) and read by ServerDiscovery to choose a live server or fall back to headless. */
        @FileFormat { extension = ".sysml/server.json"; }
        attribute pid : Integer;
        attribute socket : String [0..1]; /* local socket or pipe path */
        attribute extension : String; /* extension id and version, such as sysml-editor 0.12.0 */
        attribute serverVersion : String;
        attribute startedAt : String; /* date-time */
        attribute devHost : Boolean; /* true for an Extension Development Host */
    }
    item def McpDiscoveryRecord {
        doc /* The discovery file of the hosted MCP server, one per workspace folder under the home folder (servers, named by the SHA-256 of the normalised folder path), mode 0600 in a 0700 folder. Written by McpDiscoveryFile; read by BridgeRelay to find the loopback port and token. */
        @FileFormat { extension = "~/.sysml-editor/servers/<hash>.json"; }
        attribute 'port' : Integer;
        attribute token : String;
        attribute pid : Integer;
        attribute workspace : String;
    }
    item def PhysicalModelFile {
        doc /* The generated physical model of a project: SysML text in the Physical package, one package per module, parts and actions anchored by CodeRef metadata and flagged Infrastructure, with import and call dependencies; regenerated deterministically by sysml physical extract (PhysicalModelBuilder) and never edited by hand. Read by DriftChecker. */
        @FileFormat { extension = "physical/*.sysml"; }
        attribute 'package' : String;
        attribute elements : String [0..*]; /* packages, parts, actions and dependencies with codeRef path, symbol and language */
    }
}
