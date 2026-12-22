_Exported from package `ReqCli` on 2026-12-22T23:40:17Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | CLI | CliCapability | Cli; RustCore |  |  | no verification |
| 1.1 | CLI-01 | CLICommands | Cli; DocumentsSnapshot |  |  | no verification |
| 1.1.1 | CLI-01.1 | ValidateInCI | Cli (via CLI-01 CLICommands); DocumentsSnapshot (via CLI-01 CLICommands) |  |  | no verification |
| 1.1.2 | CLI-01.2 | Create | Cli (via CLI-01 CLICommands); DocumentsSnapshot (via CLI-01 CLICommands) |  |  | no verification |
| 1.2 | CLI-02 | MachineReadableOutput | Dispatch |  |  | no verification |
| 1.2.1 | CLI-02.1 | Envelope | Dispatch (via CLI-02 MachineReadableOutput) |  |  | no verification |
| 1.2.2 | CLI-02.2 | CISchemaCheck | Dispatch (via CLI-02 MachineReadableOutput) |  |  | no verification |
| 1.3 | CLI-03 | DiagnosticObject | Dispatch; Facade |  |  | no verification |
| 1.3.1 | CLI-03.1 | SyntaxError | Dispatch (via CLI-03 DiagnosticObject); Facade (via CLI-03 DiagnosticObject) |  |  | no verification |
| 1.4 | CLI-04 | ExitCodes | Dispatch |  |  | no verification |
| 1.4.1 | CLI-04.1 | UsageError | Dispatch (via CLI-04 ExitCodes) |  |  | no verification |
| 1.4.2 | CLI-04.2 | WarningsOnly | Dispatch (via CLI-04 ExitCodes) |  |  | no verification |
| 1.5 | CLI-05 | MCPAndSkillsCommands | SysmlMcpCommand; SkillsInstall |  |  | no verification |
| 1.5.1 | CLI-05.1 | SkillsInstall | SysmlMcpCommand (via CLI-05 MCPAndSkillsCommands); SkillsInstall (via CLI-05 MCPAndSkillsCommands) |  |  | no verification |
| 1.6 | CLI-06 | CLIAsTheAgentInterfaceForModelWork | ModelVerbs; HeadlessAccess |  |  | no verification |
| 1.6.1 | CLI-06.1 | SameResultAsMCP | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.2 | CLI-06.2 | UnsavedBuffer | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.3 | CLI-06.3 | NothingUnsaved | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.4 | CLI-06.4 | ServerDoesNotAnswer | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.5 | CLI-06.5 | NoServer | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.6 | CLI-06.6 | Refusal | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.7 | CLI-06.7 | GenericVerb | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.6.8 | CLI-06.8 | ContractTest | ModelVerbs (via CLI-06 CLIAsTheAgentInterfaceForModelWork); HeadlessAccess (via CLI-06 CLIAsTheAgentInterfaceForModelWork) |  |  | no verification |
| 1.7 | CLI-07 | CLIOutputEqualsMCPOutput | ModelVerbs; ToolDispatch |  |  | no verification |
| 1.7.1 | CLI-07.1 | EqualData | ModelVerbs (via CLI-07 CLIOutputEqualsMCPOutput); ToolDispatch (via CLI-07 CLIOutputEqualsMCPOutput) |  |  | no verification |
| 1.7.2 | CLI-07.2 | SameFacts | ModelVerbs (via CLI-07 CLIOutputEqualsMCPOutput); ToolDispatch (via CLI-07 CLIOutputEqualsMCPOutput) |  |  | no verification |
| 1.8 | CLI-08 | ExplicitServerSelection | HeadlessAccess; Dispatch |  |  | no verification |
| 1.8.1 | CLI-08.1 | Ambiguous | HeadlessAccess (via CLI-08 ExplicitServerSelection); Dispatch (via CLI-08 ExplicitServerSelection) |  |  | no verification |
| 1.8.2 | CLI-08.2 | ChosenByPid | HeadlessAccess (via CLI-08 ExplicitServerSelection); Dispatch (via CLI-08 ExplicitServerSelection) |  |  | no verification |
| 1.8.3 | CLI-08.3 | PreferDev | HeadlessAccess (via CLI-08 ExplicitServerSelection); Dispatch (via CLI-08 ExplicitServerSelection) |  |  | no verification |
| 1.9 | CLI-09 | ServerStatusListing | ServerCommands; SysmlMcpCommand |  |  | no verification |
| 1.9.1 | CLI-09.1 | Status | ServerCommands (via CLI-09 ServerStatusListing); SysmlMcpCommand (via CLI-09 ServerStatusListing) |  |  | no verification |
| 1.10 | CLI-10 | HelpWithExamples | Dispatch |  |  | no verification |
| 1.10.1 | CLI-10.1 | HelpShowsExamples | Dispatch (via CLI-10 HelpWithExamples) |  |  | no verification |
| 1.10.2 | CLI-10.2 | ExamplesStayValid | Dispatch (via CLI-10 HelpWithExamples) |  |  | no verification |
| 1.11 | CLI-11 | CheckCommand | CheckAndFormat; CheckReport |  |  | no verification |
| 1.11.1 | CLI-11.1 | InheritedFeatureChanged | CheckAndFormat (via CLI-11 CheckCommand); CheckReport (via CLI-11 CheckCommand) |  |  | no verification |
| 1.11.2 | CLI-11.2 | DoDAFGaps | CheckAndFormat (via CLI-11 CheckCommand); CheckReport (via CLI-11 CheckCommand) |  |  | no verification |
| 1.12 | CLI-12 | ApplyCommand | ModelVerbs; BatchApply |  |  | no verification |
| 1.12.1 | CLI-12.1 | Stdin | ModelVerbs (via CLI-12 ApplyCommand); BatchApply (via CLI-12 ApplyCommand) |  |  | no verification |
