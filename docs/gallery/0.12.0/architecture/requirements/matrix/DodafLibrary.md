| Number | Id | Name | Satisfied by | Verification method | Verified by | Status | status (attribute) |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1 | DODL | dodafLibraryCapability | dodafLibrary (via children); dodafToolHandlers (via children); dodafPlanner (via children) [3 of 3 child requirements] |  |  | no verification |  |
| 1.1 | DODL-01 | shippedMetadataLibrary | dodafLibrary; dodafToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.1.1 | DODL-01.1 | libraryParses | dodafLibrary (via DODL-01 shippedMetadataLibrary); dodafToolHandlers (via DODL-01 shippedMetadataLibrary) |  |  | no verification | SpecStatus::implemented |
| 1.2 | DODL-02 | modelsAreFoundByMetadataThenByStructure | dodafLibrary; dodafPlanner; dodafToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.2.1 | DODL-02.1 | annotatedPerformer | dodafLibrary (via DODL-02 modelsAreFoundByMetadataThenByStructure); dodafPlanner (via DODL-02 modelsAreFoundByMetadataThenByStructure); dodafToolHandlers (via DODL-02 modelsAreFoundByMetadataThenByStructure) |  |  | no verification | SpecStatus::implemented |
| 1.3 | DODL-03 | mappingTable | dodafPlanner; dodafToolHandlers |  |  | no verification | SpecStatus::implemented |
| 1.3.1 | DODL-03.1 | planListsEveryView | dodafPlanner (via DODL-03 mappingTable); dodafToolHandlers (via DODL-03 mappingTable) |  |  | no verification | SpecStatus::implemented |

