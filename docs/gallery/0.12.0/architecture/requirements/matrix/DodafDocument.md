| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | DODD | dodafDocumentCapability | dodafCommandFlow (via children); dodafToolHandlers (via children); dodafDocumentWriter (via children); dodafPlanner (via children); skills (via children) [4 of 4 child requirements] |  |  | no verification |  |
| 1.1 | DODD-01 | generateADocument | dodafCommandFlow; dodafToolHandlers; dodafDocumentWriter |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | DODD-01.1 | fullDocument | dodafCommandFlow (via DODD-01 generateADocument); dodafToolHandlers (via DODD-01 generateADocument); dodafDocumentWriter (via DODD-01 generateADocument) |  |  | no verification | SpecStatus::implemented |
| 1.2 | DODD-02 | diagramsAreCreatedOnDemand | dodafToolHandlers; dodafDocumentWriter; dodafPlanner |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | DODD-02.1 | existingLayoutKept | dodafToolHandlers (via DODD-02 diagramsAreCreatedOnDemand); dodafDocumentWriter (via DODD-02 diagramsAreCreatedOnDemand); dodafPlanner (via DODD-02 diagramsAreCreatedOnDemand) |  |  | no verification | SpecStatus::implemented |
| 1.3 | DODD-03 | neverWritesTheModel | dodafToolHandlers; dodafDocumentWriter |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | DODD-03.1 | emptyView | dodafToolHandlers (via DODD-03 neverWritesTheModel); dodafDocumentWriter (via DODD-03 neverWritesTheModel) |  |  | no verification | SpecStatus::implemented |
| 1.4 | DODD-04 | agentSkill | skills |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | DODD-04.1 | skillInstalled | skills (via DODD-04 agentSkill) |  |  | no verification | SpecStatus::implemented |

