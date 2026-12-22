/**
 * The layout group commands (add-layout-groups D217): Group for Layout, Add to Group, Remove from Group, Ungroup, Rename Group,
 * Set Group Layout and Set Layout Strategy. Each asks what it needs, plans the new groups (`groups.ts`) and hands one change to
 * the editor, which lays the diagram out with it and records both as one undo step. Layout edits only. No `vscode` import.
 */
import type { NodeCommand } from "../ui-gestures.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { GROUP_DIRECTIONS, type DiagramGroup, type GroupDirection, type GroupOrder } from "../shared/diagram-groups.js";
import { ARRANGEMENTS, STRATEGY_CHOICES, addToGroup, defaultOrder, groupName, groupSelection, removeFromGroup, renameGroup, setGroupLayout, targetGroup, ungroup, type GroupLabel, type GroupLayoutPatch, type GroupResult } from "./groups.js";

export const GROUP_COMMANDS: readonly NodeCommand[] = ["groupLayout", "addToGroup", "removeFromGroup", "ungroup", "renameGroup", "setGroupLayout", "setLayoutStrategy"];

/** What a command decided; the editor applies it as one edit, laid out at once. */
export interface GroupChange { label: GroupLabel; groups: DiagramGroup[] | null; /** `null` clears the stored strategy. */ strategy?: string | null; /** The node ids to select afterwards. */ select?: string[] }

/** The values Properties sends with a change of the arrangement. */
export type GroupArg = GroupLayoutPatch & { title?: string; group?: string };

interface Item { label: string; description?: string }
export interface GroupHost {
  ui: {
    notify(message: string): void;
    pick<T extends Item>(items: readonly T[], options: { title?: string; placeHolder?: string }): Promise<T | undefined>;
    input(options: { title?: string; prompt?: string; value?: string }): Promise<string | undefined>;
  };
  doc: DiagramDocument;
  selected: string[];
  now(): DiagramDocument | undefined;
  apply(change: GroupChange): void;
}

const ORDER_ITEMS: readonly { label: string; value: GroupOrder }[] = [{ label: "In the order given", value: "given" }, { label: "Automatic order", value: "auto" }];
const DIRECTION_ITEMS: readonly { label: string; value: GroupDirection | null }[] = [{ label: "Same as the diagram", value: null }, ...GROUP_DIRECTIONS.map((d) => ({ label: d[0]!.toUpperCase() + d.slice(1), value: d as GroupDirection | null }))];

export async function groupCommand(h: GroupHost, command: NodeCommand, arg?: GroupArg): Promise<void> {
  const cur = h.now() ?? h.doc;
  const groups = cur.groups ?? [];
  const finish = (label: GroupLabel, r: GroupResult, select?: string[]): void => {
    if ("error" in r) { h.ui.notify(r.error); return; }
    h.apply({ label, groups: r.groups.length ? r.groups : null, ...(select ? { select } : {}) });
  };
  const live = (): readonly DiagramGroup[] => (h.now() ?? cur).groups ?? [];
  switch (command) {
    case "groupLayout": {
      if (h.selected.length < 2) { h.ui.notify("Select two or more nodes to group them for layout."); return; }
      const title = await h.ui.input({ title: "Group for Layout", prompt: "Title of the group (optional; drawn with its outline)" });
      if (title === undefined) return;
      const shape = await h.ui.pick(ARRANGEMENTS.map((a) => ({ label: a.label, description: a.order === "given" ? "in the order selected" : "ordered to cross fewer lines", value: a })), { title: "Group for Layout", placeHolder: "How are the nodes arranged?" });
      if (!shape) return;
      const order = await h.ui.pick(ORDER_ITEMS.map((o) => ({ ...o, description: o.value === shape.value.order ? "default" : "" })), { title: "Group for Layout", placeHolder: "In which order?" });
      if (!order) return;
      const now = h.now() ?? cur;
      finish("Group for Layout", groupSelection(now.groups ?? [], h.selected, { title, algorithm: shape.value.algorithm, order: order.value, nodeIds: now.nodes.map((n) => n.id) }), h.selected);
      return;
    }
    case "addToGroup": {
      if (!h.selected.length) { h.ui.notify("Select the nodes to add to a group."); return; }
      if (!groups.length) { h.ui.notify("There is no group yet: choose Group for Layout first."); return; }
      const pick = await h.ui.pick(groups.map((g) => ({ label: groupName(g), description: `${g.members.length} member${g.members.length === 1 ? "" : "s"}`, id: g.id })), { title: "Add to Group", placeHolder: "Choose the group" });
      if (!pick) return;
      finish("Add to Group", addToGroup(live(), h.selected, pick.id), h.selected);
      return;
    }
    case "removeFromGroup": finish("Remove from Group", removeFromGroup(groups, h.selected), h.selected); return;
    case "ungroup": finish("Ungroup", ungroup(groups, h.selected), h.selected); return;
    case "renameGroup": {
      const g = arg?.group ? groups.find((x) => x.id === arg.group) : targetGroup(groups, h.selected);
      if (!g) { h.ui.notify("Select nodes of a group to rename it."); return; }
      const title = typeof arg?.title === "string" ? arg.title : await h.ui.input({ title: "Rename Group", prompt: "Title of the group (empty removes it)", value: g.title ?? "" });
      if (title === undefined) return;
      finish("Rename Group", renameGroup(live(), g.id, title), h.selected);
      return;
    }
    case "setGroupLayout": {
      const g = arg?.group ? groups.find((x) => x.id === arg.group) : targetGroup(groups, h.selected);
      if (!g) { h.ui.notify("Select nodes of a group to set how it is laid out."); return; }
      let patch: GroupLayoutPatch | undefined = arg && (arg.algorithm !== undefined || arg.direction !== undefined || arg.order !== undefined || arg.hull !== undefined) ? arg : undefined;
      if (!patch) {
        const what = await h.ui.pick([{ label: "Arrangement" }, { label: "Order" }, { label: "Direction" }, { label: "Outline" }], { title: `Set Group Layout: ${groupName(g)}`, placeHolder: "What do you change?" });
        if (!what) return;
        if (what.label === "Arrangement") {
          const a = await h.ui.pick(ARRANGEMENTS.map((x) => ({ label: x.label, value: x })), { title: "Arrangement", placeHolder: "How are the members arranged?" });
          if (!a) return;
          patch = { algorithm: a.value.algorithm, order: a.value.order === defaultOrder(a.value.algorithm) ? null : a.value.order };
        } else if (what.label === "Order") {
          const o = await h.ui.pick(ORDER_ITEMS, { title: "Order", placeHolder: "In which order are the members placed?" });
          if (!o) return;
          patch = { order: o.value };
        } else if (what.label === "Direction") {
          const d = await h.ui.pick(DIRECTION_ITEMS, { title: "Direction", placeHolder: "Which way does the group run?" });
          if (!d) return;
          patch = { direction: d.value };
        } else {
          const o = await h.ui.pick([{ label: "Draw while a member is selected", value: "none" as const }, { label: "Always draw (and export)", value: "dashed" as const }], { title: "Outline", placeHolder: "When is the outline of the group drawn?" });
          if (!o) return;
          patch = { hull: o.value };
        }
      }
      const { group: _g, title: _t, ...layout } = patch as GroupArg;
      finish("Set Group Layout", setGroupLayout(live(), g.id, layout), h.selected);
      return;
    }
    case "setLayoutStrategy": {
      const was = typeof cur.style?.layoutStrategy === "string" ? cur.style.layoutStrategy : "auto";
      const pick = await h.ui.pick(STRATEGY_CHOICES.map((s) => ({ label: s === "auto" ? "Automatic" : s, description: s === was ? "now" : "", value: s })), { title: "Set Layout Strategy", placeHolder: "How is the whole diagram arranged?" });
      if (!pick) return;
      h.apply({ label: "Set Layout Strategy", groups: cur.groups?.length ? cur.groups : null, strategy: pick.value === "auto" ? null : pick.value });
      return;
    }
    default: return;
  }
}
