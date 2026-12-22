package ReqFormatter {
    private import Arch::*;
    requirement <'FMT'> FormatterCapability {
        doc /* The SysML formatter: a stable layout for SysML text (indentation, braces, spacing) that never changes meaning. */
        @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Purpose"; }
        @Status { value = "implemented"; }
        requirement <'FMT-01'> IndentationAndBraces {
            doc /* The formatter SHALL indent each member one unit deeper than its owner, put the opening brace at the end of the declaration line after one space, put the closing brace of a body written over several lines on its own line at the owner's indent, and write an empty body as `{}`. An opening brace that follows a `//` comment SHALL stay on the line after the comment. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indentation and braces"; }
            @Status { value = "implemented"; }
            requirement <'FMT-01.1'> BraceAndIndent {
                doc /* WHEN a body's opening brace is on its own line and its members are indented with mixed tabs and spaces THEN the brace moves to the end of the declaration line and the members use one indent unit per level */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indentation and braces: Brace and indent"; }
            }
            requirement <'FMT-01.2'> CommentBeforeTheBrace {
                doc /* WHEN the text is `part def Car // the car` followed by a line `{` THEN the brace stays on its own line and is not part of the comment */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indentation and braces: Comment before the brace"; }
            }
        }
        requirement <'FMT-02'> SpacingInDeclarations {
            doc /* The formatter SHALL put one space on both sides of `:`, `:>`, `:>>`, `::>` and the `=` of a feature value, no space before `;` and `,`, no space between a name or type and its multiplicity, one space between a keyword and a multiplicity, and no padding inside `[ ]` of a multiplicity or `< >` of a short name. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Spacing in declarations"; }
            @Status { value = "implemented"; }
            requirement <'FMT-02.1'> Spacing {
                doc /* WHEN a file contains `attribute < 'M' > mass:Real [ 0 .. * ]=3;` THEN the formatted text is `attribute <'M'> mass : Real[0..*] = 3;` */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Spacing in declarations: Spacing"; }
            }
            requirement <'FMT-02.2'> ConnectorEnd {
                doc /* WHEN a file contains `connect [1] a to [1] b;` THEN it is unchanged */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Spacing in declarations: Connector end"; }
            }
        }
        requirement <'FMT-03'> ExpressionsKept {
            doc /* Inside an expression the formatter SHALL only collapse runs of spaces and set the spacing of `,`. It SHALL NOT add or remove spaces around operators, comparison signs, units or index brackets. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Expressions kept"; }
            @Status { value = "implemented"; }
            requirement <'FMT-03.1'> OperatorsAndUnits {
                doc /* WHEN a constraint contains `a+b < 1000 [kg] and c>d` THEN the expression is unchanged */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Expressions kept: Operators and units"; }
            }
        }
        requirement <'FMT-04'> OneMemberPerLine {
            doc /* The formatter SHALL start every member on its own line. A body that is on one line in the source SHALL stay on one line when it contains only a result expression, only redefinitions, or the values of a metadata annotation, or when it is inside an expression; `entry;` followed by `then` on the same line SHALL stay on that line. A body with a comment in it SHALL NOT be kept on one line, and a body on several lines SHALL NOT be joined. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "One member per line"; }
            @Status { value = "implemented"; }
            requirement <'FMT-04.1'> ShortBodySplit {
                doc /* WHEN a file contains `part x { attribute y; }` THEN the attribute is on its own line, one unit deeper, and the closing brace on the next line */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "One member per line: Short body split"; }
            }
            requirement <'FMT-04.2'> ShortBodyKept {
                doc /* WHEN a file contains `constraint { mass < limit }` or `attribute p : Factor { :>> quantity = isq.L; :>> exponent = 1; }` THEN the line is unchanged */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "One member per line: Short body kept"; }
            }
        }
        requirement <'FMT-05'> BlankLinesAndFileEnd {
            doc /* The formatter SHALL keep at most one blank line in a row, remove blank lines directly after `{` and before `}`, remove trailing whitespace outside block comments, and end a file that is not empty with exactly one line break. Line breaks it writes SHALL use the file's own line ending. It SHALL NOT insert blank lines between members. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Blank lines and file end"; }
            @Status { value = "implemented"; }
            requirement <'FMT-05.1'> BlankLines {
                doc /* WHEN a file has three blank lines between two members and a blank line after an opening brace THEN one blank line remains between the members and none after the brace */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Blank lines and file end: Blank lines"; }
            }
            requirement <'FMT-05.2'> NoImposedBlankLines {
                doc /* WHEN two definitions follow each other with no blank line THEN the formatter does not add one */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Blank lines and file end: No imposed blank lines"; }
            }
            requirement <'FMT-05.3'> CRLFWithoutFinalNewline {
                doc /* WHEN a file with CRLF line endings has no line break at its end THEN the formatted file ends with one CRLF and has no lone LF outside comments */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Blank lines and file end: CRLF without final newline"; }
            }
        }
        requirement <'FMT-06'> LineBreaksInsideADeclaration {
            doc /* The formatter SHALL keep line breaks inside a declaration or expression, SHALL NOT wrap long lines, and SHALL NOT switch between symbol and keyword forms such as `:>` and `specializes`. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Line breaks inside a declaration"; }
            @Status { value = "implemented"; }
            requirement <'FMT-06.1'> ValueOnTheNextLine {
                doc /* WHEN the value of an attribute starts on the line after `=` THEN it stays on that line, one unit deeper than the attribute */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Line breaks inside a declaration: Value on the next line"; }
            }
        }
        requirement <'FMT-07'> SameLayoutAsTheEditPlanner {
            doc /* Text that the edit planner composes for a new element SHALL already be in the formatter's layout. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same layout as the edit planner"; }
            @Status { value = "implemented"; }
            requirement <'FMT-07.1'> PlannerOutputIsStable {
                doc /* WHEN the edit planner adds an element to a body on several lines in a formatted file and the result is formatted THEN formatting changes nothing */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same layout as the edit planner: Planner output is stable"; }
            }
        }
        requirement <'FMT-08'> CommentsAndBodiesPreserved {
            doc /* The formatter SHALL keep block comments, `doc` and `comment` bodies, textual representation bodies, strings and quoted names character for character, and `//` comments except for whitespace at their end. A comment SHALL stay after the same code token, and a comment that shares a line with code SHALL stay on that line. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Comments and bodies preserved"; }
            @Status { value = "implemented"; }
            requirement <'FMT-08.1'> DocComment {
                doc /* WHEN a doc comment spans several lines with its own indentation THEN its inner lines are unchanged and only its opening line follows the indent rule */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Comments and bodies preserved: Doc comment"; }
            }
            requirement <'FMT-08.2'> TextualRepresentation {
                // A comment cannot hold a star followed by a slash, so where the source text has them here a backslash stands between them.
                doc /* WHEN an element has `language "alf" /* body *\/` with irregular spacing inside the body THEN the body and the language string are unchanged */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Comments and bodies preserved: Textual representation"; }
            }
            requirement <'FMT-08.3'> CommentAtTheEndOfABody {
                doc /* WHEN a comment on its own line is the last thing before `}` THEN it takes the indent of the members */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Comments and bodies preserved: Comment at the end of a body"; }
            }
            requirement <'FMT-08.4'> QuotedName {
                doc /* WHEN a name is written `'Brake Pedal'` THEN it keeps both spaces and its quotes */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Comments and bodies preserved: Quoted name"; }
            }
        }
        requirement <'FMT-09'> SameModel {
            doc /* The formatted text SHALL have the same sequence of tokens other than whitespace, comments included, and the same element tree as the input. Otherwise the formatter SHALL return the input unchanged and report an internal error. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same model"; }
            @Status { value = "implemented"; }
            requirement <'FMT-09.1'> Fixtures {
                doc /* WHEN every `.sysml` and `.kerml` file of the official fixtures is formatted and parsed THEN the tokens and the element tree equal the original's */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same model: Fixtures"; }
            }
        }
        requirement <'FMT-10'> SameElementIDs {
            doc /* Formatting SHALL keep the ID of every element, also of an element whose name was changed in the text since `.sysml/ids.json` was last written. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same element IDs"; }
            @Status { value = "implemented"; }
            requirement <'FMT-10.1'> RenameByHandThenFormat {
                doc /* WHEN a user renames a part in the text and runs `sysml fmt` before any other command THEN the part keeps the ID it had under the old name */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Same element IDs: Rename by hand, then format"; }
            }
        }
        requirement <'FMT-11'> Idempotent {
            doc /* Formatting formatted text SHALL change nothing. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Idempotent"; }
            @Status { value = "implemented"; }
            requirement <'FMT-11.1'> SecondRun {
                doc /* WHEN a fixture file is formatted twice THEN the second run changes nothing */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Idempotent: Second run"; }
            }
        }
        requirement <'FMT-12'> FilesWithSyntaxErrorsAreNotFormatted {
            doc /* The formatter SHALL NOT change a file that has a syntax error, and SHALL report it as skipped with its first error. Other files SHALL still be formatted. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Files with syntax errors are not formatted"; }
            @Status { value = "implemented"; }
            requirement <'FMT-12.1'> HalfTypedBuffer {
                doc /* WHEN Format Document is requested on a buffer with a missing closing brace THEN no edit is returned */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Files with syntax errors are not formatted: Half-typed buffer"; }
            }
        }
        requirement <'FMT-13'> FormatCommand {
            doc /* The CLI SHALL provide `sysml fmt [PATHS]`, which rewrites the project's own files that differ and reports the counts of checked, changed and skipped files. It SHALL exit with 1 when a file was skipped. Dependencies, the standard library and files outside the project's scope SHALL NOT be written. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Format command"; }
            @Status { value = "implemented"; }
            requirement <'FMT-13.1'> Write {
                doc /* WHEN `sysml fmt` runs on a project with one unformatted file THEN the file is rewritten and a second run reports no changes */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Format command: Write"; }
            }
            requirement <'FMT-13.2'> Scope {
                doc /* WHEN `[scope]` of `sysml.toml` excludes a file THEN `sysml fmt` without paths does not touch it */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Format command: Scope"; }
            }
        }
        requirement <'FMT-14'> CheckMode {
            doc /* `sysml fmt --check` SHALL write nothing, list the files that would change, and exit with 1 when any would change or was skipped. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Check mode"; }
            @Status { value = "implemented"; }
            requirement <'FMT-14.1'> CheckInCI {
                doc /* WHEN `sysml fmt --check` runs on a project with one unformatted file THEN the file is listed, no file is written, `.sysml/ids.json` included, and the exit code is 1 */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Check mode: Check in CI"; }
            }
        }
        requirement <'FMT-15'> StandardInput {
            doc /* `sysml fmt --stdin` SHALL read one text from standard input and write the formatted text to standard output, writing no file. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Standard input"; }
            @Status { value = "implemented"; }
            requirement <'FMT-15.1'> SyntaxError {
                doc /* WHEN the text has a syntax error THEN standard output is empty, the error is on standard error and the exit code is 1 */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Standard input: Syntax error"; }
            }
        }
        requirement <'FMT-16'> ExistingCommandName {
            doc /* `sysml format`, with or without `--check` or `--write`, SHALL keep working as another name of `sysml fmt`. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Existing command name"; }
            @Status { value = "implemented"; }
            requirement <'FMT-16.1'> OldScript {
                doc /* WHEN a script runs `sysml format --write` THEN it does what `sysml fmt` does */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Existing command name: Old script"; }
            }
        }
        requirement <'FMT-17'> EditorFormatting {
            doc /* Format Document, Format Selection and `editor.formatOnSave` SHALL work for the project's own `.sysml` and `.kerml` files. Files of dependencies and libraries SHALL NOT be changed. The extension SHALL NOT turn format on save on by default. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Editor formatting"; }
            @Status { value = "implemented"; }
            requirement <'FMT-17.1'> FormatOnSave {
                doc /* WHEN a user has turned `editor.formatOnSave` on and saves an unformatted file THEN the saved text is the formatted text */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Editor formatting: Format on save"; }
            }
            requirement <'FMT-17.2'> Selection {
                doc /* WHEN Format Selection runs on three lines of a file THEN no other line of the file changes */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Editor formatting: Selection"; }
            }
        }
        requirement <'FMT-18'> FormatAWholeProjectInTheEditor {
            doc /* The extension SHALL offer a command that formats every file of the current project that differs, as one edit that can be undone, saves them, and reports how many files changed and how many were skipped for syntax errors. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Format a whole project in the editor"; }
            @Status { value = "implemented"; }
            requirement <'FMT-18.1'> SomeFilesDiffer {
                doc /* WHEN a user runs the command in a project with twelve files, three of them unformatted THEN the three are formatted and saved, and the message gives the numbers three and twelve */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Format a whole project in the editor: Some files differ"; }
            }
        }
        requirement <'FMT-19'> ListFilesToFormatInTheEditor {
            doc /* The extension SHALL offer a command that lists the files of the current project that formatting would change, and the files skipped for syntax errors, and changes nothing. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "List files to format in the editor"; }
            @Status { value = "implemented"; }
            requirement <'FMT-19.1'> List {
                doc /* WHEN a user runs the command in the same project THEN the three files are listed, each can be opened, and no file is changed */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "List files to format in the editor: List"; }
            }
        }
        requirement <'FMT-20'> IndentUnit {
            doc /* The indent unit SHALL be `[format] indent` of `sysml.toml` when set. Otherwise the editor SHALL use its own tab size and spaces setting, and the CLI SHALL use the unit the file already uses, or four spaces when it has none. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indent unit"; }
            @Status { value = "implemented"; }
            requirement <'FMT-20.1'> TabIndentedFile {
                doc /* WHEN `sysml fmt` runs on a file indented with tabs in a project with no `[format]` table THEN the file stays indented with tabs */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indent unit: Tab-indented file"; }
            }
            requirement <'FMT-20.2'> ProjectSetting {
                doc /* WHEN `[format] indent = 2` is set and the editor's tab size is 4 THEN Format Document and `sysml fmt` both use two spaces */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Indent unit: Project setting"; }
            }
        }
        requirement <'FMT-21'> FormattingDriftReport {
            doc /* `sysml check` SHALL report each file that `sysml fmt` would change as a hint `format-drift` that names the command to run. A hint SHALL NOT change the exit code of `sysml check`, with or without `--strict`. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Formatting drift report"; }
            @Status { value = "implemented"; }
            requirement <'FMT-21.1'> DefaultDoesNotFailCI {
                doc /* WHEN `sysml check --strict` runs on a project whose only findings are unformatted files and that has no `[format]` table THEN the hints are listed and the exit code is 0 */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Formatting drift report: Default does not fail CI"; }
            }
        }
        requirement <'FMT-22'> DriftLevel {
            doc /* A project SHALL be able to set `[format] check` in `sysml.toml` to `"off"`, `"hint"`, `"warn"` or `"error"`, and drift SHALL then be left out or counted at that level. */
            @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Drift level"; }
            @Status { value = "implemented"; }
            requirement <'FMT-22.1'> OptIn {
                doc /* WHEN `[format] check = "warn"` is set and `sysml check --strict` runs on an unformatted file THEN the exit code is not 0 */
                @SpecRef { spec = "openspec/specs/formatter/spec.md"; title = "Drift level: Opt in"; }
            }
        }
    }
    satisfy FormatterCapability::IndentationAndBraces by RustCoreStructure::Formatter;
    satisfy FormatterCapability::SpacingInDeclarations by RustCoreStructure::Formatter;
    satisfy FormatterCapability::ExpressionsKept by RustCoreStructure::Formatter;
    satisfy FormatterCapability::OneMemberPerLine by RustCoreStructure::Formatter;
    satisfy FormatterCapability::BlankLinesAndFileEnd by RustCoreStructure::Formatter;
    satisfy FormatterCapability::LineBreaksInsideADeclaration by RustCoreStructure::Formatter;
    satisfy FormatterCapability::SameLayoutAsTheEditPlanner by RustCoreEditStructure::PlanCore;
    satisfy FormatterCapability::CommentsAndBodiesPreserved by RustCoreStructure::Formatter;
    satisfy FormatterCapability::SameModel by RustCoreStructure::Formatter;
    satisfy FormatterCapability::SameElementIDs by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::SameElementIDs by LanguageServerStructure::FormatService;
    satisfy FormatterCapability::Idempotent by RustCoreStructure::Formatter;
    satisfy FormatterCapability::FilesWithSyntaxErrorsAreNotFormatted by RustCoreStructure::Formatter;
    satisfy FormatterCapability::FilesWithSyntaxErrorsAreNotFormatted by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::FormatCommand by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::CheckMode by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::StandardInput by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::ExistingCommandName by CliStructure::Dispatch;
    satisfy FormatterCapability::EditorFormatting by LanguageServerStructure::FormatService;
    satisfy FormatterCapability::EditorFormatting by ExtensionHostStructure::Activation;
    satisfy FormatterCapability::FormatAWholeProjectInTheEditor by ExtensionHostStructure::EditRequests;
    satisfy FormatterCapability::FormatAWholeProjectInTheEditor by LanguageServerStructure::FormatService;
    satisfy FormatterCapability::ListFilesToFormatInTheEditor by ExtensionHostStructure::EditRequests;
    satisfy FormatterCapability::ListFilesToFormatInTheEditor by LanguageServerStructure::FormatService;
    satisfy FormatterCapability::IndentUnit by LanguageServerStructure::FormatService;
    satisfy FormatterCapability::IndentUnit by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::FormattingDriftReport by RustCoreStructure::CheckReport;
    satisfy FormatterCapability::FormattingDriftReport by CliStructure::CheckAndFormat;
    satisfy FormatterCapability::DriftLevel by RustCoreStructure::Manifest;
    satisfy FormatterCapability::DriftLevel by RustCoreStructure::CheckReport;
    satisfy FormatterCapability::DriftLevel by CliStructure::CheckAndFormat;
    // derived from 13 of 22 requirements (leaves of RustCore satisfy them); not a judgement of its own
    satisfy FormatterCapability by RustCoreStructure::RustCore;
    // derived from 9 of 22 requirements (leaves of Cli satisfy them); not a judgement of its own
    satisfy FormatterCapability by CliStructure::Cli;
    // derived from 5 of 22 requirements (leaves of LanguageServer satisfy them); not a judgement of its own
    satisfy FormatterCapability by LanguageServerStructure::LanguageServer;
    // derived from 3 of 22 requirements (leaves of ExtensionHost satisfy them); not a judgement of its own
    satisfy FormatterCapability by ExtensionHostStructure::ExtensionHost;
}
