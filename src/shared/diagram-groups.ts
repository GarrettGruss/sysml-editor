/**
 * Layout groups of a `.sysmld` file (add-layout-groups D210 to D212): types, the reading of what is usable,
 * the warnings, and the removal of nodes. Groups are view data: the top-level key `groups` and `style.layoutStrategy`.
 * A reader that does not know them keeps them (unknown keys are kept). No `vscode` import. The Rust twin is
 * `crates/sysml-core/src/diagram/groups.rs`; both have the same cases in their tests.
 */

export const GROUP_ALGORITHMS = ["layered", "row", "column", "columns", "tree", "radial", "stress", "grid"] as const;
export type GroupAlgorithm = (typeof GROUP_ALGORITHMS)[number];
export const GROUP_DIRECTIONS = ["down", "right", "left", "up"] as const;
export type GroupDirection = (typeof GROUP_DIRECTIONS)[number];
export const GROUP_ORDERS = ["given", "auto"] as const;
export type GroupOrder = (typeof GROUP_ORDERS)[number];
export const GROUP_HULLS = ["none", "dashed"] as const;
export type GroupHull = (typeof GROUP_HULLS)[number];
/** The strategies of the automatic layout (D216); `style.layoutStrategy` and the `strategy` argument also take an algorithm and `auto`. */
export const LAYOUT_STRATEGIES = ["tree", "two-sided", "hub"] as const;
/** Whether `name` is something `style.layoutStrategy` may name: a strategy or an algorithm. */
export const isLayoutStrategy = (name: string): boolean => (LAYOUT_STRATEGIES as readonly string[]).includes(name) || (GROUP_ALGORITHMS as readonly string[]).includes(name);
/** The refusal for a strategy name that is none of them; the Rust core has the same words. */
export const unknownStrategy = (name: string): string => `Unknown strategy "${name}": use auto, ${[...LAYOUT_STRATEGIES, ...GROUP_ALGORITHMS].join(", ")}.`;

/** The refusal for a named strategy on a diagram that has (or gets) layout groups, which would win over it; the Rust core has the same words. */
export const GROUPS_WIN = "The diagram has layout groups, and they win over a strategy: pass `groups: []` with the strategy to remove them, or leave out `strategy`.";

/** One group as stored. `members` are node ids and group ids (a group id as a member is nesting); a node or group is in at most one group. */
export interface DiagramGroup {
  id: string;
  title?: string;
  members: string[];
  /**
   * Absent: the parent group's, else the diagram's. `order` `given` keeps the members in the listed order, `auto` lets the layout
   * order them so that fewer lines cross; absent it is `given` for `row`, `column` and `grid`, else `auto`.
   */
  layout?: { algorithm?: GroupAlgorithm; direction?: GroupDirection; order?: GroupOrder };
  /** `dashed` draws a dashed border with the title; default `none`. */
  hull?: GroupHull;
}

export type GroupProblemCode = "group-invalid" | "group-unknown-member" | "group-redundant-member" | "group-overlap" | "group-cycle";
export interface GroupProblem { group?: string; code: GroupProblemCode; message: string }

/** The shape the functions need of a diagram's nodes. */
export interface GroupNode { id: string; parent?: string }

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const oneOf = <T extends string>(list: readonly T[], v: unknown): v is T => typeof v === "string" && (list as readonly string[]).includes(v);

/** The groups of a file that have an id and a members list; an unknown algorithm, direction or hull is left out of the group, not an error. */
export function readGroups(raw: unknown): DiagramGroup[] {
  if (!Array.isArray(raw)) return [];
  const out: DiagramGroup[] = [];
  for (const g of raw) {
    if (!isObj(g) || typeof g.id !== "string" || g.id === "" || !Array.isArray(g.members)) continue;
    const l = isObj(g.layout) ? g.layout : {};
    const layout = { ...(oneOf(GROUP_ALGORITHMS, l.algorithm) ? { algorithm: l.algorithm } : {}), ...(oneOf(GROUP_DIRECTIONS, l.direction) ? { direction: l.direction } : {}), ...(oneOf(GROUP_ORDERS, l.order) ? { order: l.order } : {}) };
    out.push({ id: g.id, ...(typeof g.title === "string" ? { title: g.title } : {}), members: g.members.filter((m): m is string => typeof m === "string"), ...(Object.keys(layout).length ? { layout } : {}), ...(oneOf(GROUP_HULLS, g.hull) ? { hull: g.hull } : {}) });
  }
  return out;
}

/** What a layout may use of the groups (D212). */
export interface ResolvedGroups {
  /** The groups in use, in file order, each with the members that stand (node ids and ids of groups in use). */
  groups: DiagramGroup[];
  /** Groups that are not used, with the code that says why. */
  ignored: { group: string; code: GroupProblemCode }[];
  /** Members that are not in the diagram, or are listed with their own container, by group. */
  droppedMembers: { group: string; member: string; code: GroupProblemCode }[];
  problems: GroupProblem[];
}

/**
 * Decide which groups and members stand, in this order (D212): a repeated or invalid group is ignored (`group-invalid`),
 * a group that contains itself and every group on that cycle is ignored (`group-cycle`), a group that shares a member with
 * an earlier group in use is ignored (`group-overlap`), then a member that is not in the diagram (`group-unknown-member`)
 * or is listed with its own container (`group-redundant-member`) is dropped from its group.
 */
export function resolveGroups(rawGroups: unknown, nodes: readonly GroupNode[], style?: unknown): ResolvedGroups {
  const problems: GroupProblem[] = [];
  const warn = (group: string | undefined, code: GroupProblemCode, message: string) => void problems.push({ ...(group !== undefined ? { group } : {}), code, message });
  if (isObj(style) && style.layoutStrategy !== undefined && typeof style.layoutStrategy !== "string") warn(undefined, "group-invalid", "style.layoutStrategy must be a text.");
  const none: ResolvedGroups = { groups: [], ignored: [], droppedMembers: [], problems };
  if (rawGroups === undefined) return none;
  if (!Array.isArray(rawGroups)) { warn(undefined, "group-invalid", "groups must be a list."); return none; }
  const parent = new Map(nodes.map((n) => [n.id, n.parent] as const));
  const ids: string[] = [];
  const byId = new Map<string, DiagramGroup>();
  for (const g of rawGroups) {
    const id = isObj(g) && typeof g.id === "string" && g.id !== "" ? g.id : undefined;
    if (id === undefined) { warn(undefined, "group-invalid", "A group has no id."); continue; }
    if (!Array.isArray((g as Record<string, unknown>).members)) { warn(id, "group-invalid", `Group ${id} has no members list.`); continue; }
    if (byId.has(id) || parent.has(id)) { warn(id, "group-invalid", `Group id ${id} is used twice (by a group or a node); the later one is ignored.`); continue; }
    const l = isObj(g.layout) ? g.layout : {};
    for (const [what, v, ok] of [["layout.algorithm", l.algorithm, GROUP_ALGORITHMS], ["layout.direction", l.direction, GROUP_DIRECTIONS], ["layout.order", l.order, GROUP_ORDERS], ["hull", g.hull, GROUP_HULLS]] as const)
      if (v !== undefined && !oneOf(ok, v)) warn(id, "group-invalid", `Group ${id}: ${what} is not one of ${ok.join(", ")}.`);
    const [read] = readGroups([g]);
    ids.push(id);
    byId.set(id, read!);
  }
  const ignored = new Map<string, GroupProblemCode>();
  for (const id of ids) {
    const seen = new Set<string>();
    const stack = byId.get(id)!.members.filter((m) => byId.has(m));
    let cyclic = false;
    for (let m = stack.pop(); m !== undefined; m = stack.pop()) {
      if (m === id) { cyclic = true; break; }
      if (seen.has(m)) continue;
      seen.add(m);
      stack.push(...byId.get(m)!.members.filter((x) => byId.has(x)));
    }
    if (cyclic) { ignored.set(id, "group-cycle"); warn(id, "group-cycle", `Group ${id} contains itself; it is ignored.`); }
  }
  const owner = new Map<string, string>();
  for (const id of ids) {
    if (ignored.has(id)) continue;
    const members = byId.get(id)!.members;
    const taken = members.filter((m) => owner.has(m));
    if (taken.length) { ignored.set(id, "group-overlap"); warn(id, "group-overlap", `Group ${id} shares ${taken.join(", ")} with group ${owner.get(taken[0]!)}; it is ignored.`); continue; }
    for (const m of members) owner.set(m, id);
  }
  const droppedMembers: ResolvedGroups["droppedMembers"] = [];
  const groups: DiagramGroup[] = [];
  for (const id of ids) {
    if (ignored.has(id)) continue;
    const g = byId.get(id)!;
    const set = new Set(g.members);
    const members: string[] = [];
    for (const m of g.members) {
      if (!parent.has(m) && !byId.has(m)) { warn(id, "group-unknown-member", `Group ${id} lists ${m}, which is not a node or group of the diagram.`); droppedMembers.push({ group: id, member: m, code: "group-unknown-member" }); continue; }
      let hit: string | undefined;
      let up = parent.get(m);
      for (let i = 0; up !== undefined && i < 100; i++) { if (set.has(up)) { hit = up; break; } up = parent.get(up); }
      if (hit !== undefined) { warn(id, "group-redundant-member", `Group ${id} lists ${m} and its container ${hit}; ${m} is ignored.`); droppedMembers.push({ group: id, member: m, code: "group-redundant-member" }); continue; }
      members.push(m);
    }
    groups.push({ ...g, members });
  }
  // A group in use may name a group that is ignored: that member goes too.
  // A group left with no member after that is not used either.
  let live = new Set(groups.map((g) => g.id));
  for (let again = true; again; ) {
    for (const g of groups) g.members = g.members.filter((m) => !byId.has(m) || live.has(m));
    const empty = groups.filter((g) => g.members.length === 0);
    again = empty.length > 0;
    if (again) { for (const g of empty) groups.splice(groups.indexOf(g), 1); live = new Set(groups.map((g) => g.id)); }
  }
  return { groups, ignored: [...ignored].map(([group, code]) => ({ group, code })), droppedMembers, problems };
}

type StoredGroup = { id?: unknown; members?: unknown };
const membersOf = (g: StoredGroup): unknown[] => (isObj(g) && Array.isArray(g.members) ? g.members : []);

/**
 * The stored groups without the nodes in `gone` (D211): they leave their group, a group that this empties is removed and leaves
 * the group that held it. Everything else stays as stored (also a group that was empty before, and what this version does not
 * know). Returns the same array when nothing changes; undefined when no group is left. A rename never calls this: members are
 * node ids.
 */
export function groupsWithout<T extends StoredGroup>(groups: readonly T[] | undefined, gone: ReadonlySet<string>): T[] | undefined {
  if (!Array.isArray(groups)) return groups as T[] | undefined;
  let list = groups as T[];
  for (let out: ReadonlySet<unknown> = gone; out.size; ) {
    const emptied = new Set<unknown>();
    if (!list.some((g) => membersOf(g).some((m) => out.has(m)))) break;
    const next: T[] = [];
    for (const g of list) {
      const members = membersOf(g).filter((m) => !out.has(m));
      if (members.length === membersOf(g).length) next.push(g);
      else if (members.length) next.push({ ...g, members });
      else emptied.add(g.id);
    }
    // A repeated id still names the other group that has it.
    for (const g of next) emptied.delete(isObj(g) ? g.id : undefined);
    list = next;
    out = emptied;
  }
  return list.length ? list : undefined;
}

/**
 * Undo of `withoutGroupMembers` for the nodes in `back` (they are in `doc` again): each takes its old place in the group it had in
 * `before`, and a group that was removed with its last member comes back. What changed since then stays: a node that is in a group
 * now is left there.
 */
export function withGroupMembers<D extends { groups?: DiagramGroup[] }>(doc: D, before: readonly DiagramGroup[] | undefined, back: ReadonlySet<string>): D {
  if (!Array.isArray(before) || !back.size) return doc;
  const list: DiagramGroup[] = Array.isArray(doc.groups) ? [...doc.groups] : [];
  const owned = new Set(list.flatMap((g) => membersOf(g)));
  const has = (id: unknown) => list.some((g) => isObj(g) && g.id === id);
  let returned: ReadonlySet<unknown> = back;
  for (let i = 0; returned.size && i < 100; i++) {
    const again = new Set<unknown>();
    for (const g of before) {
      const old = membersOf(g);
      const add = old.filter((m) => returned.has(m) && !owned.has(m)) as string[];
      if (!add.length) continue;
      for (const m of add) owned.add(m);
      if (!has(g.id)) {
        const at = before.slice(0, before.indexOf(g)).reduceRight((r, p) => (r ? r : list.findIndex((x) => isObj(x) && x.id === p.id) + 1), 0);
        list.splice(at, 0, { ...g, members: add });
        again.add(g.id);
        continue;
      }
      const k = list.findIndex((x) => isObj(x) && x.id === g.id);
      const members = [...(membersOf(list[k]!) as string[])];
      for (const m of add) {
        // After the nearest member that stood before it.
        const at = old.slice(0, old.indexOf(m)).reduceRight<number>((r, p) => (r ? r : members.indexOf(p as string) + 1), 0);
        members.splice(at, 0, m);
      }
      list[k] = { ...list[k]!, members };
    }
    returned = again;
  }
  return list.length ? { ...doc, groups: list } : doc;
}

/** The document with the nodes in `gone` taken out of its groups (D211); the document itself when it has no groups. */
export function withoutGroupMembers<D extends { groups?: DiagramGroup[] }>(doc: D, gone: ReadonlySet<string>): D {
  if (!doc.groups) return doc;
  const { groups, ...rest } = doc;
  const kept = groupsWithout(groups, gone);
  return (kept ? { ...rest, groups: kept } : rest) as D;
}

/** What `joinGroup` and `readGroupsArgument` refuse with; the Rust core has the same words. */
export const noSuchGroup = (id: string): string => `There is no group "${id}" on this diagram; groups are set with the \`groups\` argument of sysml_layout_diagram.`;

/**
 * Nodes that were added to a diagram join a group (D211): the group named by `group` (which must exist), else the innermost group that
 * holds every line partner of the node, when the partners are all in groups. A node that is in a group already stays there. The document
 * itself when nothing changes. `ids` are node ids; edges join node ids.
 */
export function joinGroup<D extends { groups?: DiagramGroup[]; edges: readonly { source: string; target: string }[] }>(doc: D, ids: readonly string[], group?: string): D {
  const list = doc.groups;
  if (!ids.length) return doc;
  if (group !== undefined && !list?.some((g) => g.id === group)) throw new Error(noSuchGroup(group));
  if (!list?.length) return doc;
  const next = list.map((g) => ({ ...g, members: [...g.members] }));
  const byId = new Map(next.map((g) => [g.id, g] as const));
  const owner = (m: string): DiagramGroup | undefined => next.find((g) => g.members.includes(m));
  /** The groups round a node or group, nearest first. */
  const chain = (m: string): DiagramGroup[] => { const out: DiagramGroup[] = []; for (let g = owner(m); g && !out.includes(g) && out.length < 100; g = owner(g.id)) out.push(g); return out; };
  let changed = false;
  for (const id of ids) {
    if (owner(id)) continue;
    let target: DiagramGroup | undefined = group !== undefined ? byId.get(group) : undefined;
    if (!target) {
      const partners = [...new Set(doc.edges.flatMap((e) => (e.source === id && e.target !== id ? [e.target] : e.target === id && e.source !== id ? [e.source] : [])))];
      const chains = partners.map(chain);
      // Every partner is in a group, and one of them holds all.
      if (partners.length && chains.every((c) => c.length)) target = chains[0]!.find((g) => chains.every((c) => c.includes(g)));
    }
    if (!target) continue;
    target.members.push(id);
    changed = true;
  }
  return changed ? { ...doc, groups: next } : doc;
}

/** The `groups` argument of sysml_layout_diagram: a list of `{ id, title?, members, layout?, hull? }`; refused with the reason when it is not (an empty list clears the groups). */
export function readGroupsArgument(raw: unknown): DiagramGroup[] {
  if (!Array.isArray(raw)) throw new Error("`groups` must be a list of { id, members, title?, layout?, hull? }; [] removes the groups.");
  const out = readGroups(raw);
  if (out.length !== raw.length) throw new Error("Every group needs an `id` (text) and `members` (a list of node ids and group ids).");
  const seen = new Set<string>();
  for (const g of out) { if (seen.has(g.id)) throw new Error(`Group id "${g.id}" is used twice.`); seen.add(g.id); }
  return out;
}
