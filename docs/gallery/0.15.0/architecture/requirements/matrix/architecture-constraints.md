_Exported from package `ReqArchitectureConstraints` on 2026-12-24T15:22:14Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | ARC | ArchitectureConstraintsCapability | ExtensionHost; BuildRelease; RustCore; Cli; LanguageServer; McpServer |  |  | no verification |
| 1.1 | ARC-01 | NodeToolchain | Bundling |  |  | no verification |
| 1.2 | ARC-02 | NoBun | Bundling |  |  | no verification |
| 1.3 | ARC-03 | PackageManager | Activation |  |  | no verification |
| 1.4 | ARC-04 | BuildWithEsbuild | Bundling |  |  | no verification |
| 1.5 | ARC-05 | TestCommands | Workflows; ParserGate |  |  | no verification |
| 1.6 | ARC-06 | TypeCheck | Workflows |  |  | no verification |
| 1.7 | ARC-07 | NodeBuiltIns | ExtensionHost |  |  | no verification |
| 1.8 | ARC-08 | RustCoreServerAndCLI | RustCore; LanguageServer; Cli |  |  | no verification |
| 1.9 | ARC-09 | ExtensionIsTheOnlyInterface | ExtensionHost; Cli; LanguageServer |  |  | no verification |
| 1.10 | ARC-10 | CoreIndependentOfVSCode | RustCore; AgentTools; EditSupport; ModelReader; SharedFormat |  |  | no verification |
| 1.11 | ARC-11 | MCPServerForAgents | McpServer; SysmlMcpCommand |  |  | no verification |
| 1.12 | ARC-12 | DiagramsDrawnOnlyInTheWebview | AutoLayout; Renderer |  |  | no verification |
| 1.13 | ARC-13 | WebviewsTalkByPostMessage | PageEntry; DiagramViewModel; RequirementsProtocol; EditRequests |  |  | no verification |
| 1.14 | ARC-14 | FixturesAreReadOnly | ExtensionHost (via ARC ArchitectureConstraintsCapability); BuildRelease (via ARC ArchitectureConstraintsCapability); RustCore (via ARC ArchitectureConstraintsCapability); Cli (via ARC ArchitectureConstraintsCapability); LanguageServer (via ARC ArchitectureConstraintsCapability); McpServer (via ARC ArchitectureConstraintsCapability) |  |  | no verification |
| 1.15 | ARC-15 | PlanningInOpenspec | ExtensionHost (via ARC ArchitectureConstraintsCapability); BuildRelease (via ARC ArchitectureConstraintsCapability); RustCore (via ARC ArchitectureConstraintsCapability); Cli (via ARC ArchitectureConstraintsCapability); LanguageServer (via ARC ArchitectureConstraintsCapability); McpServer (via ARC ArchitectureConstraintsCapability) |  |  | no verification |
| 1.16 | ARC-16 | FullGrammar | Parser; ParserGate |  |  | no verification |
| 1.17 | ARC-17 | EditsAreSavedAtOnce | PlanService; ModelEditHost |  |  | no verification |
| 1.18 | ARC-18 | TextFirstForAgents | AgentGuides; CheckAndFormat |  |  | no verification |
| 1.19 | ARC-19 | LayoutStaysInMemory | DiagramState; DiagramFileIo |  |  | no verification |
| 1.20 | ARC-20 | InheritedFeaturesAreNotChanged | ModelService; RelationEdits |  |  | no verification |
| 1.21 | ARC-21 | MergeOnlyThroughDeployBranches | Workflows |  |  | no verification |
| 1.22 | ARC-22 | CheapestAgents | ExtensionHost (via ARC ArchitectureConstraintsCapability); BuildRelease (via ARC ArchitectureConstraintsCapability); RustCore (via ARC ArchitectureConstraintsCapability); Cli (via ARC ArchitectureConstraintsCapability); LanguageServer (via ARC ArchitectureConstraintsCapability); McpServer (via ARC ArchitectureConstraintsCapability) |  |  | no verification |
| 1.23 | ARC-23 | OrderOfChanges | ExtensionHost (via ARC ArchitectureConstraintsCapability); BuildRelease (via ARC ArchitectureConstraintsCapability); RustCore (via ARC ArchitectureConstraintsCapability); Cli (via ARC ArchitectureConstraintsCapability); LanguageServer (via ARC ArchitectureConstraintsCapability); McpServer (via ARC ArchitectureConstraintsCapability) |  |  | no verification |
