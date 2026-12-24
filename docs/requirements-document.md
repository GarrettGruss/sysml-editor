# Requirements editor and document view

The requirements editor (`SysML: Open Requirements Editor`, `sysml.openRequirementsEditor`; tree context menu on a package, Explorer
context menu on a `.sysml` file, or the command palette) shows a package or file in two views, switched with the **Table / Document**
tabs. SysML text is the only stored form: every edit goes through the same model operations as the tree, the diagrams and the agent
tools (one workspace edit, saved at once, refused on files with syntax errors, library content, excluded or out-of-workspace files).

## Table

Columns: id (short name), name, text (the `doc` comment), owner, number of satisfy and number of verify relationships. Cells edit in place and
commit on change. Requirements with no satisfy or verify relationship are marked (*unsatisfied*, *unverified*). **Add Requirement** (kind, id, name) writes
`requirement <'R2'> rangeReq;`; Delete asks first. The detail pane of the selected requirement lists *satisfied by*, *verified by*, *derived from*
and *derives*, with add and remove, and has **Reveal in Tree**, **Go to Text** and **Show in Diagram**. The view refreshes when the model
changes (also from the text editor); a cell being edited and the selection are kept.

### Relationships as SysML v2 defines them

| Relationship | Text written |
| --- | --- |
| satisfy | `satisfy <requirement> by <element>;`, in the package that owns the satisfying element |
| verify | `verify <requirement>;` inside the `objective` of a verification case (the only place SysML v2 allows it). An objective is created when the case has none; "new case" writes `verification <name> { objective { verify <requirement>; } }` |
| derivation | `#derivation connection { end #original ::> <original>; end #derive ::> <derived>; }` (one `end #derive` per derived requirement); `derive` is not a keyword. `private import RequirementDerivation::*;` is added when those names are not visible |

A requirement *definition* is verified with `verify requirement : R;` (an anonymous requirement usage typed by the definition), which the relation reader
recognises. A derivation connects requirement usages: a definition is refused. A second derivation from the same original in the same owner adds
`end #derive ::> x;` to the existing connection instead of a second one; a duplicate end is refused. References written inside a verification case or
derivation are written qualified when the requirement's name collides with a feature those inherit (`subject`, `objective`, `verdict`, ...), and a plan whose
written reference would not resolve to the intended element after the edit is refused.

Satisfy statements are read in all their forms: `satisfy R by x;`, `satisfy R;` (the owning element satisfies), and `satisfy requirement r : R by x;` (counted
against `R`). `not satisfy R by x;` and `assert not satisfy ...` are shown as *not satisfied by x* and do not count as satisfied.

Existing derivations are read back, both the untyped form above and the typed form (`#derivation connection : Def { end r1 ::> a; ... }`,
where the roles come from the definition's `#original` and `#derive` ends), and hand-written forms: a connection annotated `@DerivationMetadata` or
`metadata DerivationMetadata`, or typed by `DerivationConnections::Derivation` (resolved through specialization). They count like the others. Removing a whole
derivation works for every form; removing one derived requirement from a hand-written connection with several is disabled (with an explanation), because its ends are
required by the definition. The Requirements View palette offers the same three tools (click
the source, then the target; derivation goes from the original to the derived requirement) and writes identical text.

## Document view

The document is a projection of SysML text; no second file exists.

| SysML | Document |
| --- | --- |
| root package | the document; title and version from `@DocumentRoot { title = "..."; version = "..."; }` on it, else the package name |
| nested package | a section; heading = package name (quoted in SysML when needed), heading level = nesting depth |
| `doc` / `comment` owned by a package | its paragraphs, in source order |
| requirement definitions and usages | requirement items: id (short name), name, text, relationship summary |
| a `verification` inside a requirement (a scenario, D274) | a scenario row below the requirement: number, name, text, method and the test that its `@CodeRef` names |
| other owned elements | a compact "model elements" listing |
| packages of the root annotated `@Appendix` | appendices after all sections, lettered A, B, ... |

**Computed, never stored:** section numbers (1, 1.1, ...), appendix letters and the table of contents come from nesting and source order.
Reordering therefore never rewrites numbers into the text. Selecting a table-of-contents entry scrolls to the section; entries can be
dragged to reorder (within the same parent), and each section has **Move up** / **Move down** buttons (keyboard accessible).

Edits: a heading renames the package (`package 'Functional Safety'`; references and diagram files follow, as for any rename); a paragraph edits the
comment body in the existing comment's style (single-line stays single-line, multi-line keeps its ` * ` margins); **Add section / subsection /
appendix / paragraph / requirement**; **Delete** of a section asks first and states what it contains. A new paragraph is a `doc` when the package has none,
else a `comment`. Moving a declaration cuts it with its attached leading comments and reinserts it re-indented; a move that would change what any
name refers to is refused. (Moving into another parent is available in the edit planner, which does not rewrite references or diagram files; the
view only offers reordering within a parent.)

### Scenarios

A verification case that stands inside a requirement is a scenario. The document, its Markdown export and `sysml_read_requirements_document` show it
below the requirement, after the relationship lines:

```
Scenarios:

- **CLI-04.1 UnknownOption** <!-- qn: Cli::ExitCodes::UnknownOption -->
  WHEN an unknown option is given THEN the exit code is 2
  Method: test; test: crates/sysml-cli/tests/exit.rs unknown_option_exits_2
```

`Method:` is the `VerificationMethod` of the case or of its definition (`none` when it names no method); the test is the `path` and `symbol` of a
`@CodeRef` on the case, read as text (the core does not depend on the physical library). A case inside the requirement is not named again under
"Verified by"; a case that stands elsewhere is only named there. In the editor the text of a scenario is edited like other documentation; its row is
announced as a scenario, and moving or nesting it by the palette, Alt+Arrow keys or the menu key is refused with the reason (it stays where it is
written).

The matrix status **no method** is a satisfied and verified requirement for which a method is missing: a verification case that stands inside it
names no `VerificationMethod`, neither on itself nor on its definition, or none of its cases names one. A scenario has to hold, so each one needs a
method; of the cases that stand elsewhere one with a method is enough. A child that counts the verification of its parent also counts what is missing
there. A usage counts the verification of its definition in the same way, unless it redefines or subsets another requirement or adds a constraint, a concern, a nested requirement, an attribute value or a
`doc` of its own (a different claim). It is a gap, has its own filter and legend entry, and is counted as `noMethod` in the summary.

### Planned work in the document and the matrix

A requirement or scenario can say how the work on it stands with the standard metadata `StatusInfo` (`status`), `Rationale` and `Issue` (`text`), written
inside it or as `metadata Rationale about R { text = "..."; }`. The core reads them as text, without the planning library:

- **Heading:** the status follows the kind, `**CLI-04 ExitCodes** (requirement, open)`, in words: `open`, `waits for approval` (`tbc`), `closed`. A
  requirement without a status has that of the nearest owner that has one, as in the matrix, so a child of an open requirement says `open` too. `done` is
  the normal case and is said only below an owner that is not done. A scenario says its status only when it differs from its requirement's. In the editor
  the word stands beside the kind, and an open requirement has a neutral tint.
- **Below the text:** one line each for `Rationale:` and `Issue:`, then the values that the requirement itself gives to attributes its types declare (a
  default of the definition stands only at the definition). In the editor many values are one line that unfolds. An element that has none of them looks
  as before.
- **Files:** an item linked from the requirement by `dependency from R to f;` is listed under "Artifacts:" with role, status and path when its type
  has the attributes `path` (a text) and `role` (the rule needs no library; `Planning::Artifact` is one such type). In the editor the path opens the file: text in
  the editor, an HTML page in the browser, never inside a page of the extension (in a remote window, such as WSL, SSH or a container, the page is served from loopback on the remote machine under a random address, and VS Code forwards the port. It shows the file as it was at the click, for five minutes; after a change or after that time, click the path again. There it must be one self-contained file of at most 8 MB: it loads no other file, nothing from the network, and has no `localStorage` or cookies. If the browser cannot open it, its text opens). A path that is not relative to the SysML file, leaves the workspace folders (also through a link), names no file, or belongs to an
  untrusted workspace is refused with the reason.
- **Filter:** "Show open requirements only" (shown when the document has one) keeps open requirements and the ones that own them.
- **Matrix:** the status **open** (the requirement's own `StatusInfo`, else the nearest owner's) is counted neither as covered nor as a gap (so is a requirement definition without a status, own or an owner's, of which every usage is open, with what it owns; with some usages open, the open ones do not count; a definition without usages is unchanged), and its owner and definition
  are not "partly satisfied" because of it; the summary
  counts it as `open`, and `percentCovered` leaves it out. Heading, trace line, tint and export say the same: the trace line of an open requirement names no gaps. It has its own filter and legend entry, and "Gaps" does not include it.
- **Agents:** `sysml_get_element` returns `annotations` (name and values, `about: true` for the `about` form) and `attributes`; values are text without
  quotation marks and escapes, an enumeration literal by its last name (`StatusKind::open` is `open`). `inheritedStatus` is the status of the nearest owner, for an element
  without one (for a definition that is open because every usage is, `from` is that definition and `reason` says so), and `artifacts` lists its files.

### The metadata library

`DocumentRoot` and `Appendix` come from `DocumentAnnotations.sysml`, bundled with the extension next to the standard library and indexed read-only:

```sysml
library package DocumentAnnotations {
    private import ScalarValues::String;
    metadata def DocumentRoot { attribute title : String; attribute version : String; }
    metadata def Appendix;
}
```

Files using it need `private import DocumentAnnotations::*;`, which the editor inserts when it adds an appendix. Other SysML tools do not know the
library: **SysML: Copy Document Annotations Library to Workspace** copies the file into the workspace folder.

### The comment terminator

SysML v2 comments cannot contain `*/` and define no escape. This extension stores `*/` in paragraph (and documentation) text as `*\/` and shows it as
`*/`. It is a convention of this extension; other tools show the backslash. The convention is a bijection on runs of backslashes between `*` and `/`: writing adds one
backslash to each such run (`*/` becomes `*\/`, `*\/` becomes `*\\/`), reading removes one. A literal `*\/` typed by the user is therefore stored as `*\\/` and shown
again as `*\/`. It is applied wherever comment text is shown for editing or in the Document view and the agent's Markdown (and in the table's text column);
raw displays such as the Diagram's documentation property and the tree tooltip show the stored text. **Existing files:** a comment that already contains `*\/` is
displayed as `*/`, because that is the convention.

### Edit conflicts

Every cell, heading and paragraph edit carries the text the field was opened with. The host applies it only when the element still has that text; otherwise nothing
changes and the field shows the current model text beside your draft with **Overwrite** (sends the draft against the new text) and **Discard**. A live refresh keeps a
draft only while the model text it was started from is unchanged. Paragraphs are identified by their owner, kind and index among the owner's `doc`/`comment` members, so
inserting text above a paragraph does not move an edit to another paragraph.

### The DocumentAnnotations copy

**SysML: Copy Document Annotations Library to Workspace** never overwrites an existing file and asks which folder when several are open. A workspace declaration of the root
package `DocumentAnnotations` shadows the bundled one entirely (name resolution and qualified-name lookup see only the workspace copy), so resolution is never ambiguous and
nothing tries to edit the bundled copy. Standard library packages are never shadowed.

### Paragraph formatting

Paragraph text is plain comment text rendered with a small Markdown subset: `*emphasis*`, `**strong**`, `` `code` ``, bulleted (`- `) and numbered (`1. `) lists, and
`[text](https://...)` links (only `http` and `https`). There is no raw HTML: angle brackets are text, and the view is built from DOM nodes with `textContent`, never `innerHTML`.
Emphasis must wrap word characters, so `*/` and `/*` stay text.

## What is not covered

Editing subjects, attributes and constraint expressions; export to PDF or Word; figures and cross-references; nested requirements in the table; renaming
`@DocumentRoot` titles from the view.
