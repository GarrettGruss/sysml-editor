# Accessibility: comparison with another project

Study for issue #797. This page keeps ideas only, no code.

## What was compared and why

In December 2026 we read the public project [floorplan](https://github.com/haydenschmitty/floorplan) (v0.11.0). It draws an
interactive map of a code base, and it is known for a polished interface. We read its code and documents, and compared them with
the SysML Editor at v0.13.0. Nothing was run, so what a screen reader says in either product is inferred from the markup.

The study found that floorplan is a good model for drill-down, for relationships written as text and for visual finish. It is
not a model for keyboard operation of a drawing: its cards and lines cannot be reached by keyboard. Our canvas was already
ahead on keyboard use, high contrast and meaning without colour. So we took a few ideas and set our own targets
(`docs/accessibility.md`).

## The ideas, by surface

| Idea | What floorplan does | SysML Editor at v0.13.0 | SysML Editor in v0.14.0 | Issue |
|---|---|---|---|---|
| Diagram editor: say what is selected and what an edit did | One live message, on phones only | One error message when naming; refusals silent | One polite live region for selection, results of edits, refusals and notices | #875 |
| Diagram editor: keep the selected item in view | Search and panel jumps centre it | Tab could select an item off screen | The view pans just enough, clear of the panels | #875 |
| Diagram editor: reach and act on every line and node by keyboard | Cards and lines have no keyboard access | Nodes by Tab; lines, placing, connecting, reconnecting, bending, resizing were pointer only | Lines join the Tab order; add to the selection; place and connect with Enter; modes in place of dragging; zoom keys | #878 |
| Diagram editor: single keys that do not clash with typing | Single letters act on the whole page | Keys act only on the canvas | Same, kept in one key table | #878 |
| Diagram editor: hide and resize the side panels | Panel can be hidden and resized | Fixed width, always shown | Toggle buttons, resizable edges, small targets enlarged, reduced motion respected | #880 |
| Diagram editor: readable when zoomed out | Text hides and names grow with the zoom | Everything shrank | Names grow and small text hides below a set zoom; the file and exports do not change | #883 |
| Diagram editor: follow one element | Selecting dims the rest | Not available | Focus on Selected Element dims the rest, in high contrast it thickens the kept part | #884 |
| Diagram editor: loading, empty and shortcut help | Messages for loading, empty and failure; shortcuts in the panel | None | "Laying out" and empty messages; a list of keys and a docs page | #882 |
| Diagram editor: go inside, go up, breadcrumb | Core of the product | Not in the diagram | Open Inside, Go Up and a breadcrumb | #877 |
| Properties: relationships as text, each a link to the other end | Lists what is inside, what uses it and what it depends on, by mouse | Form fields only | Connected to, Flows, Typed by, Satisfies and Shown in; each row is a button | #879 |
| Diagram: a non-visual version of the whole diagram | Text in the panel, one item at a time | Only for agents | A Diagram Outline view in the sidebar: nested nodes with their lines | #876 |
| Meaning without colour | Line kinds differ by hue only | Strong, except colour keys for performers | Swimlanes in Action Flow views in place of colour keys (on by default for 2 to 6 performers) | #791 |
| Requirements editor | Not applicable | Good keyboard use; notices silent; nesting only by drag | Notices announced; Nest and Un-nest by menu and keys; matrix filter count announced; matrix rows use the correct state attribute | #881 |
| Model view | Not applicable | Native VS Code tree | Unchanged (native tree, out of scope) | - |
| Markdown preview and exported SVG | Not applicable | Picture labelled only by its path | Name, title and description, and a closed text summary under each picture | #881 |
| Web viewer (gallery) | Not applicable | Does not exist yet | Levels to click through, an outline beside the drawing, full keyboard use and an automated page test | #593 |
| Agents' UI tools | Not applicable | Reported focus and a named selection | `sysml_ui_state` also reports the last announcement of each editor | #875 |
| Automated checks | Text checks only | None with a tool | axe-core in the real webviews in four theme kinds, page tests and keyboard-only scenarios | #881 |
| Written requirement and record | None found | One short line about themes | A conformance record with known exceptions and a screen reader test sheet; a new requirement set | #881 |

## What was taken, what was not

Taken (details in the table):

- #875 announcements and selection in view.
- #876 the outline, as a text version of the diagram.
- #877 drill-down with a breadcrumb.
- #878 keyboard operation of every canvas action.
- #879 relationships in Properties.
- #880 hide and resize of the panels.
- #881 requirements and automated checks.
- #882 loading, empty and shortcut messages.

- #883 less detail and larger names when zoomed out.
- #884 focus on the selected element's neighbours.

Not started: #885 (toolbar and palette design pass); its mockup is in `docs/mockups/toolbar.html`.

Left out on purpose:

- Custom cards and coloured line kinds: we keep standard SysML v2 notation.
- Layout recomputed on every view: our layout is the user's and is saved only by the user.
- Own theme switch, fonts and translucent panels: VS Code owns the theme, and translucency hurts contrast.
- Single-letter shortcuts across the page: they fail WCAG 2.1.4 and clash with typing.
- Page animation between levels: each diagram is its own editor tab.
- Ask bar and activity panels: a different product; our agents work through MCP.

We reuse no code from floorplan.

## Still open

- A person must run the screen reader sheet in `docs/accessibility.md` with NVDA or Orca. Until then, what a screen reader says
  is unconfirmed, and the editor does not claim conformance with WCAG 2.2 AA. Task 1.3 of `add-accessibility-requirements`.
- #885 toolbar and palette design pass: not started.
- Of the Markdown preview the automated check covers our diagrams, not the VS Code page around them.
- Findings that axe-core reports and we accepted with a reason are listed in `docs/accessibility.md`; each is removed when fixed.
- For floorplan, contrast and target sizes were read from its style sheets and not measured. Ours are measured by the checks in CI.
- Exceptions we accept are listed in `docs/accessibility.md`, for example choosing the snap point of a line by pointer only.
