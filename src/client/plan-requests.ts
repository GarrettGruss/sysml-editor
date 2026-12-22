/**
 * The edit planner of the Rust server as the edit path of the extension (`sysml.core` rust, D133): intents become `model/plan`
 * requests, the answer becomes the plan the existing apply path takes (one workspace edit, saved at once, one undo step).
 * Pure: no `vscode` import, so it runs under Vitest.
 */
import type { LoadedDiagram } from "../shared/edit/rename.js";
import type { FollowedProject, PlanFailure, PlanOk, PlanResult } from "../shared/edit/types.js";

/** A planner operation (the `Op` of `crates/sysml-core/src/edit`), addressed by qualified name or stable ID. */
export type ServerIntent = { op: string } & Record<string, unknown>;

/** The answer of `model/plan`. */
export interface PlanResponse {
  /** The planner's reason; nothing may be changed. */
  refused?: string;
  /** A document the request named is at another version than the server holds. */
  stale?: boolean;
  /** The LSP WorkspaceEdit (`documentChanges` with the versions it was planned against). */
  edit?: { documentChanges: { textDocument: { uri: string; version: number | null }; edits: { range: unknown; newText: string }[] }[] };
  /** The plan in the shape of the extension's planner (UTF-16 offset edits, sources, diagram updates). */
  plan?: Omit<PlanOk, "ok">;
  /** Rename and delete: what the open dependent projects took (D247). */
  followed?: FollowedProject[];
  /** Dependent projects the server cannot reach (not loaded). */
  notUpdated?: string[];
  /** IDs of the elements the plan changes. */
  selection?: string[];
  description?: string;
}

export interface ModelDiagramResult {
  /** The version 2 diagram (a version 1 file is upgraded in memory). */
  diagram: Record<string, unknown>;
  migrated: boolean;
  unresolved: { key: string; hint: string }[];
  elements: Record<string, { kind: string; name: string | null; qualifiedName: string | null; uri: string }>;
  /** Server time of the request; the open phase log carries it. */
  server_ms: number;
}

export type RequestFn = <T>(method: string, params: unknown) => Promise<T>;

export function toPlanResult(r: PlanResponse): PlanResult {
  if (r.refused !== undefined) return { ok: false, reason: r.refused } satisfies PlanFailure;
  if (!r.plan) return { ok: false, reason: "The SysML server returned no plan." };
  const followed = r.followed ?? r.plan.followed;
  const notUpdated = r.notUpdated ?? r.plan.notUpdated;
  return { ...r.plan, ok: true, edits: r.plan.edits ?? [], description: r.plan.description ?? r.description ?? "Edit", ...(followed?.length ? { followed } : {}), ...(notUpdated?.length ? { notUpdated } : {}) };
}

/** Plans on the server. A version mismatch means the server had not yet seen the latest text: it is asked again. */
export class ServerPlanner {
  /** How many `model/plan` requests were sent (the integration test checks the server planned an edit). */
  count = 0;

  constructor(
    private readonly request: RequestFn,
    /** The versions of the open documents the client holds right now. */
    private readonly versions: () => Record<string, number>,
  ) {}

  /**
   * `project`: the root of the project the edited element belongs to, for a workspace with several (the server refuses a plan
   * that names nothing as `project-ambiguous`). `diagrams` also holds the diagram files of the projects that depend on it, so
   * a rename or delete can follow into their references.
   */
  async plan(intent: ServerIntent | ServerIntent[], diagrams: readonly LoadedDiagram[] = [], project?: string): Promise<PlanResult> {
    let last: PlanResponse = {};
    for (let attempt = 0; attempt < 3; attempt++) {
      this.count++;
      last = await this.request<PlanResponse>("model/plan", {
        intent,
        docVersions: this.versions(),
        diagrams: diagrams.map((d) => ({ uri: d.uri, text: d.text })),
        ...(project !== undefined ? { project } : {}),
      });
      if (!last.stale) return toPlanResult(last);
      await new Promise((r) => setTimeout(r, 50 * (attempt + 1)));
    }
    return { ok: false, reason: last.refused ?? "The document kept changing while the edit was being planned; try again." };
  }

  /** `model/preview`: a read-only report of the planner. */
  preview(params: object): Promise<unknown> {
    this.count++;
    return this.request<unknown>("model/preview", params);
  }

  diagram(uri: string): Promise<ModelDiagramResult> {
    return this.request<ModelDiagramResult>("model/diagram", { uri });
  }
}

// ---- intents the routed editors send ---------------------------------------------------------------------------

export interface PropertyChanges {
  name?: string;
  shortName?: string | null;
  multiplicity?: string | null;
  visibility?: "public" | "private" | "protected" | null;
  direction?: "in" | "out" | "inout" | null;
  documentation?: string | null;
}

const blank = (s: string | null | undefined): string | null => (s === undefined || s === null || s.trim() === "" ? null : s);

export function renameIntent(qn: string, newName: string): ServerIntent {
  return { op: "rename", id: qn, newName };
}

export function deleteIntent(qn: string): ServerIntent {
  return { op: "delete", id: qn };
}

/**
 * The planner operation for a change of exactly one property, or undefined when the change is one the server does not plan yet
 * (several properties together, a type, subsets, values, metadata): the TypeScript planner keeps those.
 */
export function propertyIntent(qn: string, changes: object): ServerIntent | undefined {
  const props = changes as Record<string, unknown> & PropertyChanges;
  const keys = Object.keys(props).filter((k) => props[k] !== undefined);
  if (keys.length !== 1) return undefined;
  switch (keys[0]) {
    case "name":
      return typeof props.name === "string" ? renameIntent(qn, props.name) : undefined;
    case "shortName":
      return { op: "setShortName", id: qn, shortName: blank(props.shortName) };
    case "multiplicity":
      return { op: "setMultiplicity", id: qn, multiplicity: blank(props.multiplicity) };
    case "visibility":
      return { op: "setVisibility", id: qn, visibility: props.visibility ?? null };
    case "direction":
      return { op: "setDirection", id: qn, direction: props.direction ?? null };
    case "documentation":
      return { op: "setDocumentation", id: qn, documentation: blank(props.documentation) };
    default:
      return undefined;
  }
}

export interface CreateSpec {
  kind: string;
  name?: string;
  shortName?: string;
  type?: string;
  multiplicity?: string;
  direction?: string;
  documentation?: string;
  ref?: boolean;
  target?: string;
  metadata?: unknown[];
  value?: unknown;
}

/** The create operation for a plain member (a kind, a name, and optionally a multiplicity or direction; a type is resolved by the TypeScript planner), else undefined. */
export function createIntent(ownerQn: string, spec: CreateSpec): ServerIntent | undefined {
  if (spec.kind === "start" || spec.kind === "done" || spec.ref || spec.documentation || spec.type?.trim() || spec.metadata?.length || spec.value !== undefined || spec.target !== undefined) return undefined;
  return {
    op: "create",
    owner: ownerQn,
    kind: spec.kind,
    ...(spec.name !== undefined ? { name: spec.name } : {}),
    ...(spec.shortName ? { shortName: spec.shortName } : {}),
    ...(spec.multiplicity ? { multiplicity: spec.multiplicity } : {}),
    ...(spec.direction ? { direction: spec.direction } : {}),
  };
}
