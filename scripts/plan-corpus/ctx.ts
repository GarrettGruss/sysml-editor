// Shared context handed to the per-group corpus generators of scripts/dump-plan-edits.ts.
import type { ModelIndex } from "../../src/model/index.js";
import type { Element } from "../../src/shared/model/types.js";
import type { LoadedDiagram, PlanResult } from "../../src/edit/index.js";

export interface Ref {
  uri: string;
  qn: string;
  nth: number;
}
export interface E {
  el: Element;
  ref: Ref;
}
export interface Ctx {
  ix: ModelIndex;
  /** Index of the workspace in the corpus (use it as a rotation so the cases differ per workspace). */
  wsi: number;
  /** Workspace file text by uri. */
  texts: Map<string, string>;
  /** Every element with a qualified name (document order) with its reference; `named` drops imports and unnamed ones. */
  all: E[];
  named: E[];
  usages: E[];
  defs: E[];
  containers: E[];
  members: (x: E) => E[];
  lastWord: (e: Element) => string;
  choose: <T>(xs: T[], n: number, rotation: number) => T[];
  pick: <T>(xs: T[], n: number) => T[];
  /** The current element for a corpus element or a reference (the index is re-read, so call it inside `run`). */
  fresh: (t: E) => Element;
  freshRef: (r: Ref) => Element;
  /** Record a case of `op` on `target` (at most 14 cases per op over the whole corpus; later ones are dropped). `run` plans it with the TypeScript planner. */
  rec: (op: string, target: E, args: Record<string, unknown>, run: () => PlanResult) => void;
  /** The diagram files loaded for this workspace (none for most). */
  diagrams: LoadedDiagram[];
  /** Like `rec`, but the case replays with the workspace's diagram files loaded (the golden keeps `diagramUpdates`, `skippedDiagrams`, `sources`). At most `cap` cases per op. */
  recD: (op: string, target: E, args: Record<string, unknown>, run: () => PlanResult, cap?: number) => void;
  /** Like `recResult`, replayed with the diagram files loaded. */
  recResultD: (op: string, target: E, args: Record<string, unknown>, result: unknown) => void;
  /** Cases of `op` recorded so far. */
  count: (op: string) => number;
  /** Record a case whose result is not a plan (the golden stores it as `result`). */
  recResult: (op: string, target: E, args: Record<string, unknown>, result: unknown) => void;
}
