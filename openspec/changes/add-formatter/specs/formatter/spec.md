## ADDED Requirements

### Requirement: Canonical layout
The formatter SHALL print one canonical layout for `.sysml` and `.kerml` text: bodies indented one unit per level, the opening brace at the end of its declaration line after one space, the closing brace on its own line, an empty body written `{}`, one space on both sides of `:`, `:>`, `:>>`, `::>` and `=`, and multiplicity following its name or type with no space.

#### Scenario: Spacing
- **WHEN** a file contains `attribute mass:Real=3;`
- **THEN** the formatted text is `attribute mass : Real = 3;`

#### Scenario: Brace and indent
- **WHEN** a body's opening brace is on its own line and its members are indented with mixed tabs and spaces
- **THEN** the brace moves to the end of the declaration line and the members use one indent unit per level

### Requirement: Whitespace and blank lines
The formatter SHALL remove trailing whitespace and spaces before `;` and `,`, keep at most one blank line in a row, remove blank lines directly after `{` and before `}`, and end the file with exactly one line ending in the file's own style. It SHALL NOT insert blank lines between members, join or split statements, wrap lines, or switch between symbol and keyword forms such as `:>` and `specializes`.

#### Scenario: Blank lines
- **WHEN** a file has three blank lines between two members and a blank line after an opening brace
- **THEN** one blank line remains between the members and none after the brace

#### Scenario: No imposed blank lines
- **WHEN** two definitions follow each other with no blank line
- **THEN** the formatter does not add one

### Requirement: Same layout as the edit planner
The formatter's spacing and indentation rules SHALL be the rules the edit planner prints, so that text the editor or a tool wrote for a new element is already formatted.

#### Scenario: Planner output is stable
- **WHEN** the edit planner adds an element to a formatted file and the result is formatted
- **THEN** formatting changes nothing

### Requirement: Content preserved
The formatter SHALL change only whitespace and line structure. Line comments, block comments, `doc` and `comment` bodies, metadata values, textual representation bodies (`language "..." /* ... */`), string literals and quoted names SHALL be kept character for character, including interior line breaks and indentation; a comment on its own line SHALL take the indent of the code it precedes. The sequence of non-whitespace, non-comment tokens SHALL be unchanged.

#### Scenario: Doc comment
- **WHEN** a doc comment spans several lines with its own indentation
- **THEN** its interior lines are unchanged and only the position of its opening `/*` follows the indent rule

#### Scenario: Textual representation
- **WHEN** an element has `language "alf" /* body */` with irregular spacing inside the body
- **THEN** the body and the language string are unchanged

#### Scenario: Quoted name
- **WHEN** a name is written `'Brake  Pedal'`
- **THEN** it keeps both spaces and its quotes

### Requirement: Same model, same IDs, idempotent
The formatted text SHALL parse to the same model with the same element IDs as the input, and formatting formatted text SHALL change nothing. If the formatted text would differ in model or in the token sequence the formatter SHALL return the input unchanged and report an internal error.

#### Scenario: Fixtures
- **WHEN** every `.sysml` and `.kerml` file of the official fixtures is formatted, re-parsed and formatted again
- **THEN** the model and element IDs equal the original's and the second run changes nothing

### Requirement: Files with syntax errors are not formatted
The formatter SHALL NOT change a file or range whose text has syntax errors, and SHALL report the file as skipped with its first error.

#### Scenario: Half-typed buffer
- **WHEN** Format Document is requested on a buffer with a missing closing brace
- **THEN** no edit is returned

### Requirement: Format command
The CLI SHALL provide `sysml fmt [PATHS] [--check] [--stdin]`. Without `--check` it SHALL rewrite changed files and report the counts. With `--check` it SHALL write nothing, list the files that would change, and exit non-zero if any would change or any was skipped for syntax errors. Dependencies and the standard library SHALL NOT be written.

#### Scenario: Check in CI
- **WHEN** `sysml fmt --check` runs on a project with one unformatted file
- **THEN** the file is listed, nothing is written and the exit code is non-zero

#### Scenario: Write
- **WHEN** `sysml fmt` runs on the same project
- **THEN** the file is rewritten and a second run reports no changes

### Requirement: Editor formatting
The language server SHALL support `textDocument/formatting` and `textDocument/rangeFormatting`, returning minimal edits and using the request's tab size and `insertSpaces` for indentation. Range formatting SHALL change only the whole lines that intersect the range. The extension SHALL make Format Document, Format Selection and `editor.formatOnSave` work for `.sysml` and `.kerml` files. Read-only files SHALL return no edits.

#### Scenario: Format on save
- **WHEN** `editor.formatOnSave` is on and a user saves an unformatted file
- **THEN** the saved text is the formatted text

#### Scenario: Selection
- **WHEN** Format Selection runs on three lines of a file
- **THEN** only those lines change

### Requirement: Formatting drift report
`sysml check` SHALL report each file that `sysml fmt` would change as a hint-level diagnostic `format-drift` with a fix hint naming `sysml fmt`. A hint SHALL NOT change the exit code of `sysml check`, with or without `--strict`. A project MAY set `[format] check` in `sysml.toml` to `"warn"` or `"error"` so that drift counts as a warning or an error.

#### Scenario: Default does not fail CI
- **WHEN** `sysml check --strict` runs on a project with unformatted files and no `[format]` table
- **THEN** the drift hints are listed and the exit code is unchanged

#### Scenario: Opt in
- **WHEN** `[format] check = "warn"` is set and `sysml check --strict` runs on an unformatted file
- **THEN** the exit code is non-zero
