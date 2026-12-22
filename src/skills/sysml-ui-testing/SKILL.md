---
name: sysml-ui-testing
description: Drive and test the SysML Editor's real UI (commands, diagram gestures, requirements editor, model tree, prompts, screenshots) through the sysml_ui_* tools and record acceptance results. Use when the user asks to test, exercise or acceptance-check the editor as a user would.
---

# Testing the SysML Editor UI

## Alpha software: report what you find

The SysML Editor is in alpha. Expect gaps: SysML constructs it does not parse or draw, layouts that read badly, tools that refuse or return less than you need. Do not silently work around a deficiency. When you notice one, report it to the user in your final answer. File a GitHub issue on https://github.com/GarrettGruss/sysml-editor only if the user asks you to; never file one on your own. If the user asks:

1. Search first (`gh issue list --repo GarrettGruss/sysml-editor --search "<words>"`); add a comment to a matching issue instead of opening a duplicate.
2. Tell the user what you plan to file, since an issue is public.
3. Title it `fix(<area>): …` or `feat(<area>): …`. In the body give the editor version, the current behavior, the expected behavior, and a minimal example: a small `.sysml` file and, for diagrams, the `.sysmld` file, plus the steps to see it.
4. File with `gh issue create --repo GarrettGruss/sysml-editor`, then give the user the issue link and carry on with the task.

## Enable

The seven UI tools are off by default. The user must set `sysml.agent.uiControl` to true in their **user** settings (a value in `.vscode/settings.json` is ignored). The workspace must be trusted; an untrusted workspace is refused. When off, every UI tool refuses and names the setting, and `sysml_ui_state` answers `enabled: false`. Ask the user to turn it on; do not try to edit settings yourself.

## Tools
 To select an element in the text editor run `sysml.goToDefinition` with its qualified name as the only argument (args: ["P::Vehicle"]); the context then reports `text` and `lastSurface: text`.
- `sysml_ui_command`: an allowlisted command (any `sysml.*`, undo, redo, save, save all, back, forward). Returns when it finishes or opens a prompt.
- `sysml_ui_answer`: answer an open prompt (`pick`, `picks`, `text`, `confirm`, `path`, `cancel`). Delete commands still ask for confirmation; answer it explicitly. Unanswered prompts time out as cancelled.
- `sysml_ui_diagram`: replay a gesture in a diagram (`path` plus `gesture`: select, drag, key, contextmenu, menuItem, palette, connect, inline, ...). The result lists selection, menu labels, node boxes, legend and clipboard. `openInside {id}`, `goUp`, `breadcrumb {label}` and `marker {id}` drill down and up; the result then describes the diagram that is open afterwards (`opened`, `unsaved`, `breadcrumb`, `markers`, `prompts`), and a chooser is answered with `sysml_ui_answer`.
- `sysml_ui_requirements`: open a view (matrix or document; `table` is the old name of matrix; `items` lists its requirements), click (a click on a requirement row or Document item selects it), input, drag, export, observe, by `package` or `file`.
- `sysml_ui_tree`: list, select one node, collapse all, run the commands a node offers.
- `sysml_ui_state`: active editor, dirty flag, selections, open menus, undo/redo labels, user messages (drained on read), open prompts, navigation history of the requirements editor, and `diagrams` (path, breadcrumb, `canGoUp`, `unsaved` of each open diagram).
- `sysml_ui_screenshot`: PNG of one diagram or requirements webview only.

## Workflow per scenario

1. Prepare the model with the write tools (`sysml_create_element`, `sysml_create_relationship`, ...).
2. Act through the UI tools. If a result lists a prompt, answer it with `sysml_ui_answer`.
3. Verify twice: UI side with `sysml_ui_state` and `sysml_ui_screenshot` (view each image), model side with `sysml_get_element` or `sysml_read_diagram`.
4. Check the text of the SysML, not only the picture.

## Real pointer versus synthetic gestures

`sysml_ui_diagram` gestures are synthetic: they dispatch events straight to the page, so they can pass while a real mouse fails (hover margins, double-click timing, modifier keys, outside clicks). For a pointer bug, use the real-pointer helper `test/integration/pointer.ts` in an integration test. It drives the UI over CDP `Input.dispatchMouseEvent` (click, doubleClick, modClick, hoverThenMove, drag); the DevTools port is read from `DevToolsActivePort` in the user-data dir (or `SYSML_CDP_PORT`).

Pointer behaviours to check with it:

- Ctrl, Shift or Cmd+click toggles a node or a line in the selection.
- Ctrl+drag pins a node (pin badge) in one undo step.
- Alt while dragging a line end leaves a rectangle or bar end free; diamond and ellipse ends always snap to their snap points.
- A double-click is detected from pointer timing, not the browser `dblclick` event.
- The line menu has Reset Position. View > Line hops toggles the hops drawn where lines cross. A diagram with crossings gets the `edge-crossings` warning (settings `sysml.diagram.lint.crossings`, `sysml.diagram.lint.crossingsMin`).

## Record results

Write a results file like `docs/reference/cameo-acceptance/diagramming-results-v0.3.0-agent.md`: method (VS Code version, settings, tools used), model used, a table of scenario, verdict (Pass, Fail, Not agent-testable) and evidence (the exact gesture or command and what was observed, screenshot name), counts, then numbered defects (D1, D2) with severity, repro steps and expected behaviour. Save screenshots in a `shots-...` folder beside it.

Model search filters: the tree search box accepts `kind:part` (or `kind:"part def"`), `in:Pkg::Sub` or `in:file.sysml`, and `doc:` (also search documentation); `sysml.search.next` and `sysml.search.previous` step through matches.
