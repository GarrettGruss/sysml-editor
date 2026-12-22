# Design

## Context

Decision numbers D230 to D259 are reserved for the three v0.14.0 changes `add-formatter` (D230 to D241), `add-project-servers` (D242 to D250) and `add-web-viewer` (D251 to D259).

### What exists

- `crates/sysml-core/src/edit/` prints text for new elements: `insert.rs` (`build_declaration`, `with_body`, `insert_decls`), `text.rs` (`detect_eol`, `detect_indent_unit`, `indent_lines`, `flatten`) and `comment.rs`. It writes `keyword [<short>] 'Name' : Type[m];`, ` = value`, bodies as `{`, members one level deeper, `}`, and takes the indent unit from the file (a tab, or the dominant step in spaces, default 4) and the line ending from the file.
- `sysml-core::format_stub` returns its input; `sysml fmt` in the CLI already exists as an internal `format(ws, files, check, write)` helper that calls it and reports `{checked, changed}`.
- The lexer keeps comments and whitespace as trivia tokens (`SyntaxKind::Whitespace`, `LineComment`, `BlockComment`) in a lossless CST (`cst.rs`), so a layout-only rewrite can be done on trivia between code tokens.

### What the fixtures show (measured on `fixtures/sysml-v2-release` and `fixtures/sysml-v2-models`, 352 `.sysml` files, 43 258 lines; "library" is `sysml.library`, 23 421 lines; "examples" the rest, 19 837 lines)

| Aspect | Library | Examples | Our printer |
|---|---|---|---|
| Opening brace | 1 754 at line end after one space, 0 on its own line | 3 188 at line end (274 without a space), 0 own line | line end after one space |
| Space around `:` | 638 spaced, 3 tight | 2 211 spaced, 243 tight | ` : ` |
| `:>` and `:>>` | 2 060 and 2 420 spaced, 0 tight | 644 and 773 spaced, 57 and 1 tight | not printed by the planner (keywords kept as written) |
| `=` | 2 633 spaced, 7 tight | 1 288 spaced, 50 tight | ` = ` |
| Multiplicity | `Type[0..*]` 1 953, `Type [0..*]` 257 | `name[1] : T` 469, `name [1]` 88 | tight (`Type[m]`) |
| Indent | tabs in 4 846 lines; spaces elsewhere (4 and 8 dominant) | 4, 8, 12 spaces dominant; 12 005 lines start with a tab | file's unit, default 4 spaces |
| Trailing whitespace | 1 079 lines | 3 485 lines | none |
| Blank line before a definition | 536 of 1 056 | 699 of 1 346 | none added; inserted members follow the neighbour |
| Blank line right after `{` | 0 | 173 | none |
| Runs of 2+ blank lines | 9 | 31 | none |
| Empty body | none | 18 `{}` | `;` (a body only when there is content) |
| CRLF lines | 45 | 520 | file's line ending |
| Missing final newline | not measured per file | 282 files in total | n/a |

The official files are not uniform (tabs, trailing whitespace, CRLF all occur), so they fix only the choices where one form clearly dominates; where they split about evenly (blank lines before definitions, indent character) the formatter normalises or keeps and does not impose taste.

## Decisions

### D230: One printer, parity with the edit planner
The formatter's spacing rules are the rules the edit planner already prints. A test builds a new element with the planner, formats the result, and requires no change. Where the official fixtures disagree with our printer the formatter follows the printer unless a rule below says otherwise, because a file edited by the editor must already be formatted.

### D231: Layout rules, each with an example
All rules change whitespace and line structure only. Examples show before then after.

1. **Indent** one level per nesting of a body `{ }`, `4` spaces by default (the fixtures' dominant step and the planner's default), or the editor's tab size or a tab (D237). Mixed tabs and spaces at the start of a line are replaced by the configured unit.
   `part def Car {` / `  part engine : Engine;` / `}` becomes `part def Car {` / `    part engine : Engine;` / `}`.
2. **Braces** open at the end of the declaration line after exactly one space; the closing brace is on its own line at the owner's indent. Fixtures: 0 own-line braces in 4 942 uses. `part def Car{` becomes `part def Car {`; `part def Car\n{` becomes `part def Car {`.
3. **Empty body** `{ }` or `{\n}` with no members and no comments becomes `{}`. Fixtures: 18 uses of `{}`, none of `{ }` or a split pair.
4. **Typing** `:` has one space on both sides (and `:` after a short name or `ref`): `attribute mass:Real;` becomes `attribute mass : Real;`. Fixtures: 2 849 spaced against 246 tight, and the planner prints ` : `.
5. **Specialization and redefinition** `:>`, `:>>` and `::>` have one space on both sides: `part x :>Base` becomes `part x :> Base`. Fixtures: 2 704 and 3 193 spaced against 57 and 1 tight. Keyword forms (`specializes`, `redefines`, `subsets`, `references`) are kept as written; the formatter never switches between symbol and keyword (same model, but the author's choice).
6. **Value assignment** `=`, `:=` and `default =` have one space on both sides. `attribute n=3;` becomes `attribute n = 3;`.
7. **Multiplicity** `[ ... ]` follows its name or type with no space and no inner padding: `part wheels : Wheel [ 4 ];` becomes `part wheels : Wheel[4];`. The library splits 1 953 tight to 257 spaced and the planner prints tight.
8. **Terminators and separators**: no space before `;` or `,`, one space after `,`: `import A::B ;` becomes `import A::B;`.
9. **Other code spacing**: single spaces between keywords and names, collapsed from runs of spaces or tabs; one space after `<` and before `>` is removed in short names (`< 'R1' >` becomes `<'R1'>`). Tokens inside parentheses, expressions and `[ ]` keep their order and are separated by a single space where the source had whitespace, and by none where it had none (the formatter does not insert or remove operator spacing inside expressions beyond rules 4 to 8, so `a+b` stays `a+b`).
10. **Blank lines**: a run of blank lines becomes at most one; blank lines directly after `{` and directly before `}` are removed; the formatter never inserts a blank line between members. The official files put a blank line before 50 percent of definitions, so a rule that inserted them would rewrite half of every model. This differs from the wording of #778 ("blank lines between definitions"); see open question Q1.
11. **Trailing whitespace** is removed from every line outside block comments, doc bodies and textual representation bodies, which stay verbatim (D232).
12. **File end**: exactly one line ending after the last token or comment; the file's own line ending style (LF or CRLF) is kept, and a file with mixed endings takes the dominant one.
13. **Line breaks inside a declaration are kept**, never joined and never added; a continuation line is indented one unit deeper than the first line of its declaration. `attribute mass redefines Vehicle::mass =` then a value on the next line keeps two lines, with the value one unit in. There is no maximum line width (the library has 2 706 lines over 100 columns, mostly comments).
14. **Members on one line**: `part a; part b;` stays on one line only when it was on one line in the source and the owner's body was on that line; otherwise the formatter does not split or join statements (D235).

### D232: Comments and textual bodies are verbatim
- A line comment `// ...` keeps its text; only trailing whitespace before the line end is removed. A comment on its own line takes the indent of the next code line (or the closing brace's, if none follows); a trailing comment stays on its line with one space before `//`.
- A block comment `/* ... */`, a `doc` or `comment` body and a `note`-style annotation keep every character including interior line breaks and interior indentation. Only the position of the opening `/*` is re-indented. Doc bodies are never re-flowed or re-indented inside.
- Metadata bodies (`@Meta { ... }`) are formatted as ordinary bodies by rules 1 to 8; their string and number values are untouched.
- Textual representation `language "alf" /* ... */` (also `rep language`): the language string and the `/* */` body are byte for byte; only the whitespace before `language` and between its parts follows the rules above. The body is never parsed or re-indented because its language is not SysML.
- Quoted (unrestricted) names `'a name'` and string literals are copied exactly, including interior spaces; short names `<'R1'>` keep their quotes.
- The formatter works on the lossless token stream: the sequence of non-trivia tokens is identical before and after, and a debug check verifies this (D233).

### D233: Safety checks
- A file with any syntax error from the parser is not formatted: `sysml fmt` reports it as skipped with its first error, writes nothing to it, and (with `--check`) exits non-zero; the LSP returns no edits. (A half-edited buffer must not be rewritten.)
- Before returning edits the formatter re-parses its output and compares the model (kinds, qualified names, element IDs from the ID layer) and the non-trivia token sequence with the input. A mismatch discards the result, reports `format-internal-error` and changes nothing. This cost is one extra parse and is bounded by the file size.
- Idempotence: formatting its own output returns it unchanged; every fixture is tested for it (D241).

### D234: Range formatting
Range formatting formats the whole lines that intersect the range, using the indentation level of the enclosing body, and only returns edits inside those lines. A range that cuts through a comment or token extends to the full line. If the lines contain a syntax error the result is empty. Full-document formatting returns minimal edits (changed lines only), so cursors and undo behave.

### D235: Statement and line structure
The formatter does not move tokens between lines, except for the brace rule 2, which pulls a lone `{` up to the previous line, and the empty-body rule 3. A statement that shares a line with another one keeps that. This keeps diffs small and means the rules cannot reorder or reflow code.

### D236: Where the code lives
`crates/sysml-core/src/format/` (`mod.rs`, `rules.rs`, `trivia.rs`, `tests.rs`): input text plus options, output text; no LSP or `vscode` types. The edit planner's helpers (`detect_eol`, `detect_indent_unit`, `indent_lines`) are reused, not copied. `format_stub` is removed.

### D237: Options
`FormatOptions { indent: Spaces(n) | Tab, eol: Auto | Lf | Crlf }`. The LSP takes `tabSize` and `insertSpaces` from the request's `FormattingOptions` (VS Code supplies the editor's values); the CLI takes them from `[format]` in `sysml.toml` (`indent = 4` or `"tab"`, optional, default 4 spaces), else the default. There is no other style option: one canonical layout. Format on save stays VS Code's `editor.formatOnSave`; the extension adds no setting for it and contributes `[sysml]` language defaults only if the maintainer wants (Q2).

### D238: CLI `sysml fmt`
`sysml fmt [PATHS...] [--check] [--stdin]`. With no paths it takes the project's files (same scope as `sysml check`); paths may be files or folders. By default it rewrites changed files in place and prints `N checked, M changed`. `--check` writes nothing, lists files that would change, and exits with the findings code (non-zero) if any; files skipped for syntax errors are listed and make the exit non-zero in `--check` mode because CI should not pass over an unparsed file. `--stdin` reads one file from stdin and writes the result to stdout (for editors). Dependencies and the standard library are never written. Output as `--json` follows the CLI's envelope.

### D239: Drift warning in `sysml check`, and `--strict`
`sysml check` reports, for each file `sysml fmt` would change, a hint-level diagnostic `format-drift` ("layout differs from `sysml fmt`; run `sysml fmt FILE`") on line 1 of the file. Hints do not make `sysml check` fail and do not count as warnings, even with `--strict`, so no existing CI breaks on upgrade. A project that wants the gate sets `[format] check = "warn"` (drift counts as a warning, so `--strict` fails) or `"error"` in `sysml.toml`; the default is `"hint"`. `sysml check --no-format` skips the extra parse. The editor shows the hint as an Information diagnostic (greyed), not in the Problems count of errors.

### D240: LSP
Capabilities `documentFormattingProvider` and `documentRangeFormattingProvider`; a request for a read-only file (a dependency or the standard library) returns no edits. Edits are computed from the server's current text of the document (the open buffer) and returned as a minimal list of `TextEdit`. No `onTypeFormatting`.

### D241: Tests
Unit tests per rule (the examples above are the test cases); comment, doc, `language` body and quoted name preservation cases; a test that formats every `.sysml` and `.kerml` file of the fixtures, re-parses, compares the model and element IDs, formats again and requires no change; an LSP test of formatting and range formatting; planner parity (D230); a CLI test of `--check` exit codes; an integration test of Format Document in VS Code (run one VS Code test at a time). Performance budget: formatting a 5 000-line file in under 100 ms (TBR).

## Open questions

- Q1: Insert blank lines between definitions as #778 words it? Default: no (D231 rule 10); normalise only.
- Q2: Ship `[sysml]` defaults for `editor.formatOnSave` in the extension's `configurationDefaults`? Default: no; leave it to the user's own VS Code setting.
