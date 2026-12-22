import type { FollowedProject } from "./types.js";
import type { SourceLocation } from "./types.js";

/** What deleting an element changes, before it is done (design D109). Read-only: nothing is planned or applied. */
export interface DeleteImpactReport {
  /** Open projects that depend on the element's project and use it (D247), each with its uses; absent with one project. */
  dependents?: FollowedProject[];
  /** Projects found in the workspace folders that are not loaded and depend on this one: they are not checked. */
  notUpdated?: string[];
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

/** The report as lines of text (the confirmation detail, and the tool's `text`). */
export function formatDeleteImpact(r: DeleteImpactReport): string {
  const out: string[] = [];
  const list = (xs: string[], n = 5) => xs.slice(0, n).join(", ") + (xs.length > n ? `, and ${xs.length - n} more` : "");
  out.push(`Direct: ${r.direct.ownedMembers.length ? `deletes ${r.direct.ownedMembers.length} owned element${r.direct.ownedMembers.length === 1 ? "" : "s"} (${list(r.direct.ownedMembers)})` : "owns nothing"}; ${r.direct.danglingReferences ? `${r.direct.danglingReferences} reference${r.direct.danglingReferences === 1 ? "" : "s"} elsewhere will no longer resolve` : (r.dependents?.length ? "no other reference in this project will dangle" : "no reference elsewhere will dangle")}${r.direct.unjudged ? `; ${r.direct.unjudged} mention${r.direct.unjudged === 1 ? "" : "s"} could not be checked` : ""}.`);
  const nodes = r.indirect.diagramNodes.reduce((n, d) => n + d.count, 0);
  const ind: string[] = [];
  if (nodes) ind.push(`${nodes} diagram node${nodes === 1 ? "" : "s"} in ${r.indirect.diagramNodes.length} diagram file${r.indirect.diagramNodes.length === 1 ? "" : "s"} are removed`);
  if (r.indirect.relationships.length) ind.push(`${r.indirect.relationships.length} relationship${r.indirect.relationships.length === 1 ? "" : "s"} lose an end (${list(r.indirect.relationships.map((s) => `\`${s}\``), 3)})`);
  if (r.indirect.satisfied.length) ind.push(`${r.indirect.satisfied.length} requirement${r.indirect.satisfied.length === 1 ? " is" : "s are"} no longer satisfied (${list(r.indirect.satisfied, 3)})`);
  out.push(`Indirect: ${ind.length ? ind.join("; ") : "none"}.`);
  return out.join("\n");
}
