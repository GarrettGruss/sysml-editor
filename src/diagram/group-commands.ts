/**
 * The layout group commands (add-layout-groups D217): Group for Layout, Add to Group, Remove from Group, Ungroup, Rename Group,
 * Set Group Layout and Set Layout Strategy. Group for Layout asks nothing; the others ask what they need. Each plans the new groups (`groups.ts`) and hands one
 * change to the editor, which lays the changed groups out and records both as one undo step. Layout edits only. No `vscode` import.
 */
import type { NodeCommand } from "../ui-gestures.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { GROUP_DIRECTIONS, type DiagramGroup, type GroupDirection, type GroupOrder } from "../shared/diagram-groups.js";
import { isFlagged } from "./style.js";
import { ARRANGEMENTS, STRATEGY_CHOICES, addToGroup, defaultOrder, groupName, groupSelection, noStrategyReason, removeFromGroup, renameGroup, setGroupLayout, targetGroup, ungroup, type GroupLabel, type GroupLayoutPatch, type GroupResult } from "./groups.js";

export const GROUP_COMMANDS: readonly NodeCommand[] = ["groupLayout", "addToGroup", "removeFromGroup", "ungroup", "renameGroup", "setGroupLayout", "setLayoutStrategy"];

/** What a command decided; the editor applies it as one edit, laid out at once. */
export interface GroupChange { label: GroupLabel; groups: DiagramGroup[] | null; /** `null` clears the stored strategy. */ strategy?: string | null; /** The node ids to select afterwards. */ select?: string[] }

/** The values Properties sends with a change of the arrangement. */
export type GroupArg = GroupLayoutPatch & { title?: string; group?: string; /** The arrangement of the whole diagram. */ strategy?: string };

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

const ORDER_ITEMS: readonly { label: string; value: GroupOrder }[] = [{ label: "In the order the nodes were selected", value: "given" }, { label: "Automatic, so that fewer lines cross", value: "auto" }];
const DIRECTION_ITEMS: readonly { label: string; value: GroupDirection | null }[] = [{ label: "Same as the diagram", value: null }, ...GROUP_DIRECTIONS.map((d) => ({ label: d[0]!.toUpperCase() + d.slice(1), value: d as GroupDirection | null }))];

export async function groupCommand(h: GroupHost, command: NodeCommand, arg?: GroupArg): Promise<void> {
  const cur = h.now() ?? h.doc;
  const groups = cur.groups ?? [];
  const finish = (label: GroupLabel, r: GroupResult, select?: string[]): void => {
    if ("error" in r) { h.ui.notify(r.error); return; }
    h.apply({ label, groups: r.groups.length ? r.groups : null, /* Groups win over a stored strategy, so they clear it. */ ...(r.groups.length && cur.style?.layoutStrategy !== undefined ? { strategy: null } : {}), ...(select ? { select } : {}) });
  };
  const live = (): readonly DiagramGroup[] => (h.now() ?? cur).groups ?? [];
  if (command !== "setLayoutStrategy" && (cur.kind === "sequence" || (cur.kind === "actionFlow" && cur.style?.swimlanes === true))) { h.ui.notify(cur.kind === "sequence" ? "A sequence diagram has no layout groups." : "Layout groups are not used while swimlanes are drawn: hide the swimlanes first."); return; }
  switch (command) {
    case "groupLayout": {
      if (h.selected.length < 2) { h.ui.notify("Select two or more nodes to group them for layout."); return; }
      // No question: a row in the order selected, which Properties (or Rename Group and Set Group Layout) changes afterwards.
      finish("Group for Layout", groupSelection(groups, h.selected, { nodeIds: cur.nodes.map((n) => n.id) }), h.selected);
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
    case "ungroup": finish("Ungroup", ungroup(groups, h.selected, arg?.group), h.selected); return;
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
      const { group: _g, title: _t, strategy: _s, ...layout } = patch as GroupArg;
      finish("Set Group Layout", setGroupLayout(live(), g.id, layout), h.selected);
      return;
    }
    case "setLayoutStrategy": {
      const reason = noStrategyReason({ kind: cur.kind, groups: !!cur.groups?.length, swimlanes: cur.kind === "actionFlow" && cur.style?.swimlanes === true, pinned: cur.nodes.some((n) => isFlagged(n, "pinned")) });
      if (reason) { h.ui.notify(reason); return; }
      const was = typeof cur.style?.layoutStrategy === "string" ? cur.style.layoutStrategy : "auto";
      const value = arg?.strategy ?? (await h.ui.pick(STRATEGY_CHOICES.map((s) => ({ ...s, description: s.value === was ? "now" : "" })), { title: "Set Layout Strategy", placeHolder: "How is the whole diagram arranged?" }))?.value;
      if (value === undefined || value === was || !STRATEGY_CHOICES.some((s) => s.value === value)) return;
      h.apply({ label: "Set Layout Strategy", groups: null, strategy: value === "auto" ? null : value });
      return;
    }
    default: return;
  }
}
