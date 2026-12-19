/**
 * The visibility commands of the diagram (D111) that need the host: hide, fade, pin, content actions, the filter menu, expose,
 * display paths, the icon and inherited toggles and the selection modes. Every one is a layout edit of the diagram file or a
 * selection change, never a model edit. No `vscode` import.
 */
import type { ModelReader } from "../shared/model/reader.js";
import type { Element } from "../shared/model/types.js";
import type { VisibilityCommand } from "../ui-gestures.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import type { ResolveOptions } from "./resolve.js";
import { resolveReference } from "./resolve.js";
import { hidesInherited, showsIcons } from "./style.js";
import type { ViewModel } from "./view-model.js";
import {
  applyContent, applyFilterAction, applyViewOptions, clearExpose, displayPaths, exposePackage, kindOf, kindsDrawn, matchNodes, setNodeFlag, showAllHidden,
  type FilterAction, type NodeState,
} from "./visibility.js";

export const VISIBILITY_COMMANDS: readonly VisibilityCommand[] = [
  "hide", "fade", "unfade", "pin", "unpin", "showHidden", "hideContent", "showValuedContent", "resetContent",
  "filter", "expose", "displayPaths", "toggleIcons", "toggleInherited", "selectSameKind", "selectSameOwner",
];

interface Item { label: string; description?: string; picked?: boolean }
export interface VisibilityHost {
  ui: {
    notify(message: string): void;
    pick<T extends Item>(items: readonly T[], options: { title?: string; placeHolder?: string }): Promise<T | undefined>;
    input(options: { title?: string; prompt?: string; value?: string }): Promise<string | undefined>;
  };
  index: ModelReader;
  opts: ResolveOptions;
  doc: DiagramDocument;
  vm?: ViewModel;
  /** The selected node ids that exist in the document. */
  selected: string[];
  now(): DiagramDocument | undefined;
  edit(doc: DiagramDocument, label: string): void;
  select(ids: string[]): void;
}

const FLAG: Record<string, { flag: "hidden" | "faded" | "pinned"; on: boolean; label: string }> = {
  hide: { flag: "hidden", on: true, label: "Hide" },
  fade: { flag: "faded", on: true, label: "Fade" },
  unfade: { flag: "faded", on: false, label: "Unfade" },
  pin: { flag: "pinned", on: true, label: "Pin" },
  unpin: { flag: "pinned", on: false, label: "Unpin" },
};

const STATES: { state: NodeState; label: string }[] = [
  { state: "hidden", label: "Hidden" }, { state: "faded", label: "Faded" }, { state: "pinned", label: "Pinned" },
  { state: "collapsed", label: "Collapsed (all content hidden)" }, { state: "inherited", label: "Inherited" },
];
const ACTIONS: { action: FilterAction; label: string }[] = [
  { action: "select", label: "Select" }, { action: "collapse", label: "Collapse" }, { action: "expand", label: "Expand" },
  { action: "show", label: "Show" }, { action: "hide", label: "Hide" }, { action: "fade", label: "Fade" }, { action: "unfade", label: "Unfade" },
  { action: "pin", label: "Pin" }, { action: "unpin", label: "Unpin" },
];

/** The packages the Expose command offers: the diagram's root and every package nested in it, and the packages that own the root. */
function packagesNear(doc: DiagramDocument, index: ModelReader, opts: ResolveOptions): string[] {
  const root = resolveReference({ ref: doc.root }, doc, index, opts);
  const out = new Set<string>();
  const isPkg = (e: Element) => e.kind === "package" || e.kind.endsWith(" package");
  const walk = (e: Element, depth: number) => {
    if (depth > 20) return;
    if (isPkg(e) && e.qualifiedName !== undefined) out.add(e.qualifiedName);
    for (const m of e.members) walk(m, depth + 1);
  };
  if (root) {
    walk(root, 0);
    for (let o = root.owner; o; o = o.owner) if (isPkg(o) && o.qualifiedName !== undefined) out.add(o.qualifiedName);
  }
  return [...out];
}

export async function visibilityCommand(h: VisibilityHost, command: VisibilityCommand, id?: string): Promise<void> {
  const { ui } = h;
  const sel = h.selected.length ? h.selected : id !== undefined && h.doc.nodes.some((n) => n.id === id) ? [id] : [];
  const cur = h.now() ?? h.doc;
  const done = (next: DiagramDocument | undefined, label: string, nothing?: string) => {
    if (next) h.edit(next, label);
    else if (nothing) ui.notify(nothing);
  };
  const flag = FLAG[command];
  if (flag) {
    if (!sel.length) { ui.notify("Select one or more nodes first."); return; }
    done(setNodeFlag(cur, sel, flag.flag, flag.on), flag.label, `${flag.label}: nothing changes.`);
    return;
  }
  switch (command) {
    case "showHidden":
      done(showAllHidden(cur), "Show Hidden Nodes", "No node is hidden.");
      return;
    case "toggleIcons":
      done(applyViewOptions(cur, { icons: !showsIcons(cur) }), showsIcons(cur) ? "Hide Icons" : "Show Icons");
      return;
    case "toggleInherited":
      done(applyViewOptions(cur, { inherited: hidesInherited(cur) }), hidesInherited(cur) ? "Show Inherited Members" : "Hide Inherited Members");
      return;
    case "hideContent": case "showValuedContent": case "resetContent": {
      if (!sel.length || !h.vm) { ui.notify("Select one or more nodes first."); return; }
      let next = cur;
      let changed = false;
      const action = command === "hideContent" ? "hideAll" : command === "resetContent" ? "reset" : "showValued";
      for (const nid of sel) {
        const v = h.vm.nodes.find((n) => n.id === nid);
        const r = v ? applyContent(next, v, action) : undefined;
        if (r) { next = r; changed = true; }
      }
      done(changed ? next : undefined, command === "hideContent" ? "Hide All Content" : command === "resetContent" ? "Reset Content" : "Show Valued Content", "The content is already shown that way.");
      return;
    }
    case "selectSameKind": case "selectSameOwner": {
      if (!h.vm || !sel.length) { ui.notify("Select a node first."); return; }
      const byId = new Map(h.vm.nodes.map((n) => [n.id, n] as const));
      const picked = sel.map((s) => byId.get(s)).filter((n) => !!n);
      // The owner is the model owner (the qualified name without its last segment), not the node the diagram nests it in.
      const ownerOf = (n: { props?: { qualifiedName?: string }; parent?: string; attachedTo?: string; id: string }): string => {
        const qn = n.props?.qualifiedName;
        return qn !== undefined ? qn.split("::").slice(0, -1).join("::") : `node:${n.parent ?? n.attachedTo ?? ""}`;
      };
      const ids = command === "selectSameKind"
        ? h.vm.nodes.filter((n) => picked.some((p) => kindOf(p!) === kindOf(n))).map((n) => n.id)
        : h.vm.nodes.filter((n) => picked.some((p) => ownerOf(p!) === ownerOf(n))).map((n) => n.id);
      h.select(ids);
      return;
    }
    case "displayPaths": {
      if (sel.length < 2) { ui.notify("Select two or more nodes to display the paths between them."); return; }
      const r = displayPaths(cur, h.index, sel, h.opts);
      if (r.added) h.edit(r.doc, "Display Paths");
      else ui.notify("No relationship between the selected nodes is left to draw.");
      return;
    }
    case "expose": {
      const pkgs = packagesNear(cur, h.index, h.opts);
      const items = [...pkgs.map((p) => ({ label: p })), ...(cur.style?.expose !== undefined ? [{ label: "Stop exposing", description: String(cur.style.expose) }] : [])];
      if (!items.length) { ui.notify("This diagram has no package to expose."); return; }
      const pick = await ui.pick(items, { title: "Expose Package", placeHolder: "Choose the package whose members the diagram shows" });
      if (!pick) return;
      if (pick.label === "Stop exposing") { done(clearExpose(cur), "Stop Exposing"); return; }
      const rec = await ui.pick([{ label: "Direct members only" }, { label: "Recursive", description: "also the members of nested packages" }], { title: "Expose Package", placeHolder: "Include nested packages?" });
      if (!rec) return;
      const now = h.now() ?? cur;
      const r = exposePackage(now, h.index, pick.label, rec.label === "Recursive", h.opts);
      if (r.problem) ui.notify(r.problem);
      else h.edit(r.doc, rec.label === "Recursive" ? "Expose Package (recursive)" : "Expose Package");
      return;
    }
    case "filter": {
      if (!h.vm) return;
      const kinds = kindsDrawn(h.vm);
      const by = await ui.pick([...kinds.map((k) => ({ label: k, description: "kind", kind: k as string | undefined, state: undefined as NodeState | undefined })), ...STATES.map((s) => ({ label: s.label, description: "state", kind: undefined as string | undefined, state: s.state as NodeState | undefined }))], { title: "Filter", placeHolder: "Select the nodes of a kind or in a state" });
      if (!by) return;
      const ids = matchNodes(cur, h.vm, { ...(by.kind !== undefined ? { kind: by.kind } : {}), ...(by.state !== undefined ? { state: by.state } : {}) });
      if (!ids.length) { ui.notify("No node matches."); return; }
      const act = await ui.pick(ACTIONS.map((a) => ({ label: a.label, action: a.action })), { title: `Filter: ${ids.length} node${ids.length === 1 ? "" : "s"}`, placeHolder: "Choose what to do with them" });
      if (!act) return;
      if (act.action === "select") { h.select(ids); return; }
      const now = h.now() ?? cur;
      done(applyFilterAction(now, h.vm, ids, act.action), `Filter: ${act.label}`, "Nothing changes.");
      return;
    }
  }
}
