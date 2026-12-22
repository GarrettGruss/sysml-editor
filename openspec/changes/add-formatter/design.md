# Design

## Context

Decision numbers D230 to D259 are reserved for the three v0.14.0 changes `add-formatter` (D230 to D241), `add-project-servers` (D242 to D250) and `add-web-viewer` (D251 to D259).

### What exists

- `crates/sysml-core/src/edit/` prints text for new elements: `insert.rs` (`build_declaration`, `with_body`, `insert_decls`), `text.rs` (`detect_eol`, `detect_indent_unit`, `indent_lines`, `flatten`), `comment.rs` (`new_comment_decl`), `tagging.rs` (`@Meta { key = value; }` on one line) and `requirement_parts.rs`. It writes `keyword <short> 'Name' : Type[m];`, ` = value`, bodies as `{`, members one level deeper, `}`, and takes the indent unit and the line ending from the file.
- `sysml format [FILES] [--check | --write]` is already a public CLI verb (`Command::Format` in `args.rs`, `format()` in `commands.rs`, help examples, `schemas/cli.schema.json`, tests in `crates/sysml-cli/tests/cli.rs`). It calls the placeholder `sysml_core::format_stub`, so it never changes a file. There is no `fmt` verb. With no files it walks the whole folder and ignores `[scope]`; a folder argument is not supported.
- The lexer is lossless. Whitespace, `// ...`, `/* ... */` and `//* ... */` are trivia tokens; a `//` token stops before the line break. The body of `doc`, `comment` and `rep` is a `BlockComment`, so it is trivia too, and a comparison of code tokens alone would not notice a lost comment or doc body.
- `Severity` (`validate.rs`) has only `Error` and `Warning`; `check_cmd::render` counts every problem that is not an error as a warning, and `--strict` fails on any problem.
- Element IDs live in `.sysml/ids.json`. The reconciler (`ids/reconcile.rs`) matches first by owner, kind, name and ordinal, then by content hash. The hash collapses whitespace runs but does not ignore them: `mass:Real` and `mass : Real` have different hashes.

### What the fixtures show

Measured on `fixtures/sysml-v2-release` and `fixtures/sysml-v2-models`: 440 files (346 `.sysml`, 94 `.kerml`).

| Aspect | Official files | Formatter |
|---|---|---|
| Opening brace | about 6 000 at the end of the line, 7 on a line of its own | end of line after one space |
| `:`, `:>`, `:>>`, `=` | spaced in more than 90 percent of uses | one space on both sides |
| Multiplicity after a name or type | 3 986 tight, 881 spaced | tight |
| `[` after a keyword (`connect [1]`, `to [1]`, `then [1]`, `all [1]`) | 301 spaced, 4 tight | one space |
| `[` after a number (a unit, `1000 [lb]`) | 149 spaced, 102 tight | kept as written |
| `doc` body on the next line | 1 652, of which 1 635 at the indent of `doc`; 311 on the same line | line kept, at the indent of `doc` |
| Comment on its own line just before `}` | 47 at the member indent, 1 at the brace indent | member indent |
| One-line body padding | 1 787 `{ x }`, 99 `{x}` | `{ x }` |
| Empty body | 15 `{}`, 6 `{ }`, 55 over two lines | `{}` |
| Blank line before a definition | about half | none added |
| Line ending | 18 files CRLF, 2 mixed | the file's own |
| No final newline | 357 of 440 files | one added |

Bodies with no comment in them, by what they contain (one line against several lines in the official files):

| Body contains | One line | Several lines | Formatter |
|---|---|---|---|
| only a result expression: `constraint { mass < limit }`, `inv { x > 0 }` | 169 | 47 | a one-line body stays |
| only redefinitions: `{ :>> quantity = isq.L; :>> exponent = 1; }` (nested ones too) | 1 278 | 493 | a one-line body stays |
| a body inside an expression: `collect {in x; x.mass}` | 40 | 21 | lines kept as written |
| values of a metadata annotation: `@Safety { isMandatory = true; }` | 42 | 91 | a one-line body stays, because the edit planner prints this form |
| only parameters (`in`, `out`, `inout`, `return`) | 338 | 409 | split; no clear preference |
| only enumeration values | 4 | 198 | split |
| other members of one sort: `part x { attribute y; }` | 55 | 1 488 | split |
| mixed members | 1 | 934 | split |
| `entry; then off;` as two statements | 11 | 3 | stays on one line |

## Decisions

### D230: One printer, parity with the edit planner
The formatter's spacing rules are the rules the edit planner prints. A test makes the planner add each kind of element it composes itself (not a declaration text the caller supplied) to a formatted file, in an owner that ends in `;` or whose body is on several lines, and requires that formatting changes nothing. Where the two differ today the planner is changed, not the rule: `requirement_parts.rs` prints `{ }` for an empty body and must print `{}`. The recorded planner operations (`tests/plan_parity.rs`) are replayed on formatted files for the same check. Operations that take text away (delete, move, export, remove) are not covered: they may leave an empty body over two lines or a blank line next to a brace, which the formatter cleans up. Goldens that move are changed by hand and listed in the PR.

### D231: Layout rules, each with an example
The rules change whitespace and line breaks only. Examples show before, then after.

1. **Indent**: one unit per enclosing body `{ }`. The unit is set by D237. `part def Car {` / `  part engine : Engine;` / `}` becomes `part def Car {` / `    part engine : Engine;` / `}` with a unit of 4.
2. **Braces**: `{` ends the declaration line after one space; `}` is on its own line at the owner's indent. `part def Car{` becomes `part def Car {`, and a `{` on the next line moves up. Exception: when a `//` comment stands between the declaration and `{`, the brace stays on the line after the comment, at the owner's indent. What belongs to the same statement after `}` (`;`, `else`, `until`) keeps its line.
3. **Empty body**: `{ }` or `{` / `}` with nothing inside, comments included, becomes `{}`. It never becomes `;`, which is another token.
4. **Typing**: one space on each side of `:`. `attribute mass:Real;` becomes `attribute mass : Real;`.
5. **Specialization and redefinition**: one space on each side of `:>`, `:>>`, `::>` and `=>`, and none before one that starts a declaration. `part x :>Base;` becomes `part x :> Base;`. Keyword forms (`specializes`, `redefines`) are kept; the formatter never switches between symbol and keyword.
6. **Values**: one space on each side of the `=` or `:=` of a feature value, and after `default`. `attribute n=3;` becomes `attribute n = 3;`.
7. **Multiplicity**: the multiplicity of a declaration follows a name or a type with no space, follows a keyword with one space, and has no padding inside. `part wheels : Wheel [ 0 .. * ];` becomes `part wheels : Wheel[0..*];`; `connect [1] a to [1] b;` is unchanged. A `[` in an expression (a unit or an index) is not a multiplicity and is kept as written.
8. **Terminators**: no space before `;` or `,`, also after a comment, and one space after `,` on the same line.
9. **Other spacing**: a run of spaces or tabs between two tokens becomes one space. The brackets of a short name have no padding: `< 'R1' >` becomes `<'R1'>`. Inside an expression nothing else changes: rules 4 to 7 do not apply there and `a+b` stays `a+b`. Whether `<`, `[`, `:` or `=` is part of a declaration or of an expression is read from the syntax tree, never guessed from the characters.
10. **One member per line**: every member of a body, and every top-level member, starts on its own line. `part x { attribute y; attribute z; }` becomes four lines. The forms the official models clearly prefer on one line are kept when the source has them on one line: a body with only a result expression, a body with only redefinitions (nested ones by the same rule), a metadata annotation body, a body inside an expression, and `entry; then x;`. A kept one-line body has one space after `{` and before `}`; a body inside an expression is kept as written. A body with a comment in it is never kept on one line. A body already on several lines is never joined. There is no width limit.
11. **Blank lines**: a run of blank lines becomes one; blank lines directly after `{` and directly before `}` are removed. No blank line is inserted between definitions (decided by the lead). This deviates from the wording of #778 ("blank lines between definitions"): about half of the official definitions have none, so inserting them would rewrite half of every model.
12. **Trailing whitespace** is removed at the end of every line outside block comments, and at the end of a `//` comment.
13. **File end**: exactly one line break after the last token. Line breaks the formatter writes use the ending `detect_eol` finds (the first one in the file outside block comments, as the planner does). An empty file stays empty.
14. **Line breaks inside a declaration or an expression** are kept, never added or joined. A continuation line is indented one unit deeper than the first line of its declaration, plus one for every `(`, `[` or expression `{` still open at its start (a line that starts with the closing bracket counts it as closed).

The formatter never removes whitespace where the two tokens written together would be read as other tokens (`1 .. 5` in an expression, two operators side by side). The check of D233 is the backstop.

### D232: Comments and textual bodies
- A `//` comment keeps its text except spaces and tabs at its end (rule 12), and is always followed by a line break. A block comment (`/* */` and `//* */`), a `doc` or `comment` body and a `rep` or `language` body are kept byte for byte, line endings inside them included. Only the place of the opening mark moves; the lines inside are not re-indented.
- A comment that follows code on its line stays on that line, one space after the code. When members that shared a line are split, a comment stays with the member before it.
- A comment on its own line takes the indent of the members of the body it is in, also just before `}`.
- A `doc`, `comment`, `rep` or `language` body that starts on a new line keeps that line and takes the indent of its declaration, not a continuation indent.
- Quoted names and strings are copied exactly, interior spaces included.

### D233: Safety checks
- A file with a syntax error is not formatted. `sysml fmt` reports it as skipped with its first error and formats the other files; the language server returns no edits. A byte order mark is a syntax error to the parser: a caller that reads files takes it off before formatting and writes it back, so that it is neither refused nor lost.
- Before returning a result the formatter parses it and compares (a) the sequence of all tokens except whitespace, comments and bodies included, ignoring whitespace at the end of `//` comments, and (b) the element tree: kinds, names, short names, owners, order, documentation. A difference discards the result, reports `format-internal-error` and changes nothing. This costs one extra parse.
- Formatting its own output changes nothing. Every fixture is tested for it (D241).

### D234: Range formatting
A range request formats the whole file in memory and returns the edits that touch lines of the range. The result of Format Selection therefore never differs from what Format Document would do there. A split can turn one selected line into several. A syntax error anywhere in the file gives no edits. Both requests return edits for changed lines only, so cursors and undo behave.

### D235: Element IDs
Formatting keeps kind, name, owner and order of every element, so the first matching rule of the reconciler keeps every ID. The content hashes stored in `.sysml/ids.json` do change. Two consequences:
- When `sysml fmt` will write a file and the project has an `ids.json`, it reconciles all model files with their text before formatting, as `sysml check` does (an element moved by hand from an unchanged file would otherwise get a new ID; files with a syntax error keep their entries), and saves that before the first write, so an interrupted run leaves matching IDs. Then it reconciles the files it wrote with their text after, through `IdTable::update`, and saves again. Without the first step, an element renamed by hand since the last `sysml check` would lose its ID, because its old hash no longer matches the formatted text.
- `ids.json` may therefore show changed `contentHash` values after `sysml fmt`; IDs do not change. `--check` and `--stdin` write no `ids.json`.
In the editor nothing is added: the edits arrive as a document change and the server reconciles as for typing.

### D236: Where the code lives
`crates/sysml-core/src/format/` (`mod.rs`, `rules.rs`, `trivia.rs`, `tests.rs`): text, language (SysML or KerML) and options in, text out; no LSP or `vscode` types. `detect_eol` and `detect_indent_unit` are shared with the planner. `format_stub` is removed.

### D237: Options
The only option is the indent unit; there is one canonical layout.
- Command line and drift report: `[format] indent` of `sysml.toml` (a number of spaces from 1 to 8, or `"tab"`), else the unit `detect_indent_unit` finds in the file, else 4 spaces. A fixed default of 4 would report every tab-indented file and undo what the planner writes.
- Language server: `[format] indent` when the project sets it, so that the editor and CI agree; else the request's `tabSize` and `insertSpaces`, which are the editor's values as #778 asks.
- `detect_indent_unit` is changed to skip lines inside block comments, which the formatter does not touch, and to measure only the step from a line that opens a body to the next line: continuation lines and bodies inside expressions are indented by other amounts, so counting them made each run indent deeper. Detection gives the same unit before and after formatting.
Format on save stays VS Code's `editor.formatOnSave`. The extension ships no default for it (decided by the lead).

### D238: CLI `sysml fmt`
`sysml fmt [PATHS...] [--check] [--stdin]` replaces `sysml format`.
- No path: the project's own files, as `sysml check` selects them (`[scope]` applied, dependencies never). A path is a file or a folder; a folder means the project's own files below it.
- An explicit path that is not one of the project's own files (outside the project, in a dependency or nested project, left out by `[scope]`, or a link that leads out of the project) is a usage error and nothing is written.
- Each file is written aside and renamed; permissions, links, line endings and a byte order mark are kept. A file that is read-only, unreadable or changed while `fmt` ran is reported as skipped, and the others are still formatted.
- Default: rewrite changed files in place, print each changed or skipped file and `N checked, M changed, K skipped`, exit 0. The exit code is 1 when a file was skipped.
- `--check` writes nothing, lists the files that would change, and exits 1 when any would change or was skipped.
- `--stdin` reads one SysML text and writes the result to standard output; on a syntax error it writes the error to standard error, nothing to standard output, and exits 1. It takes no path.
- `sysml format` stays as a hidden alias and accepts `--write` without effect, so that existing scripts run. It changed no file before, so writing by default breaks nothing.
- The JSON envelope (`--format json`) has `command: "fmt"` and `data: { checked, changed: [file], skipped: [{ file, error }] }`; `schemas/cli.schema.json` is updated.
- The command writes to disk also while VS Code is open, as a user's own edit would. The editor reloads clean documents.

CLAUDE.md requires every feature to be reachable from the extension, so two commands do the same for a whole project:
- `sysml.formatProject` ("SysML: Format Project") formats every file of the current project's own files and reports "Formatted M of N files", with the number of files skipped for syntax errors.
- `sysml.listUnformattedFiles` ("SysML: List Files to Format") lists the files that would change and the skipped ones in a quick pick that opens the chosen file, and changes nothing. With nothing to list it says so.

The current project is the one of the active editor's file, else the only one, else the user picks. Both call a server request `sysml/format` that takes the project root and returns the number of files checked, the edits per file, computed from the open buffers (with the version of an open document, so that the client can refuse stale edits), and the skipped files with their first error. The client applies the edits as one workspace edit, so one undo takes them back in all files (a file whose text no longer has the `hash` the reply gives, or that is read-only, is left out and reported as skipped), and saves the files, except those that had unsaved edits before, as a rename with F2 does (`src/client/rename-save.ts`).

### D239: Drift report in `sysml check`
`sysml check` reports `format-drift` on line 1 of each file `sysml fmt` would change: "layout differs from `sysml fmt`; run `sysml fmt FILE`". The default level is a hint, which changes no exit code and is not counted as a warning, also with `--strict`, so no existing CI breaks. `[format] check = "warn"` or `"error"` in `sysml.toml` makes it count; `"off"` skips it. This needs a `Hint` severity in the core, the envelope schema (`Severity`) and the summary (`hints`), and `--strict` must look at errors and warnings only. The report has one line per file, for the own files `sysml fmt` would write only, and one closing line that names `check = "off"`. The command it names includes `--project` when `sysml check` ran in another folder. A file with syntax errors has no drift report. `sysml apply` and the editor's diagnostics do not report drift: the editor offers Format Document, and formatting every file at each change would cost a parse each time.

### D240: LSP
The server advertises `documentFormattingProvider` and `documentRangeFormattingProvider`. Edits are computed from the server's current text of the document (the open buffer), with UTF-16 positions. A document that is not one of the project's own files (dependency, bundled library, standard library) gets no edits. When a syntax error is why there are no edits, the server shows the error as a message, once until the file can be formatted again, so that format on save does not repeat it at every save. There is no on-type formatting.

### D241: Tests
One unit test for each example above; the comment positions of D232 (between a name and `{`, after `{`, at a line end, before `}`, `//*` blocks, inside an expression); `rep` and `language` bodies; CRLF, mixed endings, tabs, no final newline, empty file, KerML. A test formats every fixture file, compares tokens and tree, checks the IDs against a sidecar made before formatting, and formats again. Planner parity (D230). CLI tests of exit codes, `[scope]`, skipped files and an ID kept through a rename by hand followed by `sysml fmt`. An LSP test; an integration test of Format Document (CI runs it). Budget: a 5 000-line file in under 100 ms (TBR).

## Risks

- Comments aligned in columns at line ends lose the alignment (one space before `//`).
- Changing tabs to spaces leaves the inner lines of a multi-line doc comment with their old tabs, because #778 asks to keep every comment exactly.
