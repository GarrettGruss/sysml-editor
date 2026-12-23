/**
 * The test gestures of the diagram and requirements webviews, shared by the integration tests' API and the agent UI driver
 * (design D56). Types only, no imports, so the test compile and `vscode`-free handlers can use it.
 */

export type ConnectRelation = "specialization" | "dependency" | "satisfy" | "verify" | "derivation" | "succession" | "transition" | "message" | "flow" | "interface" | "binding" | "include";

/** Commands on the selected nodes that need the host (pickers, the shared clipboard). */
export type NodeCommand = "showHideMembers" | "displayRelated" | "copy" | "paste" | VisibilityCommand | StyleCommand | GroupCommand;

/** Layout groups (add-layout-groups D217): layout edits of the diagram file, never of the model; a changed group is laid out as part of the same edit, the rest of the diagram stays. */
export type GroupCommand = "groupLayout" | "addToGroup" | "removeFromGroup" | "ungroup" | "renameGroup" | "setGroupLayout" | "setLayoutStrategy";

/** Visibility controls (D111): layout edits of the diagram file, never of the model. */
export type VisibilityCommand =
  | "hide" | "fade" | "unfade" | "pin" | "unpin" | "showHidden"
  | "hideContent" | "showValuedContent" | "resetContent"
  | "filter" | "expose" | "displayPaths" | "toggleIcons" | "toggleInherited"
  | "selectSameKind" | "selectSameOwner";

/** Frame, banner and node style (D112): layout edits of the diagram file, never of the model. */
export type StyleCommand = "nodeStyle" | "frame" | "legend" | "banner";

/** What a drag did to the dragged item: the delta asked for, the delta applied, and whether grid snapping or the parent clamp changed it. */
export interface DragReport {
  requested: { dx: number; dy: number };
  applied: { dx: number; dy: number };
  /** The position was rounded to the grid. */
  snapped: boolean;
  /** The parent (or, for a port, the owner's border) limited the move. */
  clamped: boolean;
}

/** Test-only gestures, replayed as DOM events so they take the code paths real input takes. */
export type DiagramGesture =
  | { kind: "select"; id: string; shift?: boolean }
  | { kind: "drag"; id: string; dx: number; dy: number; steps?: number; /** Keep the pointer down this many ms before releasing (a nest needs the target highlighted for a while). */ hold?: number }
  /** Press on a node and drag it, keeping the button down (drop feedback shows); `dragEnd` then releases it (or cancels with `release: false`). */
  | { kind: "dragHold"; id: string; dx: number; dy: number; steps?: number }
  | { kind: "dragEnd"; release?: boolean }
  /** Type `text` into the palette search field (empty clears it). */
  | { kind: "paletteSearch"; text: string }
  /** Turn the toolbar's snap to grid or helper lines toggle on or off. */
  | { kind: "snap"; on: boolean }
  | { kind: "helperLines"; on: boolean }
  | { kind: "resize"; id: string; handle: string; dx: number; dy: number }
  | { kind: "key"; key: string; shift?: boolean; ctrl?: boolean; meta?: boolean; alt?: boolean }
  | { kind: "rubber"; x0: number; y0: number; x1: number; y1: number }
  /**
   * Draw a lasso loop through `points` (flat x, y pairs in canvas coordinates): with `alt`, as Alt-drag on empty canvas does,
   * otherwise with the Lasso toggle on. `shift` adds to the selection; `hold` leaves the button down (Esc then cancels it).
   */
  | { kind: "lasso"; points: number[]; alt?: boolean; shift?: boolean; hold?: boolean }
  /** Turn the toolbar's Lasso toggle on or off. */
  | { kind: "lassoMode"; on: boolean }
  | { kind: "menu"; id: string; action: "relate" | "redefine" | "addItem" | "setDirection" | "addTransition" | `stateAction:${"add" | "set" | "remove"}:${"entry" | "do" | "exit"}` | "remove" | "relink" | "deleteModel" | "rename" | "goto" | "description" | NodeCommand | `compartment:${string}` }
  /** Open the context menu on a node, as a right click does. */
  | { kind: "contextmenu"; id: string }
  | { kind: "drop"; names: (string | { name: string; uri: string })[]; x?: number; y?: number }
  /** Choose a palette item, then click a node (or the canvas, with `id` absent) at a point relative to that node. */
  | { kind: "palette"; item: string; id?: string; x?: number; y?: number; /** Type this name into the inline input and press Enter. Absent: Enter with the default name. */ name?: string; /** Leave the inline input open with the default name (or `name`) typed. */ hold?: boolean }
  /** The pointer moves over the canvas with a palette tool chosen (the ghost follows it). */
  | { kind: "ghostMove"; x: number; y: number }
  /** Operate the open inline input: type `text` (replacing its value), then end it with `end` (default: leave it open). */
  | { kind: "inline"; text?: string; end?: "enter" | "shiftEnter" | "escape" | "blur" }
  /** Double-click a node on its name or, with `area: "doc"`, on its description (opens the inline input). */
  | { kind: "dblclick"; id: string; area?: "name" | "doc" }
  /** Turn the per-diagram description toggle on or off. */
  | { kind: "descriptions"; show: boolean }
  /** Turn the per-diagram legend toggle on or off. */
  | { kind: "legend"; show: boolean }
  /** Click the item with this label in the context menu that is open. */
  | { kind: "menuItem"; label: string }
  /** Click the toolbar button with this label (for example `View`, which opens a menu whose items `menuItem` clicks). */
  | { kind: "toolbar"; label: string }
  /** Connection tool: click the source, then the target. */
  | { kind: "connect"; source: string; target: string; relation?: ConnectRelation }
  /**
   * Drag a connection from a node (`side`: from its quick-connect handle; `relation`: with that connection tool, else the handle's) to a node
   * (`target`) or to a canvas point (`x`, `y`, absolute). `hold`: stop with the button down (the ghost line stays); `release` after a hold lets go.
   */
  | { kind: "connectDrag"; source: string; side?: "L" | "R" | "U" | "D"; relation?: ConnectRelation; target?: string; x?: number; y?: number; hold?: boolean }
  | { kind: "connectRelease" }
  /** Click the quick-connect handle on `side` of a node: the default successor is created there and its name opens for rename. */
  | { kind: "handleClick"; source: string; side: "L" | "R" | "U" | "D" }
  /** Choose a node kind on the open quick bar, or cancel it (no `kind`). */
  | { kind: "quickBar"; item?: string }
  /** Select the line `id`, then drag its `end` onto a node (`target`) or a canvas point (`x`, `y`). */
  | { kind: "reconnectDrag"; id: string; end: "source" | "target"; target?: string; x?: number; y?: number; hold?: boolean }
  /** Move the pointer over a node (no button). Its quick-connect handles show only while it is selected, not on hover. */
  | { kind: "hoverNode"; id: string }
  /** Click an edge (a succession, transition or message) to select it. */
  | { kind: "selectEdge"; id: string }
  /** Press on a message and drag it vertically: nothing may change (messages are placed by time order). */
  | { kind: "dragEdge"; id: string; dy: number }
  /** Select a line, then drag the middle handle of segment `index` of its route by `d` perpendicular to the segment. */
  | { kind: "dragSegment"; id: string; index: number; d: number }
  /** Select a line, then drag the bend handle `index` (an inner route point) by (dx, dy). */
  | { kind: "dragBend"; id: string; index: number; dx: number; dy: number }
  /** Double-click a line (at the middle of its longest segment): adds a bend point. */
  | { kind: "dblclickEdge"; id: string }
  /** Select a line, then drag its label's move handle, or its resize handle (bottom-right corner). */
  | { kind: "labelDrag"; id: string; dx: number; dy: number }
  | { kind: "labelResize"; id: string; dw: number; dh: number }
  /** Right-click the label handle and choose the item: Reset Position and Size, or Wrap Text. */
  | { kind: "labelMenu"; id: string; action: "reset" | "wrap" }
  /** Right-click a line and pick an item of its menu (for example "Reset Position"). */
  | { kind: "edgeMenu"; id: string; label: string }
  /** Double-click a node label: opens the inline editor; `text` types into it and Enter commits (or Escape cancels). */
  | { kind: "inlineRename"; id: string; text: string; commit: boolean }
  /** Edit a field of the properties panel as the user would: sets the value and fires `change`. */
  | { kind: "property"; field: "name" | "shortName" | "type" | "multiplicity" | "documentation" | "trigger" | "guard" | "effect"; value: string }
  /** Move the pointer over a node or line (no button pressed), or off the diagram when `id` is absent. */
  | { kind: "hover"; id?: string }
  /** Click the drawn text box of a line's label (the line need not be selected). */
  | { kind: "labelClick"; id: string }
  /** A wheel event on the canvas (a zoom step with `ctrl`, a pan without). */
  | { kind: "wheel"; deltaY: number; ctrl?: boolean }
  /** Focus the canvas with a mouse press (`true`) or from the keyboard (`false`). */
  | { kind: "focusCanvas"; mouse: boolean }
  /** Type `query` into the find box (opened if needed; a query already there is kept, so the position continues) and press Enter `presses` times (default 0). */
  | { kind: "find"; query: string; presses?: number }
  /**
   * Drill-down (D189), as the user does it: Open Inside the node `id` (the menu item), Go Up (the button), a level of the path above the canvas by
   * its label, the marker of the node `id`. The host does the rest; what is open afterwards is in the result.
   */
  | { kind: "openInside"; id: string }
  | { kind: "goUp" }
  | { kind: "breadcrumb"; label: string }
  | { kind: "marker"; id: string }
  | { kind: "flush" };

/** Gestures in the requirements editor, replayed as DOM events. */
export type RequirementsGesture =
  | { kind: "click"; selector: string }
  | { kind: "input"; selector: string; value: string; event?: "change" | "input" }
  | { kind: "dragToc"; fromQn: string; ontoQn: string; position: "before" | "after" }
  | { kind: "key"; selector: string; key: string; alt?: boolean }
  /** A mouse or pointer event at a point of an element (`at`: where in its box), for the palette, the ghost and dragging. */
  | { kind: "mouse"; type: "contextmenu" | "pointermove" | "pointerdown" | "pointerup" | "click"; selector: string; at?: "center" | "top" | "bottom" | "left"; dy?: number };
