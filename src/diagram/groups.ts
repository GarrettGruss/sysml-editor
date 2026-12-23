/**
 * The editor's changes to layout groups (add-layout-groups D210, D217): make a group of the selected nodes, add to and remove from a group,
 * nest, dissolve, rename, and set the arrangement. Pure functions on the stored `groups`; each returns the new list or a refusal in words.
 * Groups are view data: nothing of the model changes. No `vscode` import.
 */
import type { DiagramDocument } from "../shared/diagram-format.js";
import { GROUP_ALGORITHMS, GROUP_DIRECTIONS, GROUP_ORDERS, groupsWithout, readGroups, type DiagramGroup, type GroupAlgorithm, type GroupDirection, type GroupOrder } from "../shared/diagram-groups.js";

export type GroupLabel = "Group for Layout" | "Add to Group" | "Remove from Group" | "Ungroup" | "Rename Group" | "Set Group Layout" | "Set Layout Strategy";
export type GroupResult = { groups: DiagramGroup[]; /** The group the change made or acted on. */ group?: string } | { error: string };

/** The arrangements the editor offers by name (D215); `order` is what the arrangement does unless told otherwise. */
export const ARRANGEMENTS: readonly { algorithm: GroupAlgorithm; label: string; order: GroupOrder }[] = [
  { algorithm: "row", label: "Row", order: "given" },
  { algorithm: "column", label: "Column", order: "given" },
  { algorithm: "grid", label: "Grid", order: "given" },
  { algorithm: "columns", label: "Several columns, along the lines", order: "auto" },
  { algorithm: "tree", label: "Tree", order: "auto" },
  { algorithm: "layered", label: "Layers, along the lines", order: "auto" },
  { algorithm: "radial", label: "Rings round a centre", order: "auto" },
  { algorithm: "stress", label: "Free, joined nodes close together", order: "auto" },
];
/** The arrangements of the whole diagram a user may store in `style.layoutStrategy` (D216), the names of the layout; `auto` clears it. */
export const STRATEGY_CHOICES: readonly { value: string; label: string }[] = [
  { value: "auto", label: "Automatic: the best of those that fit" },
  { value: "layered", label: "Layers, along the lines" },
  { value: "tree", label: "Tree" },
  { value: "two-sided", label: "Two facing columns" },
  { value: "hub", label: "Hub: one node, its partners round it" },
];

/** Why the arrangement of the whole diagram cannot be chosen, in words; undefined when it can. */
export function noStrategyReason(d: { kind: string; groups?: boolean; swimlanes?: boolean; pinned?: boolean }): string | undefined {
  if (d.kind === "sequence") return "A sequence diagram has its own arrangement.";
  if (d.swimlanes) return "The swimlanes arrange this diagram: hide them first.";
  if (d.groups) return "The layout groups arrange this diagram: ungroup them first.";
  if (d.pinned) return "Pinned nodes keep their place, so the diagram cannot be arranged as a whole: unpin them first.";
  return undefined;
}

export const defaultOrder = (a: GroupAlgorithm | undefined): GroupOrder => (a === "row" || a === "column" || a === "grid" ? "given" : "auto");

/** The group that lists `id` as a member. */
export const parentOf = (groups: readonly DiagramGroup[], id: string): DiagramGroup | undefined => groups.find((g) => g.members.includes(id));

/** The groups that hold `id`, innermost first. */
export function chainOf(groups: readonly DiagramGroup[], id: string): DiagramGroup[] {
  const out: DiagramGroup[] = [];
  for (let g = parentOf(groups, id); g && out.length < 100 && !out.includes(g); g = parentOf(groups, g.id)) out.push(g);
  return out;
}

/** The nodes of a group, nested groups included. */
export function nodesOf(groups: readonly DiagramGroup[], gid: string, seen = new Set<string>()): string[] {
  if (seen.has(gid)) return [];
  seen.add(gid);
  const g = groups.find((x) => x.id === gid);
  return g ? g.members.flatMap((m) => (groups.some((x) => x.id === m) ? nodesOf(groups, m, seen) : [m])) : [];
}

/** The innermost group that holds every one of `ids`. */
export function commonGroup(groups: readonly DiagramGroup[], ids: readonly string[]): DiagramGroup | undefined {
  if (!ids.length) return undefined;
  const [first, ...rest] = ids;
  return chainOf(groups, first!).find((g) => rest.every((i) => chainOf(groups, i).includes(g)));
}

/** What a group is called: its title, or `Group 1` for a group the editor made (`g1`) that has none. */
export const groupName = (g: DiagramGroup): string => g.title ?? (/^g\d+$/.test(g.id) ? `Group ${g.id.slice(1)}` : g.id);

/** The id of a new group: the first `g1`, `g2`, ... that no group or node has. */
export function newGroupId(groups: readonly DiagramGroup[], taken: Iterable<string> = []): string {
  const used = new Set<string>([...groups.map((g) => g.id), ...taken]);
  for (let i = 1; ; i++) if (!used.has(`g${i}`)) return `g${i}`;
}

/**
 * What a command on `ids` acts on: a node, or the outermost group whose nodes are all among `ids` (so choosing every member of a group
 * moves the group, and a group chosen with others nests). In the order of `ids`.
 */
export function unitsOf(groups: readonly DiagramGroup[], ids: readonly string[]): string[] {
  const picked = new Set(ids);
  const out: string[] = [];
  for (const id of ids) {
    let unit = id;
    for (const g of chainOf(groups, id)) {
      const nodes = nodesOf(groups, g.id);
      if (nodes.length && nodes.every((n) => picked.has(n))) unit = g.id;
      else break;
    }
    if (!out.includes(unit)) out.push(unit);
  }
  return out;
}

const only = (units: readonly string[], keep: ReadonlySet<string>): string[] => units.filter((u) => !keep.has(u));

/** Make a group of `ids`. A group chosen whole becomes a member (nesting); the nodes leave the groups they were in. */
export function groupSelection(groups: readonly DiagramGroup[], ids: readonly string[], opts: { title?: string; algorithm?: GroupAlgorithm; order?: GroupOrder; nodeIds?: Iterable<string> } = {}): GroupResult {
  if (ids.length < 2) return { error: "Select two or more nodes to group them for layout." };
  const units = unitsOf(groups, ids);
  if (units.length === 1 && groups.some((g) => g.id === units[0])) return { error: `These nodes are already the group ${groupName(groups.find((g) => g.id === units[0])!)}.` };
  const id = newGroupId(groups, opts.nodeIds);
  const parent = commonParent(groups, units);
  const at = parent ? parent.members.indexOf(units[0]!) : -1;
  const algorithm = opts.algorithm ?? "row";
  const layout = { algorithm, ...((opts.order ?? defaultOrder(algorithm)) !== defaultOrder(algorithm) ? { order: opts.order } : {}) };
  const group: DiagramGroup = { id, ...(opts.title?.trim() ? { title: opts.title.trim() } : {}), members: units, layout };
  let next = (groupsWithout(groups, new Set(units)) ?? []).map((g) => ({ ...g, members: [...g.members] }));
  const holder = parent ? next.find((g) => g.id === parent.id) : undefined;
  if (holder) {
    const before = parent!.members.slice(0, at).filter((m) => !units.includes(m)).length;
    holder.members.splice(before, 0, id);
  }
  next = [...next, group];
  return { groups: next, group: id };
}

/** The group that holds all of `units`, when they have the same one. */
function commonParent(groups: readonly DiagramGroup[], units: readonly string[]): DiagramGroup | undefined {
  const p = parentOf(groups, units[0]!);
  return p && units.every((u) => parentOf(groups, u) === p) ? p : undefined;
}

/** Move `ids` into the group `gid`, at its end. */
export function addToGroup(groups: readonly DiagramGroup[], ids: readonly string[], gid: string): GroupResult {
  const target = groups.find((g) => g.id === gid);
  if (!target) return { error: "That group no longer exists." };
  const units = unitsOf(groups, ids);
  if (units.some((u) => u === gid || chainOf(groups, gid).some((g) => g.id === u))) return { error: `A group cannot hold the group it is in: ${groupName(target)}.` };
  const move = only(units, new Set<string>(target.members));
  if (!move.length && units.every((u) => target.members.includes(u))) return { error: `Already in ${groupName(target)}.` };
  const rest = groupsWithout(groups, new Set(move)) ?? [];
  const next = rest.map((g) => (g.id === gid ? { ...g, members: [...g.members, ...move] } : { ...g, members: [...g.members] }));
  return next.some((g) => g.id === gid) ? { groups: next, group: gid } : { error: "That group no longer exists." };
}

/** Take `ids` (or the groups they are all of) out of their groups. A group left empty is removed. */
export function removeFromGroup(groups: readonly DiagramGroup[], ids: readonly string[]): GroupResult {
  // A group chosen whole that stands at the top is not taken out of anything: its members are.
  const units = unitsOf(groups, ids).flatMap((u) => (!parentOf(groups, u) && groups.some((g) => g.id === u) ? nodesOf(groups, u).filter((n) => ids.includes(n)) : [u])).filter((u) => parentOf(groups, u));
  if (!units.length) return { error: "None of the selected nodes is in a group." };
  return { groups: groupsWithout(groups, new Set(units)) ?? [] };
}

/** Dissolve the innermost group of each node of `ids`, or only the group `only` (a group selected by its outline): its members go to the group round it, or stand free. */
export function ungroup(groups: readonly DiagramGroup[], ids: readonly string[], only?: string): GroupResult {
  if (only !== undefined && !groups.some((g) => g.id === only)) return { error: "That group no longer exists." };
  const targets = only !== undefined ? [only] : [...new Set(ids.map((i) => chainOf(groups, i)[0]).filter((g): g is DiagramGroup => g !== undefined).map((g) => g.id))];
  if (!targets.length) return { error: "None of the selected nodes is in a group." };
  let next = groups.map((g) => ({ ...g, members: [...g.members] }));
  for (const gid of targets) {
    const g = next.find((x) => x.id === gid)!;
    const up = next.find((x) => x.members.includes(gid));
    if (up) up.members.splice(up.members.indexOf(gid), 1, ...g.members);
    next = next.filter((x) => x.id !== gid);
  }
  return { groups: next };
}

/** The group a rename or a layout change acts on: the innermost one that holds every selected node. */
export function targetGroup(groups: readonly DiagramGroup[], ids: readonly string[]): DiagramGroup | undefined {
  return commonGroup(groups, ids);
}

export function renameGroup(groups: readonly DiagramGroup[], gid: string, title: string): GroupResult {
  if (!groups.some((g) => g.id === gid)) return { error: "That group no longer exists." };
  const t = title.trim();
  return { groups: groups.map((g) => { if (g.id !== gid) return g; const { title: _t, ...rest } = g; return t ? { ...rest, title: t } : rest; }), group: gid };
}

export interface GroupLayoutPatch {
  algorithm?: GroupAlgorithm;
  /** `null`: back to the group round it, or the diagram's. */
  direction?: GroupDirection | null;
  order?: GroupOrder | null;
  hull?: "none" | "dashed";
}

/** Set the arrangement of `gid`. A value outside the lists is refused. */
export function setGroupLayout(groups: readonly DiagramGroup[], gid: string, patch: GroupLayoutPatch): GroupResult {
  if (!groups.some((g) => g.id === gid)) return { error: "That group no longer exists." };
  if (patch.algorithm !== undefined && !(GROUP_ALGORITHMS as readonly string[]).includes(patch.algorithm)) return { error: `Unknown arrangement ${String(patch.algorithm)}.` };
  if (typeof patch.direction === "string" && !(GROUP_DIRECTIONS as readonly string[]).includes(patch.direction)) return { error: `Unknown direction ${patch.direction}.` };
  if (typeof patch.order === "string" && !(GROUP_ORDERS as readonly string[]).includes(patch.order)) return { error: `Unknown order ${patch.order}.` };
  return {
    group: gid,
    groups: groups.map((g) => {
      if (g.id !== gid) return g;
      const layout: NonNullable<DiagramGroup["layout"]> = { ...g.layout };
      if (patch.algorithm !== undefined) layout.algorithm = patch.algorithm;
      if (patch.direction === null) delete layout.direction; else if (patch.direction) layout.direction = patch.direction;
      if (patch.order === null) delete layout.order; else if (patch.order) layout.order = patch.order;
      const { layout: _l, hull: _h, ...rest } = g;
      const hull = patch.hull ?? g.hull;
      return { ...rest, ...(Object.keys(layout).length ? { layout } : {}), ...(hull === "dashed" ? { hull } : {}) };
    }),
  };
}

/** The groups a node is in, for a screen reader: `in group Intake of System`. */
export function groupSentence(groups: readonly DiagramGroup[], id: string): string | undefined {
  // A group with no title and no drawn outline only arranges other groups: its internal id is not said.
  const names = chainOf(groups, id).filter((g) => g.title !== undefined || g.hull === "dashed").map(groupName);
  return names.length ? `in group ${names.join(" of ")}` : undefined;
}

/**
 * The document with `groups` stored (null: none) and, when `strategy` is given, `style.layoutStrategy` set (null: removed). Undefined when
 * the groups are not a list of groups or nothing changes. Layout only.
 */
export function applyGroups(doc: DiagramDocument, groups: readonly DiagramGroup[] | null, strategy?: string | null): DiagramDocument | undefined {
  if (groups !== null && (!Array.isArray(groups) || readGroups(groups).length !== groups.length)) return undefined;
  if (strategy !== undefined && strategy !== null && typeof strategy !== "string") return undefined;
  const { groups: old, style, ...rest } = doc;
  let changed = JSON.stringify(old ?? null) !== JSON.stringify(groups?.length ? groups : null);
  let nextStyle = style;
  if (strategy !== undefined && (style?.layoutStrategy ?? null) !== strategy) {
    const { layoutStrategy: _s, ...others } = style ?? {};
    nextStyle = strategy === null ? others : { ...others, layoutStrategy: strategy };
    changed = true;
  }
  if (!changed) return undefined;
  return { ...rest, ...(groups?.length ? { groups: [...groups] } : {}), ...(nextStyle && Object.keys(nextStyle).length ? { style: nextStyle } : {}) } as DiagramDocument;
}
