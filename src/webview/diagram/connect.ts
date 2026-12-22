/**
 * The pure parts of connecting: the ghost line from a source to the pointer or a target, which nodes may be connected
 * by which tool, and where the quick-connect handles sit. No DOM.
 */
import type { ConnectRelation } from "../../diagram/protocol.js";
import type { EdgeStyle, ViewModel, VmNode } from "../../diagram/view-model.js";
import type { Box, Pt } from "./geometry.js";
import { clean, routeOrthogonal, type Side } from "./routing.js";

export const SIDES: readonly Side[] = ["R", "L", "U", "D"];

/** The middle of a side of a box. */
export function sidePoint(b: Box, s: Side): Pt {
  return s === "R" ? { x: b.x + b.w, y: b.y + b.h / 2 } : s === "L" ? { x: b.x, y: b.y + b.h / 2 } : s === "U" ? { x: b.x + b.w / 2, y: b.y } : { x: b.x + b.w / 2, y: b.y + b.h };
}

/** The side of `b` that faces the point. */
export function facingSide(b: Box, p: Pt): Side {
  const dx = p.x - (b.x + b.w / 2), dy = p.y - (b.y + b.h / 2);
  return Math.abs(dx) * b.h >= Math.abs(dy) * b.w ? (dx >= 0 ? "R" : "L") : dy >= 0 ? "D" : "U";
}

/**
 * The preview route (orthogonal): to the target box when there is one (it snaps to its border), otherwise to the pointer.
 * `side` is where it leaves the source; when absent, the side facing the target or pointer.
 */
export function ghostRoute(src: Box, side: Side | undefined, to: Pt, target?: Box): Pt[] {
  if (target) return routeOrthogonal(src, target, side);
  return freeRoute(sidePoint(src, side ?? facingSide(src, to)), side ?? facingSide(src, to), to);
}

/** An orthogonal route from the side point `a` (leaving in the direction of `side`) that ends exactly at `to`. */
export function freeRoute(a: Pt, side: Side, to: Pt): Pt[] {
  const STUB = 20;
  const horiz = side === "R" || side === "L";
  const dir = side === "R" || side === "D" ? 1 : -1;
  const ahead = horiz ? (to.x - a.x) * dir > STUB : (to.y - a.y) * dir > STUB;
  let pts: Pt[];
  if (horiz) {
    const mx = ahead ? (a.x + to.x) / 2 : a.x + dir * STUB;
    pts = [a, { x: mx, y: a.y }, { x: mx, y: to.y }, to];
  } else {
    const my = ahead ? (a.y + to.y) / 2 : a.y + dir * STUB;
    pts = [a, { x: a.x, y: my }, { x: to.x, y: my }, to];
  }
  return clean(pts);
}

const isState = (n: VmNode) => n.shape === "state";
const isAction = (n: VmNode) => n.shape === "action";
const isControl = (n: VmNode) => n.shape === "fork" || n.shape === "decision";

/** Whether a node is a feature (an end an item flow or connection may use): anything that is not a control, start, done or lifeline node. */
const isFeature = (n: VmNode) => !isControl(n) && n.shape !== "start" && n.shape !== "done" && n.shape !== "lifeline";

/**
 * Why `target` cannot be the end of a line drawn with `relation`, or undefined when it can. Where the end is a model
 * rule that needs the whole model (owners, names) the host decides; this covers what the kind of node already tells.
 */
export function endProblem(vm: ViewModel | undefined, relation: ConnectRelation | "flow" | undefined, source: string | undefined, target: string, role: "source" | "target" = "target"): string | undefined {
  const n = vm?.nodes.find((x) => x.id === target);
  if (!n) return "Nothing to connect to there.";
  if (!n.resolved) return "This item is unresolved, so it cannot be connected.";
  if (n.attachedTo !== undefined && relation !== undefined && relation !== "message") return undefined;
  if (relation === "flow") return isFeature(n) ? undefined : "Flows connect features, not control nodes.";
  if (relation === "succession") {
    if (!(isAction(n) || isControl(n) || n.shape === "start" || n.shape === "done")) return "A succession connects actions and control nodes.";
    if (role === "target" && n.shape === "start") return "Nothing can lead to the start node.";
    if (role === "source" && n.shape === "done") return "Nothing can follow the done node.";
    if (source !== undefined && source === target) return "A succession needs two different nodes.";
  } else if (relation === "transition") {
    if (!(isState(n) || (role === "target" && n.shape === "done") || (role === "source" && n.shape === "start"))) return "A transition connects states.";
  } else if (relation === "message") {
    if (n.shape !== "lifeline") return "A message connects lifelines.";
  } else if (source !== undefined && source === target && relation !== undefined) return "A line needs two different elements.";
  return undefined;
}

/** The relation whose rules hold for the ends of a drawn line: a succession flow joins features, as a flow does. */
export function lineRelation(style: EdgeStyle): ConnectRelation | "flow" {
  return (style === "succession-flow" ? "flow" : style) as ConnectRelation | "flow";
}

/** The relation a quick-connect handle draws on a diagram of this kind, or undefined when its nodes have no handles. */
export function handleRelation(kind: string): "transition" | "succession" | "message" | undefined {
  return kind === "stateTransition" ? "transition" : kind === "actionFlow" ? "succession" : kind === "sequence" ? "message" : undefined;
}

/** Whether a quick-connect handle may leave this node: a state, an Action Flow action, control or start node, or a Sequence View lifeline. A final node has none (D153). */
export function hasHandles(vm: ViewModel, n: VmNode): boolean {
  if (vm.quickHandles === false) return false;
  if (!n.resolved || n.attachedTo !== undefined || n.props?.locked === "inherited" || n.props?.locked === "library") return false;
  if (vm.kind === "stateTransition") return isState(n) || n.shape === "start";
  if (vm.kind === "actionFlow") return isAction(n) || isControl(n) || n.shape === "start";
  if (vm.kind === "sequence") return n.shape === "lifeline";
  return false;
}

/**
 * The sides that carry a handle (D153, D154): a start node has one (below), a fork or join only the two long sides of its bar,
 * a lifeline the bottom and the two sides a message can go to, everything else all four.
 */
export function handleSides(n: VmNode, b: Box): Side[] {
  if (n.shape === "start") return ["D"];
  if (n.shape === "fork") return b.w >= b.h ? ["U", "D"] : ["L", "R"];
  if (n.shape === "lifeline") return ["D", "R", "L"];
  return [...SIDES];
}

/** The four handle boxes (size `s`), at the middle of each side, just outside it so they never sit on a resize handle. */
export function handleBoxesOf(b: Box, s: number): Record<Side, Box> {
  const at = (p: Pt, dx: number, dy: number): Box => ({ x: p.x + dx * s - s / 2, y: p.y + dy * s - s / 2, w: s, h: s });
  return { R: at(sidePoint(b, "R"), 1, 0), L: at(sidePoint(b, "L"), -1, 0), U: at(sidePoint(b, "U"), 0, -1), D: at(sidePoint(b, "D"), 0, 1) };
}

/** The default size of a node a handle creates (the layout may adjust it); used to place it one grid step from the source. */
export function defaultNodeSize(kind: string): { w: number; h: number } {
  return kind === "fork" || kind === "join" ? { w: 80, h: 8 } : kind === "decide" || kind === "merge" || kind === "done" ? { w: 28, h: 28 } : { w: 120, h: 50 };
}

/** The top-left corner of a node created a few grid steps (`step` each) from `src` in the direction of `side`, centred on the source across that direction. */
export function successorPlacement(src: Box, side: Side, size: { w: number; h: number }, step: number): Pt {
  const gap = step * 4; // four grid steps: one step (8) leaves no room to draw the line and its arrowhead
  const cx = src.x + src.w / 2, cy = src.y + src.h / 2;
  switch (side) {
    case "D": return { x: cx - size.w / 2, y: src.y + src.h + gap };
    case "U": return { x: cx - size.w / 2, y: src.y - gap - size.h };
    case "R": return { x: src.x + src.w + gap, y: cy - size.h / 2 };
    case "L": return { x: src.x - gap - size.w, y: cy - size.h / 2 };
  }
}

/** The side an Alt+Arrow or Alt+Shift+Arrow press means: `create` the default successor, or open the `picker`. Anything else is not a handle key. */
export function handleKey(e: { key: string; alt: boolean; shift: boolean; ctrl?: boolean; meta?: boolean }): { side: Side; action: "create" | "picker" } | undefined {
  if (!e.alt || e.ctrl || e.meta) return undefined;
  const side: Side | undefined = e.key === "ArrowDown" ? "D" : e.key === "ArrowUp" ? "U" : e.key === "ArrowRight" ? "R" : e.key === "ArrowLeft" ? "L" : undefined;
  return side ? { side, action: e.shift ? "picker" : "create" } : undefined;
}

/** What a key does in the picker: move the highlight (wrapping), choose the highlighted item or cancel; undefined for other keys. */
export function pickerKey(key: string, shift: boolean, index: number, count: number): { move: number } | "choose" | "cancel" | undefined {
  if (key === "Escape") return "cancel";
  if (count <= 0) return undefined;
  const wrap = (i: number) => (i + count) % count;
  if (key === "Enter") return "choose";
  if (key === "ArrowDown" || (key === "Tab" && !shift)) return { move: wrap(index + 1) };
  if (key === "ArrowUp" || (key === "Tab" && shift)) return { move: wrap(index - 1) };
  return undefined;
}

/** The lifeline nearest to `from` on the given side (L or R) by horizontal distance; for D or U both ways, right first. Undefined when there is none. */
export function nearestLifeline(from: { id: string; box: Box }, others: readonly { id: string; box: Box }[], side: Side): string | undefined {
  const cx = (b: Box) => b.x + b.w / 2;
  const x = cx(from.box);
  const nearest = (list: readonly { id: string; box: Box }[]) => [...list].sort((a, b) => Math.abs(cx(a.box) - x) - Math.abs(cx(b.box) - x))[0]?.id;
  const rest = others.filter((o) => o.id !== from.id);
  const right = rest.filter((o) => cx(o.box) > x), left = rest.filter((o) => cx(o.box) < x);
  if (side === "R") return nearest(right);
  if (side === "L") return nearest(left);
  return nearest(right) ?? nearest(left);
}

/** The hover zone of a node's quick-connect handles (D141): its box grown by the handle offset plus size, so the pointer can travel to a square without the handles vanishing. */
export function inHandleZone(b: Box, p: Pt, s: number): boolean {
  const m = 2 * s;
  return p.x >= b.x - m && p.x <= b.x + b.w + m && p.y >= b.y - m && p.y <= b.y + b.h + m;
}

export function sideAt(b: Box, p: Pt, s: number, sides: readonly Side[] = SIDES): Side | undefined {
  const boxes = handleBoxesOf(b, s);
  return sides.find((k) => { const h = boxes[k]; return p.x >= h.x && p.x <= h.x + h.w && p.y >= h.y && p.y <= h.y + h.h; });
}

/** Dashed polyline with an arrowhead at its end, as SVG (the colour is the selection colour). */
export function ghostSvg(pts: readonly Pt[], opt: { zoom: number; valid: boolean; colour?: string }): string {
  if (pts.length < 2) return "";
  const f = (n: number) => String(Math.round(n * 100) / 100);
  const k = opt.zoom;
  const stroke = opt.colour ? ` stroke="${opt.colour}"` : ' class="sel-line"';
  const fill = opt.colour ? ` fill="${opt.colour}"` : ' class="sel-fill"';
  const a = pts[pts.length - 2]!, b = pts[pts.length - 1]!;
  const len = Math.hypot(b.x - a.x, b.y - a.y) || 1;
  const ux = (b.x - a.x) / len, uy = (b.y - a.y) / len;
  const h = 10 / k, w = 4 / k;
  const base = { x: b.x - ux * h, y: b.y - uy * h };
  const d = pts.map((p, i) => `${i ? "L" : "M"}${f(p.x)} ${f(p.y)}`).join(" ");
  return `<path data-ghost="${opt.valid ? "valid" : "open"}" d="${d}" fill="none" stroke-width="${f(1.5 / k)}" stroke-dasharray="${f(6 / k)} ${f(4 / k)}"${stroke}/>` +
    `<polygon data-ghost-head="true" points="${f(b.x)},${f(b.y)} ${f(base.x - uy * w)},${f(base.y + ux * w)} ${f(base.x + uy * w)},${f(base.y - ux * w)}"${fill}/>`;
}

/** Whether Alt+Arrow on `side` of the selected node does anything: the node has handles and one on that side. Otherwise the key is left to the workbench (Alt+Left and Alt+Right navigate back and forward). */
export function handleKeyActs(vm: ViewModel, n: VmNode | undefined, box: Box | undefined, side: Side): boolean {
  return !!n && !!box && hasHandles(vm, n) && handleSides(n, box).includes(side);
}

/**
 * The node whose quick-connect handles show for a pointer at `hitId` (the innermost node under it). The current owner is kept only while the
 * pointer is over it, over one of its ancestors inside its handle zone (the handle squares sit on the parent), or in its zone over nothing;
 * a nested node with handles under the pointer always takes them from its container.
 */
export function handleOwner(vm: ViewModel, current: string | undefined, hitId: string | undefined, inZone: boolean): string | undefined {
  const byId = new Map(vm.nodes.map((n) => [n.id, n]));
  const hitNode = hitId !== undefined ? byId.get(hitId) : undefined;
  if (current !== undefined) {
    if (hitId === current) return current;
    let isAncestor = false;
    for (let a = byId.get(current)?.parent, i = 0; a !== undefined && i < 100; a = byId.get(a)?.parent, i++) if (a === hitId) isAncestor = true;
    if (inZone && (hitId === undefined || isAncestor || !(hitNode && hasHandles(vm, hitNode)))) return current;
  }
  return hitNode && hasHandles(vm, hitNode) ? hitNode.id : undefined;
}

/**
 * The single quick handle of a Sequence View lifeline (issue 680): a square on the dashed line at the pointer's height `y`, kept below the
 * part box and above the line's end. Undefined when the pointer is over the part box (it is not a point in time) .
 */
export function lifelineHandle(box: Box, headH: number, y: number | undefined, s: number): Box | undefined {
  if (y !== undefined && y < box.y + headH) return undefined;
  const lo = box.y + headH + s, hi = box.y + box.h - s / 2;
  const cy = Math.min(hi, Math.max(lo, y ?? box.y + headH + 3 * s));
  return { x: box.x + box.w / 2 - s / 2, y: cy - s / 2, w: s, h: s };
}

/** The heights of the message rows of a Sequence View, in time order (the first point of each message's route). */
export function messageRowYs(vm: ViewModel, routes: ReadonlyMap<string, readonly Pt[]>): number[] {
  return vm.edges.filter((e) => e.order !== undefined).sort((a, b) => a.order! - b.order! || (a.id < b.id ? -1 : 1)).flatMap((e) => { const y = routes.get(e.id)?.[0]?.y; return y === undefined ? [] : [y]; });
}

/** The place in time order (0-based) a message started at height `y` takes: after the rows above it (0: before the first message). */
export function landingIndex(rowYs: readonly number[], y: number): number {
  return rowYs.filter((r) => r < y).length;
}

/**
 * `after` of the add-message plan: the index of the message the new one follows, -1 to go before the first message,
 * or undefined when there are no messages yet.
 */
export function afterIndexOf(rowYs: readonly number[], y: number): number | undefined {
  return rowYs.length ? landingIndex(rowYs, y) - 1 : undefined;
}

/** `1st`, `2nd`, `3rd`, `4th`, ... for a 0-based place. */
export function ordinalOf(place: number): string {
  const n = place + 1, t = n % 100;
  const suffix = t >= 11 && t <= 13 ? "th" : ({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th";
  return `${n}${suffix} in order`;
}
