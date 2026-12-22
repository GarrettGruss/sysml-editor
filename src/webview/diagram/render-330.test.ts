/**
 * Issue 330: a node dragged inside its container (left unsaved) and then exported: every exported edge route ends on the
 * current boxes of its ends, not on where they were before the drag. Mirrors the webview: layout, the host storing the
 * computed layout, a drag (with its adjusted routes), a fresh render of the new view model, then the SVG export.
 */
import { readFileSync } from "node:fs";
import ELK from "elkjs/lib/elk.bundled.js";
import { describe, expect, it } from "vitest";
import { modelOf } from "../../../test/support/model.js";
import { parseDiagram, type DiagramDocument } from "../../shared/diagram-format.js";
import { resolveDiagram } from "../../diagram/resolve.js";
import { buildViewModel, type ViewModel } from "../../diagram/view-model.js";
import { applyAutoLayout, applyBoxPatches } from "../../diagram/edits.js";
import { dropPackageFrame } from "../../dodaf/diagram-builds.js";
import { arialMeasure as measure } from "./arial-measure.js";
import { absoluteBoxes, type Box, type Pt } from "./geometry.js";
import { layoutDiagram, type ElkLike } from "./layout.js";
import { adjustRoute } from "./route-edit.js";
import { buildSvg, LIGHT_PALETTE, mergeCandidates } from "./svg.js";

const elk = new ELK() as unknown as ElkLike;
/** Distance from a point to a box's border. */
const offBorder = (b: Box, p: Pt) => {
  const dx = Math.max(b.x - p.x, 0, p.x - (b.x + b.w)), dy = Math.max(b.y - p.y, 0, p.y - (b.y + b.h));
  const outside = Math.hypot(dx, dy);
  return outside > 0 ? outside : Math.min(p.x - b.x, b.x + b.w - p.x, p.y - b.y, b.y + b.h - p.y);
};

describe("export after a drag in a container routes from the current boxes (issue 330)", () => {
  const files = ["run32/Model-SV-4.sysmld", "run32/Model-SV-2.sysmld", "run32/Model-OV-2.sysmld", "run30/Model-SV-4.sysmld", "run29/Dispatch-SV-4.sysmld", "run28/Model-SV-4.sysmld", "run27/Model-SV-4.sysmld"];
  it.each(files.flatMap((f) => Array.from({ length: 12 }, (_, i) => [f, i] as const)))("%s node %i", async (file, which) => {
    const dir = new URL(`../../../test/fixtures/${file.split("/")[0]}/`, import.meta.url);
    const ix = await modelOf(Object.fromEntries(["model.sysml", "DoDAF.sysml"].map((f) => [`file:///ws/${f}`, readFileSync(new URL(f, dir), "utf8")])));
    const vmOf = (doc: DiagramDocument): ViewModel => buildViewModel(doc, resolveDiagram(doc, ix), ix);
    const r = parseDiagram(readFileSync(new URL(file.split("/")[1]!, dir), "utf8"));
    if (!r.ok) throw new Error("fixture does not parse");
    let doc = r.doc;
    const root = ix.findByQualifiedName(doc.root)[0];
    if (root) doc = dropPackageFrame(doc, root);
    // First render: the layout is computed and stored by the host.
    let vm = vmOf(doc);
    const first = await layoutDiagram(vm, elk, measure);
    doc = applyAutoLayout(doc, [...first.boxes].map(([id, b]) => ({ id, ...b })), [...first.routes].filter(([id]) => !mergeCandidates(vm).has(id)).map(([id, points]) => ({ id, points })))!;
    vm = vmOf(doc);
    const lay = await layoutDiagram(vm, elk, measure);
    // Drag a contained node that has a line 40 px right and 13 px down.
    const moved = vm.nodes.filter((n) => n.shape !== "port" && vm.edges.some((e) => !e.derived && (e.source === n.id || e.target === n.id)))[which];
    if (!moved) return;
    const cur = lay.boxes.get(moved!.id)!;
    const nrel = new Map(lay.boxes);
    nrel.set(moved!.id, { ...cur, x: cur.x + 13, y: cur.y + 1 });
    const old = absoluteBoxes(vm, lay.boxes), now = absoluteBoxes(vm, nrel);
    const routes = vm.edges.filter((e) => !e.derived && !e.fixed && e.points?.length && (e.source === moved!.id || e.target === moved!.id)).flatMap((e) => {
      const p = adjustRoute(e.points!, old.get(e.source)!, old.get(e.target)!, now.get(e.source)!, now.get(e.target)!);
      return p ? [{ id: e.id, points: p }] : [];
    });
    doc = applyBoxPatches(doc, [{ id: moved!.id, x: cur.x + 13, y: cur.y + 1 }], { routes }, vm)!;
    vm = vmOf(doc);
    const after = await layoutDiagram(vm, elk, measure);
    const svg = buildSvg(vm, after.boxes, measure, { palette: LIGHT_PALETTE }, { routes: after.routes });
    const abs = absoluteBoxes(vm, after.boxes);
    expect(abs.get(moved!.id)!.x).toBe(now.get(moved!.id)!.x);
    for (const e of vm.edges.filter((x) => !x.derived && !x.fixed && x.source !== x.target)) {
      const pts = svg.routes.get(e.id);
      if (!pts) continue;
      expect(offBorder(abs.get(e.source)!, pts[0]!), `${e.id} start`).toBeLessThan(0.5);
      expect(offBorder(abs.get(e.target)!, pts[pts.length - 1]!), `${e.id} end`).toBeLessThan(0.5);
    }
  });
});
