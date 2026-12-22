/** Pure helpers for the interactive model edits (inputs, confirmation texts, completion). `vscode`-free. */
import { nameClash } from "../shared/edit/insert.js";
import type { FollowedProject, SourceLocation } from "../shared/edit/types.js";
import type { DeleteImpactReport } from "../shared/edit/delete-impact.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { readerFor, type ModelReader } from "../shared/model/reader.js";
import { ALL_KINDS, CASE_MEMBER_KINDS, CONTROL_KINDS, PORTION_KINDS, PSEUDO_KINDS, REQUIREMENT_PART_KINDS, USAGE_KINDS } from "./kinds.js";

export interface KindChoice {
  kind: string;
  label: string;
}

const LABELS: Record<string, string> = { package: "Package" };
export const kindLabel = (kind: string): string => LABELS[kind] ?? kind.charAt(0).toUpperCase() + kind.slice(1);

/** Why `name` cannot be used for a new or renamed member of `owner`, or undefined when it is fine. */
export function nameProblem(name: string, owner: Element | undefined, renaming?: Element, index?: ModelReader): string | undefined {
  if (name.trim() === "") return "Enter a name.";
  if (/[\u0000-\u001f\u007f]/.test(name)) return "The name must be a single line without control characters (tabs included).";
  const taken = owner?.members.find((m) => m !== renaming && m.kind !== "import" && (m.name === name || m.shortName === name));
  if (taken) return `${owner!.name ?? "The owner"} already has a member named '${name}'.`;
  // With the index, a name the owner inherits clashes too (the planner refuses it; the user sees why while typing).
  return index && owner ? nameClash(index, owner, [name], renaming) : undefined;
}

export interface DeleteImpact {
  /** Elements owned by the element, at any depth. */
  ownedMembers: number;
  /** References to it (or to what it owns) from outside it. */
  references: number;
  /** References that could not be judged. */
  unjudged: number;
  /** A few of the references, for the confirmation text. */
  locations: SourceLocation[];
  /** Successions, transitions, flows and message orderings that connect the element and are deleted with it (their text). */
  statements?: string[];
  /** The statement text of an unnamed element (a succession, transition or message). */
  label?: string;
  /** Uses in the open projects that depend on this one (D247). */
  dependents?: FollowedProject[];
  /** Dependent projects that are not loaded, so were not checked. */
  notUpdated?: string[];
}

/** The same summary from the server's delete-impact report (`sysml.core` rust): nothing is read from a TypeScript index. */
export function impactFromReport(report: DeleteImpactReport, el: Element, index: ModelReader): DeleteImpact {
  let label: string | undefined;
  const text = el.name === undefined ? index.getDocument(el.uri)?.text.slice(el.range.start.offset, el.range.end.offset).replace(/\s+/g, " ").trim() : undefined;
  if (text) label = text.length > 70 ? text.slice(0, 67) + "..." : text;
  return { ownedMembers: report.direct.ownedCount ?? report.direct.ownedMembers.length, references: report.direct.danglingReferences, unjudged: report.direct.unjudged, locations: report.direct.locations, statements: report.indirect.deletedWith ?? [], ...(label ? { label } : {}), ...(report.dependents?.length ? { dependents: report.dependents } : {}), ...(report.notUpdated?.length ? { notUpdated: report.notUpdated } : {}) };
}

/** `file.sysml:12` for a reference location. */
export function spot(l: SourceLocation): string {
  const base = l.uri.split(/[?#]/, 1)[0]!.split("/").pop() ?? l.uri;
  let name = base;
  try {
    name = decodeURIComponent(base);
  } catch {
    /* keep the raw name */
  }
  return `${name}:${l.line + 1}`;
}

export function confirmationText(el: Element, impact: DeleteImpact): { message: string; detail: string } {
  const what = el.name === undefined && impact.label ? `${el.kind} \`${impact.label}\`` : `${el.kind} '${el.name ?? "(unnamed)"}'`;
  const bits: string[] = [];
  if (impact.ownedMembers) bits.push(`It owns ${impact.ownedMembers} element${impact.ownedMembers === 1 ? "" : "s"}, which are deleted with it.`);
  if (impact.references) bits.push(`It is referenced in ${impact.references} place${impact.references === 1 ? "" : "s"} elsewhere${impact.locations.length ? ` (${impact.locations.slice(0, 3).map(spot).join(", ")}${impact.references > 3 ? ", ..." : ""})` : ""}; those references are left as they are and will no longer resolve.`);
  if (impact.unjudged) bits.push(`${impact.unjudged} other mention${impact.unjudged === 1 ? "" : "s"} of ${impact.unjudged === 1 ? "its name or a name inside it" : "these names"} (for example inside expressions) could not be checked, so ${impact.unjudged === 1 ? "it" : "they"} may also stop resolving.`);
  const stmts = impact.statements ?? [];
  if (stmts.length) bits.push(`It is connected by ${stmts.length} statement${stmts.length === 1 ? "" : "s"}, which ${stmts.length === 1 ? "is" : "are"} deleted with it: ${stmts.map((t) => `\`${t}\``).join(", ")}.`);
  const deps = impact.dependents ?? [];
  if (deps.length) {
    const left = deps.some((d) => d.uses > 0 || d.unjudged > 0 || (d.diagrams?.length ?? 0) > 0), imports = deps.some((d) => d.imports > 0);
    bits.push(`Other projects use it: ${listed(deps.map((d) => usedIn(d, deps)))}. ${imports ? "Its imports there are removed" : ""}${imports && left ? "; the other uses" : left ? "These uses" : ""}${left ? " stay and will no longer resolve" : ""}.`);
  }
  if (impact.notUpdated?.length) bits.push(`${notOpen(impact.notUpdated, "checked")}`);
  if (!bits.length) bits.push("Nothing else owns or references it.");
  return { message: `Delete ${what} from the model?`, detail: `${bits.join(" ")} The declaration is removed from the .sysml file and saved. Undo restores it.` };
}

const count = (n: number, one: string): string => `${n} ${one}${n === 1 ? "" : "s"}`;

/** `a`, `a and b`, `a, b and c`; of more than three the first three and how many follow. */
function listed(items: readonly string[]): string {
  const shown = items.length > 3 ? [...items.slice(0, 3), `${items.length - 3} more`] : items;
  return shown.length < 2 ? shown.join("") : `${shown.slice(0, -1).join(", ")} and ${shown[shown.length - 1]}`;
}

/** A project and what it holds of a renamed or deleted element: `app (2 references, 1 diagram)`; with its folder when the name is not unique. */
function usedIn(d: FollowedProject, all: readonly FollowedProject[]): string {
  const what = [[d.references, "reference"], [d.uses, "use"], [d.imports, "import"], [d.diagrams?.length ?? 0, "diagram"], [d.unjudged, "unchecked mention"]] as const;
  const name = all.some((x) => x !== d && x.name === d.name) ? `${d.name} in ${d.root}` : d.name;
  const parts = what.filter(([n]) => n > 0).map(([n, one]) => count(n, one));
  return parts.length ? `${name} (${parts.join(", ")})` : name;
}

const notOpen = (projects: readonly string[], done: string): string =>
  `Not ${done}, because ${projects.length === 1 ? "it is" : "they are"} not open as ${projects.length === 1 ? "a workspace folder" : "workspace folders"}: ${listed(projects)}.`;

/** What a rename or delete did in the projects that depend on the edited one, and whether something there needs a look. */
export function dependentsMessage(followed: readonly FollowedProject[], notUpdated: readonly string[]): { text: string; warn: boolean } | undefined {
  const bits: string[] = [];
  const updated = followed.filter((d) => d.references > 0 || d.imports > 0);
  const left = followed.filter((d) => d.uses > 0 || (d.references === 0 && (d.diagrams?.length ?? 0) > 0));
  const unread = followed.filter((d) => (d.filesNotExamined?.length ?? 0) > 0 || (d.skippedDiagrams?.length ?? 0) > 0);
  const unjudged = followed.reduce((n, d) => n + d.unjudged, 0);
  const only = (d: FollowedProject, keep: Partial<FollowedProject>): FollowedProject => ({ name: d.name, root: d.root, references: 0, uses: 0, imports: 0, unjudged: 0, ...keep });
  if (updated.length) bits.push(`Also updated: ${listed(updated.map((d) => usedIn(only(d, { references: d.references, imports: d.imports }), updated.filter((x) => x !== d))))}. One undo restores everything.`);
  if (left.length) bits.push(`No longer resolved in ${listed(left.map((d) => usedIn(only(d, { uses: d.uses, ...(d.diagrams ? { diagrams: d.diagrams } : {}) }), left.filter((x) => x !== d))))}.`);
  if (unjudged) bits.push(`${count(unjudged, "mention")} in ${listed(followed.filter((d) => d.unjudged > 0).map((d) => d.name))} could not be checked.`);
  if (unread.length) bits.push(`Some files in ${listed(unread.map((d) => d.name))} could not be read and were not updated.`);
  if (notUpdated.length) bits.push(notOpen(notUpdated, "updated"));
  return bits.length ? { text: bits.join(" "), warn: left.length + unjudged + unread.length + notUpdated.length > 0 } : undefined;
}

/** Whether Delete from Model needs to ask (owned members or references elsewhere). */
export const needsConfirmation = (i: DeleteImpact): boolean => i.ownedMembers > 0 || i.references > 0 || i.unjudged > 0 || (i.statements?.length ?? 0) > 0 || (i.dependents ?? []).some((d) => d.uses + d.imports + d.unjudged > 0 || (d.diagrams?.length ?? 0) > 0) || (i.notUpdated?.length ?? 0) > 0;

/** Declaration kinds of definitions that can type a usage kind (`part` is typed by `part def`). */
export function definitionKindFor(usageKind: string): string | undefined {
  const k = usageKind.replace(/^(abstract|ref|individual)\s+/, "");
  return USAGE_KINDS.includes(k) ? `${k} def` : undefined;
}

/** Qualified names of model elements that can type an element of this kind, filtered by `query`. */
export function typeCandidates(all: ModelReader, el: Element, query: string, limit = 40): { name: string; qualifiedName: string; library: boolean }[] {
  const index = readerFor(all, el); // types of the element's own project and its dependencies (D249)
  const want = definitionKindFor(el.kind);
  if (!want) return [];
  const q = query.trim().toLowerCase();
  const out: { name: string; qualifiedName: string; library: boolean }[] = [];
  for (const uri of index.uris()) {
    const doc = index.getDocument(uri);
    if (!doc) continue;
    const walk = (e: Element) => {
      if (e.kind === want && e.qualifiedName !== undefined && e.name !== undefined && (q === "" || e.name.toLowerCase().includes(q) || e.qualifiedName.toLowerCase().includes(q))) {
        out.push({ name: e.name, qualifiedName: e.qualifiedName, library: isLibraryUri(uri) });
      }
      for (const m of e.members) walk(m);
    };
    for (const r of doc.model.roots) walk(r);
  }
  out.sort((a, b) => Number(a.library) - Number(b.library) || a.name.localeCompare(b.name));
  return out.slice(0, limit);
}

export const ADD_KINDS: KindChoice[] = [...ALL_KINDS, ...CONTROL_KINDS, ...PSEUDO_KINDS, ...CASE_MEMBER_KINDS, ...REQUIREMENT_PART_KINDS, ...PORTION_KINDS].map((kind) => ({ kind, label: kindLabel(kind) }));
