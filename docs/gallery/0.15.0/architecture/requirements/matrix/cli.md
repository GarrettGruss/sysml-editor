_Exported from package `ReqCli` on 2026-12-24T15:22:44Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | CLI | CliCapability | Cli (via children); DocumentsSnapshot (via children); Dispatch (via children); Facade (via children); SysmlMcpCommand (via children); SkillsInstall (via children); ModelVerbs (via children); HeadlessAccess (via children); ToolDispatch (via children); ServerCommands (via children); CheckAndFormat (via children); CheckReport (via children); BatchApply (via children) [16 of 16 child requirements] |  |  | no verification |
| 1.1 | CLI-01 | CLICommands | Cli; DocumentsSnapshot |  | ValidateInCI; Create | no method |
| 1.2 | CLI-02 | MachineReadableOutput | Dispatch | test | Envelope; CISchemaCheck | covered |
| 1.3 | CLI-03 | DiagnosticObject | Dispatch; Facade |  | SyntaxError | no method |
| 1.4 | CLI-04 | ExitCodes | Dispatch |  | UsageError; WarningsOnly | no method |
| 1.5 | CLI-05 | MCPAndSkillsCommands | SysmlMcpCommand; SkillsInstall |  | SkillsInstall | no method |
| 1.6 | CLI-06 | CLIAsTheAgentInterfaceForModelWork | ModelVerbs; HeadlessAccess |  | SameResultAsMCP; UnsavedBuffer; NothingUnsaved; ServerDoesNotAnswer; NoServer; Refusal; GenericVerb; ContractTest | no method |
| 1.7 | CLI-07 | CLIOutputEqualsMCPOutput | ModelVerbs; ToolDispatch | test | EqualData; SameFacts; CreateAndValidate | covered |
| 1.8 | CLI-08 | ExplicitServerSelection | HeadlessAccess; Dispatch |  | Ambiguous; ChosenByPid; PreferDev | no method |
| 1.9 | CLI-09 | ServerStatusListing | ServerCommands; SysmlMcpCommand |  | Status | no method |
| 1.10 | CLI-10 | HelpWithExamples | Dispatch | test | HelpShowsExamples; ExamplesStayValid | covered |
| 1.11 | CLI-11 | CheckCommand | CheckAndFormat; CheckReport |  | InheritedFeatureChanged; DoDAFGaps | no method |
| 1.12 | CLI-12 | ApplyCommand | ModelVerbs; BatchApply |  | Stdin | no method |
| 1.13 | CLI-13 | ServerAnswersLate | HeadlessAccess | test | LateServer; NeverAnswers; DeadRecord; HalfWritten | covered |
| 1.14 | CLI-14 | SameServerForMcp | HeadlessAccess | test | RecordAbove; NoSocket | covered |
| 1.15 | CLI-15 | OtherSideNoted | HeadlessAccess | test | CommandAnswer; ToolAnswer | covered |
| 1.16 | CLI-16 | RecordsDoNotCollide | HeadlessAccess | test | LiveRecordKept; DeadRecordReplaced; StartTogether | covered |
