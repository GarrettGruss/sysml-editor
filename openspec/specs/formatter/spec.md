# formatter Specification

## Purpose
The SysML formatter: a stable layout for SysML text (indentation, braces, spacing) that never changes meaning.

## Requirements

### Requirement: Indentation and braces
The formatter SHALL indent each member one unit deeper than its owner, put the opening brace at the end of the declaration line after one space, put the closing brace of a body written over several lines on its own line at the owner's indent, and write an empty body as `{}`. An opening brace that follows a `//` comment SHALL stay on the line after the comment.

#### Scenario: Brace and indent
- **WHEN** a body's opening brace is on its own line and its members are indented with mixed tabs and spaces
- **THEN** the brace moves to the end of the declaration line and the members use one indent unit per level

#### Scenario: Comment before the brace
- **WHEN** the text is `part def Car // the car` followed by a line `{`
- **THEN** the brace stays on its own line and is not part of the comment

### Requirement: Spacing in declarations
The formatter SHALL put one space on both sides of `:`, `:>`, `:>>`, `::>` and the `=` of a feature value, no space before `;` and `,`, no space between a name or type and its multiplicity, one space between a keyword and a multiplicity, and no padding inside `[ ]` of a multiplicity or `< >` of a short name.

#### Scenario: Spacing
- **WHEN** a file contains `attribute < 'M' > mass:Real [ 0 .. * ]=3;`
- **THEN** the formatted text is `attribute <'M'> mass : Real[0..*] = 3;`

#### Scenario: Connector end
- **WHEN** a file contains `connect [1] a to [1] b;`
- **THEN** it is unchanged

### Requirement: Expressions kept
Inside an expression the formatter SHALL only collapse runs of spaces and set the spacing of `,`. It SHALL NOT add or remove spaces around operators, comparison signs, units or index brackets.

#### Scenario: Operators and units
- **WHEN** a constraint contains `a+b < 1000 [kg] and c>d`
- **THEN** the expression is unchanged

### Requirement: One member per line
The formatter SHALL start every member on its own line. A body that is on one line in the source SHALL stay on one line when it contains only a result expression, only redefinitions, or the values of a metadata annotation, or when it is inside an expression; `entry;` followed by `then` on the same line SHALL stay on that line. A body with a comment in it SHALL NOT be kept on one line, and a body on several lines SHALL NOT be joined.

#### Scenario: Short body split
- **WHEN** a file contains `part x { attribute y; }`
- **THEN** the attribute is on its own line, one unit deeper, and the closing brace on the next line

#### Scenario: Short body kept
- **WHEN** a file contains `constraint { mass < limit }` or `attribute p : Factor { :>> quantity = isq.L; :>> exponent = 1; }`
- **THEN** the line is unchanged

### Requirement: Blank lines and file end
The formatter SHALL keep at most one blank line in a row, remove blank lines directly after `{` and before `}`, remove trailing whitespace outside block comments, and end a file that is not empty with exactly one line break. Line breaks it writes SHALL use the file's own line ending. It SHALL NOT insert blank lines between members.

#### Scenario: Blank lines
- **WHEN** a file has three blank lines between two members and a blank line after an opening brace
- **THEN** one blank line remains between the members and none after the brace

#### Scenario: No imposed blank lines
- **WHEN** two definitions follow each other with no blank line
- **THEN** the formatter does not add one

#### Scenario: CRLF without final newline
- **WHEN** a file with CRLF line endings has no line break at its end
- **THEN** the formatted file ends with one CRLF and has no lone LF outside comments

### Requirement: Line breaks inside a declaration
The formatter SHALL keep line breaks inside a declaration or expression, SHALL NOT wrap long lines, and SHALL NOT switch between symbol and keyword forms such as `:>` and `specializes`.

#### Scenario: Value on the next line
- **WHEN** the value of an attribute starts on the line after `=`
- **THEN** it stays on that line, one unit deeper than the attribute

### Requirement: Same layout as the edit planner
Text that the edit planner composes for a new element SHALL already be in the formatter's layout.

#### Scenario: Planner output is stable
- **WHEN** the edit planner adds an element to a body on several lines in a formatted file and the result is formatted
- **THEN** formatting changes nothing

### Requirement: Comments and bodies preserved
The formatter SHALL keep block comments, `doc` and `comment` bodies, textual representation bodies, strings and quoted names character for character, and `//` comments except for whitespace at their end. A comment SHALL stay after the same code token, and a comment that shares a line with code SHALL stay on that line.

#### Scenario: Doc comment
- **WHEN** a doc comment spans several lines with its own indentation
- **THEN** its inner lines are unchanged and only its opening line follows the indent rule

#### Scenario: Textual representation
- **WHEN** an element has `language "alf" /* body */` with irregular spacing inside the body
- **THEN** the body and the language string are unchanged

#### Scenario: Comment at the end of a body
- **WHEN** a comment on its own line is the last thing before `}`
- **THEN** it takes the indent of the members

#### Scenario: Quoted name
- **WHEN** a name is written `'Brake  Pedal'`
- **THEN** it keeps both spaces and its quotes

### Requirement: Same model
The formatted text SHALL have the same sequence of tokens other than whitespace, comments included, and the same element tree as the input. Otherwise the formatter SHALL return the input unchanged and report an internal error.

#### Scenario: Fixtures
- **WHEN** every `.sysml` and `.kerml` file of the official fixtures is formatted and parsed
- **THEN** the tokens and the element tree equal the original's

### Requirement: Same element IDs
Formatting SHALL keep the ID of every element, also of an element whose name was changed in the text since `.sysml/ids.json` was last written.

#### Scenario: Rename by hand, then format
- **WHEN** a user renames a part in the text and runs `sysml fmt` before any other command
- **THEN** the part keeps the ID it had under the old name

### Requirement: Idempotent
Formatting formatted text SHALL change nothing.

#### Scenario: Second run
- **WHEN** a fixture file is formatted twice
- **THEN** the second run changes nothing

### Requirement: Files with syntax errors are not formatted
The formatter SHALL NOT change a file that has a syntax error, and SHALL report it as skipped with its first error. Other files SHALL still be formatted.

#### Scenario: Half-typed buffer
- **WHEN** Format Document is requested on a buffer with a missing closing brace
- **THEN** no edit is returned

### Requirement: Format command
The CLI SHALL provide `sysml fmt [PATHS]`, which rewrites the project's own files that differ and reports the counts of checked, changed and skipped files. It SHALL exit with 1 when a file was skipped. Dependencies, the standard library and files outside the project's scope SHALL NOT be written.

#### Scenario: Write
- **WHEN** `sysml fmt` runs on a project with one unformatted file
- **THEN** the file is rewritten and a second run reports no changes

#### Scenario: Scope
- **WHEN** `[scope]` of `sysml.toml` excludes a file
- **THEN** `sysml fmt` without paths does not touch it

### Requirement: Check mode
`sysml fmt --check` SHALL write nothing, list the files that would change, and exit with 1 when any would change or was skipped.

#### Scenario: Check in CI
- **WHEN** `sysml fmt --check` runs on a project with one unformatted file
- **THEN** the file is listed, no file is written, `.sysml/ids.json` included, and the exit code is 1

### Requirement: Standard input
`sysml fmt --stdin` SHALL read one text from standard input and write the formatted text to standard output, writing no file.

#### Scenario: Syntax error
- **WHEN** the text has a syntax error
- **THEN** standard output is empty, the error is on standard error and the exit code is 1

### Requirement: Existing command name
`sysml format`, with or without `--check` or `--write`, SHALL keep working as another name of `sysml fmt`.

#### Scenario: Old script
- **WHEN** a script runs `sysml format --write`
- **THEN** it does what `sysml fmt` does

### Requirement: Editor formatting
Format Document, Format Selection and `editor.formatOnSave` SHALL work for the project's own `.sysml` and `.kerml` files. Files of dependencies and libraries SHALL NOT be changed. The extension SHALL NOT turn format on save on by default.

#### Scenario: Format on save
- **WHEN** a user has turned `editor.formatOnSave` on and saves an unformatted file
- **THEN** the saved text is the formatted text

#### Scenario: Selection
- **WHEN** Format Selection runs on three lines of a file
- **THEN** no other line of the file changes

### Requirement: Format a whole project in the editor
The extension SHALL offer a command that formats every file of the current project that differs, as one edit that can be undone, saves them, and reports how many files changed and how many were skipped for syntax errors.

#### Scenario: Some files differ
- **WHEN** a user runs the command in a project with twelve files, three of them unformatted
- **THEN** the three are formatted and saved, and the message gives the numbers three and twelve

### Requirement: List files to format in the editor
The extension SHALL offer a command that lists the files of the current project that formatting would change, and the files skipped for syntax errors, and changes nothing.

#### Scenario: List
- **WHEN** a user runs the command in the same project
- **THEN** the three files are listed, each can be opened, and no file is changed

### Requirement: Indent unit
The indent unit SHALL be `[format] indent` of `sysml.toml` when set. Otherwise the editor SHALL use its own tab size and spaces setting, and the CLI SHALL use the unit the file already uses, or four spaces when it has none.

#### Scenario: Tab-indented file
- **WHEN** `sysml fmt` runs on a file indented with tabs in a project with no `[format]` table
- **THEN** the file stays indented with tabs

#### Scenario: Project setting
- **WHEN** `[format] indent = 2` is set and the editor's tab size is 4
- **THEN** Format Document and `sysml fmt` both use two spaces

### Requirement: Formatting drift report
`sysml check` SHALL report each file that `sysml fmt` would change as a hint `format-drift` that names the command to run. A hint SHALL NOT change the exit code of `sysml check`, with or without `--strict`.

#### Scenario: Default does not fail CI
- **WHEN** `sysml check --strict` runs on a project whose only findings are unformatted files and that has no `[format]` table
- **THEN** the hints are listed and the exit code is 0

### Requirement: Drift level
A project SHALL be able to set `[format] check` in `sysml.toml` to `"off"`, `"hint"`, `"warn"` or `"error"`, and drift SHALL then be left out or counted at that level.

#### Scenario: Opt in
- **WHEN** `[format] check = "warn"` is set and `sysml check --strict` runs on an unformatted file
- **THEN** the exit code is not 0
