/**
 * Find and replace over the model (D101). Names go through the same reference scan as the rename planner (one scan,
 * one parse per changed file and one resolution check for ALL matches, not one per match); documentation changes only
 * the text inside `doc` comments. The scope defaults to names.
 */

export type FindReplaceScope = "names" | "documentation" | "both";

export interface FindReplaceOptions {
  find: string;
  replace: string;
  /** Default `names`. */
  scope?: FindReplaceScope;
  matchCase?: boolean;
  wholeWord?: boolean;
}

/** One planned change, listed in the preview. */
export interface FindReplaceItem {
  /** Stable across preview and plan: `name:<qualified name or uri#offset>` or `doc:<uri>#<offset>`. */
  id: string;
  kind: "name" | "documentation";
  /** Qualified name (or description) of the element. */
  element: string;
  oldText: string;
  newText: string;
  uri: string;
  /** 0-based. */
  line: number;
}

export interface FindReplacePreview {
  ok: true;
  items: FindReplaceItem[];
  /** Matches in read-only (library) files, which are never changed. */
  skippedReadOnly: number;
  /** Files with syntax errors (or not yet checked) that hold matches and are skipped. */
  skippedFiles: string[];
  /** Open projects that depend on this one and follow the renamed names (references per project). */
  dependents?: import("./types.js").FollowedProject[];
  /** Why a dependent cannot follow: the replacement is then refused. */
  dependentsRefused?: string;
  /** Dependent projects that are not open and cannot follow. */
  notUpdated?: string[];
}

export interface FindReplaceRefusal {
  ok: false;
  reason: string;
  /** Name clashes found, one sentence each. */
  clashes?: string[];
}

export type FindReplaceResult = FindReplacePreview | FindReplaceRefusal;

