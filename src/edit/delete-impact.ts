import type { ModelIndex } from "../model/index.js";
import type { Element } from "../shared/model/types.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { splitQualified } from "../shared/model/names.js";
import { describeDependents } from "./behavior.js";
import { referencesAfterDelete } from "./delete.js";
import { describeElement } from "./guard.js";
import type { LoadedDiagram } from "./rename.js";
import type { SourceLocation } from "./types.js";

/** What deleting an element changes, before it is done (design D109). Read-only: nothing is planned or applied. */
export interface DeleteImpactReport {
  /** The element, as the user knows it. */
  target: string;
  direct: {
    /** Qualified names (or kind and text) of the elements it owns, at any depth; they go with it. */
    ownedMembers: string[];
    /** The Rust server's count of elements that go with it, as the confirmation counts them (documentation, comments and imports included). */
    ownedCount?: number;
    /** References elsewhere that will no longer resolve. */
    danglingReferences: number;
    locations: SourceLocation[];
    /** Mentions that could not be judged (inside expressions). */
    unjudged: number;
  };
  indirect: {
    /** Diagram files that show the element or something it owns, with the node count. */
    diagramNodes: { uri: string; count: number }[];
    /** Relationship statements outside the element that connect it (connections, flows, successions, allocations, ...), as text. */
    relationships: string[];
    /** Requirements that stop being satisfied: `Requirement by element`. */
    satisfied: string[];
    /** The Rust server's list of the statements of a behavior node that are deleted with it. */
    deletedWith?: string[];
  };
}

const within = (e: Element, root: Element): boolean => {
  for (let x: Element | undefined = e; x; x = x.owner) if (x === root) return true;
  return false;
};

const slice = (index: ModelIndex, e: Element): string => {
  const t = index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset).replace(/\s+/g, " ").trim() ?? e.kind;
  return t.length > 70 ? t.slice(0, 67) + "..." : t;
};

const key = (s: string): string => splitQualified(s).join("\0");

/**
 * The direct effects (owned members that go with it, references that would dangle) and the indirect ones
 * (diagram nodes, relationships, requirements it satisfies) of deleting `el`. `diagrams` are the loaded diagram files to count nodes in.
 */
export function planDeleteImpact(index: ModelIndex, el: Element, diagrams: readonly LoadedDiagram[] = []): DeleteImpactReport {
  const owned: string[] = [];
  const walk = (e: Element) => {
    for (const m of e.members) {
      if (m.kind === "import" || m.kind === "doc" || m.kind === "comment") continue;
      owned.push(m.qualifiedName ?? `${m.kind} \`${slice(index, m)}\``);
      walk(m);
    }
  };
  walk(el);
  let remaining = { count: 0, locations: [] as SourceLocation[], unjudged: 0 };
  try {
    const r = referencesAfterDelete(index, el);
    remaining = { count: r.count, locations: r.locations, unjudged: r.unjudged ?? 0 };
  } catch {
    /* a hint */
  }
  const relationships: string[] = [];
  const satisfied: string[] = [];
  const visit = (e: Element) => {
    if (e.ends.length > 0 && !within(e, el) && e !== el) {
      const find = (t: string) => index.resolve(t, e) ?? (e.owner ? index.resolve(t, e.owner) : undefined);
      // `car.engine` names a feature of `car`: resolve the first segment, then each next one through the members (own or inherited via typing).
      const path = (t: string): Element[] => {
        // A dotted path is walked step by step even when the resolver reaches its last feature in one go: deleting `car`
        // affects `car.engine` although the resolved `engine` is declared in the type of `car`.
        if (!t.includes(".")) {
          const direct = find(t);
          return direct ? [direct] : [];
        }
        const [first, ...rest] = t.split(".");
        let cur = find(first!);
        const steps: Element[] = cur ? [cur] : [];
        for (const name of rest) {
          if (!cur) break;
          const at: Element = cur;
          cur = at.members.find((m) => m.name === name || m.shortName === name) ?? inheritedMembers(index, at).find((i) => i.member.name === name || i.member.shortName === name)?.member;
          if (cur) steps.push(cur);
        }
        return steps;
      };
      const hit = e.ends.map(path);
      const touches = (h: Element[]) => h.some((x) => within(x, el));
      if (hit.some(touches)) {
        relationships.push(slice(index, e));
        if (e.kind === "satisfy" && e.ends.length >= 2 && touches(hit[1]!)) satisfied.push(`${e.ends[0]} by ${e.ends[1]}`);
      }
    }
    e.members.forEach(visit);
  };
  for (const uri of index.uris()) index.getDocument(uri)?.model.roots.forEach(visit);
  try {
    for (const s of describeDependents(index, el)) if (!relationships.includes(s)) relationships.push(s);
  } catch {
    /* a hint */
  }
  const qn = el.qualifiedName;
  const diagramNodes: { uri: string; count: number }[] = [];
  if (qn !== undefined) {
    const base = key(qn);
    for (const { uri, doc } of diagrams) {
      if (!doc) continue;
      const count = doc.nodes.filter((n) => n.ref !== undefined && (key(n.ref) === base || key(n.ref).startsWith(base + "\0"))).length;
      if (count) diagramNodes.push({ uri, count });
    }
  }
  return {
    target: describeElement(el),
    direct: { ownedMembers: owned, danglingReferences: remaining.count, locations: remaining.locations, unjudged: remaining.unjudged },
    indirect: { diagramNodes, relationships, satisfied },
  };
}

/** The report as lines of text (the confirmation detail, and the tool's `text`). */
export function formatDeleteImpact(r: DeleteImpactReport): string {
  const out: string[] = [];
  const list = (xs: string[], n = 5) => xs.slice(0, n).join(", ") + (xs.length > n ? `, and ${xs.length - n} more` : "");
  out.push(`Direct: ${r.direct.ownedMembers.length ? `deletes ${r.direct.ownedMembers.length} owned element${r.direct.ownedMembers.length === 1 ? "" : "s"} (${list(r.direct.ownedMembers)})` : "owns nothing"}; ${r.direct.danglingReferences ? `${r.direct.danglingReferences} reference${r.direct.danglingReferences === 1 ? "" : "s"} elsewhere will no longer resolve` : "no reference elsewhere will dangle"}${r.direct.unjudged ? `; ${r.direct.unjudged} mention${r.direct.unjudged === 1 ? "" : "s"} could not be checked` : ""}.`);
  const nodes = r.indirect.diagramNodes.reduce((n, d) => n + d.count, 0);
  const ind: string[] = [];
  if (nodes) ind.push(`${nodes} diagram node${nodes === 1 ? "" : "s"} in ${r.indirect.diagramNodes.length} diagram file${r.indirect.diagramNodes.length === 1 ? "" : "s"} are removed`);
  if (r.indirect.relationships.length) ind.push(`${r.indirect.relationships.length} relationship${r.indirect.relationships.length === 1 ? "" : "s"} lose an end (${list(r.indirect.relationships.map((s) => `\`${s}\``), 3)})`);
  if (r.indirect.satisfied.length) ind.push(`${r.indirect.satisfied.length} requirement${r.indirect.satisfied.length === 1 ? " is" : "s are"} no longer satisfied (${list(r.indirect.satisfied, 3)})`);
  out.push(`Indirect: ${ind.length ? ind.join("; ") : "none"}.`);
  return out.join("\n");
}
