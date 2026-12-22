/**
 * Layout groups of a `.sysmld` file (add-layout-groups D210 to D212): types, the reading of what is usable,
 * the warnings, and the removal of nodes. Groups are view data: the top-level key `groups` and `style.layoutStrategy`.
 * A reader that does not know them keeps them (unknown keys are kept). No `vscode` import. The Rust twin is
 * `crates/sysml-core/src/diagram/groups.rs`; both have the same cases in their tests.
 */

export const GROUP_ALGORITHMS = ["layered", "columns", "tree", "radial", "stress", "grid"] as const;
export type GroupAlgorithm = (typeof GROUP_ALGORITHMS)[number];
export const GROUP_DIRECTIONS = ["down", "right", "left", "up"] as const;
export type GroupDirection = (typeof GROUP_DIRECTIONS)[number];
export const GROUP_HULLS = ["none", "dashed"] as const;
export type GroupHull = (typeof GROUP_HULLS)[number];

/** One group as stored. `members` are node ids and group ids (a group id as a member is nesting); a node or group is in at most one group. */
export interface DiagramGroup {
  id: string;
  title?: string;
  members: string[];
  /** Absent: the parent group's, else the diagram's. */
  layout?: { algorithm?: GroupAlgorithm; direction?: GroupDirection };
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
    const layout = { ...(oneOf(GROUP_ALGORITHMS, l.algorithm) ? { algorithm: l.algorithm } : {}), ...(oneOf(GROUP_DIRECTIONS, l.direction) ? { direction: l.direction } : {}) };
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
    for (const [what, v, ok] of [["layout.algorithm", l.algorithm, GROUP_ALGORITHMS], ["layout.direction", l.direction, GROUP_DIRECTIONS], ["hull", g.hull, GROUP_HULLS]] as const)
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

/**
 * The stored groups without the nodes in `gone` (D211): they leave their group, a group left empty is removed and leaves the
 * group that held it. Entries are kept as stored (also what this version does not know). Returns the same array when nothing
 * changes; undefined when no group is left. Rename and a model delete never call this: members are node ids.
 */
export function groupsWithout<T extends { id?: unknown; members?: unknown }>(groups: readonly T[] | undefined, gone: ReadonlySet<string>): T[] | undefined {
  if (!groups) return undefined;
  const members = (g: T): unknown[] | undefined => (Array.isArray(g.members) ? g.members : undefined);
  let list: T[] = groups.map((g) => (members(g)?.some((m) => typeof m === "string" && gone.has(m)) ? { ...g, members: members(g)!.filter((m) => !(typeof m === "string" && gone.has(m))) } : g));
  for (;;) {
    const empty = new Set(list.filter((g) => members(g)?.length === 0 && typeof g.id === "string").map((g) => g.id as string));
    if (!empty.size) break;
    list = list.filter((g) => !(typeof g.id === "string" && empty.has(g.id))).map((g) => (members(g)?.some((m) => typeof m === "string" && empty.has(m)) ? { ...g, members: members(g)!.filter((m) => !(typeof m === "string" && empty.has(m))) } : g));
  }
  if (list.length === groups.length && list.every((g, i) => g === groups[i])) return groups.length ? (groups as T[]) : undefined;
  return list.length ? list : undefined;
}

/** The document with the nodes in `gone` taken out of its groups (D211); the document itself when it has no groups. */
export function withoutGroupMembers<D extends { groups?: DiagramGroup[] }>(doc: D, gone: ReadonlySet<string>): D {
  if (!doc.groups) return doc;
  const { groups, ...rest } = doc;
  const kept = groupsWithout(groups, gone);
  return (kept ? { ...rest, groups: kept } : rest) as D;
}
