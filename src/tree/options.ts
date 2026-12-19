/** Tree options (sort order, qualified names, relations branch). Pure: the VS Code settings are read in tree-provider.ts. */
import type { Element } from "../shared/model/types.js";

export type TreeSort = "source" | "alphabetical";

export interface TreeOptions {
  sort: TreeSort;
  qualifiedNames: boolean;
  relations: boolean;
  /** Root namespaces filter (D118); absent means shown. */
  rootNamespaces?: boolean;
  /** Structure branches under each element (D118): specializations, usages, type chain, inherited features, related elements. */
  structure?: boolean;
  /** Show the names an expression mentions in the Relations branch (D110); hidden by default. */
  expressionInternals: boolean;
}

export const DEFAULT_TREE_OPTIONS: TreeOptions = { sort: "source", qualifiedNames: false, relations: false, expressionInternals: false };

/** Setting keys below the `sysml.` section, in the order of TreeOptions. */
export const TREE_OPTION_KEYS = ["tree.sort", "tree.qualifiedNames", "tree.relations", "tree.expressionInternals"] as const;

/** Reads the options from a settings getter (`get(key, default)`), ignoring unknown values. */
export function readTreeOptions(get: <T>(key: string, fallback: T) => T): TreeOptions {
  const sort = get<string>("tree.sort", "source");
  return {
    sort: sort === "alphabetical" ? "alphabetical" : "source",
    qualifiedNames: get<boolean>("tree.qualifiedNames", false) === true,
    relations: get<boolean>("tree.relations", false) === true,
    expressionInternals: get<boolean>("tree.expressionInternals", false) === true,
  };
}

const collator = new Intl.Collator("en", { sensitivity: "base", numeric: true });

/** The siblings in display order. Stable, so same-name siblings keep source order and node ids stay valid. */
export function sortSiblings<T extends Element>(siblings: readonly T[], sort: TreeSort): T[] {
  if (sort === "source") return [...siblings];
  const key = (e: Element) => e.name ?? e.shortName ?? "";
  return [...siblings].sort((a, b) => collator.compare(key(a), key(b)));
}

/** The label of an element: its qualified name when the option is on and it has one. */
export function labelWith(e: Element, options: TreeOptions): string {
  if (options.qualifiedNames && e.qualifiedName) return e.qualifiedName;
  return e.name ?? e.shortName ?? "<unnamed>";
}

/** The relationships an element declares, one line each, for the Relations branch. */
export function relationLines(e: Element, options: Pick<TreeOptions, "relations" | "expressionInternals"> = { relations: true, expressionInternals: false }): string[] {
  const out: string[] = [];
  if (options.relations) relationOnly(e, out);
  if (options.expressionInternals) {
    const seen = new Set<string>();
    for (const r of e.expressionRefs ?? []) if (!seen.has(r.name)) { seen.add(r.name); out.push(`expression uses: ${r.name}`); }
  }
  return out;
}

function relationOnly(e: Element, out: string[]): void {
  for (const t of e.types) out.push(`type: ${t}`);
  for (const s of e.specializes) out.push(`specializes: ${s}`);
  for (const s of e.subsets) out.push(`subsets: ${s}`);
  for (const s of e.redefines) out.push(`redefines: ${s}`);
  for (const s of e.references) out.push(`references: ${s}`);
  if (e.ends.length > 0) out.push(`ends: ${e.ends.join(" → ")}`);
}
