/**
 * The SysML notation as an SVG string (design D7). No DOM: the same code draws the live view
 * (colours come from CSS classes bound to VS Code theme variables) and the export (a fixed light
 * palette as attributes). Only presentation attributes are used, so no inline `style` is needed.
 */
import type { VmEdge, VmNode, ViewModel } from "../../diagram/view-model.js";
import {
  FONT_FAMILY, FONT_SIZE, SMALL_SIZE, TAB_PAD, absoluteBoxes, boundsOf, describeBox, diamondPoints, headPoints, tabWidth,
  type Box, type Measure, type Pt, type TextStyle,
} from "./geometry.js";
import { nodeName } from "../../diagram/spoken.js";
import { HANDLES, handleBoxes } from "./interaction.js";
import { laidOutLabel, labelHandleBoxes, LABEL_LINE, type LabelLayout } from "./labels.js";
import { COVER, labelOnOwnLine, type LabelPlace } from "./label-on-line.js";
import { clearLabelSpot, routedTogether } from "./layout-lines.js";
import { LABEL_MARGIN } from "./channel-router.js";
import { separateOverlaps } from "./line-overlap.js";
import { drawnCrossings, hopsEnabled, hopsOf, hoppedPath, type Crossing } from "./crossings.js";
import { endOnSnap, hasFixedSnaps, middleSnap, planSnapSides, putEnd } from "./snap.js";
import { clean, contains, edgeRoute, endsAlongSide, separateEndLegs, squareEnds, generalizationTree, separateHeads, lengthenStubs, moveOffDividers, overlapsWith, runsOnTop, crowdsLabels, placeLabel, placeLabelNear, rectsOverlap, labelOnRoute, LABEL_REACH, labelPad, boxRouteDist, routeFits, routeThroughBox, separateChannels, spreadEnds, uncrossLegs, fanColumns, routeIntentFailures, onBorders } from "./routing.js";
import { SETBACK, type IntentFailure } from "./routing-intents.js";
import { SEQ_CTX_HEAD, sequenceContext, sequenceFrames } from "./sequence-layout.js";
import { labelSize, loopSidesFor, planSelfLoops, type SelfLoop } from "./loops.js";
import { repairRoute, routeHandles } from "./route-edit.js";
import { legendEntries } from "./legend.js";
import { bandAttr } from "./zoom-detail.js";
import { groupHulls, hullTitle } from "./group-hulls.js";
import { laneBorders, laneFrames, planLanes } from "./swimlanes.js";
import { laneWords } from "../../diagram/lane-plan.js";

export type Role = "bg" | "node" | "line" | "text" | "subtext" | "warn" | "edge" | "sel" | "inherited";
export type Palette = Record<Role, string>;

/** Fixed light theme for exports (agent images, PNG): independent of the editor theme. */
export const LIGHT_PALETTE: Palette = {
  bg: "#ffffff", node: "#f6f8fa", line: "#1f2328", text: "#1f2328", subtext: "#57606a", warn: "#bf8700", edge: "#24292f", sel: "#0969da", inherited: "#e9edf1",
};

/** Fixed dark palette, only for the test export of the editor appearance. */
export const DARK_PALETTE: Palette = {
  bg: "#1e1e1e", node: "#252526", line: "#cccccc", text: "#cccccc", subtext: "#9d9d9d", warn: "#cca700", edge: "#cccccc", sel: "#3794ff", inherited: "#333336",
};

/** Background colour of an export in the given fixed theme. */
export const exportBackground = (theme: "light" | "editor-dark" | "editor-light"): string => (theme === "editor-dark" ? DARK_PALETTE : LIGHT_PALETTE).bg;

export interface SvgOptions {
  /** Absent: live mode (CSS classes). Present: export mode (colours as attributes, background and margin). */
  palette?: Palette;
  /** Draw a SysML icon on each node (the diagram's icon toggle, D111). */
  icons?: boolean;
  /** Drawn on the screen, not exported: the parts the zoom detail (#883) hides or enlarges carry `data-zd`. An export is the same without it. */
  screen?: boolean;
}

export interface SvgResult {
  /** Drawing in canvas coordinates. */
  content: string;
  bounds: Box;
  /** The polyline drawn for each edge (absolute coordinates) and the box of its label. */
  routes: Map<string, Pt[]>;
  labels: Map<string, Box>;
  /** The lines of text drawn in each label. */
  labelLines: Map<string, string[]>;
  /** Edges whose label has a stored layout. */
  laidOut: Set<string>;
  /**
   * The routes to pick and highlight an edge by: a specialisation of a generalization tree by its own branch only, without
   * the trunk it shares with the others (issue 258).
   */
  hitRoutes: Map<string, Pt[]>;
  /** The routing intents each automatically routed line fails (issue 682); none for a line that meets them all and for a line the user routed. */
  intentFailures: { edge: string; failed: IntentFailure[] }[];
  /** What each automatically routed line keeps off (the nodes and frames round it): the input of the pass that looks for fewer turns (issue 1037). */
  routeContext: ReadonlyMap<string, { obstacles: readonly Box[]; frames: readonly Box[] }>;
  /** For the hit test only, not drawn: the rectangle of the diagram frame, when there is one (#1029). */
  frameBox?: Box;
  /** For the hit test only: the outlines drawn, outer first, with the box of the title when one is drawn (#1029). */
  hulls: { id: string; box: Box; members: readonly string[]; title?: Box }[];
}

export interface BuildExtras {
  /** A drag preview is drawn: line hops are left out until the gesture ends (they are recomputed on the next render). */
  preview?: boolean;
  /** A gesture in progress: the route and label layout to draw instead of the stored ones (`null`: the default placement). */
  overrides?: ReadonlyMap<string, { points?: readonly Pt[]; label?: LabelLayout | null }>;
  /** Stored or ELK routes (absolute) tried before computing one. */
  routes?: ReadonlyMap<string, readonly Pt[]>;
  selected?: ReadonlySet<string>;
  /** Only the routes are asked for: labels, which take most of the time, are not placed. */
  routesOnly?: boolean;
}

export const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const f = (n: number): string => String(Math.round(n * 100) / 100);
/** On the screen, mark a text or line as detail ("d"), or a name or title ("n") for the zoom detail (#883). */
const zd = (o: SvgOptions, kind: "d" | "n", s: string): string => (o.screen ? s.replace(/^<(text|line) /, `<$1 data-zd="${kind}" `) : s);

/** The style the user set on the node being drawn (D112): its fill and line colours and its text colour. */
let nodeStyle: VmNode["style"] | undefined;

function paint(o: SvgOptions, fill: Role | "none", stroke: Role | "none"): string {
  const ns = nodeStyle;
  const fillC = ns && fill !== "none" ? (fill === "node" || fill === "inherited" ? ns.fill : fill === "text" ? ns.fontColor : undefined) : undefined;
  const lineC = ns && stroke === "line" ? ns.line : undefined;
  if (o.palette) return ` fill="${fill === "none" ? "none" : esc(fillC ?? o.palette[fill])}" stroke="${stroke === "none" ? "none" : esc(lineC ?? o.palette[stroke])}"`;
  // Data attributes, not `style=`: the webview CSP blocks inline style attributes; applyNodeStyles sets them through the CSSOM.
  const data = (fillC ? ` data-fill="${esc(fillC)}"` : "") + (lineC ? ` data-stroke="${esc(lineC)}"` : "");
  return ` class="${fill === "none" ? "f-none" : "f-" + fill} ${stroke === "none" ? "s-none" : "s-" + stroke}"${data}`;
}

/** Apply the user node colours (data-fill, data-stroke) to the drawn elements under `root` with the CSSOM (allowed by the CSP). High-contrast themes keep their outlines. */
export function applyNodeStyles(root: ParentNode, highContrast = false): void {
  for (const el of Array.from(root.querySelectorAll<SVGElement>("[data-fill], [data-stroke]"))) {
    const fill = el.getAttribute("data-fill"), stroke = el.getAttribute("data-stroke");
    if (fill) el.style.setProperty("fill", fill);
    if (stroke && !highContrast) el.style.setProperty("stroke", stroke);
  }
}

function text(o: SvgOptions, x: number, y: number, s: string, style: TextStyle, role: Role, anchor: "start" | "middle" | "end" = "start"): string {
  const size = style === "small" ? SMALL_SIZE : FONT_SIZE;
  const weight = style === "bold" || nodeStyle?.bold ? ' font-weight="bold"' : "";
  const slant = style === "italic" ? ' font-style="italic"' : "";
  return `<text x="${f(x)}" y="${f(y)}" font-size="${size}"${weight}${slant} text-anchor="${anchor}"${paint(o, role, "none")}>${esc(s)}</text>`;
}

/** The hover tooltip of a node: why an inherited element cannot be edited here, and the full description. */
export function nodeTooltip(n: VmNode): string | undefined {
  const parts: string[] = [];
  if (n.inherited) parts.push(`Inherited from ${n.inherited.from}: it cannot be renamed or changed here. Change it in the definition, which changes every usage.`);
  if (n.doc) parts.push(n.doc);
  return parts.length ? parts.join("\n\n") : undefined;
}

/** A node as the view options draw it (D111): faded, pinned, with its icon. */
function drawNode(n: VmNode, b: Box, o: SvgOptions, measure: Measure, selected: boolean): string {
  // The user's node style colours the node itself; the marks drawn over it (pin, icon, fade) keep the editor's colours.
  nodeStyle = n.style;
  let g: string;
  try { g = drawNodeBody(n, b, o, measure, selected); } finally { nodeStyle = undefined; }
  if (n.faded) g = g.replace(/^<g /, '<g data-faded="true" opacity="0.35" ');
  const extra: string[] = [];
  if (n.pinned && n.shape !== "port") extra.push(`<g data-pinned="true" pointer-events="none"><circle cx="${f(b.w - 8)}" cy="8" r="4"${paint(o, "text", "text")}/><line x1="${f(b.w - 8)}" y1="12" x2="${f(b.w - 8)}" y2="18"${paint(o, "none", "text")}/></g>`);
  if (o.icons && n.shape !== "port" && n.shape !== "unresolved") extra.push(`<g data-icon="${n.shape}" pointer-events="none" transform="translate(4 4)">${iconOf(n, o)}</g>`);
  return extra.length ? g.replace(/<\/g>$/, extra.join("") + "</g>") : g;
}

/** A small glyph per kind of node, 12 by 12. */
function iconOf(n: VmNode, o: SvgOptions): string {
  const def = (n.keyword ?? "").includes(" def");
  const p = (d: string) => `<path d="${d}"${paint(o, "none", "subtext")}/>`;
  switch (n.shape) {
    case "package": return p("M0 3h5l1 2h6v7H0z");
    case "requirement": return p("M1 1h10v10H1z M3 4h6 M3 7h6");
    case "action": return p("M2 1h8a2 2 0 0 1 2 2v6a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V3a2 2 0 0 1 2-2z");
    case "state": return p("M3 1h6a3 3 0 0 1 3 3v4a3 3 0 0 1-3 3H3a3 3 0 0 1-3-3V4a3 3 0 0 1 3-3z");
    case "usecase": return `<ellipse cx="6" cy="6" rx="6" ry="4"${paint(o, "none", "subtext")}/>`;
    default: return def ? p("M0 1h12v10H0z M0 4h12") : p("M0 2h12v8H0z");
  }
}

function drawNodeBody(n: VmNode, b: Box, o: SvgOptions, measure: Measure, selected: boolean): string {
  const c = describeBox(n, measure, b.w);
  const warn = n.shape === "unresolved";
  const inh = n.inherited !== undefined;
  const stroke: Role = warn ? "warn" : "line";
  const fill: Role = inh ? "inherited" : "node";
  const dash = warn || n.dashed ? ' stroke-dasharray="5 3"' : "";
  const sw = n.shape === "requirement" ? ' stroke-width="1.5"' : "";
  let g = `<g data-node="${esc(n.id)}" data-shape="${n.shape}" role="img" aria-label="${esc(nodeName(n) + (inh ? " (inherited from " + n.inherited!.from + ")" : ""))}"${inh ? ' data-inherited="true"' : ""}${selected ? ' data-selected="true" aria-current="true"' : ""} transform="translate(${f(b.x)} ${f(b.y)})">`;
  if (warn && n.tooltip) g += `<title>${esc(n.tooltip)}</title>`;
  if (n.shape === "port") {
    if (n.tooltip) g = g.replace(/^<g /, `<g data-pin="${esc(n.pin?.direction ?? "")}" `) + `<title>${esc(n.tooltip)}</title>`;
    g += `<rect width="${f(b.w)}" height="${f(b.h)}"${dash}${paint(o, fill, stroke)}/>`;
    if (n.pin) g += `<path d="M${f(b.w * 0.25)} ${f(b.h * 0.2)} L${f(b.w * 0.8)} ${f(b.h / 2)} L${f(b.w * 0.25)} ${f(b.h * 0.8)} Z"${paint(o, stroke, stroke)}/>`;
    return g + "</g>";
  }
  const tip = nodeTooltip(n);
  if (tip) g += `<title>${esc(tip)}</title>`;
  const shapeG = drawSpecial(n, b, c, o, fill, stroke, dash);
  if (shapeG !== undefined) return g + shapeG + "</g>";
  const rx = n.shape === "usage" || n.shape === "action" ? ' rx="10"' : n.shape === "state" ? ' rx="16"' : n.shape === "requirement" ? ' rx="3"' : "";
  if (n.shape === "package") {
    g += `<rect y="16" width="${f(b.w)}" height="${f(b.h - 16)}"${paint(o, fill, stroke)}/>`;
    g += `<rect width="${f(tabWidth(measure(n.label, "bold"), b.w))}" height="16"${paint(o, fill, stroke)}/>`;
  } else g += `<rect width="${f(b.w)}" height="${f(b.h)}"${rx}${dash}${sw}${paint(o, fill, stroke)}/>`;
  for (const y of c.dividers) g += zd(o, "d", `<line x1="0" y1="${f(y)}" x2="${f(b.w)}" y2="${f(y)}"${paint(o, "none", stroke)}/>`);
  for (const r of c.rows) {
    const role: Role = r.kind === "keyword" || r.kind === "ctitle" || r.kind === "icline" ? "subtext" : r.kind === "warn" ? "warn" : "text";
    const kind = r.kind === "keyword" || r.kind === "label" ? "n" : "d";
    if (r.tab) g += zd(o, kind, text(o, TAB_PAD, r.y, r.text, r.style, role));
    else if (r.kind === "cline" || r.kind === "icline" || r.kind === "ctitle" || r.kind === "doc") g += zd(o, kind, text(o, PAD_LEFT, r.y, r.text, r.style, role));
    else g += zd(o, kind, text(o, b.w / 2, r.y, r.text, r.style, role, "middle"));
  }
  return g + "</g>";
}
const PAD_LEFT = 10;

type Content = ReturnType<typeof describeBox>;

/** Pseudostates, control nodes, ovals and lifelines; undefined for the box-shaped notations. */
function drawSpecial(n: VmNode, b: Box, c: Content, o: SvgOptions, fill: Role, stroke: Role, dash: string): string | undefined {
  const cx = b.w / 2, cy = b.h / 2;
  switch (n.shape) {
    case "start": return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(Math.min(cx, cy))}"${paint(o, "edge", "edge")}/>`;
    case "done": {
      const r = Math.min(cx, cy);
      return `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r)}"${paint(o, "bg", "edge")}/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r - 5)}"${paint(o, "edge", "edge")}/>`;
    }
    case "fork": return `<rect width="${f(b.w)}" height="${f(b.h)}"${paint(o, "edge", "edge")}/>`;
    case "decision": return `<polygon points="${f(cx)},0 ${f(b.w)},${f(cy)} ${f(cx)},${f(b.h)} 0,${f(cy)}"${paint(o, fill, stroke)}/>`;
    case "usecase": {
      let g = `<ellipse cx="${f(cx)}" cy="${f(cy)}" rx="${f(cx)}" ry="${f(cy)}"${dash}${paint(o, fill, stroke)}/>`;
      for (const r of c.rows) g += zd(o, r.kind === "keyword" || r.kind === "label" ? "n" : "d", text(o, cx, r.y, r.text, r.style, r.kind === "keyword" ? "subtext" : "text", "middle"));
      return g;
    }
    case "lifeline": {
      const head = c.headerH;
      let g = `<rect width="${f(b.w)}" height="${f(head)}"${dash}${paint(o, fill, stroke)}/>`;
      g += `<line x1="${f(cx)}" y1="${f(head)}" x2="${f(cx)}" y2="${f(b.h)}" stroke-dasharray="6 4"${paint(o, "none", stroke)}/>`;
      for (const r of c.rows) g += zd(o, r.kind === "keyword" || r.kind === "label" ? "n" : "d", text(o, cx, r.y, r.text, r.style, r.kind === "keyword" ? "subtext" : "text", "middle"));
      return g;
    }
    default: return undefined;
  }
}

const PORT_LABEL_H = 12;
export interface PortLabelPlace { x: number; y: number; anchor: "start" | "end"; box: Box }
/**
 * Where a port's or pin's label goes (issue 873): beside the port inside its owner, else outside it, else inside just above or below the
 * port's height (off a line that runs straight in). A line through the label or any of `taken` (other nodes, the owner's text, labels)
 * counts against a spot; the least covered one is used, the first of equals.
 */
export function portLabelPlace(b: Box, owner: Box, width: number, routes: readonly (readonly Pt[])[] = [], taken: readonly Box[] = []): PortLabelPlace {
  const inLeft = b.x + b.w / 2 < owner.x + owner.w / 2;
  const at = (toRight: boolean, dy = 0): PortLabelPlace => {
    const x = toRight ? b.x + b.w + 4 : b.x - 4, y = b.y + b.h / 2 + 3 + dy;
    return { x, y, anchor: toRight ? "start" : "end", box: { x: toRight ? x : x - width, y: y - 10, w: width, h: PORT_LABEL_H } };
  };
  const hits = (c: PortLabelPlace) => routes.filter((r) => labelOnRoute(c.box, r)).length + taken.filter((t) => rectsOverlap(c.box, t)).length;
  let best: PortLabelPlace | undefined, least = Infinity;
  for (const c of [at(inLeft), at(!inLeft), at(inLeft, -8), at(inLeft, 10)]) {
    const n = hits(c);
    if (n < least) { least = n; best = c; }
    if (n === 0) break;
  }
  return best!;
}

/** The boxes of a node's left-aligned text rows (its description and compartments), which a pin's label must not overprint. */
function rowBoxes(n: VmNode, b: Box, measure: Measure): Box[] {
  if (n.shape === "usecase" || n.shape === "lifeline") return [];
  return describeBox(n, measure, b.w).rows.filter((r) => !r.tab).map((r) => {
    const w = measure(r.text, r.style), left = r.kind === "cline" || r.kind === "icline" || r.kind === "ctitle" || r.kind === "doc";
    return { x: left ? b.x + PAD_LEFT : b.x + b.w / 2 - w / 2, y: b.y + r.y - 10, w, h: 13 };
  });
}

/** Offsets a route by `n` fan steps: every segment moves sideways by the same amount; ends stay on their boxes and every segment stays orthogonal. */
export function fanRoute(pts: Pt[], n: number, src: Box, tgt: Box, step = 16): Pt[] {
  if (pts.length < 2) return pts;
  const d = (n % 2 === 1 ? 1 : -1) * Math.ceil(n / 2) * step;
  const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo + 4), hi - 4);
  // A horizontal segment moves in y, a vertical one in x; a bend between the two moves in both.
  const vert = (i: number) => Math.abs(pts[i + 1]!.x - pts[i]!.x) < Math.abs(pts[i + 1]!.y - pts[i]!.y);
  const out = pts.map((p, i) => {
    const before = i > 0 ? vert(i - 1) : undefined, after = i < pts.length - 1 ? vert(i) : undefined;
    const moveX = before === true || after === true, moveY = before === false || after === false;
    return { x: p.x + (moveX ? d : 0), y: p.y + (moveY ? d : 0) };
  });
  // An end stays on its box's border range; the bend next to it follows so the segment stays straight.
  for (const [i, box, j] of [[0, src, 1], [pts.length - 1, tgt, pts.length - 2]] as const) {
    const q = out[i]!, nb = out[j]!;
    if (vert(Math.min(i, j))) { q.x = clamp(q.x, box.x, box.x + box.w); if (pts.length > 2) nb.x = q.x; } else { q.y = clamp(q.y, box.y, box.y + box.h); if (pts.length > 2) nb.y = q.y; }
  }
  return out;
}

/** The selection outline of a Sequence View's context box; also added alone when only the selection changed. */
export function contextHighlightSvg(b: Box, o: SvgOptions): string {
  return `<rect data-highlight="true" x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" stroke-width="3" pointer-events="none"${paint(o, "none", "sel")}/>`;
}

/** The highlight of a selected line, drawn under it. */
export function highlightSvg(pts: readonly Pt[], o: SvgOptions): string {
  return `<polyline data-highlight="true" points="${pts.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}" stroke-width="8" stroke-opacity="0.35" stroke-linecap="round" stroke-linejoin="round"${paint(o, "none", "sel")}/>`;
}

/** The least gap between the parallel risers of compositions from one whole (issue 275). */
const RISER_GAP = 16;
/**
 * A flow is solid and a succession flow dashed, both with a filled head, as the graphical notation draws them (SysML 2.1 beta 2, 8.2.3.16,
 * page 222, and the figures on pages 81, 82 and 99).
 */
const DASHED = new Set(["typing", "satisfy", "verify", "derivation", "succession-flow", "include", "dependency", "allocation"]);
/** The dash pattern of the lines that are not plain dashed or solid: subsetting is dotted, redefinition dash-dot, binding a short dash (D113). */
const PATTERNS: Readonly<Record<string, string>> = { subsetting: "2 4", redefinition: "10 3 2 3", binding: "3 3" };

/**
 * The symbol at the owner's end `tip` of a line that comes from `from`, as in the images of the standard
 * (`owned-membership.svg` and `portion-relationship.svg` in fixtures/sysml-v2-release/bnf/images): a circled plus whose
 * arms reach the circle, or a filled disc with a notch that opens toward the line, 54 degrees to each side, down to the centre.
 */
function ownerSymbol(style: "variant" | "portion", tip: Pt, from: Pt, o: SvgOptions, role: Role): string {
  const len = Math.hypot(from.x - tip.x, from.y - tip.y) || 1;
  const d = { x: (from.x - tip.x) / len, y: (from.y - tip.y) / len };
  const r = 7;
  const c = { x: tip.x + d.x * r, y: tip.y + d.y * r };
  /** The point of the circle at `a` radians from the direction of the line. */
  const at = (a: number) => `${f(c.x + r * (d.x * Math.cos(a) - d.y * Math.sin(a)))},${f(c.y + r * (d.y * Math.cos(a) + d.x * Math.sin(a)))}`;
  if (style === "variant") {
    const arm = (a: number) => `<polyline points="${at(a)} ${at(a + Math.PI)}"${paint(o, "none", role)}/>`;
    return `<circle cx="${f(c.x)}" cy="${f(c.y)}" r="${r}"${paint(o, "bg", role)}/>${arm(0)}${arm(Math.PI / 2)}`;
  }
  const notch = 0.3 * Math.PI;
  return `<path d="M ${at(notch)} A ${r} ${r} 0 1 1 ${at(-notch)} L ${f(c.x)},${f(c.y)} Z"${paint(o, "edge", role)}/>`;
}

function drawEdge(e: VmEdge, pts: Pt[], o: SvgOptions, label: Box | undefined, lines: string[], selected = false, merged = false, headless = false, hl: Pt[] = pts, hops: readonly Crossing[] = [], drawAs: VmEdge["style"] = e.style): string {
  const first = pts[0]!;
  const second = pts[1] ?? first;
  const last = pts[pts.length - 1]!;
  const before = pts[pts.length - 2] ?? first;
  const dashed = DASHED.has(drawAs) || drawAs in PATTERNS || !e.resolved || e.reply === true;
  const roleLine: Role = e.resolved ? "edge" : "warn";
  let g = `<g data-edge="${esc(e.id)}" data-style="${e.style}"${e.order !== undefined ? ` data-order="${e.order}"` : ""}${e.unordered ? ' data-unordered="true"' : ""}${e.reply ? ' data-reply="true"' : ""}${selected ? ' data-selected="true"' : ""}${merged ? ' data-merged="true"' : ""}>${selected ? highlightSvg(hl, o) : ""}${hops.length ? `<path data-hops="${hops.length}" d="${hoppedPath(pts, hops)}"` : `<polyline points="${pts.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}"`}${dashed ? ` stroke-dasharray="${PATTERNS[drawAs] ?? "6 4"}"` : ""}${paint(o, "none", roleLine)}/>`;
  // Drawn on the line it is merged with: only its selection highlight is its own.
  if (merged) return g.slice(0, Math.max(g.lastIndexOf("<polyline points="), g.lastIndexOf("<path data-hops="))) + "</g>";
  const poly = (ps: Pt[], fill: Role | "none") => `<polygon points="${ps.map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}"${paint(o, fill, roleLine)}/>`;
  switch (drawAs) {
    case "composition": g += poly(diamondPoints(first, second, 16, 5), "edge"); break;
    // A generalization tree draws its one head itself.
    case "specialization": if (!headless) g += poly(headPoints(last, before, 14, 7), "bg"); break;
    case "message": case "flow": case "succession-flow": g += poly(headPoints(last, before, 10, 4), "edge"); break;
    // D227: a circled plus at the variation. D228: a disc with a notch at the occurrence, the notch toward the line.
    case "variant": case "portion": g += ownerSymbol(drawAs, last, before, o, roleLine); break;
    // An interface usage ends in small filled squares, a binding connector in filled dots.
    case "interface": { const sq = (p: Pt) => `<rect x="${f(p.x - 3)}" y="${f(p.y - 3)}" width="6" height="6"${paint(o, "edge", roleLine)}/>`; g += sq(first) + sq(last); break; }
    case "binding": { const dot = (p: Pt) => `<circle cx="${f(p.x)}" cy="${f(p.y)}" r="3"${paint(o, "edge", roleLine)}/>`; g += dot(first) + dot(last); break; }
    case "typing": case "dependency": case "satisfy": case "verify": case "derivation": case "succession": case "transition": case "include": case "allocation": case "subsetting": case "redefinition": {
      const [t, a, b] = headPoints(last, before, 10, 5);
      g += `<polyline points="${f(a.x)},${f(a.y)} ${f(t.x)},${f(t.y)} ${f(b.x)},${f(b.y)}"${paint(o, "none", roleLine)}/>`;
      break;
    }
    default: break;
  }
  // A wide invisible line makes a thin edge easy to hit and select.
  return g + "</g>";
}

/** The text of a line's label, drawn after every node and edge so it is on top of them. */
/** How near an upright stretch of its own line a label counts as standing beside it. */
const BESIDE = 16;

/**
 * The anchor of a label's text: a label beside an upright stretch of its own line is anchored at the side facing the line,
 * so a viewer font wider than the measure grows away from the line instead of across it (issue 317).
 */
function labelAnchorSide(label: Box, pts: readonly Pt[]): "start" | "middle" | "end" {
  for (let i = 1; i < pts.length; i++) {
    const p = pts[i - 1]!, q = pts[i]!;
    if (Math.abs(p.x - q.x) > 0.5 || Math.max(p.y, q.y) < label.y || Math.min(p.y, q.y) > label.y + label.h) continue;
    if (p.x <= label.x && label.x - p.x <= BESIDE) return "start";
    if (p.x >= label.x + label.w && p.x - label.x - label.w <= BESIDE) return "end";
  }
  return "middle";
}

/** The boxes of the rows of a label's text, where `drawEdgeLabel` writes them, with 2 px beside the letters. */
function labelRows(e: VmEdge, label: Box, lines: readonly string[], pts: readonly Pt[], measure: Measure): Box[] {
  const anchor = labelAnchorSide(label, pts);
  return lines.map((l, i) => {
    const w = measure((i === 0 && e.unordered ? "\u2248 " : "") + l, "small");
    const x = anchor === "start" ? label.x + 2 : anchor === "end" ? label.x + label.w - 2 - w : label.x + label.w / 2 - w / 2;
    return { x: x - 2, y: label.y + 1 + i * LABEL_LINE, w: w + 4, h: LABEL_LINE };
  });
}

/** Where a line has the symbols of its ends (arrow heads, diamonds): the length of the symbol and half its height, with 1 px round it. */
function endZones(e: VmEdge, pts: readonly Pt[]): Box[] {
  const zone = (tip: Pt, from: Pt, size: number, half: number): Box => {
    const len = Math.hypot(from.x - tip.x, from.y - tip.y) || 1, k = Math.min(size, len) / len;
    const x = tip.x + (from.x - tip.x) * k, y = tip.y + (from.y - tip.y) * k, flat = Math.abs(from.y - tip.y) < Math.abs(from.x - tip.x);
    const mx = flat ? 0 : half, my = flat ? half : 0;
    return { x: Math.min(x, tip.x) - mx, y: Math.min(y, tip.y) - my, w: Math.abs(x - tip.x) + 2 * mx, h: Math.abs(y - tip.y) + 2 * my };
  };
  const wide = e.style === "specialization" || e.style === "variant" || e.style === "portion";
  // The filled squares and dots at both ends of an interface or a binding are 6 px wide, round the end itself.
  if (e.style === "interface" || e.style === "binding") return [zone(pts[0]!, pts[1]!, 4, 4), zone(pts.at(-1)!, pts.at(-2)!, 4, 4)];
  const last = zone(pts.at(-1)!, pts.at(-2)!, wide ? 15 : 11, wide ? 8 : 6);
  return e.style === "composition" ? [zone(pts[0]!, pts[1]!, 17, 6), last] : [last];
}

function drawEdgeLabel(e: VmEdge, o: SvgOptions, label: Box | undefined, lines: string[], pts: readonly Pt[], tip?: string): string {
  if (!e.label || !label) return "";
  let g = `<g data-edge-label="${esc(e.id)}">${tip ? `<title>${esc(tip)}</title>` : ""}`;
  const anchor = labelAnchorSide(label, pts), x = anchor === "start" ? label.x + 2 : anchor === "end" ? label.x + label.w - 2 : label.x + label.w / 2;
  lines.forEach((l, i) => { g += text(o, x, label.y + 10 + i * LABEL_LINE, (i === 0 && e.unordered ? "\u2248 " : "") + l, "small", e.resolved ? "subtext" : "warn", anchor); });
  return g + "</g>";
}

function depth(vm: ViewModel): Map<string, number> {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const d = new Map<string, number>();
  const of = (id: string, g = 0): number => {
    const known = d.get(id);
    if (known !== undefined) return known;
    const n = byId.get(id);
    const up = n ? (n.attachedTo ?? n.parent) : undefined;
    const v = up !== undefined && byId.has(up) && g < 100 ? of(up, g + 1) + 1 : 0;
    d.set(id, v);
    return v;
  };
  for (const n of vm.nodes) of(n.id);
  return d;
}

/** Draw the whole diagram from boxes relative to their parents. */
const LEGEND_ROW = 22;
const LEGEND_SYMBOL = 30;

/** The legend box with its top-left at (x, y): a symbol and a name for each node kind and line kind drawn. */
function drawLegend(vm: ViewModel, x: number, y: number, o: SvgOptions, measure: Measure): { svg: string; box: Box } | undefined {
  const { nodes, edges } = legendEntries(vm);
  // An item flow drawn on a succession's line is a succession flow; its line carries no keyword, the legend names it.
  if (!edges.some((e) => e.style === "succession-flow") && mergeCandidates(vm).size > 0) edges.push({ label: "Succession flow", style: "succession-flow" });
  const rows = nodes.length + edges.length;
  if (!rows) return undefined;
  const textW = Math.max(measure("Legend", "bold"), ...nodes.map((n) => measure(n.label, "normal")), ...edges.map((e) => measure(e.label, "normal")));
  const w = Math.ceil(LEGEND_SYMBOL + textW + 36);
  const h = 30 + rows * LEGEND_ROW;
  let g = `<g data-legend="true" transform="translate(${f(x)} ${f(y)})"><rect width="${w}" height="${h}" rx="4"${paint(o, "bg", "line")}/>`;
  g += text(o, 10, 19, "Legend", "bold", "text");
  let row = 0;
  const at = () => 30 + row++ * LEGEND_ROW;
  for (const n of nodes) {
    const ry = at();
    const rx = n.shape === "usage" || n.shape === "action" ? ' rx="5"' : "";
    g += `<g data-legend-node="${esc(n.label)}"><rect x="10" y="${ry - 8}" width="${LEGEND_SYMBOL - 6}" height="14"${rx}${paint(o, "node", "line")}/>${text(o, LEGEND_SYMBOL + 18, ry + 4, n.label, "normal", "text")}</g>`;
  }
  for (const e of edges) {
    const ry = at();
    const fake: VmEdge = { id: "legend", source: "", target: "", style: e.style, derived: false, resolved: true };
    g += `<g data-legend-edge="${esc(e.label)}">${drawEdge(fake, [{ x: 10, y: ry - 1 }, { x: LEGEND_SYMBOL + 4, y: ry - 1 }], o, undefined, [])}${text(o, LEGEND_SYMBOL + 18, ry + 4, e.label, "normal", "text")}</g>`;
  }
  return { svg: g + "</g>", box: { x, y, w, h } };
}

/** Whether a border of container `b` runs through the inside of label `l`, or the label overlaps it without lying inside it (issue 305). */
function straddles(l: Box, b: Box): boolean {
  if (Math.min(l.x + l.w, b.x + b.w) - Math.max(l.x, b.x) > 0.5 && Math.min(l.y + l.h, b.y + b.h) - Math.max(l.y, b.y) > 0.5 && !contains(b, l, 0)) return true;
  const inX = (x: number) => x > l.x + 1 && x < l.x + l.w - 1, inY = (y: number) => y > l.y + 1 && y < l.y + l.h - 1;
  const spanY = l.y + l.h > b.y && l.y < b.y + b.h, spanX = l.x + l.w > b.x && l.x < b.x + b.w;
  return (spanY && (inX(b.x) || inX(b.x + b.w))) || (spanX && (inY(b.y) || inY(b.y + b.h)));
}

const samePts = (a: readonly Pt[], b: readonly Pt[]) => a.length === b.length && a.every((p, i) => Math.abs(p.x - b[i]!.x) < 0.5 && Math.abs(p.y - b[i]!.y) < 0.5);

/** What a succession flow's line says when pointed at (the line carries no keyword; the legend names the style). */
export const SUCCESSION_FLOW_TIP = "succession flow: an item flows when the source action ends and before the target starts";

/**
 * Item flows and succession flows that may be drawn on the line of a succession between the same two steps, flow id ->
 * succession id (issues 248, 1009). Not a flow the user routed: its stored route must be absent or the succession's own.
 */
export function mergeCandidates(vm: ViewModel, overrides?: BuildExtras["overrides"]): Map<string, string> {
  const out = new Map<string, string>();
  const taken = new Set<string>();
  for (const e of vm.edges) {
    if ((e.style !== "flow" && e.style !== "succession-flow") || e.fixed || e.source === e.target || overrides?.get(e.id)?.points || (e.byHand && e.points?.length)) continue;
    const s = vm.edges.find((x) => x.style === "succession" && x.source === e.source && x.target === e.target && !taken.has(x.id));
    if (!s) continue;
    const sp = overrides?.get(s.id)?.points ?? s.points;
    if (e.points && !(sp && samePts(e.points, sp))) continue;
    out.set(e.id, s.id);
    taken.add(s.id);
  }
  return out;
}

/** How far a computed route may leave the union of its end containers (issue 292). */
const ROUTE_BOUND = 40;
const unionBox = (a: Box, b: Box): Box => { const x = Math.min(a.x, b.x), y = Math.min(a.y, b.y); return { x, y, w: Math.max(a.x + a.w, b.x + b.w) - x, h: Math.max(a.y + a.h, b.y + b.h) - y }; };
/** Whether two boxes meet; one without width (the bounds of a straight line) can. */
const meets = (a: Box, b: Box): boolean => a.x <= b.x + b.w && b.x <= a.x + a.w && a.y <= b.y + b.h && b.y <= a.y + a.h;
const grownBox = (b: Box, m: number): Box => ({ x: b.x - m, y: b.y - m, w: b.w + 2 * m, h: b.h + 2 * m });

export function buildSvg(vm: ViewModel, rel: ReadonlyMap<string, Box>, measure: Measure, o0: SvgOptions = {}, extras: BuildExtras = {}): SvgResult {
  const o: SvgOptions = vm.icons ? { ...o0, icons: true } : o0;
  const abs = absoluteBoxes(vm, rel);
  const d = depth(vm);
  const order = [...vm.nodes].filter((n) => abs.has(n.id)).sort((a, b) => (d.get(a.id)! - d.get(b.id)!));
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const selected = extras.selected ?? new Set<string>();
  let out = "";
  // The owner of a Sequence View's lifelines, drawn behind them as the box they sit in (issue 788).
  const seqCtx = vm.kind === "sequence" ? sequenceContext(vm, abs, measure) : undefined;
  if (seqCtx) {
    const ctxSel = selected.has(seqCtx.id);
    out += `<g data-context="${esc(seqCtx.id)}"${ctxSel ? ' data-selected="true"' : ""}${o.screen ? bandAttr({ x: seqCtx.x, y: seqCtx.y, w: seqCtx.w, h: SEQ_CTX_HEAD }, seqCtx.label, seqCtx.keyword) : ""} role="img" aria-label="${esc(`${seqCtx.keyword} ${seqCtx.label}`)}"><rect x="${f(seqCtx.x)}" y="${f(seqCtx.y)}" width="${f(seqCtx.w)}" height="${f(seqCtx.h)}"${paint(o, "none", "edge")}/>`
      + `<line x1="${f(seqCtx.x)}" y1="${f(seqCtx.y + SEQ_CTX_HEAD)}" x2="${f(seqCtx.x + seqCtx.w)}" y2="${f(seqCtx.y + SEQ_CTX_HEAD)}"${paint(o, "none", "edge")}/>`
      + zd(o, "n", text(o, seqCtx.x + seqCtx.w / 2, seqCtx.y + 12, seqCtx.keyword, "small", "subtext", "middle")) + zd(o, "n", text(o, seqCtx.x + seqCtx.w / 2, seqCtx.y + 25, seqCtx.label, "bold", "text", "middle"))
      + (ctxSel ? contextHighlightSvg(seqCtx, o) : "")
      + "</g>";
  }
  // Swimlanes (D222, D223): a dashed lane per performer under the nodes, its header above the dashed line.
  const lanePlan = vm.swimlanes ? planLanes(vm) : undefined;
  const lanes = lanePlan ? laneFrames(vm, abs, measure, lanePlan) : [];
  let laneSvg = "";
  lanes.forEach((l, i) => {
    const { box: b, head: h } = l, down = lanePlan!.down;
    // The border two lanes share is drawn once: two dashed lines on top of each other look solid.
    const border = i === 0 ? `<rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" stroke-dasharray="6 4"${paint(o, "none", "edge")}/>`
      : `<path d="${down ? `M${f(b.x)} ${f(b.y)}H${f(b.x + b.w)}V${f(b.y + b.h)}H${f(b.x)}` : `M${f(b.x)} ${f(b.y)}V${f(b.y + b.h)}H${f(b.x + b.w)}V${f(b.y)}`}" stroke-dasharray="6 4"${paint(o, "none", "edge")}/>`;
    const cx = h.x + h.w / 2, line = down ? `<line x1="${f(h.x)}" y1="${f(h.y + h.h)}" x2="${f(h.x + h.w)}" y2="${f(h.y + h.h)}" stroke-dasharray="6 4"${paint(o, "none", "edge")}/>` : `<line x1="${f(h.x + h.w)}" y1="${f(h.y)}" x2="${f(h.x + h.w)}" y2="${f(h.y + h.h)}" stroke-dasharray="6 4"${paint(o, "none", "edge")}/>`;
    const cy = h.y + h.h / 2, kw = l.lane.keyword;
    laneSvg += `<g data-lane="${esc(l.lane.id)}"${o.screen ? bandAttr(h, l.lane.title, kw) : ""} pointer-events="none" role="img" aria-label="${esc(`lane ${laneWords(l.lane)}`)}">${border}${line}`
      + (kw ? zd(o, "n", text(o, cx, cy - 2 - (down ? 4 : 0), kw, "small", "subtext", "middle")) : "") + zd(o, "n", text(o, cx, cy + (kw ? 14 : 5) - (down ? 4 : 0), l.lane.title, "bold", "text", "middle")) + "</g>";
  });
  // Layout groups (add-layout-groups D217): an outline always when the file asks, else faint while a member is selected.
  const hulls = groupHulls(vm, abs, selected);
  // They stand under the nodes, but their titles are placed when the lines and labels are known (below).
  const hullsAt = out.length;
  // Lanes stand under the nodes, but over the frame of a root drawn as a container.
  if (lanePlan?.frame === undefined) out += laneSvg;
  // Where the nodes of each depth begin: an outline stands above the fill of every box its members lie in, and under the members.
  const levelAt: number[] = [];
  for (const n of order) {
    if (n.shape === "port") continue;
    while (levelAt.length <= d.get(n.id)!) levelAt.push(out.length);
    out += drawNode(n, abs.get(n.id)!, o, measure, selected.has(n.id));
    if (n.id === lanePlan?.frame) out += laneSvg;
  }
  const parentIds = new Set(vm.nodes.map((n) => n.parent).filter((x): x is string => x !== undefined));
  const headerBand = (n: VmNode): Box => { const b = abs.get(n.id)!; return { x: b.x, y: b.y, w: b.w, h: Math.min(b.h, describeBox(n, measure, b.w).bodyTop) }; };
  const routes = new Map<string, Pt[]>();
  const labels = new Map<string, Box>();
  const labelLines = new Map<string, string[]>();
  const laidOut = new Set<string>();
  const snapSides = planSnapSides(vm.nodes, vm.edges, abs, (id) => extras.overrides?.get(id)?.points ?? vm.edges.find((x) => x.id === id)?.points);
  const edgeById = new Map(vm.edges.map((x) => [x.id, x] as const));
  const endOf = (id: string, key?: string) => {
    const n = byId.get(id);
    const side = key !== undefined && n ? snapSides.get(key) : undefined;
    const ref = key !== undefined ? (key.endsWith(":s") ? edgeById.get(key.slice(0, -2))?.snap?.src : edgeById.get(key.slice(0, -2))?.snap?.tgt) : undefined;
    const box = abs.get(id)!;
    const owner = n?.attachedTo !== undefined ? abs.get(n.attachedTo) : undefined;
    const headerH = n && !owner && n.compartments?.length ? describeBox(n, measure, box.w).headerH : undefined;
    return { box, ...(owner ? { owner } : {}), ...(headerH !== undefined ? { headerH } : {}), ...(side && n ? { side, snapShape: n.shape } : {}), ...(ref ? { snapped: true } : {}) };
  };
  // Route every edge first, in document order: a later edge keeps off the lines of the earlier ones.
  const drawn: { e: VmEdge; pts: Pt[]; ends: Box[] }[] = [];
  /** The lines routed by the router or by auto layout (not the user's), with what they were routed among. */
  const autoRouted = new Map<string, { obstacles: Box[]; frames: Box[] }>();
  /** The same for the search for fewer turns after a layout, with the lines that the layout routed together. */
  const routeContext = new Map<string, { obstacles: Box[]; frames: Box[] }>();
  const twinBase = new Map<string, { src: string; pts: Pt[]; id: string; stored: boolean }>();
  /** First lines of a pair with a twin whose stored route has bends: the twin, fanned 16 px off, must not make the ends spread pull that route straight (a route the user bent stays as it is). A stored straight route is left to the spreading, so it draws as it did before it was stored. */
  const keptBases = new Set<string>();
  const fanUsed = new Map<string, Set<number>>();
  // Self-transitions are planned first (loops and labels together, once per node): other lines keep off them.
  const loopEdges = new Map<string, VmEdge[]>();
  const loopPlan = new Map<string, SelfLoop>();
  const loopBoxes: { node: string; box: Box }[] = [];
  for (const e of vm.edges) if (e.source === e.target && !e.fixed && abs.has(e.source)) loopEdges.set(e.source, [...(loopEdges.get(e.source) ?? []), e]);
  for (const [id, es] of loopEdges) {
    planSelfLoops(abs.get(id)!, es.map((x) => x.label), measure, loopSidesFor(vm.kind)).forEach((p, i) => {
      loopPlan.set(es[i]!.id, p);
      loopBoxes.push({ node: id, box: boundsOf(p.pts.map((q) => ({ x: q.x, y: q.y, w: 0, h: 0 })), 0) });
      if (p.label) loopBoxes.push({ node: id, box: p.label });
    });
  }
  // An item flow between the same two steps as a succession is drawn on the succession's line, as one arrow labelled
  // with the item (issue 248). Candidates are routed last: one whose succession was not drawn gets a line of its own.
  const candidates = mergeCandidates(vm, extras.overrides);
  const mergedInto = new Map<string, string>();
  /** The outermost container of a node (the node itself at the top level). */
  const outermostId = (id: string) => { let cur = id; for (let i = 0; i < 100; i++) { const n = byId.get(cur); const up = n ? (n.attachedTo ?? n.parent) : undefined; if (up === undefined || !abs.has(up)) break; cur = up; } return cur; };
  const outermost = (id: string) => abs.get(outermostId(id))!;
  // Lines the layout routed together (D214, D220) are drawn as they are, and so are the saved lines of a diagram with groups: the
  // passes below, made for lines routed one by one, would move them into each other's way.
  const settled = new Set<string>();
  // A route the user drew (`byHand`, #1073) is drawn as it is stored while it fits, like one that a gesture is moving: first, so that the
  // others go round it, and out of the passes that spread ends and move legs. One that no longer fits is an automatic line.
  const byHand = new Set(vm.edges.filter((e) => e.byHand === true && !e.fixed && e.source !== e.target && (e.points?.length ?? 0) >= 2).map((e) => e.id));
  const ownRoute = (id: string): boolean => !!extras.overrides?.get(id)?.points || byHand.has(id);
  const inOrder = [...vm.edges.filter((e) => !candidates.has(e.id)), ...vm.edges.filter((e) => candidates.has(e.id))];
  const routeOrder = byHand.size ? [...inOrder.filter((e) => byHand.has(e.id)), ...inOrder.filter((e) => !byHand.has(e.id))] : inOrder;
  for (const e of routeOrder) {
    const s = abs.get(e.source);
    const t = abs.get(e.target);
    const into = candidates.get(e.id);
    if (into !== undefined && drawn.some((d) => d.e.id === into)) { mergedInto.set(e.id, into); continue; }
    if (e.fixed) {
      // A message: the route comes from time order (sequence layout) and is neither stored nor routed around nodes.
      const fixedPts = extras.routes?.get(e.id);
      if (!s || !t || !fixedPts) continue;
      routes.set(e.id, fixedPts.map((p) => ({ x: p.x, y: p.y })));
      drawn.push({ e, pts: fixedPts.map((p) => ({ x: p.x, y: p.y })), ends: [s, t] });
      continue;
    }
    if (!s || !t) continue;
    if (e.source === e.target) {
      // A transition from a state to itself: its own loop, planned above with the node's other loops.
      const pts = loopPlan.get(e.id)!.pts;
      routes.set(e.id, pts);
      drawn.push({ e, pts, ends: [s, t] });
      continue;
    }
    const related = (id: string) => {
      // The end itself, what it sits in and what sits in it: a route may cross those.
      const set = new Set<string>();
      for (let cur: string | undefined = id, i = 0; cur !== undefined && i < 100; i++) { set.add(cur); const n = byId.get(cur); cur = n ? (n.attachedTo ?? n.parent) : undefined; }
      // What sits in the end itself (not in its ancestors: their other children are unrelated boxes a route must keep off).
      const inside = new Set<string>([id]);
      for (let grew = true; grew; ) { grew = false; for (const n of vm.nodes) { const up = n.attachedTo ?? n.parent; if (up !== undefined && inside.has(up) && !inside.has(n.id)) { inside.add(n.id); grew = true; } } }
      for (const x of inside) set.add(x);
      return set;
    };
    const skip = new Set([...related(e.source), ...related(e.target)]);
    // The header and doc band of every container, the ends' ancestors included: a route enters a container through its sides or bottom (#222).
    // Not for a user's own route (overrides), and not for a container whose port is an end of this edge.
    const solid = [...vm.nodes.filter((n) => n.shape !== "port" && !skip.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!), ...loopBoxes.filter((b) => b.node !== e.source && b.node !== e.target).map((b) => b.box)];
    if (byHand.has(e.id) && !extras.overrides?.get(e.id)?.points) {
      const own = routeFits(e.points as Pt[], s, t) ? e.points as Pt[] : repairRoute(e.points!, s, t);
      if (!own || solid.some((o) => routeThroughBox(own, o))) byHand.delete(e.id);
    }
    const userRoute = ownRoute(e.id);
    const portOwners = new Set([e.source, e.target].map((id) => byId.get(id)?.attachedTo).filter((x): x is string => x !== undefined));
    const bands = userRoute ? [] : vm.nodes.filter((n) => parentIds.has(n.id) && n.id !== e.source && n.id !== e.target && !portOwners.has(n.id) && n.shape !== "port" && abs.has(n.id)).map((n) => headerBand(n));
    const obstacles = [...bands, ...solid];
    // The containers of the ends (not the ends themselves nor a port's owner): a computed route crosses their borders but keeps clear of them (#275).
    const ancestors = new Set<string>();
    for (const end of [e.source, e.target]) for (let cur = byId.get(end)?.parent, i = 0; cur !== undefined && i < 100; cur = byId.get(cur)?.parent, i++) ancestors.add(cur);
    const frames = userRoute ? [] : [...ancestors].filter((id) => id !== e.source && id !== e.target && !portOwners.has(id) && abs.has(id)).map((id) => abs.get(id)!);
    const whole = userRoute ? undefined : e.points?.length ? (vm.groups?.length || lanePlan ? e.points : undefined) : routedTogether(extras.routes?.get(e.id)) ? extras.routes!.get(e.id)! : undefined;
    if (whole && routeFits(whole as Pt[], s, t) && !obstacles.some((o) => routeThroughBox(whole as Pt[], o))) {
      const pts = whole.map((p) => ({ x: p.x, y: p.y }));
      settled.add(e.id);
      routeContext.set(e.id, { obstacles, frames });
      routes.set(e.id, pts);
      drawn.push({ e, pts, ends: [s, t] });
      continue;
    }
    // A stored route that no longer fits (an end moved or was resized) keeps its interior bends where it can.
    // ELK lays out one edge per pair of nodes; a line with one back the other way is routed here with it, so the two
    // run side by side instead of one going round the other (issue 292).
    const backAndForth = vm.edges.some((x) => x.source === e.target && x.target === e.source && !x.fixed);
    const stored = extras.overrides?.get(e.id)?.points ?? (backAndForth ? undefined : extras.routes?.get(e.id)) ?? e.points;
    const kept = stored && !routeFits(stored as Pt[], s, t) ? repairRoute(stored, s, t) : undefined;
    // A computed route keeps within its end containers (the outermost ones) and a margin, when any route there exists (issue 292).
    const bound = userRoute || outermostId(e.source) === e.source || outermostId(e.target) === e.target ? undefined : grownBox(unionBox(outermost(e.source), outermost(e.target)), ROUTE_BOUND);
    let pts = edgeRoute(endOf(e.source, `${e.id}:s`), endOf(e.target, `${e.id}:t`), kept ?? stored, obstacles, drawn.map((d) => d.pts), frames, bound);
    if (!userRoute && !e.points?.length) { autoRouted.set(e.id, { obstacles, frames }); routeContext.set(e.id, { obstacles, frames }); }
    // Edges between the same two ends are fanned: the n-th is offset 16 px sideways from the first one's route (D74, #215).
    const pair = [e.source, e.target].sort().join("\u0000");
    const twin = drawn.filter((d) => !d.e.fixed && d.e.source !== d.e.target && ((d.e.source === e.source && d.e.target === e.target) || (d.e.source === e.target && d.e.target === e.source))).length;
    if (twin === 0) twinBase.set(pair, { src: e.source, pts, id: e.id, stored: (e.points?.length ?? 0) > 2 });
    else if (twinBase.get(pair)?.stored) keptBases.add(twinBase.get(pair)!.id);
    if (twin > 0 && !userRoute && twinBase.has(pair) && (!e.points || runsOnTop(pts, drawn.filter((d) => !d.e.fixed && d.e.source !== d.e.target && [d.e.source, d.e.target].sort().join("\u0000") === pair).map((d) => d.pts)))) {
      const base = twinBase.get(pair)!;
      const same = base.src === e.source;
      // The wanted offset first; when it runs into a node, the nearest offset this pair has not used yet.
      const used = fanUsed.get(pair) ?? new Set<number>();
      fanUsed.set(pair, used);
      const baseRoute = same ? base.pts : [...base.pts].reverse();
      // Nor does the offset put it on a border (issue 1085).
      const bordered = [...(contains(s, t) || contains(t, s) ? [] : [s, t]), ...solid], before = onBorders(pts, bordered);
      for (const k of [twin, ...Array.from({ length: twin + 2 }, (_, i) => i + 1).sort((x, y) => Math.abs(x - twin) - Math.abs(y - twin))]) {
        if (used.has(k)) continue;
        const fanned = fanRoute(baseRoute, k, s, t);
        if (routeFits(fanned, s, t) && !obstacles.some((o) => routeThroughBox(fanned, o)) && onBorders(fanned, bordered) <= before) { pts = fanned; used.add(k); break; }
      }
    }
    routes.set(e.id, pts);
    drawn.push({ e, pts, ends: [s, t] });
  }
  // Ends that meet at one point of a node's side are spread along that side (#215).
  const pairKey = (x: VmEdge) => [x.source, x.target].sort().join("\u0000");
  // A changed route must not run through a node it does not end at, nor leave its ends (the same obstacles as edgeRoute).
  const allObstacles = [...vm.nodes.filter((n) => n.shape !== "port" && abs.has(n.id)).map((n) => abs.get(n.id)!), ...vm.nodes.filter((n) => parentIds.has(n.id) && n.shape !== "port" && abs.has(n.id)).map((n) => headerBand(n)), ...loopBoxes.map((l) => l.box)];
  const leaves = vm.nodes.filter((n) => n.shape !== "port" && !parentIds.has(n.id) && abs.has(n.id)).map((n) => abs.get(n.id)!);
  const okFor = (d: { ends: Box[]; pts: Pt[] }) => {
    const [s, t] = d.ends as [Box, Box];
    const mine = allObstacles.filter((o) => !(contains(o, s) || contains(o, t) || contains(s, o) || contains(t, o)));
    // A change does not put a line on a border (issue 1085): it lies on no more of them than before the pass. Counted now, as a pass may change `d.pts` before it asks.
    const nested = contains(s, t) || contains(t, s);
    const bordered = [...(nested ? [] : [s, t]), ...leaves.filter((b) => !contains(s, b) && !contains(t, b) && !contains(b, s) && !contains(b, t))];
    const before = onBorders(d.pts, bordered);
    return (pts: Pt[]) => routeFits(pts, s, t) && !endsAlongSide(pts, s, t) && !mine.some((o) => routeThroughBox(pts, o)) && onBorders(pts, bordered) <= before;
  };
  // A line pulled straight must not come to lie along the border of a node it passes: it was led round that node (#1073).
  const clearFor = (d: { ends: Box[] }) => { const near = leaves.filter((b) => !d.ends.some((x) => contains(x, b) || contains(b, x))).map((b) => grownBox(b, 7)); return (pts: Pt[]) => !near.some((b) => routeThroughBox(pts, b)); };
  const movable = drawn.filter((d) => !settled.has(d.e.id) && !d.e.fixed && d.e.source !== d.e.target && !ownRoute(d.e.id));
  const drawnByHand = drawn.filter((d) => byHand.has(d.e.id)).map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]! }));
  spreadEnds(movable.map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]!, locked: !!byId.get(d.e.source)?.attachedTo || !!byId.get(d.e.target)?.attachedTo || keptBases.has(d.e.id), ok: okFor(d), clear: clearFor(d) })), undefined, drawnByHand);
  // Lines fanning out of one node toward a column (or into it) are ordered by where they go so they do not cross (#764).
  fanColumns(movable.map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]!, locked: !!byId.get(d.e.source)?.attachedTo || !!byId.get(d.e.target)?.attachedTo || keptBases.has(d.e.id), ok: okFor(d) })));
  // Different pairs that still run on one channel are pulled apart (#227).
  separateChannels(movable.map((d) => ({ pts: d.pts, pair: pairKey(d.e), ok: okFor(d) })));
  // Two lines whose middle legs cross in one gap trade those legs (issue 299).
  uncrossLegs(movable.map((d) => ({ pts: d.pts, ok: okFor(d) })));
  // A bend right next to an end leaves no room for its diamond or head, and a line hugging the node it ends at (issue 248).
  const stub = (style: string, start: boolean) => (style === "composition" && start ? 24 : (style === "specialization" || style === "variant" || style === "portion") && !start ? 22 : SETBACK);
  lengthenStubs(movable.map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]!, minStart: stub(d.e.style, true), minEnd: stub(d.e.style, false), ok: okFor(d) })));
  // An end on a compartment divider seems to attach to the compartment: it moves off it, into the header where it can (issue 253).
  const dividerEnd = (id: string) => {
    const n = byId.get(id);
    if (!n || n.attachedTo !== undefined || n.shape === "port" || hasFixedSnaps(n.shape)) return undefined;
    const c = describeBox(n, measure, abs.get(id)?.w);
    return c.dividers.length ? { box: abs.get(id)!, dividers: c.dividers, headerH: c.headerH } : undefined;
  };
  moveOffDividers(movable.map((d) => ({ pts: d.pts, src: dividerEnd(d.e.source), tgt: dividerEnd(d.e.target), ok: okFor(d) })));
  // A composition from a whole that lists the part starts level with the part's row, not at the whole's header (issue 270).
  // A reference row of a definition (an association line) does the same (#473, D149): every line of the owner starts at its row.
  for (const d of movable) {
    if ((d.e.style !== "composition" && d.e.style !== "association") || (!d.e.label && !d.e.ownerRow) || d.pts.length < 2) continue;
    const whole = byId.get(d.e.source);
    if (!whole || whole.attachedTo !== undefined || whole.shape === "port") continue;
    // A line whose end the user placed on a snap point keeps it.
    if (d.e.snap?.src !== undefined) continue;
    const rows = describeBox(whole, measure, abs.get(whole.id)!.w).rows;
    const row = (d.e.ownerRow !== undefined ? rows.find((r) => r.ref === d.e.ownerRow) : undefined) ?? rows.find((r) => r.kind === "cline" && (r.text === d.e.label || r.text.startsWith(`${d.e.label} :`)));
    const wb = abs.get(whole.id)!, p = d.pts[0]!, q = d.pts[1]!;
    if (!row) continue;
    const y = Math.round(wb.y + row.y - 4);
    const onSide = Math.abs(p.x - wb.x) < 1 || Math.abs(p.x - wb.x - wb.w) < 1;
    if (onSide && Math.abs(p.y - q.y) < 1) {
      if (Math.abs(y - p.y) < 1) continue;
      const dir = Math.sign(q.x - p.x);
      let next: Pt[];
      if (d.pts.length > 2) next = [{ x: p.x, y }, { x: q.x, y }, ...d.pts.slice(2)];
      else {
        // A straight line: a jog half way, at least the diamond's length out.
        const mx = Math.round(p.x + dir * Math.max(32, Math.abs(q.x - p.x) / 2));
        next = [{ x: p.x, y }, { x: mx, y }, { x: mx, y: q.y }, { ...q }];
      }
      if (okFor(d)(next)) d.pts.splice(0, d.pts.length, ...next);
      continue;
    }
    // A line that leaves the top or bottom, or is routed off the row: it starts at the row's left or right edge, whichever faces the other end (#681).
    const other = abs.get(d.e.target);
    if (!other) continue;
    const dir = other.x + other.w / 2 >= wb.x + wb.w / 2 ? 1 : -1;
    const sx = dir > 0 ? wb.x + wb.w : wb.x, mx = sx + dir * 32;
    const rest = d.pts.slice(1);
    // Cleaned: the old route may run back over the new leg, which would leave a spur into empty space (issue 873).
    const next = clean([{ x: sx, y }, { x: mx, y }, ...(Math.abs(rest[0]!.y - y) >= 1 ? [{ x: mx, y: rest[0]!.y }] : []), ...rest]);
    // A straight line ended on the other box's top or bottom: the new last leg must not run along that edge, it enters it square.
    const last = next[next.length - 1]!, prev = next[next.length - 2]!;
    const onEdge = Math.abs(last.y - other.y) < 1 || Math.abs(last.y - other.y - other.h) < 1;
    if (rest.length === 1 && next.length > 2 && onEdge && Math.abs(prev.y - last.y) < 1) {
      if (prev.x > other.x + 1 && prev.x < other.x + other.w - 1) next.pop();
      else {
        const ay = last.y + (Math.abs(last.y - other.y) < 1 ? -16 : 16);
        next.splice(next.length - 2, 2, { x: prev.x, y: ay }, { x: last.x, y: ay }, last);
      }
    }
    if (okFor(d)(next)) d.pts.splice(0, d.pts.length, ...next);
  }
  // The risers of the compositions leaving one side of a whole stand at least RISER_GAP apart, the farther ones moved out (issue 275).
  const risers = new Map<string, { d: (typeof movable)[number]; dir: number }[]>();
  for (const d of movable) {
    if (d.e.style !== "composition" || d.pts.length < 4) continue;
    const [p, q, r] = d.pts as [Pt, Pt, Pt];
    if (Math.abs(p.y - q.y) >= 1 || Math.abs(q.x - r.x) >= 1) continue;
    const dir = Math.sign(q.x - p.x), key = `${d.e.source}\u0000${dir}`;
    risers.set(key, [...(risers.get(key) ?? []), { d, dir }]);
  }
  for (const list of risers.values()) {
    list.sort((a, b) => a.dir * (a.d.pts[1]!.x - b.d.pts[1]!.x));
    for (let i = 1; i < list.length; i++) {
      const { d, dir } = list[i]!, prev = list[i - 1]!.d.pts[1]!.x, x = d.pts[1]!.x;
      if (dir * (x - prev) >= RISER_GAP) continue;
      const next = d.pts.map((p, k) => (k === 1 || k === 2 ? { ...p, x: prev + dir * RISER_GAP } : { ...p }));
      if (okFor(d)(next)) d.pts.splice(0, d.pts.length, ...next);
    }
  }
  // Rows that face each other at one height start their lines on top of each other: one bends before the other begins (issue 873).
  separateEndLegs(movable.map((d) => ({ pts: d.pts, locked: d.e.style === "specialization" || !!d.e.points?.length, ok: okFor(d) })));
  // Specialisations into one parent share a trunk and one head (issue 258); a user's own route keeps out of the tree.
  const treeTails = new Set<string>();
  const treeHeads: { parent: string; end: Pt; join: Pt }[] = [];
  const branches = new Map<string, Pt[]>();
  const byParent = new Map<string, typeof movable>();
  for (const d of movable) if (d.e.style === "specialization" && !byId.get(d.e.target)?.attachedTo) byParent.set(d.e.target, [...(byParent.get(d.e.target) ?? []), d]);
  for (const [pid, ds] of byParent) {
    const div = dividerEnd(pid);
    const keepOff = div ? div.dividers.map((y) => div.box.y + y) : [];
    const items = () => ds.map((d) => ({ pts: d.pts, src: d.ends[0]!, ok: okFor(d) }));
    // Children to the left or right of the parent (a left-to-right layout): one head and one lane per line, no shared bus (#566);
    // when that does not fit, the tree, which may also use the parent's left and right sides.
    const t = ds.length < 2 || separateHeads(items(), abs.get(pid)!, keepOff) ? undefined : generalizationTree(items(), abs.get(pid)!, keepOff, 22, true);
    if (!t) continue;
    // Every line of the tree is drawn without a head; the shared head is its own element, not part of any line.
    treeHeads.push({ parent: pid, ...t });
    for (const d of ds) { treeTails.add(d.e.id); branches.set(d.e.id, d.pts.length > 2 ? d.pts.slice(0, -1) : [d.pts[0]!, t.join]); }
  }
  for (const [id, into] of mergedInto) {
    const e = vm.edges.find((x) => x.id === id)!, base = drawn.find((d) => d.e.id === into)!;
    drawn.push({ e, pts: base.pts.map((p) => ({ ...p })), ends: base.ends });
  }
  // A line end at a diamond, ellipse or circle meets one of its snap points exactly (D145): the passes above may have moved it.
  for (const d of drawn) {
    if (d.e.fixed || settled.has(d.e.id) || d.e.source === d.e.target || mergedInto.has(d.e.id) || ownRoute(d.e.id)) continue;
    for (const atStart of [true, false]) {
      const id = atStart ? d.e.source : d.e.target, side = snapSides.get(`${d.e.id}:${atStart ? "s" : "t"}`), n = byId.get(id), box = abs.get(id);
      if (!side || !n || !box || endOnSnap(d.pts, atStart, n.shape, box)) continue;
      const next = putEnd(d.pts, atStart, middleSnap(n.shape, box, side).at, side);
      if (okFor(d)(next)) d.pts.splice(0, d.pts.length, ...next);
    }
  }
  squareEnds(movable.filter((d) => !treeTails.has(d.e.id)).map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]!, ok: okFor(d) })));
  // Stretches of different lines on one track are moved apart (issue 1016). A stored route that is drawn as it is stored stays: the file does not say
  // which routes a user drew, and a layout stores the lines as drawn here. One that a pass above moved onto another line goes back to its stored
  // place, or off that line. A message, a route being dragged and a tree of specialisations stay too.
  {
    const live = drawn.filter((d) => !mergedInto.has(d.e.id) && d.e.source !== d.e.target);
    const bodies = vm.nodes.filter((n) => n.shape !== "port" && n.attachedTo === undefined && abs.has(n.id));
    const storedOf = (d: (typeof drawn)[number]) => (d.e.points?.length && routeFits(d.e.points as Pt[], d.ends[0]!, d.ends[1]!) ? (d.e.points as Pt[]) : undefined);
    const auto = (d: (typeof drawn)[number]) => { const s = storedOf(d); return !d.e.fixed && !(s && samePts(s, d.pts)) && !ownRoute(d.e.id) && !treeTails.has(d.e.id); };
    const pinned = (id: string, snap: unknown) => { const n = byId.get(id); return !!n && (n.attachedTo !== undefined || n.shape === "port" || hasFixedSnaps(n.shape) || snap !== undefined); };
    separateOverlaps(live.map((d) => ({ pts: d.pts, src: d.ends[0]!, tgt: d.ends[1]!, movable: auto(d), lockStart: pinned(d.e.source, d.e.snap?.src), lockEnd: pinned(d.e.target, d.e.snap?.tgt), stored: storedOf(d), borders: bodies.filter((n) => n.id !== d.e.source && n.id !== d.e.target).map((n) => abs.get(n.id)!), ok: okFor(d) })), (i, j) => {
      // Lines that are one thing on purpose: the branches of a tree of specialisations into one parent.
      const p = live[i]!.e, q = live[j]!.e;
      return p.style === "specialization" && q.style === "specialization" && p.target === q.target;
    });
  }
  for (const d of drawn) routes.set(d.e.id, d.pts);
  // Then the labels, which keep off every node, every other edge and every other label.
  const laneEdges = laneBorders(lanes);
  const allNodes = [...laneEdges, ...order.map((n) => abs.get(n.id)!), ...vm.nodes.filter((n) => parentIds.has(n.id) && n.shape !== "port" && abs.has(n.id)).map((n) => headerBand(n))];
  const parents = new Set(vm.nodes.map((n) => n.parent).filter((x): x is string => x !== undefined));
  const frame = boundsOf(order.map((n) => abs.get(n.id)!), 0);
  const containers = order.filter((n) => parents.has(n.id)).map((n) => abs.get(n.id)!);
  // Labels with a stored layout first, so the others keep off them.
  const layoutOf = (e: VmEdge): LabelLayout | undefined => {
    const ov = extras.overrides?.get(e.id);
    const l = ov && "label" in ov ? ov.label ?? undefined : e.labelLayout;
    return e.fixed ? undefined : l;
  };
  for (const d of drawn) {
    const l = layoutOf(d.e);
    if (!d.e.label || !l) continue;
    const r = laidOutLabel(d.pts, d.e.label, l, measure);
    labels.set(d.e.id, r.box);
    labelLines.set(d.e.id, r.lines);
    laidOut.add(d.e.id);
  }
  let headZones: Box[] | undefined;
  const routeBounds = new Map<readonly Pt[], Box>(), labelSizes = new Map<string, ReturnType<typeof labelSize>>();
  const lifeX = vm.nodes.filter((n) => n.shape === "lifeline" && abs.has(n.id)).map((n) => abs.get(n.id)!.x + abs.get(n.id)!.w / 2);
  const placedHere: (typeof drawn)[number][] = [], costs = new Map<string, number>();
  for (const d of drawn) {
    if (extras.routesOnly || !d.e.label || laidOut.has(d.e.id)) continue;
    if (d.e.fixed) {
      // Above the arrow, between its ends; a self-message's label sits to the right of its loop.
      const p = d.pts, lw = measure((d.e.unordered ? "\u2248 " : "") + d.e.label, "small") + 4;
      const self = d.e.source === d.e.target;
      // A label centred over a span that passes other lifelines would be crossed by them: it then sits next to the sender (#238).
      const clear = (x: number) => !lifeX.some((lx) => lx > x - 1 && lx < x + lw + 1);
      const x0 = p[0]!.x, x1 = p[p.length - 1]!.x;
      const mid = (x0 + x1) / 2 - lw / 2, near = x1 >= x0 ? x0 + 6 : x0 - 6 - lw;
      labels.set(d.e.id, self ? { x: p[1]!.x + 4, y: p[1]!.y + 3, w: lw, h: 13 } : { x: clear(mid) || !clear(near) ? mid : near, y: p[0]!.y - 15, w: lw, h: 13 });
      labelLines.set(d.e.id, [d.e.label]);
      continue;
    }
    const own = d.e.source === d.e.target ? loopEdges.get(d.e.source) : undefined;
    if (own) {
      // A self-transition's label sits beside its own loop, stacked with the node's other loops' labels.
      const plan = loopPlan.get(d.e.id)!, at = plan.label;
      const own0 = at ? boxRouteDist(at, d.pts) : 0;
      if (at && drawn.some((x) => x.e.source !== x.e.target && boxRouteDist(at, x.pts) < own0)) {
        // Another line runs by between the two: the label stands on its loop (#1014).
        const on = labelOnOwnLine(d.pts, [{ w: at.w, h: at.h, lines: plan.lines }], { others: drawn.filter((x) => x !== d).map((x) => x.pts), labels: [...labels.values(), ...[...loopPlan].flatMap(([id, l]) => (id !== d.e.id && l.label ? [l.label] : []))], heads: [], ok: (b) => !allNodes.some((n) => !containers.includes(n) && rectsOverlap(b, n)) });
        if (on && on.cost < COVER.misread) { labels.set(d.e.id, on.box); labelLines.set(d.e.id, on.lines); continue; }
      }
      if (plan.label) {
        labels.set(d.e.id, plan.label);
        labelLines.set(d.e.id, plan.lines);
        continue;
      }
    }
    const r = placeOnLine(d, [...labels.values()]);
    labels.set(d.e.id, r.box);
    labelLines.set(d.e.id, r.lines);
    costs.set(d.e.id, r.cost);
    placedHere.push(d);
  }
  // A label that found only a bad place may have come after one that had others: it is placed first, then the labels near its line again;
  // kept when that is better for all of them together (#1014).
  // Not without limit: a drawing full of lines has no room to win.
  let budget = 60, changes = 0;
  const tried = new Map<string, number>();
  const worstFirst = (ds: typeof placedHere) => [...ds].sort((a, b) => costs.get(b.e.id)! - costs.get(a.e.id)!);
  for (const d of [...worstFirst(placedHere), ...worstFirst(placedHere)]) {
    if (costs.get(d.e.id)! < COVER.line || budget <= 0 || tried.get(d.e.id) === changes) continue;
    const reach = grownBox(boundsOf(d.pts.map((q) => ({ x: q.x, y: q.y, w: 0, h: 0 })), 0), labels.get(d.e.id)!.w);
    const again = [d, ...worstFirst(placedHere.filter((x) => x !== d && rectsOverlap(labels.get(x.e.id)!, reach))).slice(0, 12)], ids = new Set(again.map((x) => x.e.id));
    const placed = [...labels].filter(([id]) => !ids.has(id)).map(([, b]) => b), next = new Map<string, LabelPlace>();
    let left = again.reduce((n, x) => n + costs.get(x.e.id)!, 0);
    for (const x of again) { budget--; const r = placeOnLine(x, placed); left -= r.cost; if (left <= 0) break; next.set(x.e.id, r); placed.push(r.box); }
    if (left > 0) changes++;
    tried.set(d.e.id, changes);
    if (left > 0) for (const [id, r] of next) { labels.set(id, r.box); labelLines.set(id, r.lines); costs.set(id, r.cost); }
  }
  // A label stacked edge to edge against a later line's label reads as one block with it (issue 302): placed again, now
  // knowing the later one, it is kept where it no longer crowds any label.
  for (const d of placedHere) {
    const mine = labels.get(d.e.id)!, rest = [...labels].filter(([id]) => id !== d.e.id).map(([, b]) => b);
    if (!crowdsLabels(mine, rest)) continue;
    const r = placeOnLine(d, rest);
    if (!crowdsLabels(r.box, rest) && r.cost <= costs.get(d.e.id)!) { labels.set(d.e.id, r.box); labelLines.set(d.e.id, r.lines); }
  }
  /** The bounds of a drawn line, worked out once: a line whose bounds are far away is not nearer. */
  function boundsOfRoute(r: readonly Pt[]): Box {
    let b = routeBounds.get(r);
    if (!b) routeBounds.set(r, b = boundsOf(r.map((q) => ({ x: q.x, y: q.y, w: 0, h: 0 })), 0));
    return b;
  }
  /** The size of a label's text, wrapped; each once. */
  function sizeOfLabel(s: string, wrapW?: number): ReturnType<typeof labelSize> {
    const key = `${wrapW}\u0000${s}`;
    let z = labelSizes.get(key);
    if (!z) labelSizes.set(key, z = labelSize(s, measure, wrapW));
    return z;
  }
  // The label of a graph line beside its line, keeping off `placed` (the labels already laid out).
  function placeOnLine(d: (typeof drawn)[number], placed: Box[]): LabelPlace {
    // Not the line it is merged with: that is its own line.
    const twinOf = mergedInto.get(d.e.id);
    const others = drawn.filter((x) => x !== d && x.e.id !== twinOf && mergedInto.get(x.e.id) !== d.e.id).map((x) => x.pts);
    // A line between nested nodes is labelled inside its end containers (issue 292).
    const nestedEnds = outermostId(d.e.source) !== d.e.source && outermostId(d.e.target) !== d.e.target;
    const within = nestedEnds ? unionBox(outermost(d.e.source), outermost(d.e.target)) : undefined;
    const ctx = { nodes: allNodes, containers, frame, routes: others, labels: placed, bounds: boundsOfRoute, towardEnd: d.e.style === "composition", ...(byId.get(d.e.source)?.shape === "decision" && d.e.style !== "composition" ? { towardStart: true } : {}), ...(within ? { within } : {}) };
    if (settled.has(d.e.id) && !twinOf) {
      const sz = sizeOfLabel(d.e.label ?? ""), at = clearLabelSpot(d.pts, sz.w, sz.h, { nodes: allNodes, containers, labels: placed, others, frame });
      if (at) return { box: at, lines: sz.lines, cost: 0 };
    }
    // The line of an item flow drawn on a succession (a succession flow) is told apart by its style and its tooltip, not by a keyword
    // on the line. Placed with room on each side for rounding and fallback fonts (issue 305); the room is taken off at the end.
    const tagged = (raw: ReturnType<typeof labelSize>): ReturnType<typeof labelSize> & { pad: number } => {
      const pad = labelPad(raw.w);
      return { ...raw, w: raw.w + 2 * pad, pad };
    };
    let size = tagged(sizeOfLabel(d.e.label ?? ""));
    let box = placeLabelNear(d.pts, size.w, size.h, d.ends, { ...ctx, pad: size.pad });
    // A label that finds no room next to its line on one row, across a container's border or on a node, is wrapped narrower
    // (at the colon of `name : Type`) before it is put further away (issues 248, 258, 1011).
    const full = size.w - 2 * size.pad;
    // `across`: the dashed side borders of the lanes do not count (a label may stand across one).
    const onNode = (b: Box | undefined, pad: number, across = false): boolean => b !== undefined && allNodes.some((n) => !containers.includes(n) && !(across && n.w === 0 && n.h > 0) && rectsOverlap({ x: b.x + pad, y: b.y, w: b.w - 2 * pad, h: b.h }, n));
    for (const frac of [0.6, 0.4, 0]) {
      if (box && !onNode(box, size.pad) && !containers.some((c) => straddles(box!, c)) && (!within || contains(within, box))) break;
      const narrow = tagged(sizeOfLabel(d.e.label ?? "", frac === 0 ? 1 : full * frac));
      if (narrow.lines.length < 2) continue;
      const b = placeLabelNear(d.pts, narrow.w, narrow.h, d.ends, { ...ctx, pad: narrow.pad });
      if (b && (!box || onNode(box, size.pad) || (!containers.some((c) => straddles(b, c)) && (!within || contains(within, b) || !contains(within, box))))) { box = b; size = narrow; }
    }
    // A label that fits in no free spot on one side of a lane's border stands in the gap between two lanes, across the dashed border
    // (the gap is wide enough for it: `gapNeeds` in swimlanes.ts), never on a node.
    if (laneEdges.length && (!box || onNode(box, size.pad, true))) {
      const across = { ...ctx, nodes: allNodes.filter((n) => !(n.w === 0 && n.h > 0)) };
      // Standing across another line is better than standing on a node: lines of other edges are let go last.
      for (const room of [across, { ...across, routes: [] }]) {
        for (const sz of [size, ...[0.6, 0.4, 0].map((frac) => tagged(sizeOfLabel(d.e.label ?? "", frac === 0 ? 1 : full * frac)))]) {
          const b = placeLabelNear(d.pts, sz.w, sz.h, d.ends, { ...room, pad: sz.pad });
          if (b && !onNode(b, sz.pad, true)) { box = b; size = sz; break; }
        }
        if (box && !onNode(box, size.pad, true)) break;
      }
    }
    // No spot near the line, or one across a container's border: a spot further from the line, still nearer to it than to any other line (issue 305).
    if (box && containers.some((c) => straddles(box!, c))) {
      for (const sz of [size, ...[0.6, 0.4].map((frac) => tagged(sizeOfLabel(d.e.label ?? "", full * frac)))]) {
        const b = placeLabelNear(d.pts, sz.w, sz.h, d.ends, { ...ctx, pad: sz.pad, reach: 3 * LABEL_REACH });
        if (b && !containers.some((c) => straddles(b, c)) && !allNodes.some((n) => !containers.includes(n) && rectsOverlap(b, n))) { box = b; size = sz; break; }
      }
    }
    // Still none: any spot off the nodes that is nearer to its own line than to any other, however far.
    if (containers.length && (!box || containers.some((c) => straddles(box!, c)))) {
      const b = placeLabel(d.pts, size.w, size.h, d.ends, { ...ctx, pad: size.pad, reach: 4 * LABEL_REACH }), own = boxRouteDist(b, d.pts);
      if (!containers.some((c) => straddles(b, c)) && !allNodes.some((n) => !containers.includes(n) && rectsOverlap(b, n)) && others.every((r) => boxRouteDist(b, r) > own)) box = b;
    }
    // The last rule (#1014): a label stands beside its own line, clearly nearer to it than to any other; else on it (`label-on-line.ts`).
    const text = (b: Box, pad: number): Box => ({ x: b.x + pad, y: b.y, w: b.w - 2 * pad, h: b.h });
    const inRoom = (t: Box): boolean => contains(frame, t) && (!within || contains(within, t));
    const offNodes = (t: Box): boolean => !allNodes.some((n) => !containers.includes(n) && rectsOverlap(t, n)) && !containers.some((c) => straddles(t, c) || (rectsOverlap(t, c) && !d.ends.some((e) => contains(c, e))));
    const nearest = (t: Box, margin: number): boolean => { const own = boxRouteDist(t, d.pts); return own > 0 && inRoom(t) && offNodes(t) && others.every((r) => !meets(boundsOfRoute(r), grownBox(t, own + margin)) || boxRouteDist(t, r) >= own + margin); };
    if (box && nearest(text(box, size.pad), LABEL_MARGIN)) return { box: text(box, size.pad), lines: size.lines, cost: 0 };
    const heads = (headZones ??= drawn.filter((x) => !mergedInto.has(x.e.id) && x.pts.length > 1).flatMap((x) => endZones(x.e, x.pts)));
    const sizes = [sizeOfLabel(d.e.label ?? ""), ...[0.6, 0.4, 0].map((frac) => sizeOfLabel(d.e.label ?? "", frac === 0 ? 1 : full * frac))].filter((z, i, all) => i === 0 || (z.lines.length > 1 && z.w !== all[i - 1]!.w));
    const along = grownBox(boundsOfRoute(d.pts), Math.max(...sizes.map((z) => Math.max(z.w, z.h))) + 2 * LABEL_REACH);
    const leaves = allNodes.filter((n) => meets(n, along) && !containers.includes(n)), holders = containers.filter((c) => meets(c, along)), away = holders.filter((c) => !d.ends.some((e) => contains(c, e)));
    const offNear = (t: Box): boolean => !leaves.some((n) => rectsOverlap(t, n)) && !holders.some((c) => straddles(t, c)) && !away.some((c) => rectsOverlap(t, c));
    const room = { others, labels: placed, heads, bounds: boundsOfRoute };
    // With the room on each side for fallback fonts, as beside the line (issue 305).
    const padded = (t: Box): Box => { const p = labelPad(t.w); return { ...t, x: t.x - p, w: t.w + 2 * p }; };
    const on = labelOnOwnLine(d.pts, sizes, { ...room, ok: (t) => { const p = padded(t); return inRoom(p) && offNear(p); } });
    if (on?.cost === 0) return on;
    // Beside its line and nearer to it than to any other, though not by the margin: better than on it over other lines.
    if (box && nearest(text(box, size.pad), 1)) return { box: text(box, size.pad), lines: size.lines, cost: 0.4 };
    // No room inside the drawing: a line along its border.
    const last = on ?? labelOnOwnLine(d.pts, sizes, { ...room, ok: offNear });
    if (last) return last;
    const at = box ?? placeLabel(d.pts, size.w, size.h, d.ends, { ...ctx, pad: size.pad });
    return { box: { ...at, x: at.x + size.pad, w: at.w - 2 * size.pad }, lines: size.lines, cost: 2 * COVER.label };
  }
  /**
   * The ground of each label's text, in the colour of what lies behind it (the canvas, or the boxes that hold it), so that no line or
   * border runs through its letters. Over the lines and under ports, heads of trees and text. None where it would cover a node or
   * an arrow head. It takes no pointer events.
   */
  function labelGrounds(): string {
    // Of a lifeline only its head is a box; a label over its dashed line has a ground.
    const solid = order.filter((n) => !parents.has(n.id)).map((n) => { const b = abs.get(n.id)!; return n.shape === "lifeline" ? { ...b, h: describeBox(n, measure, b.w).headerH } : b; }), holders = order.filter((n) => parents.has(n.id));
    const heads = drawn.filter((d) => !mergedInto.has(d.e.id) && d.pts.length > 1).flatMap((d) => endZones(d.e, d.pts));
    let g = "";
    for (const d of drawn) {
      const box = labels.get(d.e.id), lines = labelLines.get(d.e.id);
      if (!d.e.label || !box || !lines) continue;
      const rows = labelRows(d.e, box, lines, d.pts, measure);
      if (rows.some((r) => solid.some((b) => rectsOverlap(r, b)) || heads.some((h) => rectsOverlap(r, h)))) continue;
      const rects = rows.map((r) => {
        const at = { x: r.x + r.w / 2, y: r.y + r.h / 2 };
        const behind = holders.filter((n) => { const b = abs.get(n.id)!; return at.x > b.x && at.x < b.x + b.w && at.y > b.y && at.y < b.y + b.h; });
        // Only the innermost opaque box shows; what is seen through a faded or inherited box is drawn under it.
        const clear = (n: VmNode | undefined): boolean => n === undefined || n.faded === true || n.inherited !== undefined;
        let from = Math.max(behind.length - 1, 0);
        while (from > 0 && clear(behind[from])) from--;
        const layer = (attrs: string): string => `<rect x="${f(r.x)}" y="${f(r.y)}" width="${f(r.w)}" height="${f(r.h)}"${attrs}/>`;
        let out = clear(behind[from]) ? layer(paint(o, "bg", "none")) : "";
        for (const n of behind.slice(from)) {
          nodeStyle = n.style;
          try { out += layer(paint(o, n.inherited !== undefined ? "inherited" : "node", "none") + (n.faded ? ' opacity="0.35"' : "")); } finally { nodeStyle = undefined; }
        }
        return out;
      });
      g += `<g data-label-ground="${esc(d.e.id)}" pointer-events="none">${rects.join("")}</g>`;
    }
    return g;
  }
  // Alternatives of a sequence view: a frame under the messages, an `alt` tab, guards, and dashed `else` dividers (D75).
  for (const fr of sequenceFrames(vm, routes)) {
    out += `<g data-fragment="${fr.kind}"><rect x="${f(fr.x)}" y="${f(fr.y)}" width="${f(fr.w)}" height="${f(fr.h)}"${paint(o, "none", "edge")}/>`;
    out += `<rect x="${f(fr.x)}" y="${f(fr.y)}" width="34" height="16"${paint(o, "bg", "edge")}/>` + text(o, fr.x + 6, fr.y + 12, fr.kind, "small", "text");
    fr.branches.forEach((b, i) => {
      if (i > 0) out += `<line data-fragment-divider="true" x1="${f(fr.x)}" y1="${f(b.y)}" x2="${f(fr.x + fr.w)}" y2="${f(b.y)}" stroke-dasharray="6 4"${paint(o, "none", "edge")}/>`;
      out += text(o, fr.x + (i === 0 ? 42 : 6), b.y + (i === 0 ? 12 : 14), b.guard, "small", "text");
    });
    out += "</g>";
  }
  // Where two lines cross at an angle, the one drawn later hops over the other (D147); only drawn, never stored.
  const hops = hopsEnabled() && !extras.preview ? hopsOf(drawnCrossings(routes, drawn.map((d) => d.e.id)), routes, [...labels.values()]) : new Map<string, Crossing[]>();
  // The one line that a succession and an item flow share is a succession flow's, and looks like one.
  const carriers = new Set(mergedInto.values());
  for (const d of drawn) out += drawEdge(d.e, d.pts, o, labels.get(d.e.id), labelLines.get(d.e.id) ?? [], selected.has(d.e.id), mergedInto.has(d.e.id), treeTails.has(d.e.id), branches.get(d.e.id), hops.get(d.e.id), carriers.has(d.e.id) ? "succession-flow" : d.e.style);
  out += labelGrounds();
  for (const h of treeHeads) out += `<polygon data-tree-head="${esc(h.parent)}" pointer-events="none" points="${headPoints(h.end, h.join, 14, 7).map((p) => `${f(p.x)},${f(p.y)}`).join(" ")}"${paint(o, "bg", "edge")}/>`;
  const portLabels: Box[] = [];
  for (const n of order) {
    if (n.shape !== "port") continue;
    const b = abs.get(n.id)!;
    out += drawNode(n, b, o, measure, selected.has(n.id));
    const holder = n.attachedTo !== undefined ? byId.get(n.attachedTo) : undefined, owner = holder && abs.get(holder.id);
    if (!holder || !owner) continue;
    const label = n.inherited ? "^" + n.label : n.label;
    // The nodes that hold the owner may be drawn over (their text and border may not); every other node, port and label may not.
    const holders: VmNode[] = [holder];
    for (let up = holder.parent; up !== undefined && holders.length < 100; ) { const p = byId.get(up); if (!p) break; holders.push(p); up = p.parent; }
    const taken = [
      ...order.filter((x) => x !== n && !holders.includes(x)).map((x) => abs.get(x.id)!),
      ...holders.flatMap((x) => { const q = abs.get(x.id); return q ? rowBoxes(x, q, measure) : []; }),
      ...holders.slice(1).flatMap((x) => { const q = abs.get(x.id); return q ? [{ x: q.x, y: q.y, w: 0, h: q.h }, { x: q.x + q.w, y: q.y, w: 0, h: q.h }] : []; }),
      ...labels.values(), ...portLabels, ...laneEdges,
    ];
    const place = portLabelPlace(b, owner, measure(label, "small"), [...routes.values()], taken);
    portLabels.push(place.box);
    const drawnLabel = zd(o, "d", text(o, place.x, place.y, label, "small", "text", place.anchor));
    // Its pin is named, so that the focus (#884) dims the label with it.
    out += o.screen ? drawnLabel.replace(/^<text /, `<text data-port-label="${esc(n.id)}" `) : drawnLabel;
  }
  for (const d of drawn) out += drawEdgeLabel(d.e, o, labels.get(d.e.id), labelLines.get(d.e.id) ?? [], d.pts, d.e.style === "succession-flow" || mergedInto.has(d.e.id) || carriers.has(d.e.id) ? SUCCESSION_FLOW_TIP : undefined);
  const hullHits: SvgResult["hulls"] = [];
  if (hulls.length) {
    const containers = new Set(vm.nodes.map((n) => n.parent));
    const taken = [...order.map((n) => (containers.has(n.id) ? headerBand(n) : abs.get(n.id)!)), ...labels.values(), ...portLabels];
    const drawnRoutes = [...routes.values()];
    const inserts = new Map<number, string>();
    for (const h of hulls) {
      const b = h.box, t = hullTitle(h, measure, { boxes: taken, routes: drawnRoutes });
      if (t) taken.push(t.box);
      hullHits.push({ id: h.id, box: h.box, members: h.members, ...(t ? { title: t.box } : {}) });
      const level = h.members.reduce((m, id) => Math.min(m, d.get(id) ?? m), Infinity), at = level > 0 ? (levelAt[level] ?? hullsAt) : hullsAt;
      inserts.set(at, (inserts.get(at) ?? "") + `<g data-group="${esc(h.id)}"${h.always ? "" : ' data-faint="true"'} pointer-events="none" role="img" aria-label="${esc(`group ${h.title}`)}"><rect x="${f(b.x)}" y="${f(b.y)}" width="${f(b.w)}" height="${f(b.h)}" rx="6" stroke-dasharray="6 4"${h.always ? "" : ' opacity="0.6"'}${paint(o, "none", "edge")}/>`
        + (t ? text(o, t.x, t.y, t.text, "small", "subtext") : "") + "</g>");
    }
    for (const [at, svg] of [...inserts].sort((a, b) => b[0] - a[0])) out = out.slice(0, at) + svg + out.slice(at);
  }
  const shapes = [...abs.values(), ...[...routes.values()].flatMap((pts) => pts.map((q) => ({ x: q.x, y: q.y, w: 0, h: 0 }))), ...lanes.map((l) => l.box), ...hulls.filter((h) => h.always).map((h) => h.box), ...labels.values(), ...portLabels, ...(seqCtx ? [{ x: seqCtx.x, y: seqCtx.y, w: seqCtx.w, h: seqCtx.h }] : [])];
  if (vm.legend) {
    // Right of the drawing, level with its top; part of the content so exports carry it (D49).
    const b = boundsOf(shapes, 0);
    const legend = drawLegend(vm, shapes.length ? b.x + b.w + 32 : 0, shapes.length ? b.y : 0, o, measure);
    if (legend) { out += legend.svg; shapes.push(legend.box); }
  }
  // The intents each auto-routed line still fails after the later passes (#682); a line the user routed is exempt.
  const intentFailures: { edge: string; failed: IntentFailure[] }[] = [];
  // Not measured on a drag preview: it is O(lines²) and the host reads it only after a full render.
  if (!extras.preview) for (const [id, among] of autoRouted) {
    const pts = routes.get(id), e = edgeById.get(id), sb = e && abs.get(e.source), tb = e && abs.get(e.target);
    if (!pts || !e || !sb || !tb || e.source === e.target || byId.get(e.source)?.attachedTo !== undefined || byId.get(e.target)?.attachedTo !== undefined) continue;
    const failed = routeIntentFailures(pts, sb, tb, among.obstacles, [...routes].filter(([k]) => k !== id).map(([, p]) => p), among.frames);
    if (failed.length) intentFailures.push({ edge: id, failed });
  }
  const hitRoutes = new Map([...routes].map(([id, p]) => [id, branches.get(id) ?? p] as const));
  let frameBox: Box | undefined;
  if ((vm.frame || vm.banner) && shapes.length) {
    // The frame round the drawing and the banner above and below it are part of the content, so exports carry them (D112).
    const inner = boundsOf(shapes, 0);
    const framed = drawFrameAndBanner(vm, inner, o, measure);
    out = framed.before + out + framed.after;
    shapes.push(...framed.boxes);
    frameBox = framed.frame;
  }
  return { content: out, bounds: boundsOf(shapes, 0), routes, labels, labelLines, laidOut, hitRoutes, intentFailures, routeContext, hulls: hullHits, ...(frameBox ? { frameBox } : {}) };
}

const FRAME_PAD = 16;
const FRAME_HEAD = 22;
const BANNER_H = 20;

/** Lines of `s` no wider than `max`: it breaks at newlines and between words (a longer word stays whole). */
export function wrapLegend(s: string, max: number, measure: Measure): string[] {
  const out: string[] = [];
  for (const para of s.split(/\r?\n/)) {
    let line = "";
    for (const word of para.split(/\s+/).filter(Boolean)) {
      const t = line ? `${line} ${word}` : word;
      if (line && measure(t, "normal") > max) { out.push(line); line = word; } else line = t;
    }
    out.push(line);
  }
  return out;
}
const LEGEND_LINE = 14;
/** Room between the title tab and the frame text. */
const LEGEND_GAP = 6;

/** The frame (a rectangle with a `kind title` tab, and the legend below the tab) and the banner text above and below, round `inner`. The tab, the legend and the banner are parts the user can select (issue 790). */
function drawFrameAndBanner(vm: ViewModel, inner: Box, o: SvgOptions, measure: Measure): { before: string; after: string; boxes: Box[]; frame?: Box } {
  const boxes: Box[] = [];
  let frame: Box | undefined;
  let before = "";
  let after = "";
  let area = inner;
  if (vm.frame) {
    const label = [vm.frame.kind, vm.frame.title].filter(Boolean).join(" ");
    const x = inner.x - FRAME_PAD;
    const w = Math.max(inner.w + 2 * FRAME_PAD, Math.ceil(measure(label, "bold")) + 2 * FRAME_PAD);
    const lines = vm.frame.legend ? wrapLegend(vm.frame.legend, Math.max(w - 2 * FRAME_PAD, 240), measure) : [];
    const lw = lines.length ? Math.max(...lines.map((l) => Math.ceil(measure(l, "normal")))) + 2 * FRAME_PAD : 0;
    const fw = Math.max(w, lw);
    const legendH = lines.length ? LEGEND_GAP + lines.length * LEGEND_LINE + 8 : 0;
    // The text stands below the title tab and above the drawing: the frame grows upwards, so no element moves.
    const y = inner.y - FRAME_PAD - FRAME_HEAD - legendH;
    const h = inner.h + 2 * FRAME_PAD + FRAME_HEAD + legendH;
    const tab = Math.min(fw, Math.ceil(measure(label, "bold")) + 2 * TAB_PAD + 8);
    before += `<g data-frame="true"><rect x="${f(x)}" y="${f(y)}" width="${f(fw)}" height="${f(h)}" pointer-events="none"${paint(o, "none", "line")}/>`
      + `<g data-frame-part="frame"${o.screen ? bandAttr({ x, y, w: tab - 8, h: FRAME_HEAD }, label) : ""}><path d="M${f(x)} ${f(y)}h${f(tab)}v${f(FRAME_HEAD - 8)}l-8 8H${f(x)}z"${paint(o, "node", "line")}/>${zd(o, "n", text(o, x + TAB_PAD, y + 15, label, "bold", "text"))}</g>`;
    if (lines.length) {
      const ly = y + FRAME_HEAD + LEGEND_GAP + 4, th = legendH - LEGEND_GAP;
      before += `<g data-frame-part="legend" data-legend-box="${f(x + FRAME_PAD)},${f(ly - 4)},${f(fw - 2 * FRAME_PAD)},${f(th)}">`
        + `<rect x="${f(x + FRAME_PAD - 4)}" y="${f(ly - 4)}" width="${f(fw - 2 * FRAME_PAD + 8)}" height="${f(th)}" fill="transparent"/>`
        + lines.map((l, i) => text(o, x + FRAME_PAD, ly + 8 + i * LEGEND_LINE, l, "normal", "text")).join("") + "</g>";
    }
    before += "</g>";
    area = { x, y, w: fw, h };
    frame = area;
    boxes.push(area);
  }
  if (vm.banner) {
    const bw = Math.ceil(measure(vm.banner, "bold"));
    const w = Math.max(area.w, bw);
    const cx = area.x + area.w / 2;
    before += `<g data-banner="top" data-frame-part="banner">${text(o, cx, area.y - 6, vm.banner, "bold", "text", "middle")}</g>`;
    after += `<g data-banner="bottom" data-frame-part="banner">${text(o, cx, area.y + area.h + BANNER_H - 6, vm.banner, "bold", "text", "middle")}</g>`;
    boxes.push({ x: cx - w / 2, y: area.y - BANNER_H, w, h: area.h + 2 * BANNER_H });
  }
  return { before, after, boxes, ...(frame ? { frame } : {}) };
}

/** Selection outlines and resize handles (single selected non-port node), and the rubber band. */
export function overlaySvg(selected: readonly Box[], handlesFor: Box | undefined, band: Box | undefined, o: SvgOptions, zoom = 1): string {
  const stroke = o.palette ? ` stroke="${o.palette.sel}"` : ' class="sel-line"';
  const fill = o.palette ? ` fill="${o.palette.sel}"` : ' class="sel-fill"';
  const sw = f(2 / zoom);
  let g = "";
  for (const b of selected) g += `<rect x="${f(b.x - 2)}" y="${f(b.y - 2)}" width="${f(b.w + 4)}" height="${f(b.h + 4)}" fill="none" stroke-width="${sw}" stroke-dasharray="4 2"${stroke}/>`;
  if (handlesFor) {
    const hb = handleBoxes(handlesFor, 8 / zoom);
    for (const h of HANDLES) g += `<rect data-handle="${h}" x="${f(hb[h].x)}" y="${f(hb[h].y)}" width="${f(hb[h].w)}" height="${f(hb[h].h)}"${fill}${o.palette ? ` stroke="${o.palette.bg}"` : ' stroke="none"'}/>`;
  }
  if (band) g += `<rect x="${f(band.x)}" y="${f(band.y)}" width="${f(band.w)}" height="${f(band.h)}" fill-opacity="0.12" stroke-width="${sw}"${o.palette ? ` fill="${o.palette.sel}" stroke="${o.palette.sel}"` : ' class="band"'}/>`;
  return g;
}

/** Handles of a selected line: bends and segment middles of its route, and the move and resize handles of its label. */
export function edgeHandlesSvg(route: readonly Pt[] | undefined, label: Box | undefined, o: SvgOptions, zoom = 1): string {
  const stroke = o.palette ? ` stroke="${o.palette.sel}"` : ' class="sel-line"';
  const fill = o.palette ? ` fill="${o.palette.sel}"` : ' class="sel-fill"';
  const edge = o.palette ? ` stroke="${o.palette.bg}"` : ' stroke="none"';
  const s = 8 / zoom;
  let g = "";
  if (label) {
    g += `<rect data-label-box="true" x="${f(label.x)}" y="${f(label.y)}" width="${f(label.w)}" height="${f(label.h)}" fill="none" stroke-width="${f(1 / zoom)}" stroke-dasharray="3 2"${stroke}/>`;
    const hb = labelHandleBoxes(label, s);
    g += `<rect data-label-handle="move" x="${f(hb.move.x)}" y="${f(hb.move.y)}" width="${f(s)}" height="${f(s)}"${fill}${edge}/>`;
    g += `<rect data-label-handle="resize" x="${f(hb.resize.x)}" y="${f(hb.resize.y)}" width="${f(s)}" height="${f(s)}"${fill}${edge}/>`;
  }
  if (route) {
    for (const h of routeHandles(route)) {
      if (h.kind === "bend") g += `<rect data-route-handle="bend" x="${f(h.at.x - s / 2)}" y="${f(h.at.y - s / 2)}" width="${f(s)}" height="${f(s)}"${fill}${edge}/>`;
      else g += `<circle data-route-handle="segment" cx="${f(h.at.x)}" cy="${f(h.at.y)}" r="${f(s / 2)}" fill-opacity="0.45"${fill}${edge}/>`;
    }
  }
  return g;
}

/**
 * A standalone SVG document (export mode adds a background rect and a margin). `text` names and describes the picture (D202): a `title` and
 * a `desc` as the first children of a root with the image role are its name and description without any id, so several exported pictures
 * can be put inline on one page.
 */
export function wrapStandalone(r: SvgResult, o: SvgOptions & { palette: Palette }, text?: { title: string; desc: string }, margin = 24): { svg: string; width: number; height: number } {
  const x = r.bounds.x - margin;
  const y = r.bounds.y - margin;
  const w = Math.ceil(r.bounds.w + 2 * margin);
  const h = Math.ceil(r.bounds.h + 2 * margin);
  const named = text ? `<title>${esc(text.title)}</title><desc>${esc(text.desc)}</desc>` : "";
  const svg =
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${f(x)} ${f(y)} ${w} ${h}" font-family="${FONT_FAMILY.replace(/'/g, "&apos;")}"${text ? ` role="img"` : ""}>${named}` +
    `<rect x="${f(x)}" y="${f(y)}" width="${w}" height="${h}" fill="${o.palette.bg}"/>` +
    `<g stroke-width="1" fill="none">${r.content}</g></svg>`;
  return { svg, width: w, height: h };
}
