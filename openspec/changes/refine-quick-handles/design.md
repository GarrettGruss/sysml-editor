# Design

## Context

Quick-connect handles (v0.8.1) show four boxes at the middle of each side of a state or Action Flow node (first the hovered one, with a 200 ms grace; since #1036 only the selected one). A drag draws the ghost line; a drop on a node writes the transition or succession; a drop on empty canvas opens the quick bar (`quickBarItems`). `connect.ts` decides which diagrams and nodes have handles. The Sequence View exists (lifelines, messages in time order) but has no handles. Decision numbers continue after D137.

## Goals / Non-Goals

**Goals:** build a small activity or sequence diagram from handles alone, mouse or keyboard; one undo step per gesture.
**Non-Goals:** new relationship kinds, handles on other diagram kinds, changing layout persistence (layout stays in memory until saved).

## Decisions

### D150: Picker after a drag to empty canvas
The quick bar becomes a small picker listing node kinds valid for the diagram, the source and the side, most likely first (pure ordering function, `vscode`-free, unit tested). Examples: after an action: action, decision, fork, final; after a decision: action (guarded), merge, final; after a fork: action (twice); after a lifeline message: lifeline, existing lifelines. Node and line are one model edit and one undo step; Escape cancels and writes nothing.

### D151: Click creates the default successor
A click (no drag) on a handle creates the first picker item, placed one grid step away in that direction, connected, with its name selected for rename. A succession's guard is left empty. Undo removes both.

### D152: Keyboard flow
With one node selected: Alt+Arrow acts like clicking that side's handle; Alt+Shift+Arrow opens the picker there. In the picker Up/Down or Tab move, Enter chooses, Escape cancels, and focus returns to the new node so the chain continues. Handles show on a keyboard-selected node. The picker is a labelled listbox for screen readers.

### D153: Kinds covered
Action Flow: action, decision, merge, fork, join, final (a final node has no outgoing handle; start has only one). Direction of a drag fixes which end is new: handles leave the source, so incoming creation uses the opposite-side handle on the target. Fork and join keep their bar shape: handles sit at the two long sides only.

### D154: Sequence View handles
A lifeline shows a handle at its bottom of each activation point. Dragging down to empty canvas picks a new lifeline (a part to show) and writes a `message` ordered after the previous one; dropping on another lifeline writes a message to it; the message row follows the pointer height and the model's time order wins on drop. Click creates a message to the nearest lifeline on that side. Self-messages: drag back onto the same lifeline.

## Risks / Open questions

- Which part does a new lifeline refer to when the interaction has several candidates? Proposed: picker lists parts of the interaction's context not yet shown; if none, create a new part usage.
- Should click create the picker's first item or open the picker (less surprising, one more click)? Chosen: create, since undo is cheap; revisit after acceptance.
- Alt+Arrow may clash with VS Code navigation shortcuts in the webview; confirm during acceptance.
- Messages carrying payload or kind (sync, async, reply) are not chosen at creation; edit afterwards.

## Mockups

User-journey storyboards (activity, sequence, keyboard, edge cases) are in `mockups/index.html`; open-question frames carry an "Open question" badge. The v0.8.1 baseline stays in `docs/mockups/quick-handles.html`.
