/** Pure helpers of the requirements Document view: the requirement action palette, tree-line gutters and status classes (D168 to D172). No DOM, no `vscode`. */

export type MenuAction =
  | "add-child" | "add-sibling" | "add-assume" | "add-require" | "add-subject" | "add-attribute" | "add-stakeholder" | "add-frame"
  | "satisfied-by" | "verified-by" | "derive-from"
  | "remove-derivation" | "show-in-diagram"
  | "add-sub" | "remove-from-table"
  | "hide-children" | "show-children" | "move-up" | "move-down" | "nest" | "unnest" | "rename" | "reveal" | "delete";

export interface MenuItem {
  action: MenuAction;
  label: string;
  group: "Add" | "Trace" | "View" | "Edit";
  /** The keyboard shortcut shown at the right. */
  key?: string;
  disabled: boolean;
  /** Which derivation of the requirement a "remove-derivation" item removes (index into `MenuContext.derivations`). */
  arg?: number;
  /** Why the action is refused: the item stays in the menu and says this when chosen (a disabled item could not be reached by keyboard). */
  reason?: string;
}

/** One derivation of a requirement: `from` is the original this one derives from, `to` a requirement derived from this one. */
export interface DerivationEntry { dir: "from" | "to"; label: string; blocked?: string }

/** The label of the "Remove derivation" item of one derivation. */
export function removeDerivationLabel(d: DerivationEntry): string {
  return `Remove derivation ${d.dir} ${d.label}`;
}

/** The derivation items of the Trace group, shared by the Document and Matrix palettes. */
function derivationItems(list: readonly DerivationEntry[] | undefined, w: boolean): MenuItem[] {
  return (list ?? []).map((d, k) => ({ group: "Trace" as const, action: "remove-derivation" as const, label: removeDerivationLabel(d), disabled: w, arg: k, ...(d.blocked ? { reason: d.blocked } : {}) }));
}

export interface MenuContext {
  editable: boolean;
  hasChildren: boolean;
  childrenHidden: boolean;
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** There is a requirement before this one at its level to nest into (D202). */
  canNest?: boolean;
  /** This requirement is nested in another one, so it can move out next to it. */
  canUnnest?: boolean;
  /** A subject, its own or inherited: only one is allowed. */
  hasSubject: boolean;
  /** The derivations of the requirement, each removable from the palette. */
  derivations?: readonly DerivationEntry[];
}

/** The palette items of one requirement, in the order of the approved design; items that do not apply are disabled. */
export function menuItems(c: MenuContext): MenuItem[] {
  const w = !c.editable;
  const item = (group: MenuItem["group"], action: MenuAction, label: string, disabled: boolean, key?: string): MenuItem => ({ group, action, label, disabled, ...(key ? { key } : {}) });
  return [
    item("Add", "add-child", "Child requirement", w),
    item("Add", "add-sibling", "Sibling requirement", w),
    item("Add", "add-assume", "Assume constraint", w),
    item("Add", "add-require", "Require constraint", w),
    item("Add", "add-subject", "Subject", w || c.hasSubject),
    item("Add", "add-attribute", "Attribute", w),
    item("Add", "add-stakeholder", "Stakeholder", w),
    item("Add", "add-frame", "Framed concern", w),
    item("Trace", "satisfied-by", "Satisfied by…", w),
    item("Trace", "verified-by", "Verified by…", w),
    item("Trace", "derive-from", "Derive from…", w),
    ...derivationItems(c.derivations, w),
    item("View", "hide-children", "Hide children", !c.hasChildren || c.childrenHidden),
    item("View", "show-children", "Show children", !c.hasChildren || !c.childrenHidden),
    item("Edit", "move-up", "Move up", w || !c.canMoveUp, "Alt+Up"),
    item("Edit", "move-down", "Move down", w || !c.canMoveDown, "Alt+Down"),
    item("Edit", "nest", "Nest", w || !c.canNest, "Alt+Shift+Right"),
    item("Edit", "unnest", "Un-nest", w || !c.canUnnest, "Alt+Shift+Left"),
    item("Edit", "rename", "Rename", w, "F2"),
    item("Edit", "show-in-diagram", "Show in Diagram", false),
    item("Edit", "reveal", "Reveal in Model view", false),
    item("Edit", "delete", "Delete", w),
  ];
}

/** Where a requirement sits: the one before it at its level, and the requirement it is nested in with that one's owner and next sibling. */
export interface NestContext { prevQn?: string; parent?: { qn: string; ownerQn: string; nextQn?: string } }

/**
 * The `moveRequirement` target of Nest (last child of the requirement before) or Un-nest (next to its parent, after it), the same
 * intent as dragging, so refusals and undo are those of dragging. Undefined when the move does not apply.
 */
export function nestHow(c: NestContext, action: "nest" | "unnest"): { ownerQn: string; beforeQn?: string } | undefined {
  if (action === "nest") return c.prevQn !== undefined ? { ownerQn: c.prevQn } : undefined;
  return c.parent ? { ownerQn: c.parent.ownerQn, ...(c.parent.nextQn !== undefined ? { beforeQn: c.parent.nextQn } : {}) } : undefined;
}

/** The palette items of one Matrix row: the matrix actions first, then the Document actions that make sense in a table. */
export function matrixMenuItems(c: { editable: boolean; derivations?: readonly DerivationEntry[] }): MenuItem[] {
  const w = !c.editable;
  const item = (group: MenuItem["group"], action: MenuAction, label: string, disabled: boolean): MenuItem => ({ group, action, label, disabled });
  return [
    item("Add", "add-sub", "Sub-requirement", w),
    item("Trace", "satisfied-by", "Satisfied by…", w),
    item("Trace", "verified-by", "Verified by…", w),
    item("Trace", "derive-from", "Derive from…", w),
    ...derivationItems(c.derivations, w),
    item("View", "remove-from-table", "Remove from table", false),
    item("Edit", "show-in-diagram", "Show in Diagram", false),
    item("Edit", "reveal", "Reveal in Model view", false),
    item("Edit", "delete", "Delete", w),
  ];
}

/** One cell of the tree gutter: a continuing vertical line, a branch (more siblings below), an elbow (the last sibling) or blank. */
export type Gutter = "v" | "t" | "l" | "";

/**
 * The gutter cells (16 px each) of a requirement `ancestorsMore.length + 1` levels deep.
 * `ancestorsMore[k]` tells whether the ancestor at nesting level k+1 has later siblings (its line continues); the root level has no gutter.
 * A top-level requirement has no cells.
 */
export function gutterCells(ancestorsMore: readonly boolean[], depth: number, hasLaterSibling: boolean): Gutter[] {
  if (depth <= 0) return [];
  const cells: Gutter[] = [];
  for (let k = 0; k < depth - 1; k++) cells.push(ancestorsMore[k] ? "v" : "");
  cells.push(hasLaterSibling ? "t" : "l");
  return cells;
}

/** The CSS class of a matrix status on the requirement block; `covered` and an absent status have none. */
export function statusClass(status: string | undefined): string {
  switch (status) {
    case "not satisfied": return "st-red";
    case "partly satisfied": return "st-amber";
    case "no verification": return "st-blue";
    case "no method": return "st-violet";
    case "open": return "st-open";
    default: return "";
  }
}

export const LEGEND: readonly { cls: string; label: string }[] = [
  { cls: "st-red", label: "Not satisfied" },
  { cls: "st-amber", label: "Partly satisfied" },
  { cls: "st-blue", label: "Satisfied, no verification" },
  { cls: "st-violet", label: "Satisfied, verification method missing" },
  { cls: "st-open", label: "Open: not true yet, not counted" },
  { cls: "", label: "Satisfied and verified" },
];
