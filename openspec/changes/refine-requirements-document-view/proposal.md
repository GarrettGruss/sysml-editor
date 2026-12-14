## Why

The requirements Document view puts an add button row, move and delete buttons and a collapse arrow on every requirement, shows trace status as a small badge, and indents children with a bar. It is crowded and the status is easy to miss (#612).

## What Changes

- The inline add handles and per-requirement buttons are replaced by a right-click action palette on a requirement: Add (child, sibling, assume, require, subject, attribute), Trace (satisfied by, verified by, derive from), Hide children / Show children, Move up / Move down, Rename, Reveal in Model view, Delete. The context-menu key and Shift+F10 open the same palette.
- Nesting is shown with tree lines, 16 px per level, and no expand markers. Hide children and Show children collapse a subtree in the view only.
- Number, ID and title sit 6 px apart; the description is aligned under the ID.
- Trace status is a light tint over the whole requirement block (title row and text) with a 3 px left border flush to the list's left edge: red not satisfied, amber partly satisfied, blue satisfied without verification, none when covered. The separate "not satisfied" label is removed.
- A legend panel explains the colours.
- New intent `addRequirementMember` adds a subject or an attribute to a requirement; the other palette items reuse the existing intents.

## Capabilities

### Modified Capabilities
- `requirements-editor`: the document view layout, the requirement action palette and the status tint with legend.

## Impact

- Touches `src/webview/requirements/main.ts` and `requirements.css`, `src/requirements/protocol.ts`, `controller.ts`, `intent-guard.ts`, and `src/model-service/kinds.ts` (a requirement may own a `subject`). The webview still talks to the host only through `postMessage`.
- Mockup: `mockups/requirements-document.html`.
- Decisions D168 to D172. Source issue: #612.
