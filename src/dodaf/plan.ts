/** Plans which DoDAF views to produce from a model (D80). Pure; no `vscode` import. */
import type { Element, ModelIndex } from "../model/index.js";
import type { DiagramKind } from "../diagram/format.js";
import { DEFAULT_MAX_ELEMENTS } from "../diagram/lint.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { buildable, candidateBuilds, makeDiagram } from "./diagram-builds.js";
import { selectByMetadata } from "./library.js";
import { VIEWS, VIEW_IDS, type ViewForm, type ViewId, type ViewMapping } from "./mapping.js";

export interface ViewPlan {
  id: ViewId;
  title: string;
  form: ViewForm;
  diagramKind?: DiagramKind;
  /** Qualified name of the element the view is drawn from (the architecture root, or one root activity for OV-5b). */
  root: string;
  /** Diagram file name for `form: "diagram"` (D82), e.g. `Mission-OV-1.sysmld`. */
  fileName?: string;
  /** Metadata definitions that no element under the root uses (D79). */
  /** SV-4 only: the overview of all systems, or the detail of one. */
  variant?: "overview" | "detail";
  missing: string[];
  /** Nothing in the model feeds this view. */
  empty: boolean;
}

function within(root: Element, el: Element): boolean {
  const r = root.qualifiedName;
  const q = el.qualifiedName;
  return q !== undefined && r !== undefined && (q === r || q.startsWith(`${r}::`));
}

function allUnder(root: Element, pred: (e: Element) => boolean): Element[] {
  const out: Element[] = [];
  const visit = (e: Element): void => {
    if (e !== root && pred(e)) out.push(e);
    for (const m of e.members) visit(m);
  };
  visit(root);
  return out;
}

/** Nodes of the first buildable diagram for view `id` rooted at `from`: what the lint counts. 0 when none can be built. */
function sizeOf(index: ModelIndex, id: ViewId, kind: DiagramKind, from: Element): number {
  try {
    const b = candidateBuilds(index, id, kind, from).find(buildable);
    return b ? makeDiagram(index, b, makeSourceMapper()).nodes.length : 0;
  } catch { return 0; }
}

const baseName = (root: Element): string => (root.name ?? root.qualifiedName ?? "Architecture").replace(/[^\w.-]+/g, "_");

/** The plan for `views` (all 17 when omitted, in DoDAF order) under `root`. Unknown ids are ignored. */
export function planViews(index: ModelIndex, root: Element, views?: readonly string[]): ViewPlan[] {
  const wanted = views ? VIEW_IDS.filter((v) => views.includes(v)) : VIEW_IDS;
  const annotated = new Set<Element>();
  for (const v of VIEWS) for (const d of v.selects) for (const e of selectByMetadata(index, d)) if (within(root, e)) annotated.add(e);
  const out: ViewPlan[] = [];
  for (const id of wanted) {
    const m: ViewMapping = VIEWS.find((v) => v.id === id)!;
    const found = new Map<string, Element[]>();
    for (const def of m.selects) found.set(def, selectByMetadata(index, def).filter((e) => within(root, e)));
    const missing = m.selects.filter((d) => found.get(d)!.length === 0);
    const base = baseName(root);
    const common = { id, title: m.title, form: m.form, ...(m.diagramKind ? { diagramKind: m.diagramKind } : {}) };
    if (id === "OV-5b") {
      const acts = (found.get("OperationalActivity") ?? []).filter((a) => a.kind.startsWith("action"));
      // One diagram per top-level activity: tagged actions are drawn inside the action (def) that owns them, so a tagged leaf action heads a diagram only when no action owns it.
      const enclosing = (a: Element): Element => {
        let t = a;
        for (let o = a.owner; o && o !== root && within(root, o) && o.kind.startsWith("action"); o = o.owner) t = o;
        return t;
      };
      const tops = [...new Set(acts.map(enclosing))];
      const top = tops.filter((a) => !tops.some((o) => o !== a && o.qualifiedName !== undefined && a.qualifiedName?.startsWith(`${o.qualifiedName}::`)));
      if (top.length === 0) out.push({ ...common, root: root.qualifiedName ?? "", fileName: `${base}-${id}.sysmld`, missing, empty: true });
      const used = new Set<string>();
      // A diagram over the lint limit is split per sub-activity that has actions of its own.
      const parts = top.flatMap((a) => {
        if (sizeOf(index, id, m.diagramKind!, a) <= DEFAULT_MAX_ELEMENTS) return [a];
        const subs = a.members.filter((c) => c.kind.startsWith("action") && c.qualifiedName !== undefined && c.members.some((x) => x.kind.startsWith("action")));
        return subs.length > 0 ? subs : [a];
      });
      for (const a of parts) {
        const stem = (a.name ?? "activity").replace(/[^\w.-]+/g, "_") || "activity";
        let name = stem;
        for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
        used.add(name);
        out.push({ ...common, root: a.qualifiedName ?? "", fileName: `${base}-${id}-${name}.sysmld`, missing: [], empty: false });
      }
      continue;
    }
    if (id === "SV-4") {
      const fns = (found.get("SystemFunction") ?? []).filter((a) => a.kind.startsWith("action"));
      const owners = [...new Set(fns.map((f) => f.owner).filter((o): o is Element => o !== undefined && o.qualifiedName !== undefined))];
      // One diagram of the functions grouped by system; split per system when it would pass the 20-element lint limit.
      if (fns.length > 0 && owners.length > 1 && sizeOf(index, id, m.diagramKind!, root) > DEFAULT_MAX_ELEMENTS) {
        const used = new Set<string>();
        // An overview of the systems with the flows between them, then a detail diagram of each system that has two or more functions.
        out.push({ ...common, root: root.qualifiedName ?? "", fileName: `${base}-${id}-Overview.sysmld`, variant: "overview", missing: [], empty: false });
        for (const o of owners.filter((o) => fns.filter((f) => f.owner === o).length >= 2)) {
          const stem = (o.name ?? "system").replace(/[^\w.-]+/g, "_") || "system";
          let name = stem;
          for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
          used.add(name);
          out.push({ ...common, root: o.qualifiedName!, fileName: `${base}-${id}-${name}.sysmld`, variant: "detail", missing: [], empty: false });
        }
        continue;
      }
    }
    let empty = m.selects.length > 0 && missing.length === m.selects.length;
    if (id === "AV-2") empty = annotated.size === 0;
    if (id === "DIV-2") empty = allUnder(root, (e) => e.kind === "item def" || e.kind === "attribute def").length === 0;
    out.push({
      ...common,
      root: root.qualifiedName ?? "",
      ...(m.form === "diagram" ? { fileName: `${base}-${id}.sysmld` } : {}),
      missing,
      empty,
    });
  }
  return out;
}
