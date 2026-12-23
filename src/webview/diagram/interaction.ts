/**
 * Selection, move, resize, rubber band, keyboard: the logic of the diagram's gestures, without a
 * DOM. The renderer feeds it pointer and key input in canvas coordinates and draws what it reports;
 * a gesture ends in one `onEdit` call (design D7: one undoable edit per gesture).
 */
import type { BoxPatch, DiagramEdit } from "../../diagram/protocol.js";
import type { DragReport } from "../../ui-gestures.js";
import { PAD, type Box, type Pt } from "./geometry.js";
import { applyGuides, type Guide } from "./guides.js";

export const GRID = 8;
export const DRAG_THRESHOLD = 3;
export const NUDGE_COALESCE_MS = 500;
export const HANDLE_SIZE = 8;

export const snap = (v: number, grid = GRID): number => Math.round(v / grid) * grid;

export interface SceneItem {
  id: string;
  /** Relative to the parent node (a port: to its owner). */
  rel: Box;
  /** Absolute canvas coordinates. */
  abs: Box;
  parent?: string;
  /** For a port: the node whose border it sits on. */
  owner?: string;
  /** Smallest size the node may be given. */
  min: { w: number; h: number };
  /** Height of the node's own header; nested nodes and ports start below it. */
  headerH: number;
  /** Nesting by dropping: the family (`state`, `action`, `part`, `package`) and whether the node can be dragged into another owner. */
  nest?: string;
  movable?: boolean;
}

/** Where a dragged node would go when released: into the node `id`, or (no `id`) out of its parent. */
export interface DropTarget {
  id?: string;
}

/** The pointer must be this far inside a target, and the target highlighted for this long, before a drop nests (no accidental nesting). */
export const NEST_INSET = 12;
export const NEST_DWELL_MS = 400;

/**
 * The drop target of one dragged node at pointer `p` (design D33): the topmost node under the pointer that can own it (a
 * package, or one of its own family) and is not where it already is, with the pointer at least `NEST_INSET` inside it; or, when the
 * dragged box (moved by `delta`) lies wholly outside its parent, out of the parent (`{}`). Anything else is a plain layout move.
 */
export function dropTargetAt(scene: Scene, id: string, p: Pt, delta: Pt = { x: 0, y: 0 }): DropTarget | undefined {
  const it = scene.get(id);
  if (!it || !it.movable || it.owner !== undefined) return undefined;
  const skip = new Set([id]);
  for (let i = scene.items.length - 1; i >= 0; i--) {
    const c = scene.items[i]!;
    if (c.owner !== undefined || skip.has(c.id) || scene.hasAncestorIn(c.id, skip) || !inside(c.abs, p)) continue;
    if (c.id === it.parent) return undefined;
    const deep = p.x - c.abs.x >= NEST_INSET && c.abs.x + c.abs.w - p.x >= NEST_INSET && p.y - c.abs.y >= NEST_INSET && c.abs.y + c.abs.h - p.y >= NEST_INSET;
    if (deep && c.nest !== undefined && (c.nest === "package" || c.nest === it.nest)) return { id: c.id };
    return undefined;
  }
  const parent = it.parent !== undefined ? scene.get(it.parent) : undefined;
  if (!parent) return undefined;
  const b = { x: it.abs.x + delta.x, y: it.abs.y + delta.y, w: it.abs.w, h: it.abs.h }, pb = parent.abs;
  const apart = b.x >= pb.x + pb.w || b.x + b.w <= pb.x || b.y >= pb.y + pb.h || b.y + b.h <= pb.y;
  return apart ? {} : undefined;
}

/** What a drag of one node shows about where it may be dropped (D111): containers that could take it, and other containers that cannot. `hover` says what lies under the pointer. */
export interface DropFeedback {
  valid: string[];
  invalid: string[];
  hover?: "valid" | "invalid";
}

/**
 * The same nesting rules as `dropTargetAt`, shown while dragging: a container of its family (or a package) other than the node's
 * own owner is valid; any other container is invalid; the node itself, what is inside it and the nodes it already sits in are
 * left alone. A node that cannot nest (inherited, a port, a requirement) shows nothing.
 */
export function dropFeedbackAt(scene: Scene, id: string, p: Pt): DropFeedback | undefined {
  const it = scene.get(id);
  if (!it || !it.movable || it.owner !== undefined || it.nest === undefined) return undefined;
  const ancestors = new Set<string>();
  for (let cur = it.parent !== undefined ? scene.get(it.parent) : undefined, i = 0; cur && i < 100; i++) {
    ancestors.add(cur.id);
    cur = cur.parent !== undefined ? scene.get(cur.parent) : undefined;
  }
  const self = new Set([id]);
  const canOwn = (c: SceneItem) => c.nest === "package" || c.nest === it.nest;
  const out: DropFeedback = { valid: [], invalid: [] };
  for (const c of scene.items) {
    if (c.owner !== undefined || c.nest === undefined || c.id === id || ancestors.has(c.id) || scene.hasAncestorIn(c.id, self)) continue;
    (canOwn(c) ? out.valid : out.invalid).push(c.id);
  }
  for (let i = scene.items.length - 1; i >= 0; i--) {
    const c = scene.items[i]!;
    if (c.owner !== undefined || c.id === id || scene.hasAncestorIn(c.id, self) || !inside(c.abs, p)) continue;
    if (ancestors.has(c.id)) break;
    const deep = p.x - c.abs.x >= NEST_INSET && c.abs.x + c.abs.w - p.x >= NEST_INSET && p.y - c.abs.y >= NEST_INSET && c.abs.y + c.abs.h - p.y >= NEST_INSET;
    if (deep && c.nest !== undefined) out.hover = canOwn(c) ? "valid" : "invalid";
    break;
  }
  return out;
}

export type Handle = "nw" | "n" | "ne" | "e" | "se" | "s" | "sw" | "w";
export const HANDLES: readonly Handle[] = ["nw", "n", "ne", "e", "se", "s", "sw", "w"];

/** Items in paint order, back to front. */
export class Scene {
  readonly byId = new Map<string, SceneItem>();
  constructor(readonly items: SceneItem[]) {
    for (const i of items) this.byId.set(i.id, i);
  }
  get(id: string): SceneItem | undefined {
    return this.byId.get(id);
  }
  /** `id` or one of its ancestors (parent or port owner) is in `set`. */
  hasAncestorIn(id: string, set: ReadonlySet<string>): boolean {
    for (let cur = this.byId.get(id), i = 0; cur && i < 100; i++) {
      const up = cur.owner ?? cur.parent;
      if (up === undefined) return false;
      if (set.has(up)) return true;
      cur = this.byId.get(up);
    }
    return false;
  }
  children(id: string): SceneItem[] {
    return this.items.filter((i) => i.parent === id && i.owner === undefined);
  }
  ports(id: string): SceneItem[] {
    return this.items.filter((i) => i.owner === id);
  }
}

const inside = (b: Box, p: Pt, slop = 0) => p.x >= b.x - slop && p.x <= b.x + b.w + slop && p.y >= b.y - slop && p.y <= b.y + b.h + slop;

/** The topmost item under a point (ports are small, so they get a little slop). */
export function hitTest(scene: Scene, p: Pt): string | undefined {
  for (let i = scene.items.length - 1; i >= 0; i--) {
    const it = scene.items[i]!;
    if (inside(it.abs, p, it.owner !== undefined ? 3 : 0)) return it.id;
  }
  return undefined;
}

/** Hit areas of the eight resize handles, centred on the box outline. */
export function handleBoxes(b: Box, size = HANDLE_SIZE): Record<Handle, Box> {
  const s = size;
  const at = (cx: number, cy: number): Box => ({ x: cx - s / 2, y: cy - s / 2, w: s, h: s });
  const r = b.x + b.w, bt = b.y + b.h, mx = b.x + b.w / 2, my = b.y + b.h / 2;
  return { nw: at(b.x, b.y), n: at(mx, b.y), ne: at(r, b.y), e: at(r, my), se: at(r, bt), s: at(mx, bt), sw: at(b.x, bt), w: at(b.x, my) };
}

export function handleAt(b: Box, p: Pt, zoom = 1): Handle | undefined {
  const boxes = handleBoxes(b, HANDLE_SIZE / Math.max(zoom, 0.1) + 4);
  return HANDLES.find((h) => inside(boxes[h], p));
}

/** What a gesture changes: new boxes relative to the parent; a size is present only when the gesture changes it. */
export type Plan = Map<string, { x: number; y: number; w?: number; h?: number }>;

/** The lanes of an Action Flow view: the box of the lane each node is in, and whether lanes stand side by side (flow down) or one above the other. */
export interface LaneBounds { of: ReadonlyMap<string, Box>; down: boolean }

/**
 * A node dropped with its centre in another lane goes back into its own lane across the flow (add-action-swimlanes D225): the performer
 * comes from the model, so a drop never changes it. Returns the plan with those nodes moved back, and whether any was.
 */
export function keepInLanes(plan: Plan, scene: Scene, lanes: LaneBounds): { plan: Plan; returned: boolean } {
  const out: Plan = new Map();
  let returned = false;
  for (const [id, p] of plan) {
    const it = scene.get(id), lane = lanes.of.get(id);
    if (!it || !lane) { out.set(id, p); continue; }
    const [C, CS] = lanes.down ? (["x", "w"] as const) : (["y", "h"] as const);
    const rel = { x: p.x, y: p.y };
    const size = (lanes.down ? p.w : p.h) ?? it.rel[CS];
    const at = it.abs[C] + (rel[C] - it.rel[C]);
    const mid = at + size / 2;
    if (mid >= lane[C] && mid <= lane[C] + lane[CS]) { out.set(id, p); continue; }
    const lo = lane[C] + 10, hi = lane[C] + lane[CS] - 10 - size;
    const to = Math.min(Math.max(at, lo), Math.max(lo, hi));
    out.set(id, { ...p, [C]: rel[C] + (to - at) });
    returned = true;
  }
  return { plan: out, returned };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), hi);

/** The y range a port may take on its owner's border. */
function portRange(owner: SceneItem, h: number): [number, number] {
  const lo = owner.headerH;
  return [lo, Math.max(lo, owner.rel.h - h)];
}

/** Move the items by (dx, dy). Nested nodes move with their container; a port slides along its owner's border; a child stays inside its parent. */
export function planMove(scene: Scene, ids: Iterable<string>, dx: number, dy: number, snapToGrid = true): Plan {
  const sn = (v: number) => (snapToGrid ? snap(v) : v);
  const set = new Set(ids);
  const plan: Plan = new Map();
  const grow = (node: SceneItem, needW: number, needH: number): void => {
    for (let cur: SceneItem | undefined = node, w = needW, h = needH; cur; ) {
      const have = plan.get(cur.id);
      const nw = Math.max(have?.w ?? cur.rel.w, w), nh = Math.max(have?.h ?? cur.rel.h, h);
      if (nw === cur.rel.w && nh === cur.rel.h && !have) return;
      plan.set(cur.id, { x: have?.x ?? cur.rel.x, y: have?.y ?? cur.rel.y, w: nw, h: nh });
      const up: SceneItem | undefined = cur.parent !== undefined ? scene.get(cur.parent) : undefined;
      if (!up) return;
      w = cur.rel.x + nw + PAD; h = cur.rel.y + nh + PAD;
      cur = up;
    }
  };
  for (const id of set) {
    const it = scene.get(id);
    if (!it || scene.hasAncestorIn(id, set)) continue;
    if (it.owner !== undefined) {
      const owner = scene.get(it.owner);
      if (!owner) continue;
      const [lo, hi] = portRange(owner, it.rel.h);
      const left = it.rel.x + it.rel.w / 2 + dx < owner.rel.w / 2;
      plan.set(id, { x: left ? -it.rel.w / 2 : owner.rel.w - it.rel.w / 2, y: clamp(sn(it.rel.y + dy), lo, hi) });
      continue;
    }
    let x = sn(it.rel.x + dx);
    let y = sn(it.rel.y + dy);
    const parent = it.parent !== undefined ? scene.get(it.parent) : undefined;
    if (parent) {
      // A child stays inside its parent's top and left; at the right and bottom the parent frame grows to hold it (issue 728).
      x = Math.max(x, PAD);
      y = Math.max(y, parent.headerH + PAD);
      grow(parent, x + it.rel.w + PAD, y + it.rel.h + PAD);
    }
    plan.set(id, { x, y });
  }
  return plan;
}

/** Report what `planMove` does for the requested delta. For an item that moves with a selected ancestor, the ancestor's delta is reported; undefined when nothing is planned for it. A drag shorter than the drag threshold moves nothing. */
export function describeMove(scene: Scene, ids: Iterable<string>, id: string, dx: number, dy: number, snapToGrid = true): DragReport | undefined {
  const list = [...ids];
  const set = new Set(list);
  let mover = scene.get(id);
  while (mover && !(set.has(mover.id) && !scene.hasAncestorIn(mover.id, set))) mover = mover.parent !== undefined ? scene.get(mover.parent) : undefined;
  if (!mover) return undefined;
  const requested = { dx, dy };
  if (Math.hypot(dx, dy) < DRAG_THRESHOLD) return { requested, applied: { dx: 0, dy: 0 }, snapped: false, clamped: false };
  const p = planMove(scene, list, dx, dy, snapToGrid).get(mover.id);
  if (!p) return undefined;
  const sn = (v: number) => (snapToGrid ? snap(v) : v);
  const port = mover.owner !== undefined;
  const wantX = mover.rel.x + dx, wantY = mover.rel.y + dy;
  const clampedX = !port && p.x !== sn(wantX), clampedY = p.y !== sn(wantY);
  const snappedX = !port && !clampedX && sn(wantX) !== wantX, snappedY = !clampedY && sn(wantY) !== wantY;
  return {
    requested,
    applied: { dx: p.x - mover.rel.x, dy: p.y - mover.rel.y },
    snapped: snapToGrid && (snappedX || snappedY),
    clamped: clampedX || clampedY,
  };
}

/** Resize a (non-port) node by dragging one handle by (dx, dy); its nested nodes keep their places, its ports stay on the border. */
export function planResize(scene: Scene, id: string, handle: Handle, dx: number, dy: number, snapToGrid = true): Plan {
  const it = scene.get(id);
  const plan: Plan = new Map();
  if (!it || it.owner !== undefined) return plan;
  const parent = it.parent !== undefined ? scene.get(it.parent) : undefined;
  const kids = scene.children(id);
  const r = it.rel;
  const BIG = 1e9;
  const top = it.headerH + PAD;
  const axis = (lo: number, hi: number, moveLo: boolean, moveHi: boolean, d: number, min: number, kidLo: number, kidHi: number, boundLo: number, boundHi: number): [number, number] => {
    let l = lo, h = hi;
    if (moveLo) l = snapToGrid ? snap(lo + d) : lo + d;
    if (moveHi) h = snapToGrid ? snap(hi + d) : hi + d;
    // Own parent first (lowest priority), then the minimum size and the nested nodes.
    if (moveLo) l = Math.max(l, boundLo);
    if (moveHi) h = Math.min(h, boundHi);
    if (moveLo) l = Math.min(l, h - min, kidLo);
    if (moveHi) h = Math.max(h, l + min, kidHi);
    return [l, h];
  };
  const kx0 = kids.length ? r.x + Math.min(...kids.map((k) => k.rel.x)) - PAD : BIG;
  const kx1 = kids.length ? r.x + Math.max(...kids.map((k) => k.rel.x + k.rel.w)) + PAD : -BIG;
  const ky0 = kids.length ? r.y + Math.min(...kids.map((k) => k.rel.y)) - top : BIG;
  const ky1 = kids.length ? r.y + Math.max(...kids.map((k) => k.rel.y + k.rel.h)) + PAD : -BIG;
  const [x0, x1] = axis(r.x, r.x + r.w, handle.includes("w"), handle.includes("e"), dx, it.min.w, kx0, kx1, parent ? PAD : -BIG, parent ? parent.rel.w - PAD : BIG);
  const [y0, y1] = axis(r.y, r.y + r.h, handle.includes("n"), handle.includes("s"), dy, it.min.h, ky0, ky1, parent ? parent.headerH + PAD : -BIG, parent ? parent.rel.h - PAD : BIG);
  const w = x1 - x0, h = y1 - y0;
  if (x0 === r.x && y0 === r.y && w === r.w && h === r.h) return plan;
  plan.set(id, { x: x0, y: y0, w, h });
  const shiftX = x0 - r.x, shiftY = y0 - r.y;
  if (shiftX || shiftY) for (const k of kids) plan.set(k.id, { x: k.rel.x - shiftX, y: k.rel.y - shiftY });
  for (const p of scene.ports(id)) {
    const left = p.rel.x + p.rel.w / 2 < r.w / 2;
    const lo = it.headerH;
    plan.set(p.id, { x: left ? -p.rel.w / 2 : w - p.rel.w / 2, y: clamp(p.rel.y - shiftY, lo, Math.max(lo, h - p.rel.h)) });
  }
  return plan;
}

/** Ids of the items lying completely inside `rect`. */
export function rubberBand(scene: Scene, rect: Box): string[] {
  return scene.items
    .filter((i) => i.abs.x >= rect.x && i.abs.y >= rect.y && i.abs.x + i.abs.w <= rect.x + rect.w && i.abs.y + i.abs.h <= rect.y + rect.h)
    .map((i) => i.id);
}

/** A line as the Tab order needs it. */
export interface TabLine { id: string; source: string; target: string }

/**
 * The Tab order (D194): the outer nodes in reading order (top to bottom, then left to right); after each node the lines that start at it, ordered by
 * the position of their other end, then its ports, then the nodes inside it, each in the same way, so two containers side by side are not mixed.
 * A line whose source is not drawn comes last, so no line is out of reach.
 */
export function tabOrder(scene: Scene, lines: readonly TabLine[] = []): string[] {
  const reading = (a: SceneItem, b: SceneItem) => a.abs.y - b.abs.y || a.abs.x - b.abs.x || a.id.localeCompare(b.id);
  const under = new Map<string | undefined, SceneItem[]>();
  for (const i of [...scene.items].sort((a, b) => Number(b.owner !== undefined) - Number(a.owner !== undefined) || reading(a, b))) {
    const up = i.owner ?? i.parent, key = up !== undefined && scene.get(up) ? up : undefined;
    under.set(key, [...(under.get(key) ?? []), i]);
  }
  const at = (id: string) => scene.get(id)?.abs;
  const cmp = (a: number, b: number) => (a === b ? 0 : a - b);
  const by = (a: TabLine, b: TabLine) => cmp(at(a.target)?.y ?? Infinity, at(b.target)?.y ?? Infinity) || cmp(at(a.target)?.x ?? Infinity, at(b.target)?.x ?? Infinity) || a.id.localeCompare(b.id);
  const from = new Map<string | undefined, TabLine[]>();
  for (const l of [...lines].sort(by)) { const key = scene.get(l.source) ? l.source : undefined; from.set(key, [...(from.get(key) ?? []), l]); }
  const out: string[] = [], seen = new Set<string>();
  const visit = (i: SceneItem) => {
    if (seen.has(i.id)) return;
    seen.add(i.id);
    out.push(i.id, ...(from.get(i.id) ?? []).map((l) => l.id));
    (under.get(i.id) ?? []).forEach(visit);
  };
  (under.get(undefined) ?? []).forEach(visit);
  out.push(...(from.get(undefined) ?? []).sort((a, b) => a.id.localeCompare(b.id)).map((l) => l.id));
  return out;
}

/** The item after (`dir` 1) or before (-1) `cur` in `order`; with no current item the first or last; undefined past either end (focus leaves the canvas). */
export function stepTab(order: readonly string[], cur: string | undefined, dir: 1 | -1): string | undefined {
  const i = cur === undefined ? -1 : order.indexOf(cur);
  const next = i < 0 ? (dir === 1 ? 0 : order.length - 1) : i + dir;
  return order[next];
}

export function normalizeRect(a: Pt, b: Pt): Box {
  return { x: Math.min(a.x, b.x), y: Math.min(a.y, b.y), w: Math.abs(a.x - b.x), h: Math.abs(a.y - b.y) };
}

/** Boxes of a plan applied over the current ones. */
export function applyPlan(scene: Scene, plan: Plan): Map<string, Box> {
  const out = new Map<string, Box>();
  for (const [id, p] of plan) {
    const it = scene.get(id);
    if (it) out.set(id, { x: p.x, y: p.y, w: p.w ?? it.rel.w, h: p.h ?? it.rel.h });
  }
  return out;
}

export interface PointerInput {
  /** Canvas coordinates. */
  x: number;
  y: number;
  /** Screen coordinates, for panning. */
  sx: number;
  sy: number;
  button: number;
  shift: boolean;
  /** Ctrl or Cmd. */
  mod: boolean;
  /** Space is held: drag pans. */
  space: boolean;
}

export interface KeyInput { key: string; shift: boolean; mod: boolean }

export interface InteractionHost {
  onSelection(ids: string[]): void;
  /** A gesture is in progress (or ended): the boxes to draw instead of the stored ones, and the rubber band. */
  onPreview(boxes: Map<string, Box> | undefined, band: Box | undefined): void;
  onEdit(edit: DiagramEdit): void;
  /** Pan by a screen delta. */
  onPan(dx: number, dy: number): void;
  /** Panning ended. */
  onPanEnd(): void;
  /** The context menu was requested on an item with the keyboard. */
  onMenu(id: string): void;
  /** The highlighted drop target changed (a move gesture over a node that can own the dragged one, or out of its parent); undefined: none. */
  onDropTarget?(t: DropTarget | undefined, dragged?: string): void;
  /** Drop feedback while one node is dragged (D111): the containers that could take it and those that cannot; undefined: the drag ended. */
  onDropFeedback?(f: DropFeedback | undefined): void;
  /** Helper lines while a drag is aligned to neighbours; undefined: none (the drag ended). */
  onGuides?(g: Guide[] | undefined): void;
  /** A node was released on a target: a model edit (nesting), not a layout edit. */
  onNest?(id: string, targetId: string | undefined): void;
  /** A node dropped in another lane went back to its own (D225). */
  onLaneReturn?(): void;
  /** Current zoom, for handle hit areas. */
  zoom(): number;
  setTimer(fn: () => void, ms: number): unknown;
  clearTimer(t: unknown): void;
}

type Gesture =
  | { kind: "move"; start: Pt; ids: string[]; moved: boolean; collapseTo?: string; /** A Ctrl press on a selected node: it leaves the selection on release unless the press became a drag. */ toggleOff?: string; /** Pressed with Ctrl (Cmd): the drop pins the nodes. */ pin?: boolean; plan?: Plan; drop?: DropTarget; dropKey?: string; armed?: boolean; timer?: unknown; /** Released over a container that cannot take the node: nothing changes. */ refused?: boolean; fb?: string }
  | { kind: "resize"; start: Pt; id: string; handle: Handle; plan?: Plan }
  | { kind: "band"; start: Pt; cur: Pt; add: boolean; base: string[] }
  | { kind: "pan"; sx: number; sy: number; moved: boolean; clear: boolean };

export class Interaction {
  scene = new Scene([]);
  private sel = new Set<string>();
  private g?: Gesture;
  private nudge?: { dx: number; dy: number; ids: string[]; timer: unknown };
  /** Snap to the grid while moving and resizing (a toolbar toggle), and helper lines while moving (a toolbar toggle). */
  private snapOn = true;
  private helpersOn = false;

  /** Set by the renderer for an Action Flow view with swimlanes; a move never takes a node out of its lane. */
  lanes?: LaneBounds;

  constructor(private readonly host: InteractionHost) {}

  get selection(): string[] {
    return [...this.sel];
  }

  /** The host refused the last edit: the drawn preview goes back to the committed scene. */
  rejected(): void {
    this.host.onPreview(undefined, undefined);
  }

  get snapping(): boolean { return this.snapOn; }
  get helperLines(): boolean { return this.helpersOn; }
  setSnap(on: boolean): void { this.snapOn = on; }
  setHelperLines(on: boolean): void { this.helpersOn = on; }

  get busy(): boolean {
    return this.g !== undefined;
  }

  /** A new scene replaces the old (after a render); selection of items that are gone is dropped. */
  setScene(scene: Scene): void {
    // A gesture does not survive a new scene; end it cleanly so its drop feedback, guides and timers are not left behind.
    this.cancel();
    this.scene = scene;
    const keep = [...this.sel].filter((id) => scene.get(id));
    if (keep.length !== this.sel.size) this.setSelection(keep);
    this.host.onPreview(undefined, undefined);
  }

  setSelection(ids: Iterable<string>, notify = true): void {
    const next = new Set([...ids].filter((id) => this.scene.get(id)));
    const same = next.size === this.sel.size && [...next].every((i) => this.sel.has(i));
    this.sel = next;
    if (!same && notify) this.host.onSelection([...next]);
  }

  /** The resize handle under the point, for a single selected node. */
  handleAt(p: Pt): Handle | undefined {
    if (this.sel.size !== 1) return undefined;
    const it = this.scene.get([...this.sel][0]!);
    return it && it.owner === undefined ? handleAt(it.abs, p, this.host.zoom()) : undefined;
  }

  /** A press on something that stands for `ids` (the outline of a group): they are selected and a drag moves them all. */
  pressOn(e: PointerInput, ids: readonly string[]): void {
    this.flushNudge();
    if (this.g) return;
    this.setSelection(ids, false);
    if (this.sel.size) this.g = { kind: "move", start: e, ids: [...this.sel], moved: false };
  }

  pointerDown(e: PointerInput): void {
    this.flushNudge();
    if (this.g) return;
    if (e.button === 1 || e.space) {
      this.g = { kind: "pan", sx: e.sx, sy: e.sy, moved: false, clear: false };
      return;
    }
    if (e.button !== 0) return;
    const top = hitTest(this.scene, e);
    const onPort = top !== undefined && this.scene.get(top)?.owner !== undefined;
    const h = onPort ? undefined : this.handleAt(e); // a port on the border wins over a handle
    if (h) {
      this.g = { kind: "resize", start: e, id: [...this.sel][0]!, handle: h };
      return;
    }
    const hit = hitTest(this.scene, e);
    if (hit === undefined) {
      if (e.shift) this.g = { kind: "band", start: e, cur: e, add: true, base: [...this.sel] };
      else this.g = { kind: "pan", sx: e.sx, sy: e.sy, moved: false, clear: true };
      return;
    }
    let toggleOff: string | undefined;
    if (e.mod && !e.shift && this.sel.has(hit)) toggleOff = hit; // decided on release, so a Ctrl drag moves the selection
    else if (e.shift || e.mod) {
      const next = new Set(this.sel);
      if (next.has(hit)) next.delete(hit);
      else next.add(hit);
      this.setSelection(next);
      if (!next.has(hit)) return;
    } else if (!this.sel.has(hit)) this.setSelection([hit]);
    // A plain click on a node of a multi-selection selects only it, unless the press turns into a drag of the group.
    const collapseTo = !e.shift && !e.mod && this.sel.size > 1 ? hit : undefined;
    this.g = { kind: "move", start: e, ids: [...this.sel], moved: false, ...(collapseTo !== undefined ? { collapseTo } : {}), ...(toggleOff !== undefined ? { toggleOff } : {}), ...(e.mod && !e.shift ? { pin: true } : {}) };
  }

  pointerMove(e: PointerInput): void {
    const g = this.g;
    if (!g) return;
    if (g.kind === "pan") {
      if (Math.hypot(e.sx - g.sx, e.sy - g.sy) > 0) g.moved = g.moved || Math.hypot(e.sx - g.sx, e.sy - g.sy) >= DRAG_THRESHOLD;
      if (g.moved) {
        this.host.onPan(e.sx - g.sx, e.sy - g.sy);
        g.sx = e.sx;
        g.sy = e.sy;
      }
      return;
    }
    if (g.kind === "band") {
      g.cur = e;
      this.host.onPreview(undefined, normalizeRect(g.start, g.cur));
      return;
    }
    const dx = e.x - g.start.x, dy = e.y - g.start.y;
    if (g.kind === "move") {
      if (!g.moved && Math.hypot(dx, dy) < DRAG_THRESHOLD) return;
      g.moved = true;
      g.plan = planMove(this.scene, g.ids, dx, dy, this.snapOn);
      if (this.helpersOn) {
        const r = applyGuides(this.scene, g.ids, g.plan);
        g.plan = r.plan;
        this.host.onGuides?.(r.guides.length ? r.guides : undefined);
      }
      const fb = g.ids.length === 1 ? dropFeedbackAt(this.scene, g.ids[0]!, e) : undefined;
      const fbKey = fb ? JSON.stringify(fb) : "";
      if (fbKey !== (g.fb ?? "")) { g.fb = fbKey; this.host.onDropFeedback?.(fb); }
      g.refused = fb?.hover === "invalid";
      const cand = g.ids.length === 1 ? dropTargetAt(this.scene, g.ids[0]!, e, { x: dx, y: dy }) : undefined;
      const key = cand ? cand.id ?? "" : undefined;
      if (key !== g.dropKey) {
        // A new candidate is highlighted (and can be dropped on) only after it has stayed the candidate for the dwell time.
        if (g.timer !== undefined) this.host.clearTimer(g.timer);
        g.timer = undefined;
        g.dropKey = key;
        g.drop = cand;
        g.armed = false;
        this.host.onDropTarget?.(undefined);
        if (cand) {
          const id = g.ids[0];
          g.timer = this.host.setTimer(() => { g.armed = true; g.timer = undefined; this.host.onDropTarget?.(cand, id); }, NEST_DWELL_MS);
        }
      }
    } else g.plan = planResize(this.scene, g.id, g.handle, dx, dy, this.snapOn);
    this.host.onPreview(applyPlan(this.scene, g.plan), undefined);
  }

  pointerUp(e: PointerInput): void {
    const g = this.g;
    this.g = undefined;
    if (!g) return;
    if (g.kind === "pan") {
      if (!g.moved && g.clear) this.setSelection([]);
      this.host.onPanEnd();
      return;
    }
    if (g.kind === "move" && g.timer !== undefined) this.host.clearTimer(g.timer);
    if (g.kind === "move" && !g.moved && g.collapseTo !== undefined) this.setSelection([g.collapseTo]);
    if (g.kind === "move" && !g.moved && g.toggleOff !== undefined) { this.setSelection([...this.sel].filter((i) => i !== g.toggleOff)); return; }
    if (g.kind === "move") { this.host.onDropFeedback?.(undefined); this.host.onGuides?.(undefined); }
    if (g.kind === "move" && g.moved && g.refused) {
      // Released over a container that cannot take the node: the preview goes back and nothing is written.
      this.host.onDropTarget?.(undefined);
      this.host.onPreview(undefined, undefined);
      return;
    }
    if (g.kind === "move" && g.drop && g.armed) {
      // Nesting is a model edit: the gesture ends in the host, which moves the declaration or refuses.
      this.host.onDropTarget?.(undefined);
      this.host.onNest?.(g.ids[0]!, g.drop.id);
      return;
    }
    if (g.kind === "move") this.host.onDropTarget?.(undefined);
    // A move or resize stays drawn where it was released until the host confirms it (D22).
    this.host.onPreview(g.kind !== "band" && g.plan?.size ? applyPlan(this.scene, g.plan) : undefined, undefined);
    if (g.kind === "band") {
      const r = normalizeRect(g.start, e);
      this.setSelection([...g.base, ...rubberBand(this.scene, r)]);
      return;
    }
    // A Ctrl (Cmd) drag also pins the nodes, in the same edit, so one undo reverts both (D144).
    if (g.plan?.size) this.commit(g.plan, g.kind === "move" ? "Move" : "Resize", g.kind === "resize" ? [g.id] : g.kind === "move" ? g.ids : [], g.kind === "move" && g.moved && g.pin ? g.ids : undefined);
  }

  cancel(): boolean {
    if (!this.g) return false;
    const was = this.g;
    this.g = undefined;
    if (was.kind === "move") {
      if (was.timer !== undefined) this.host.clearTimer(was.timer);
      this.host.onDropTarget?.(undefined);
      this.host.onDropFeedback?.(undefined);
      this.host.onGuides?.(undefined);
    }
    if (was.kind === "pan") this.host.onPanEnd();
    this.host.onPreview(undefined, undefined);
    return true;
  }

  private commit(plan0: Plan, label: "Move" | "Resize" | "Nudge" | "Align", by: readonly string[], pin?: string[]): void {
    let plan = plan0, returned = false;
    // By mouse, by the arrow keys and by Align: no way to place a node takes it out of its lane.
    if (this.lanes && label !== "Resize") {
      const kept = keepInLanes(plan0, this.scene, this.lanes);
      ({ plan, returned } = kept);
      if (returned) this.host.onPreview(applyPlan(this.scene, plan), undefined);
    }
    const boxes: BoxPatch[] = [];
    for (const [id, p] of plan) {
      const it = this.scene.get(id);
      if (!it) continue;
      const same = p.x === it.rel.x && p.y === it.rel.y && (p.w === undefined || p.w === it.rel.w) && (p.h === undefined || p.h === it.rel.h);
      if (!same) boxes.push({ id, x: p.x, y: p.y, ...(p.w !== undefined ? { w: p.w } : {}), ...(p.h !== undefined ? { h: p.h } : {}) });
    }
    // The nodes the user placed (D217): not a container that grew round them, nor what a resize carried along.
    const placed = by.filter((id) => boxes.some((b) => b.id === id));
    if (boxes.length) this.host.onEdit({ kind: "layout", label, boxes, placed, ...(pin ? { pin } : {}) });
    if (returned) this.host.onLaneReturn?.();
  }

  /** Align or distribute the selection: one layout edit, so one undo step. */
  arrange(plan: (scene: Scene, ids: string[]) => Plan, label: "Align" | "Resize" = "Align"): void {
    this.flushNudge();
    const p = plan(this.scene, [...this.sel]);
    this.host.onPreview(p.size ? applyPlan(this.scene, p) : undefined, undefined);
    this.commit(p, label, [...this.sel]);
  }

  /** Post a pending nudge now (a later action, focus loss or the end of the coalescing window). */
  flushNudge(): void {
    const n = this.nudge;
    if (!n) return;
    this.nudge = undefined;
    this.host.clearTimer(n.timer);
    const plan = planMove(this.scene, n.ids, n.dx, n.dy, false);
    this.host.onPreview(plan.size ? applyPlan(this.scene, plan) : undefined, undefined);
    this.commit(plan, "Nudge", n.ids);
  }

  /** Returns whether the key was used (the caller then stops the browser's own handling). */
  keyDown(k: KeyInput): boolean {
    const key = k.key;
    if (key === "Escape") {
      if (this.cancel()) return true;
      this.flushNudge();
      if (this.sel.size) { this.setSelection([]); return true; }
      return false;
    }
    if (k.mod && (key === "a" || key === "A")) {
      this.flushNudge();
      this.setSelection(this.scene.items.map((i) => i.id));
      return true;
    }
    if (key === "Delete") {
      if (!this.sel.size) return false;
      this.flushNudge();
      const ids = [...this.sel];
      this.setSelection([]);
      this.host.onEdit({ kind: "remove", ids });
      return true;
    }
    if (key.startsWith("Arrow") && !k.mod) {
      if (!this.sel.size) return false;
      const step = GRID * (k.shift ? 4 : 1);
      const dx = key === "ArrowLeft" ? -step : key === "ArrowRight" ? step : 0;
      const dy = key === "ArrowUp" ? -step : key === "ArrowDown" ? step : 0;
      const prev = this.nudge;
      if (prev) this.host.clearTimer(prev.timer);
      const next = { dx: (prev?.dx ?? 0) + dx, dy: (prev?.dy ?? 0) + dy, ids: prev?.ids ?? [...this.sel], timer: undefined as unknown };
      next.timer = this.host.setTimer(() => this.flushNudge(), NUDGE_COALESCE_MS);
      this.nudge = next;
      this.host.onPreview(applyPlan(this.scene, planMove(this.scene, next.ids, next.dx, next.dy, false)), undefined);
      return true;
    }
    if (key === "Tab") {
      const order = tabOrder(this.scene);
      if (!order.length) return false;
      this.flushNudge();
      const cur = this.sel.size === 1 ? order.indexOf([...this.sel][0]!) : -1;
      const next = k.shift ? (cur < 0 ? order.length - 1 : cur - 1) : cur + 1;
      if (next < 0 || next >= order.length) return false; // let focus leave the diagram
      this.setSelection([order[next]!]);
      return true;
    }
    if (key === "ContextMenu" || (key === "F10" && k.shift)) {
      if (this.sel.size !== 1) return false;
      this.host.onMenu([...this.sel][0]!);
      return true;
    }
    return false;
  }
}
