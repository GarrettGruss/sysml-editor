_Exported from package `ReqFormatter` on 2026-12-24T15:26:47Z. A snapshot: regenerate it to refresh._

| Number | Id | Name | Satisfied by | Verification method | Verified by | Status |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | FMT | FormatterCapability | RustCore; Cli; LanguageServer; ExtensionHost |  |  | no verification |
| 1.1 | FMT-01 | IndentationAndBraces | Formatter |  |  | no verification |
| 1.1.1 | FMT-01.1 | BraceAndIndent | Formatter (via FMT-01 IndentationAndBraces) |  |  | no verification |
| 1.1.2 | FMT-01.2 | CommentBeforeTheBrace | Formatter (via FMT-01 IndentationAndBraces) |  |  | no verification |
| 1.2 | FMT-02 | SpacingInDeclarations | Formatter |  |  | no verification |
| 1.2.1 | FMT-02.1 | Spacing | Formatter (via FMT-02 SpacingInDeclarations) |  |  | no verification |
| 1.2.2 | FMT-02.2 | ConnectorEnd | Formatter (via FMT-02 SpacingInDeclarations) |  |  | no verification |
| 1.3 | FMT-03 | ExpressionsKept | Formatter |  |  | no verification |
| 1.3.1 | FMT-03.1 | OperatorsAndUnits | Formatter (via FMT-03 ExpressionsKept) |  |  | no verification |
| 1.4 | FMT-04 | OneMemberPerLine | Formatter |  |  | no verification |
| 1.4.1 | FMT-04.1 | ShortBodySplit | Formatter (via FMT-04 OneMemberPerLine) |  |  | no verification |
| 1.4.2 | FMT-04.2 | ShortBodyKept | Formatter (via FMT-04 OneMemberPerLine) |  |  | no verification |
| 1.5 | FMT-05 | BlankLinesAndFileEnd | Formatter |  |  | no verification |
| 1.5.1 | FMT-05.1 | BlankLines | Formatter (via FMT-05 BlankLinesAndFileEnd) |  |  | no verification |
| 1.5.2 | FMT-05.2 | NoImposedBlankLines | Formatter (via FMT-05 BlankLinesAndFileEnd) |  |  | no verification |
| 1.5.3 | FMT-05.3 | CRLFWithoutFinalNewline | Formatter (via FMT-05 BlankLinesAndFileEnd) |  |  | no verification |
| 1.6 | FMT-06 | LineBreaksInsideADeclaration | Formatter |  |  | no verification |
| 1.6.1 | FMT-06.1 | ValueOnTheNextLine | Formatter (via FMT-06 LineBreaksInsideADeclaration) |  |  | no verification |
| 1.7 | FMT-07 | SameLayoutAsTheEditPlanner | PlanCore |  |  | no verification |
| 1.7.1 | FMT-07.1 | PlannerOutputIsStable | PlanCore (via FMT-07 SameLayoutAsTheEditPlanner) |  |  | no verification |
| 1.8 | FMT-08 | CommentsAndBodiesPreserved | Formatter |  |  | no verification |
| 1.8.1 | FMT-08.1 | DocComment | Formatter (via FMT-08 CommentsAndBodiesPreserved) |  |  | no verification |
| 1.8.2 | FMT-08.2 | TextualRepresentation | Formatter (via FMT-08 CommentsAndBodiesPreserved) |  |  | no verification |
| 1.8.3 | FMT-08.3 | CommentAtTheEndOfABody | Formatter (via FMT-08 CommentsAndBodiesPreserved) |  |  | no verification |
| 1.8.4 | FMT-08.4 | QuotedName | Formatter (via FMT-08 CommentsAndBodiesPreserved) |  |  | no verification |
| 1.9 | FMT-09 | SameModel | Formatter |  |  | no verification |
| 1.9.1 | FMT-09.1 | Fixtures | Formatter (via FMT-09 SameModel) |  |  | no verification |
| 1.10 | FMT-10 | SameElementIDs | CheckAndFormat; FormatService |  |  | no verification |
| 1.10.1 | FMT-10.1 | RenameByHandThenFormat | CheckAndFormat (via FMT-10 SameElementIDs); FormatService (via FMT-10 SameElementIDs) |  |  | no verification |
| 1.11 | FMT-11 | Idempotent | Formatter |  |  | no verification |
| 1.11.1 | FMT-11.1 | SecondRun | Formatter (via FMT-11 Idempotent) |  |  | no verification |
| 1.12 | FMT-12 | FilesWithSyntaxErrorsAreNotFormatted | Formatter; CheckAndFormat |  |  | no verification |
| 1.12.1 | FMT-12.1 | HalfTypedBuffer | Formatter (via FMT-12 FilesWithSyntaxErrorsAreNotFormatted); CheckAndFormat (via FMT-12 FilesWithSyntaxErrorsAreNotFormatted) |  |  | no verification |
| 1.13 | FMT-13 | FormatCommand | CheckAndFormat |  |  | no verification |
| 1.13.1 | FMT-13.1 | Write | CheckAndFormat (via FMT-13 FormatCommand) |  |  | no verification |
| 1.13.2 | FMT-13.2 | Scope | CheckAndFormat (via FMT-13 FormatCommand) |  |  | no verification |
| 1.14 | FMT-14 | CheckMode | CheckAndFormat |  |  | no verification |
| 1.14.1 | FMT-14.1 | CheckInCI | CheckAndFormat (via FMT-14 CheckMode) |  |  | no verification |
| 1.15 | FMT-15 | StandardInput | CheckAndFormat |  |  | no verification |
| 1.15.1 | FMT-15.1 | SyntaxError | CheckAndFormat (via FMT-15 StandardInput) |  |  | no verification |
| 1.16 | FMT-16 | ExistingCommandName | Dispatch |  |  | no verification |
| 1.16.1 | FMT-16.1 | OldScript | Dispatch (via FMT-16 ExistingCommandName) |  |  | no verification |
| 1.17 | FMT-17 | EditorFormatting | FormatService; Activation |  |  | no verification |
| 1.17.1 | FMT-17.1 | FormatOnSave | FormatService (via FMT-17 EditorFormatting); Activation (via FMT-17 EditorFormatting) |  |  | no verification |
| 1.17.2 | FMT-17.2 | Selection | FormatService (via FMT-17 EditorFormatting); Activation (via FMT-17 EditorFormatting) |  |  | no verification |
| 1.18 | FMT-18 | FormatAWholeProjectInTheEditor | EditRequests; FormatService |  |  | no verification |
| 1.18.1 | FMT-18.1 | SomeFilesDiffer | EditRequests (via FMT-18 FormatAWholeProjectInTheEditor); FormatService (via FMT-18 FormatAWholeProjectInTheEditor) |  |  | no verification |
| 1.19 | FMT-19 | ListFilesToFormatInTheEditor | EditRequests; FormatService |  |  | no verification |
| 1.19.1 | FMT-19.1 | List | EditRequests (via FMT-19 ListFilesToFormatInTheEditor); FormatService (via FMT-19 ListFilesToFormatInTheEditor) |  |  | no verification |
| 1.20 | FMT-20 | IndentUnit | FormatService; CheckAndFormat |  |  | no verification |
| 1.20.1 | FMT-20.1 | TabIndentedFile | FormatService (via FMT-20 IndentUnit); CheckAndFormat (via FMT-20 IndentUnit) |  |  | no verification |
| 1.20.2 | FMT-20.2 | ProjectSetting | FormatService (via FMT-20 IndentUnit); CheckAndFormat (via FMT-20 IndentUnit) |  |  | no verification |
| 1.21 | FMT-21 | FormattingDriftReport | CheckReport; CheckAndFormat |  |  | no verification |
| 1.21.1 | FMT-21.1 | DefaultDoesNotFailCI | CheckReport (via FMT-21 FormattingDriftReport); CheckAndFormat (via FMT-21 FormattingDriftReport) |  |  | no verification |
| 1.22 | FMT-22 | DriftLevel | Manifest; CheckReport; CheckAndFormat |  |  | no verification |
| 1.22.1 | FMT-22.1 | OptIn | Manifest (via FMT-22 DriftLevel); CheckReport (via FMT-22 DriftLevel); CheckAndFormat (via FMT-22 DriftLevel) |  |  | no verification |
