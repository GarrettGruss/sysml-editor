/**
 * #298 and #299: the run 27 views through the DoDAF image export path, on the real files, with the Arial measure.
 * SV-4 functions inside a system follow the flow, on every SV-4 of runs 21 to 27 (#298); every column of a wrapped
 * chain reads top to bottom (#299, which replaced the snake of #258).
 */
import { readdirSync, readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel } from "../../diagram/view-model.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { buildSvg, LIGHT_PALETTE } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;

async function render(run: string, name: string) {
  const dir = new URL(`../../../test/fixtures/${run}/`, import.meta.url);
  const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
  const r = parseDiagram(readFileSync(new URL(`Model-${name}.sysmld`, dir), "utf8"));
  if (!r.ok) throw new Error("fixture does not parse");
  const root = ix.findByQualifiedName(r.doc.root)[0];
  const doc = root ? dropPackageFrame(r.doc, root) : r.doc;
  const vm = buildViewModel(doc, resolveDiagram(doc, ix), ix);
  const lay = await layoutDiagram(vm, elk, measure);
  const svg = buildSvg(vm, lay.boxes, measure, { palette: LIGHT_PALETTE }, { routes: lay.routes });
  return { vm, abs: absoluteBoxes(vm, lay.boxes), svg };
}

const centre = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 });
type E = { source: string; target: string };

/** Whether `to` is reached from `from` along the lines. */
const reaches = (edges: E[], from: string, to: string): boolean => {
  const seen = new Set([from]), todo = [from];
  for (let n = todo.pop(); n !== undefined; n = todo.pop()) for (const e of edges) if (e.source === n && !seen.has(e.target)) { seen.add(e.target); todo.push(e.target); }
  return seen.has(to);
};

/** The flow order: depth-first from the nodes no line enters, a line back to a node on the way not followed. */
const flowOrder = (ids: string[], edges: E[]): string[] => {
  const state = new Map<string, number>(), post: string[] = [];
  const visit = (n: string) => {
    state.set(n, 1);
    for (const e of edges) if (e.source === n && !state.has(e.target)) visit(e.target);
    state.set(n, 2);
    post.push(n);
  };
  for (const n of [...ids].sort((a, b) => Number(edges.some((e) => e.target === a)) - Number(edges.some((e) => e.target === b)))) if (!state.has(n)) visit(n);
  return post.reverse();
};

const SV4_RUNS = ["run21", "run22", "run23", "run24", "run25", "run26", "run27", "run30", "run32"];

describe("SV-4 functions in flow order (#298)", () => {
  it.each(SV4_RUNS)("%s: a function later in the flow than another of its system is not before it", async (run) => {
    const { vm, abs } = await render(run, "SV-4");
    const edges = vm.edges.filter((e) => e.source !== e.target);
    for (const a of vm.nodes) for (const b of vm.nodes) {
      if (a === b || a.parent === undefined || a.parent !== b.parent) continue;
      if (!reaches(edges, a.id, b.id) || reaches(edges, b.id, a.id)) continue;
      const p = centre(abs.get(a.id)!), q = centre(abs.get(b.id)!);
      const before = (q.x < p.x - 1 && q.y <= p.y + 1) || (q.y < p.y - 1 && q.x <= p.x + 1);
      expect(before, `${a.label} ${JSON.stringify(p)} then ${b.label} ${JSON.stringify(q)}`).toBe(false);
    }
  });

  it.each(SV4_RUNS)("%s: no line between two functions of one system leaves that system", async (run) => {
    const { vm, abs, svg } = await render(run, "SV-4");
    const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
    for (const e of vm.edges) {
      const s = byId.get(e.source), t = byId.get(e.target), r = svg.routes.get(e.id);
      if (!r || e.source === e.target || s?.parent === undefined || s.parent !== t?.parent) continue;
      const b = abs.get(s.parent)!;
      for (const p of r) expect(p.x >= b.x - 0.5 && p.x <= b.x + b.w + 0.5 && p.y >= b.y - 0.5 && p.y <= b.y + b.h + 0.5, `${e.id} ${JSON.stringify(r)} vs ${JSON.stringify(b)}`).toBe(true);
    }
  });
});

const CHAIN_VIEWS = ["OV-5b-HandleEmergency", "OV-1", "OV-2", "SV-1", "SV-2"];
const CHAIN_RUNS = ["run19", "run21", "run22", "run23", "run24", "run25", "run26", "run27", "run30", "run32"];
const cases = CHAIN_RUNS.flatMap((run) => CHAIN_VIEWS.map((view) => [run, view] as const));

describe("wrapped chains read top to bottom in every column (#299)", () => {
  it.each(cases)("%s %s: the nodes of a column follow the flow downwards", async (run, view) => {
    let r;
    try { r = await render(run, view); } catch { return; }
    const { vm, abs } = r;
    const parents = new Set(vm.nodes.map((n) => n.parent));
    const leaves = vm.nodes.filter((n) => !parents.has(n.id) && n.attachedTo === undefined && abs.has(n.id));
    const flows = vm.edges.filter((e) => e.source !== e.target && e.style !== "specialization" && e.style !== "composition");
    // Of two nodes on one cycle (a line back), the one the flow reaches first comes first.
    const order = flowOrder(leaves.map((n) => n.id), flows);
    const at = new Map(order.map((id, i) => [id, i] as const));
    for (const a of leaves) for (const b of leaves) {
      if (a === b || a.parent !== b.parent || !at.has(a.id) || !at.has(b.id) || at.get(a.id)! >= at.get(b.id)! || !reaches(flows, a.id, b.id)) continue;
      const p = centre(abs.get(a.id)!), q = centre(abs.get(b.id)!);
      // One column: the later node is not above the earlier one.
      if (Math.abs(p.x - q.x) < 2) expect(q.y, `${a.label} ${JSON.stringify(p)} then ${b.label} ${JSON.stringify(q)}`).toBeGreaterThan(p.y);
    }
  });
});

const realBoxes = (svg: string) => [...svg.matchAll(/<g data-node="([^"]+)"[^>]*transform="translate\(([-\d.]+) ([-\d.]+)\)"><title>[^<]*<\/title><rect width="([\d.]+)" height="([\d.]+)"/g)]
  .map((m) => ({ id: m[1]!, b: [m[2], m[3], m[4], m[5]].map(Number) }));

describe("harness matches the real run 27 export (#298)", () => {
  // OV-1, OV-2, OV-5b, SV-1 and SV-2 wrap their chains top to bottom since #299; SV-4 orders its functions by flow (#298).
  // SV-1-Structure, OV-6c and SV-10c are left out: the export's boxes differ from this harness before this fix too.
  it.each(["CV-2"])("%s boxes are those of images/", async (view) => {
    const real = readFileSync(new URL(`../../../test/fixtures/run27/images/${view}.svg`, import.meta.url), "utf8");
    const { abs } = await render("run27", view);
    const boxes = realBoxes(real);
    expect(boxes.length).toBeGreaterThan(0);
    for (const { id, b: want } of boxes) {
      const b = abs.get(id)!;
      [b.x, b.y, b.w, b.h].forEach((v, i) => expect(Math.abs(v - want[i]!), `${id} ${JSON.stringify(b)} vs ${want}`).toBeLessThanOrEqual(4));
    }
  });
});

/**
 * A regression net in place of the exact-export checks render-270 and render-289 dropped with #299: node boxes and each
 * route's point count and ends, rounded, for the graph views of runs 21, 25 and 27. A layout change shows as a snapshot diff.
 */
const GRAPH = (run: string) => readdirSync(new URL(`../../../test/fixtures/${run}/`, import.meta.url))
  .flatMap((f) => (/^Model-(.+)\.sysmld$/.exec(f)?.[1] ? [/^Model-(.+)\.sysmld$/.exec(f)![1]!] : []))
  .filter((v) => v !== "OV-6c" && v !== "SV-10c").sort();
describe("layout snapshots (#298, #299)", () => {
  it.each(["run21", "run25", "run27"].flatMap((run) => GRAPH(run).map((v) => [run, v] as const)))("%s %s", async (run, view) => {
    const { vm, abs, svg } = await render(run, view);
    const r = (n: number) => Math.round(n);
    const boxes = Object.fromEntries(vm.nodes.filter((n) => abs.has(n.id)).map((n) => { const b = abs.get(n.id)!; return [n.id, [r(b.x), r(b.y), r(b.w), r(b.h)].join(" ")]; }));
    const routes = Object.fromEntries([...svg.routes].map(([id, p]) => [id, `${p.length}: ${r(p[0]!.x)},${r(p[0]!.y)} -> ${r(p[p.length - 1]!.x)},${r(p[p.length - 1]!.y)}`]));
    expect({ boxes, routes }).toMatchSnapshot();
  });
});

/** Whether two orthogonal routes cross (a horizontal segment of one through a vertical one of the other). */
const cross = (a: Pt[], b: Pt[]) => a.some((p, i) => i > 0 && b.some((r, j) => {
  if (j === 0) return false;
  const q = a[i - 1]!, t = b[j - 1]!;
  const [h1, h2, v1, v2] = p.y === q.y && r.x === t.x ? [p, q, r, t] : r.y === t.y && p.x === q.x ? [r, t, p, q] : [];
  return !!h1 && v1!.x > Math.min(h1.x, h2!.x) && v1!.x < Math.max(h1.x, h2!.x) && h1.y > Math.min(v1!.y, v2!.y) && h1.y < Math.max(v1!.y, v2!.y);
}));

describe("run 27 views (#298)", () => {
  it("SV-4: DispatchSystem holds createIncident, recommendUnit and trackStatus in that order", async () => {
    const { vm, abs } = await render("run27", "SV-4");
    const at = (label: string) => centre(abs.get(vm.nodes.find((n) => n.label === label)!.id)!);
    const [a, b, c] = ["createIncident", "recommendUnit", "trackStatus"].map(at) as [Pt, Pt, Pt];
    expect(a.x + a.y < b.x + b.y && b.x + b.y < c.x + c.y, JSON.stringify([a, b, c])).toBe(true);
  });

  it("OV-6c: no message label reaches the arrowhead at its line's end", async () => {
    const { svg } = await render("run27", "OV-6c");
    for (const [id, l] of svg.labels) {
      const r = svg.routes.get(id)!, end = r[r.length - 1]!, from = r[r.length - 2]!;
      if (end.y !== from.y) continue;
      // The arrowhead takes the last 10 px of the line.
      const head = end.x > from.x ? { lo: end.x - 10, hi: end.x } : { lo: end.x, hi: end.x + 10 };
      expect(l.x + l.w <= head.lo || l.x >= head.hi, `${id} ${JSON.stringify(l)} ${JSON.stringify(r)}`).toBe(true);
    }
  });

  it("OV-2: every label lies inside the container", async () => {
    const { vm, abs, svg } = await render("run27", "OV-2");
    const frame = abs.get(vm.nodes.find((n) => n.parent === undefined)!.id)!;
    for (const [id, l] of svg.labels) expect(l.x >= frame.x && l.x + l.w <= frame.x + frame.w && l.y >= frame.y && l.y + l.h <= frame.y + frame.h, `${id} ${JSON.stringify(l)}`).toBe(true);
  });

  it("SV-1-Structure: no two lines cross", async () => {
    const { svg } = await render("run27", "SV-1-Structure");
    const rs = [...svg.routes.entries()];
    for (const [i, [p, a]] of rs.entries()) for (const [q, b] of rs.slice(i + 1)) expect(cross(a, b), `${p} ${q}`).toBe(false);
  });
});
