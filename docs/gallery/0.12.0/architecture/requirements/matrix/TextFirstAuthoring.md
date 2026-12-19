| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | TFA | textFirstAuthoringCapability | skills (via children); mcpHttpServer (via children); toolDispatcher (via children); editCommands (via children); operationBatch (via children); modelChecker (via children) [3 of 4 child requirements] |  |  | partly satisfied |  |
| 1.1 | TFA-01 | textFirstForNewContent | skills; mcpHttpServer; toolDispatcher |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | TFA-01.1 | newPackage | skills (via TFA-01 textFirstForNewContent); mcpHttpServer (via TFA-01 textFirstForNewContent); toolDispatcher (via TFA-01 textFirstForNewContent) |  |  | no verification | SpecStatus::implemented |
| 1.2 | TFA-02 | transactionalApply | editCommands; operationBatch |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | TFA-02.1 | failureRollsBack | editCommands (via TFA-02 transactionalApply); operationBatch (via TFA-02 transactionalApply) |  |  | no verification | SpecStatus::implemented |
| 1.3 | TFA-03 | renameInText | modelChecker |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | TFA-03.1 | probableRename | modelChecker (via TFA-03 renameInText) |  |  | no verification | SpecStatus::implemented |
| 1.4 | TFA-04 | reloadOnDiskChange |  |  |  | not satisfied | SpecStatus::proposed |
| 1.4.1 | TFA-04.1 | agentWritesAFile |  |  |  | not satisfied | SpecStatus::proposed |

