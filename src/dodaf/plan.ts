/** Plans which DoDAF views to produce from a model (D80). Pure; no `vscode` import. */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { DiagramKind } from "../shared/diagram-format.js";
import { DEFAULT_MAX_ELEMENTS } from "../diagram/lint.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { isStructure } from "../diagram/create.js";
import { buildable, candidateBuilds, makeDiagram, type PlanVariant } from "./diagram-builds.js";
import { functionHomes } from "./allocation.js";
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
  variant?: PlanVariant;
  /** SV-4 group diagram: qualified names of the systems it shows. */
  systems?: string[];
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

/** Nodes and edges of the first buildable diagram for view `id` rooted at `from`: what the lint counts. Zero when none can be built. */
function sizeOf(index: ModelReader, id: ViewId, kind: DiagramKind, from: Element, variant?: PlanVariant, systems?: readonly string[]): { n: number; e: number } {
  try {
    const b = candidateBuilds(index, id, kind, from, variant, systems).find(buildable);
    const d = b ? makeDiagram(index, b, makeSourceMapper(), true) : undefined;
    return { n: d?.nodes.length ?? 0, e: d?.edges.length ?? 0 };
  } catch { return { n: 0, e: 0 }; }
}

const baseName = (root: Element): string => (root.name ?? root.qualifiedName ?? "Architecture").replace(/[^\w.-]+/g, "_");

/** The plan for `views` (all 17 when omitted, in DoDAF order) under `root`. Unknown ids are ignored. */
export function planViews(index: ModelReader, root: Element, views?: readonly string[]): ViewPlan[] {
  const wantedIds = views && views.includes("SV-1-Structure") ? [...views, "SV-1"] : views;
  const wanted = wantedIds ? VIEW_IDS.filter((v) => wantedIds.includes(v)) : VIEW_IDS;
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
      const uniq = (a: Element): string => {
        const stem = (a.name ?? "activity").replace(/[^\w.-]+/g, "_") || "activity";
        let name = stem;
        for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
        used.add(name);
        return name;
      };
      for (const a of top) {
        const name = uniq(a);
        const subs = a.members.filter((c) => c.kind.startsWith("action") && c.qualifiedName !== undefined && c.members.some((x) => x.kind.startsWith("action")));
        // Over the lint limit: the activity with its sub-activities collapsed (their successions stay), then one diagram per sub-activity that has actions of its own.
        if (subs.length > 0 && sizeOf(index, id, m.diagramKind!, a).n > DEFAULT_MAX_ELEMENTS) {
          out.push({ ...common, root: a.qualifiedName ?? "", fileName: `${base}-${id}-${name}.sysmld`, variant: "collapsed", missing: [], empty: false });
          for (const sub of subs) out.push({ ...common, root: sub.qualifiedName!, fileName: `${base}-${id}-${uniq(sub)}.sysmld`, missing: [], empty: false });
        } else out.push({ ...common, root: a.qualifiedName ?? "", fileName: `${base}-${id}-${name}.sysmld`, missing: [], empty: false });
      }
      continue;
    }
    if (id === "SV-4") {
      const fns = (found.get("SystemFunction") ?? []).filter((a) => a.kind.startsWith("action"));
      const homes = functionHomes(index, root, fns);
      const owners = [...new Set(fns.map((f) => homes.get(f)).filter((o): o is Element => o !== undefined && o.qualifiedName !== undefined))];
      const structured = owners.length > 0 && owners.every(isStructure) && fns.every((f) => homes.has(f));
      // One diagram of the functions grouped by system. Over the 20-element lint limit: an overview of the systems with the flows between them (when there are any), one detail diagram per system with two or more functions, and the single-function systems together.
      if (structured && owners.length > 1 && sizeOf(index, id, m.diagramKind!, root).n > DEFAULT_MAX_ELEMENTS) {
        const used = new Set<string>();
        const uniq = (raw: string): string => {
          const stem = raw.replace(/[^\w.-]+/g, "_") || "system";
          let name = stem;
          for (let n = 2; used.has(name); n++) name = `${stem}-${n}`;
          used.add(name);
          return name;
        };
        if (sizeOf(index, id, m.diagramKind!, root, "overview").e > 0) out.push({ ...common, root: root.qualifiedName ?? "", fileName: `${base}-${id}-Overview.sysmld`, variant: "overview", missing: [], empty: false });
        const count = (o: Element) => fns.filter((f) => homes.get(f) === o).length;
        for (const o of owners.filter((o) => count(o) >= 2)) out.push({ ...common, root: o.qualifiedName!, fileName: `${base}-${id}-${uniq(o.name ?? "system")}.sysmld`, variant: "detail", missing: [], empty: false });
        // Every function appears on some detail diagram: the single-function systems share diagrams, filled up to the limit.
        const singles = owners.filter((o) => count(o) === 1).map((o) => o.qualifiedName!);
        for (let i = 0; i < singles.length;) {
          let take = singles.length - i;
          while (take > 1 && sizeOf(index, id, m.diagramKind!, root, "group", singles.slice(i, i + take)).n > DEFAULT_MAX_ELEMENTS) take--;
          out.push({ ...common, root: root.qualifiedName ?? "", fileName: `${base}-${id}-${uniq("OtherSystems")}.sysmld`, variant: "group", systems: singles.slice(i, i + take), missing: [], empty: false });
          i += take;
        }
        continue;
      }
    }
    let empty = m.selects.length > 0 && missing.length === m.selects.length;
    if (id === "AV-2") empty = annotated.size === 0;
    if (id === "DIV-2") empty = allUnder(root, (e) => (e.kind === "item def" || e.kind === "attribute def") && e.members.some((m) => m.kind === "attribute" && m.name)).length === 0;
    out.push({
      ...common,
      root: root.qualifiedName ?? "",
      ...(m.form === "diagram" ? { fileName: `${base}-${id}.sysmld` } : {}),
      // OV1Graphic only replaces the generated drawing, so its absence is not missing input.
      missing: missing.filter((d) => d !== "OV1Graphic"),
      empty,
    });
  }
  return out;
}
