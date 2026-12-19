| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | CLI | cliCapability | commandDispatcher (via children); verbComposer (via children); inspectCommands (via children); serverCommands (via children); envelope (via children); modelChecker (via children); argumentParser (via children); toolDispatcher (via children); headlessModel (via children); serverDiscovery (via children); helpRenderer (via children); editCommands (via children); operationBatch (via children) [12 of 12 child requirements] |  |  | no verification |  |
| 1.1 | CLI-01 | cliCommands | commandDispatcher; verbComposer; inspectCommands; serverCommands |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | CLI-01.1 | validateInCI | commandDispatcher (via CLI-01 cliCommands); verbComposer (via CLI-01 cliCommands); inspectCommands (via CLI-01 cliCommands); serverCommands (via CLI-01 cliCommands) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | CLI-01.2 | create | commandDispatcher (via CLI-01 cliCommands); verbComposer (via CLI-01 cliCommands); inspectCommands (via CLI-01 cliCommands); serverCommands (via CLI-01 cliCommands) |  |  | no verification | SpecStatus::implemented |
| 1.2 | CLI-02 | machineReadableOutput | envelope |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | CLI-02.1 | envelope | envelope (via CLI-02 machineReadableOutput) |  |  | no verification | SpecStatus::implemented |
| 1.2.2 | CLI-02.2 | ciSchemaCheck | envelope (via CLI-02 machineReadableOutput) |  |  | no verification | SpecStatus::implemented |
| 1.3 | CLI-03 | diagnosticObject | commandDispatcher; modelChecker; envelope |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | CLI-03.1 | syntaxError | commandDispatcher (via CLI-03 diagnosticObject); modelChecker (via CLI-03 diagnosticObject); envelope (via CLI-03 diagnosticObject) |  |  | no verification | SpecStatus::implemented |
| 1.4 | CLI-04 | exitCodes | argumentParser |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | CLI-04.1 | usageError | argumentParser (via CLI-04 exitCodes) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | CLI-04.2 | warningsOnly | argumentParser (via CLI-04 exitCodes) |  |  | no verification | SpecStatus::implemented |
| 1.5 | CLI-05 | existingCommandsKept | serverCommands |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | CLI-05.1 | skillsInstall | serverCommands (via CLI-05 existingCommandsKept) |  |  | no verification | SpecStatus::implemented |
| 1.6 | CLI-06 | cliAsTheAgentInterfaceForModelWork | verbComposer; toolDispatcher; headlessModel; serverDiscovery |  |  | no verification | SpecStatus::implemented |
| 1.6.1 | CLI-06.1 | sameResultAsMCP | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.6.2 | CLI-06.2 | unsavedBuffer | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.6.3 | CLI-06.3 | noServer | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.6.4 | CLI-06.4 | refusal | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.6.5 | CLI-06.5 | genericVerb | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.6.6 | CLI-06.6 | contractTest | verbComposer (via CLI-06 cliAsTheAgentInterfaceForModelWork); toolDispatcher (via CLI-06 cliAsTheAgentInterfaceForModelWork); headlessModel (via CLI-06 cliAsTheAgentInterfaceForModelWork); serverDiscovery (via CLI-06 cliAsTheAgentInterfaceForModelWork) |  |  | no verification | SpecStatus::implemented |
| 1.7 | CLI-07 | cliOutputEqualsMCPOutput | verbComposer; commandDispatcher; toolDispatcher |  |  | no verification | SpecStatus::implemented |
| 1.7.1 | CLI-07.1 | equalData | verbComposer (via CLI-07 cliOutputEqualsMCPOutput); commandDispatcher (via CLI-07 cliOutputEqualsMCPOutput); toolDispatcher (via CLI-07 cliOutputEqualsMCPOutput) |  |  | no verification | SpecStatus::implemented |
| 1.7.2 | CLI-07.2 | sameFacts | verbComposer (via CLI-07 cliOutputEqualsMCPOutput); commandDispatcher (via CLI-07 cliOutputEqualsMCPOutput); toolDispatcher (via CLI-07 cliOutputEqualsMCPOutput) |  |  | no verification | SpecStatus::implemented |
| 1.8 | CLI-08 | explicitServerSelection | serverDiscovery; argumentParser |  |  | no verification | SpecStatus::implemented |
| 1.8.1 | CLI-08.1 | ambiguous | serverDiscovery (via CLI-08 explicitServerSelection); argumentParser (via CLI-08 explicitServerSelection) |  |  | no verification | SpecStatus::implemented |
| 1.8.2 | CLI-08.2 | chosenByPid | serverDiscovery (via CLI-08 explicitServerSelection); argumentParser (via CLI-08 explicitServerSelection) |  |  | no verification | SpecStatus::implemented |
| 1.8.3 | CLI-08.3 | preferDev | serverDiscovery (via CLI-08 explicitServerSelection); argumentParser (via CLI-08 explicitServerSelection) |  |  | no verification | SpecStatus::implemented |
| 1.9 | CLI-09 | serverStatusListing | serverCommands; serverDiscovery |  |  | no verification | SpecStatus::implemented |
| 1.9.1 | CLI-09.1 | statusCase | serverCommands (via CLI-09 serverStatusListing); serverDiscovery (via CLI-09 serverStatusListing) |  |  | no verification | SpecStatus::implemented |
| 1.10 | CLI-10 | helpWithExamples | helpRenderer |  |  | no verification | SpecStatus::implemented |
| 1.10.1 | CLI-10.1 | helpShowsExamples | helpRenderer (via CLI-10 helpWithExamples) |  |  | no verification | SpecStatus::implemented |
| 1.10.2 | CLI-10.2 | examplesStayValid | helpRenderer (via CLI-10 helpWithExamples) |  |  | no verification | SpecStatus::implemented |
| 1.11 | CLI-11 | checkCommand | inspectCommands; modelChecker |  |  | no verification | SpecStatus::implemented |
| 1.11.1 | CLI-11.1 | inheritedFeatureChanged | inspectCommands (via CLI-11 checkCommand); modelChecker (via CLI-11 checkCommand) |  |  | no verification | SpecStatus::implemented |
| 1.11.2 | CLI-11.2 | doDAFGaps | inspectCommands (via CLI-11 checkCommand); modelChecker (via CLI-11 checkCommand) |  |  | no verification | SpecStatus::implemented |
| 1.12 | CLI-12 | applyCommand | editCommands; operationBatch |  |  | no verification | SpecStatus::implemented |
| 1.12.1 | CLI-12.1 | stdin | editCommands (via CLI-12 applyCommand); operationBatch (via CLI-12 applyCommand) |  |  | no verification | SpecStatus::implemented |

