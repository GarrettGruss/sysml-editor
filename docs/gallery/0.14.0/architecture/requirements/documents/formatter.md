_Exported from package `ReqFormatter` on 2026-12-22T23:40:42Z. A snapshot: regenerate it to refresh._

# ReqFormatter <!-- qn: ReqFormatter -->

1 **FMT FormatterCapability** (requirement) <!-- qn: ReqFormatter::FormatterCapability -->

The SysML formatter: a stable layout for SysML text (indentation, braces, spacing) that never changes meaning.

- Satisfied by: RustCore, Cli, LanguageServer, ExtensionHost

1.1 **FMT-01 IndentationAndBraces** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentationAndBraces -->

The formatter SHALL indent each member one unit deeper than its owner, put the opening brace at the end of the declaration line after one space, put the closing brace of a body written over several lines on its own line at the owner's indent, and write an empty body as `{}`. An opening brace that follows a `//` comment SHALL stay on the line after the comment.

- Satisfied by: Formatter

1.1.1 **FMT-01.1 BraceAndIndent** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentationAndBraces::BraceAndIndent -->

WHEN a body's opening brace is on its own line and its members are indented with mixed tabs and spaces THEN the brace moves to the end of the declaration line and the members use one indent unit per level

1.1.2 **FMT-01.2 CommentBeforeTheBrace** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentationAndBraces::CommentBeforeTheBrace -->

WHEN the text is `part def Car // the car` followed by a line `{` THEN the brace stays on its own line and is not part of the comment

1.2 **FMT-02 SpacingInDeclarations** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SpacingInDeclarations -->

The formatter SHALL put one space on both sides of `:`, `:>`, `:>>`, `::>` and the `=` of a feature value, no space before `;` and `,`, no space between a name or type and its multiplicity, one space between a keyword and a multiplicity, and no padding inside `[ ]` of a multiplicity or `< >` of a short name.

- Satisfied by: Formatter

1.2.1 **FMT-02.1 Spacing** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SpacingInDeclarations::Spacing -->

WHEN a file contains `attribute < 'M' > mass:Real [ 0 .. * ]=3;` THEN the formatted text is `attribute <'M'> mass : Real[0..*] = 3;`

1.2.2 **FMT-02.2 ConnectorEnd** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SpacingInDeclarations::ConnectorEnd -->

WHEN a file contains `connect [1] a to [1] b;` THEN it is unchanged

1.3 **FMT-03 ExpressionsKept** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ExpressionsKept -->

Inside an expression the formatter SHALL only collapse runs of spaces and set the spacing of `,`. It SHALL NOT add or remove spaces around operators, comparison signs, units or index brackets.

- Satisfied by: Formatter

1.3.1 **FMT-03.1 OperatorsAndUnits** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ExpressionsKept::OperatorsAndUnits -->

WHEN a constraint contains `a+b < 1000 [kg] and c>d` THEN the expression is unchanged

1.4 **FMT-04 OneMemberPerLine** (requirement) <!-- qn: ReqFormatter::FormatterCapability::OneMemberPerLine -->

The formatter SHALL start every member on its own line. A body that is on one line in the source SHALL stay on one line when it contains only a result expression, only redefinitions, or the values of a metadata annotation, or when it is inside an expression; `entry;` followed by `then` on the same line SHALL stay on that line. A body with a comment in it SHALL NOT be kept on one line, and a body on several lines SHALL NOT be joined.

- Satisfied by: Formatter

1.4.1 **FMT-04.1 ShortBodySplit** (requirement) <!-- qn: ReqFormatter::FormatterCapability::OneMemberPerLine::ShortBodySplit -->

WHEN a file contains `part x { attribute y; }` THEN the attribute is on its own line, one unit deeper, and the closing brace on the next line

1.4.2 **FMT-04.2 ShortBodyKept** (requirement) <!-- qn: ReqFormatter::FormatterCapability::OneMemberPerLine::ShortBodyKept -->

WHEN a file contains `constraint { mass < limit }` or `attribute p : Factor { :>> quantity = isq.L; :>> exponent = 1; }` THEN the line is unchanged

1.5 **FMT-05 BlankLinesAndFileEnd** (requirement) <!-- qn: ReqFormatter::FormatterCapability::BlankLinesAndFileEnd -->

The formatter SHALL keep at most one blank line in a row, remove blank lines directly after `{` and before `}`, remove trailing whitespace outside block comments, and end a file that is not empty with exactly one line break. Line breaks it writes SHALL use the file's own line ending. It SHALL NOT insert blank lines between members.

- Satisfied by: Formatter

1.5.1 **FMT-05.1 BlankLines** (requirement) <!-- qn: ReqFormatter::FormatterCapability::BlankLinesAndFileEnd::BlankLines -->

WHEN a file has three blank lines between two members and a blank line after an opening brace THEN one blank line remains between the members and none after the brace

1.5.2 **FMT-05.2 NoImposedBlankLines** (requirement) <!-- qn: ReqFormatter::FormatterCapability::BlankLinesAndFileEnd::NoImposedBlankLines -->

WHEN two definitions follow each other with no blank line THEN the formatter does not add one

1.5.3 **FMT-05.3 CRLFWithoutFinalNewline** (requirement) <!-- qn: ReqFormatter::FormatterCapability::BlankLinesAndFileEnd::CRLFWithoutFinalNewline -->

WHEN a file with CRLF line endings has no line break at its end THEN the formatted file ends with one CRLF and has no lone LF outside comments

1.6 **FMT-06 LineBreaksInsideADeclaration** (requirement) <!-- qn: ReqFormatter::FormatterCapability::LineBreaksInsideADeclaration -->

The formatter SHALL keep line breaks inside a declaration or expression, SHALL NOT wrap long lines, and SHALL NOT switch between symbol and keyword forms such as `:>` and `specializes`.

- Satisfied by: Formatter

1.6.1 **FMT-06.1 ValueOnTheNextLine** (requirement) <!-- qn: ReqFormatter::FormatterCapability::LineBreaksInsideADeclaration::ValueOnTheNextLine -->

WHEN the value of an attribute starts on the line after `=` THEN it stays on that line, one unit deeper than the attribute

1.7 **FMT-07 SameLayoutAsTheEditPlanner** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameLayoutAsTheEditPlanner -->

Text that the edit planner composes for a new element SHALL already be in the formatter's layout.

- Satisfied by: PlanCore

1.7.1 **FMT-07.1 PlannerOutputIsStable** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameLayoutAsTheEditPlanner::PlannerOutputIsStable -->

WHEN the edit planner adds an element to a body on several lines in a formatted file and the result is formatted THEN formatting changes nothing

1.8 **FMT-08 CommentsAndBodiesPreserved** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CommentsAndBodiesPreserved -->

The formatter SHALL keep block comments, `doc` and `comment` bodies, textual representation bodies, strings and quoted names character for character, and `//` comments except for whitespace at their end. A comment SHALL stay after the same code token, and a comment that shares a line with code SHALL stay on that line.

- Satisfied by: Formatter

1.8.1 **FMT-08.1 DocComment** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CommentsAndBodiesPreserved::DocComment -->

WHEN a doc comment spans several lines with its own indentation THEN its inner lines are unchanged and only its opening line follows the indent rule

1.8.2 **FMT-08.2 TextualRepresentation** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CommentsAndBodiesPreserved::TextualRepresentation -->

WHEN an element has `language "alf" /* body */` with irregular spacing inside the body THEN the body and the language string are unchanged

1.8.3 **FMT-08.3 CommentAtTheEndOfABody** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CommentsAndBodiesPreserved::CommentAtTheEndOfABody -->

WHEN a comment on its own line is the last thing before `}` THEN it takes the indent of the members

1.8.4 **FMT-08.4 QuotedName** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CommentsAndBodiesPreserved::QuotedName -->

WHEN a name is written `'Brake Pedal'` THEN it keeps both spaces and its quotes

1.9 **FMT-09 SameModel** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameModel -->

The formatted text SHALL have the same sequence of tokens other than whitespace, comments included, and the same element tree as the input. Otherwise the formatter SHALL return the input unchanged and report an internal error.

- Satisfied by: Formatter

1.9.1 **FMT-09.1 Fixtures** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameModel::Fixtures -->

WHEN every `.sysml` and `.kerml` file of the official fixtures is formatted and parsed THEN the tokens and the element tree equal the original's

1.10 **FMT-10 SameElementIDs** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameElementIDs -->

Formatting SHALL keep the ID of every element, also of an element whose name was changed in the text since `.sysml/ids.json` was last written.

- Satisfied by: CheckAndFormat, FormatService

1.10.1 **FMT-10.1 RenameByHandThenFormat** (requirement) <!-- qn: ReqFormatter::FormatterCapability::SameElementIDs::RenameByHandThenFormat -->

WHEN a user renames a part in the text and runs `sysml fmt` before any other command THEN the part keeps the ID it had under the old name

1.11 **FMT-11 Idempotent** (requirement) <!-- qn: ReqFormatter::FormatterCapability::Idempotent -->

Formatting formatted text SHALL change nothing.

- Satisfied by: Formatter

1.11.1 **FMT-11.1 SecondRun** (requirement) <!-- qn: ReqFormatter::FormatterCapability::Idempotent::SecondRun -->

WHEN a fixture file is formatted twice THEN the second run changes nothing

1.12 **FMT-12 FilesWithSyntaxErrorsAreNotFormatted** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FilesWithSyntaxErrorsAreNotFormatted -->

The formatter SHALL NOT change a file that has a syntax error, and SHALL report it as skipped with its first error. Other files SHALL still be formatted.

- Satisfied by: Formatter, CheckAndFormat

1.12.1 **FMT-12.1 HalfTypedBuffer** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FilesWithSyntaxErrorsAreNotFormatted::HalfTypedBuffer -->

WHEN Format Document is requested on a buffer with a missing closing brace THEN no edit is returned

1.13 **FMT-13 FormatCommand** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormatCommand -->

The CLI SHALL provide `sysml fmt [PATHS]`, which rewrites the project's own files that differ and reports the counts of checked, changed and skipped files. It SHALL exit with 1 when a file was skipped. Dependencies, the standard library and files outside the project's scope SHALL NOT be written.

- Satisfied by: CheckAndFormat

1.13.1 **FMT-13.1 Write** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormatCommand::Write -->

WHEN `sysml fmt` runs on a project with one unformatted file THEN the file is rewritten and a second run reports no changes

1.13.2 **FMT-13.2 Scope** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormatCommand::Scope -->

WHEN `[scope]` of `sysml.toml` excludes a file THEN `sysml fmt` without paths does not touch it

1.14 **FMT-14 CheckMode** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CheckMode -->

`sysml fmt --check` SHALL write nothing, list the files that would change, and exit with 1 when any would change or was skipped.

- Satisfied by: CheckAndFormat

1.14.1 **FMT-14.1 CheckInCI** (requirement) <!-- qn: ReqFormatter::FormatterCapability::CheckMode::CheckInCI -->

WHEN `sysml fmt --check` runs on a project with one unformatted file THEN the file is listed, no file is written, `.sysml/ids.json` included, and the exit code is 1

1.15 **FMT-15 StandardInput** (requirement) <!-- qn: ReqFormatter::FormatterCapability::StandardInput -->

`sysml fmt --stdin` SHALL read one text from standard input and write the formatted text to standard output, writing no file.

- Satisfied by: CheckAndFormat

1.15.1 **FMT-15.1 SyntaxError** (requirement) <!-- qn: ReqFormatter::FormatterCapability::StandardInput::SyntaxError -->

WHEN the text has a syntax error THEN standard output is empty, the error is on standard error and the exit code is 1

1.16 **FMT-16 ExistingCommandName** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ExistingCommandName -->

`sysml format`, with or without `--check` or `--write`, SHALL keep working as another name of `sysml fmt`.

- Satisfied by: Dispatch

1.16.1 **FMT-16.1 OldScript** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ExistingCommandName::OldScript -->

WHEN a script runs `sysml format --write` THEN it does what `sysml fmt` does

1.17 **FMT-17 EditorFormatting** (requirement) <!-- qn: ReqFormatter::FormatterCapability::EditorFormatting -->

Format Document, Format Selection and `editor.formatOnSave` SHALL work for the project's own `.sysml` and `.kerml` files. Files of dependencies and libraries SHALL NOT be changed. The extension SHALL NOT turn format on save on by default.

- Satisfied by: FormatService, Activation

1.17.1 **FMT-17.1 FormatOnSave** (requirement) <!-- qn: ReqFormatter::FormatterCapability::EditorFormatting::FormatOnSave -->

WHEN a user has turned `editor.formatOnSave` on and saves an unformatted file THEN the saved text is the formatted text

1.17.2 **FMT-17.2 Selection** (requirement) <!-- qn: ReqFormatter::FormatterCapability::EditorFormatting::Selection -->

WHEN Format Selection runs on three lines of a file THEN no other line of the file changes

1.18 **FMT-18 FormatAWholeProjectInTheEditor** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormatAWholeProjectInTheEditor -->

The extension SHALL offer a command that formats every file of the current project that differs, as one edit that can be undone, saves them, and reports how many files changed and how many were skipped for syntax errors.

- Satisfied by: EditRequests, FormatService

1.18.1 **FMT-18.1 SomeFilesDiffer** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormatAWholeProjectInTheEditor::SomeFilesDiffer -->

WHEN a user runs the command in a project with twelve files, three of them unformatted THEN the three are formatted and saved, and the message gives the numbers three and twelve

1.19 **FMT-19 ListFilesToFormatInTheEditor** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ListFilesToFormatInTheEditor -->

The extension SHALL offer a command that lists the files of the current project that formatting would change, and the files skipped for syntax errors, and changes nothing.

- Satisfied by: EditRequests, FormatService

1.19.1 **FMT-19.1 List** (requirement) <!-- qn: ReqFormatter::FormatterCapability::ListFilesToFormatInTheEditor::List -->

WHEN a user runs the command in the same project THEN the three files are listed, each can be opened, and no file is changed

1.20 **FMT-20 IndentUnit** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentUnit -->

The indent unit SHALL be `[format] indent` of `sysml.toml` when set. Otherwise the editor SHALL use its own tab size and spaces setting, and the CLI SHALL use the unit the file already uses, or four spaces when it has none.

- Satisfied by: FormatService, CheckAndFormat

1.20.1 **FMT-20.1 TabIndentedFile** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentUnit::TabIndentedFile -->

WHEN `sysml fmt` runs on a file indented with tabs in a project with no `[format]` table THEN the file stays indented with tabs

1.20.2 **FMT-20.2 ProjectSetting** (requirement) <!-- qn: ReqFormatter::FormatterCapability::IndentUnit::ProjectSetting -->

WHEN `[format] indent = 2` is set and the editor's tab size is 4 THEN Format Document and `sysml fmt` both use two spaces

1.21 **FMT-21 FormattingDriftReport** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormattingDriftReport -->

`sysml check` SHALL report each file that `sysml fmt` would change as a hint `format-drift` that names the command to run. A hint SHALL NOT change the exit code of `sysml check`, with or without `--strict`.

- Satisfied by: CheckReport, CheckAndFormat

1.21.1 **FMT-21.1 DefaultDoesNotFailCI** (requirement) <!-- qn: ReqFormatter::FormatterCapability::FormattingDriftReport::DefaultDoesNotFailCI -->

WHEN `sysml check --strict` runs on a project whose only findings are unformatted files and that has no `[format]` table THEN the hints are listed and the exit code is 0

1.22 **FMT-22 DriftLevel** (requirement) <!-- qn: ReqFormatter::FormatterCapability::DriftLevel -->

A project SHALL be able to set `[format] check` in `sysml.toml` to `"off"`, `"hint"`, `"warn"` or `"error"`, and drift SHALL then be left out or counted at that level.

- Satisfied by: Manifest, CheckReport, CheckAndFormat

1.22.1 **FMT-22.1 OptIn** (requirement) <!-- qn: ReqFormatter::FormatterCapability::DriftLevel::OptIn -->

WHEN `[format] check = "warn"` is set and `sysml check --strict` runs on an unformatted file THEN the exit code is not 0
