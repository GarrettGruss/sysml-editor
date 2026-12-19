| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | PHYS | physicalModelCapability | extractorFramework (via children); rustExtractor (via children); typeScriptExtractor (via children); physicalModelBuilder (via children); physicalIdAssigner (via children); allocationFileCodec (via children); allocationEditor (via children); driftChecker (via children); physicalVerbRunner (via children); physicalModeler (via children); physicalCommands (via children); physicalToolHandlers (via children) [5 of 5 child requirements] |  |  | no verification |  |
| 1.1 | PHYS-01 | generatedPhysicalModel | extractorFramework; rustExtractor; typeScriptExtractor; physicalModelBuilder |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | PHYS-01.1 | extractAModule | extractorFramework (via PHYS-01 generatedPhysicalModel); rustExtractor (via PHYS-01 generatedPhysicalModel); typeScriptExtractor (via PHYS-01 generatedPhysicalModel); physicalModelBuilder (via PHYS-01 generatedPhysicalModel) |  |  | no verification | SpecStatus::implemented |
| 1.1.2 | PHYS-01.2 | regenerationIsStable | extractorFramework (via PHYS-01 generatedPhysicalModel); rustExtractor (via PHYS-01 generatedPhysicalModel); typeScriptExtractor (via PHYS-01 generatedPhysicalModel); physicalModelBuilder (via PHYS-01 generatedPhysicalModel) |  |  | no verification | SpecStatus::implemented |
| 1.2 | PHYS-02 | stableIDsAcrossMovesAndRenames | physicalIdAssigner |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | PHYS-02.1 | renamedFunction | physicalIdAssigner (via PHYS-02 stableIDsAcrossMovesAndRenames) |  |  | no verification | SpecStatus::implemented |
| 1.3 | PHYS-03 | allocationLink | allocationFileCodec; allocationEditor |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | PHYS-03.1 | allocationSurvivesAMove | allocationFileCodec (via PHYS-03 allocationLink); allocationEditor (via PHYS-03 allocationLink) |  |  | no verification | SpecStatus::implemented |
| 1.4 | PHYS-04 | driftChecks | driftChecker; physicalVerbRunner |  |  | no verification | SpecStatus::implemented |
| 1.4.1 | PHYS-04.1 | unallocatedFunction | driftChecker (via PHYS-04 driftChecks); physicalVerbRunner (via PHYS-04 driftChecks) |  |  | no verification | SpecStatus::implemented |
| 1.4.2 | PHYS-04.2 | removedSymbol | driftChecker (via PHYS-04 driftChecks); physicalVerbRunner (via PHYS-04 driftChecks) |  |  | no verification | SpecStatus::implemented |
| 1.4.3 | PHYS-04.3 | infrastructureElement | driftChecker (via PHYS-04 driftChecks); physicalVerbRunner (via PHYS-04 driftChecks) |  |  | no verification | SpecStatus::implemented |
| 1.4.4 | PHYS-04.4 | hierarchicalArchitectureCheck | driftChecker (via PHYS-04 driftChecks); physicalVerbRunner (via PHYS-04 driftChecks) |  |  | no verification | SpecStatus::implemented |
| 1.5 | PHYS-05 | rustImplementationOnly | physicalModeler; physicalCommands; physicalToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.5.1 | PHYS-05.1 | agentTool | physicalModeler (via PHYS-05 rustImplementationOnly); physicalCommands (via PHYS-05 rustImplementationOnly); physicalToolHandlers (via PHYS-05 rustImplementationOnly) |  |  | no verification | SpecStatus::implemented |

