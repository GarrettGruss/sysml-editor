/**
 * `ModelService`: the one set of model-changing operations used by the tree, the diagram editor and
 * the agent tools. `vscode`-free core; a host applies the plans. It checks the inherited-feature
 * rule, calls the edit planner, applies ALL text edits of an operation as one workspace edit,
 * saves the touched files, and forces the resulting changes onto diagram files (design D6, D11, D18).
 */
import { escapeTerminator } from "../shared/terminator.js";
import type { ServerIntent } from "../client/plan-requests.js";
import { endOf, redefineArgs, ref, valueExpr } from "./server-ops.js";
import { logEvent, noopLogger, startTimer, type Logger } from "../logger.js";
import {
  buildDeclaration, planConnect, planConvert, planReplaceReference, planReverse, planDependency, planSpecialize, planRedefine, type RedefineSpec, planDeleteElement, planInsertMember, planRename, planSatisfy, planSetDocumentation,
  planSetMultiplicity, planSetShortName, planSetType, planSubset, planSetDirection, type ConnectorForm, validatePlan, planAddMetadata, planRemoveMetadata, planWithMetadata, planSetValue, planSetExpression, valueText, type MetadataValue, metadataParts, planAllocate, nameClash, insertWithImports, type MetadataSpec, type FlowSpec,
  sourceMatches, sourceOf, staleSources,
  detectIndentUnit, enclosingPackage, newCommentDecl, planAddParagraph, planAddSection, planDerivation, planMoveMember, positionBefore, planRemoveDerivation, planRemoveSatisfy,
  planRemoveVerify, planSetCommentBody, planVerify, type MoveTarget,
  freeNodeName, planAddConnectedNode, planAddPseudoNode, planAddStateAction, planSetStateAction, planRemoveStateAction, type StateActionKind, planAddMessage, planAddSuccession, planReconnect, planAddTransition, planDeleteBehavior, planSetTransition, type MessageSpec, type TransitionParts,
  planAddVariant, planCreateVariation, planMarkVariant, planSetVariant, planSetVariation, type VariationSpec,
  planInclude, planAddRequirementConstraint, planAddStakeholder, planAddFramedConcern, planFindReplace, previewFindReplace, planDuplicate, planExportPackage, planImportPackage, type ExportPackageOptions, planSetVisibility, planRedefinePath, planSetSubsetting, planSetRedefinition, resolveRedefinePath, parseShorthand, planDeleteImpact, type DeleteImpactReport, type DuplicateOptions, type FindReplaceOptions, type FindReplaceResult,
  type DiagramUpdate, type LoadedDiagram, type PlanOk, type PlanResult, type PlanSource, type RemainingReferences, type TextEdit, type UnjudgedReferences,
} from "../edit/index.js";
import { libraryRefusal } from "../tree/filters.js";
import { type ModelIndex } from "../model/index.js";
import { inheritedVia, locate } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { quoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { ALL_KINDS, DEFINITION_KINDS, USAGE_KINDS, allowedChildKinds, kindProblem } from "./kinds.js";
import { planFlow, planNest, relationshipKinds, type RelationshipKind } from "../edit/index.js";
import { composeChanges, perDiagramChange, nestChange, nameNodesChange, placeElementChange, placeNodeAndLineChange, reconnectChange, addStatementChange, removeEntriesChange, retargetChange, type DiagramChange, type Placement } from "./diagram-changes.js";
import { referenceFor } from "../diagram/resolve.js";
import { analyze, isSynthetic, virtualNode } from "../shared/model/behavior.js";
import { makeRecord, planRedo, planUndo, type EditRecord } from "./undo.js";

/** The refusal of a plan made elsewhere whose sources changed before it was applied. */
export const STALE_PLAN = "The document changed since the plan was made; nothing was changed. Call the tool again.";

export interface ElementInfo {
  uri: string;
  kind: string;
  name?: string;
  qualifiedName?: string;
}

export interface SourceSpot {
  uri: string;
  /** 0-based. */
  line: number;
  column: number;
}

export interface OpFailure {
  ok: false;
  reason: string;
  /** For syntax-error refusals: where the first error is ("Go to error"). */
  goToError?: SourceSpot;
  /** For refusals on inherited features: the declaring element ("Go to Definition"). */
  goToDefinition?: SourceSpot & { name: string };
}

export interface OpOk {
  ok: true;
  description: string;
  /** URIs of the `.sysml` files whose text changed (all saved). */
  files: string[];
  /** The element the operation created or changed, as it is after the edit. */
  element?: ElementInfo;
  /** Duplicate: the qualified names of the copies. */
  created?: string[];
  /** Rename: references updated (not counting the declaration) and references that could not be judged. */
  referencesUpdated?: number;
  unjudged?: UnjudgedReferences;
  /** Delete: references to the deleted element (or what it owned) that remain elsewhere. */
  remainingReferences?: RemainingReferences;
  /** Rename: diagram files that could not be parsed and were not updated. */
  skippedDiagrams?: string[];
  /** What the operation did to the text, for undo and redo. */
  record: EditRecord;
  /** What it forced on diagram files, if anything. */
  diagramChange?: DiagramChange;
  /** URIs of the diagram files written to disk. */
  diagramFiles: string[];
  /**
   * Set when the edit was applied but some documents could not be saved: they keep the edit as unsaved changes in
   * the editor. `unsaved` lists their URIs; the rest of `files` was saved.
   */
  saveError?: { unsaved: string[]; message: string };
  /** Diagram files a forced change could not be written to (`failed`) or did not apply to (`skipped`, e.g. a diagram with parse errors). */
  diagramProblems?: { failed: string[]; skipped: string[] };
  /** Closed diagram files that changed on disk after the plan was made and so were not updated. */
  diagramsChangedMeanwhile?: string[];
}

export type OpResult = OpOk | OpFailure;

/** `unsaved`: URIs of documents the edit was applied to but that could not be saved. */
export type ApplyOutcome = { ok: true; unsaved?: string[] } | { ok: false; stale: true } | { ok: false; stale?: false; reason: string };

/** What `ModelService` needs from its environment; the VS Code implementation is in `vscode-host.ts`. */
export interface ModelHost {
  readonly index: ModelIndex;
  /** What the service reads when it is set (the server's model with `sysml.core` rust, where the TypeScript index is never built). */
  readonly reader?: ModelReader;
  /** Make the index reflect the open editors, and wait until syntax details have settled. */
  sync(): Promise<void>;
  /** The text of a document as it is now (the open buffer, else the file). */
  currentText(uri: string): Promise<string | undefined>;
  /** The text of a diagram open in an editor as it is in memory (unsaved layout included); undefined when it is not open. */
  openDiagramText?(uri: string): string | undefined;
  /**
   * Apply the edits as ONE workspace edit if every edited document still has the text its `sources`
   * entry describes (`sourceMatches`), then save each touched document.
   */
  applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome>;
  /** Saved state of the diagram files that are not open in an editor (open ones follow renames themselves). */
  closedDiagrams(): Promise<LoadedDiagram[]>;
  /** In-memory state (unsaved changes included) of the diagrams open in editors; used by read-only reports. */
  openDiagrams?(): Promise<LoadedDiagram[]>;
  writeDiagramFiles(updates: readonly DiagramUpdate[]): Promise<void>;
  /** A server plan's nodes and lines to drop from the diagram open in an editor (in memory); false when it is not open. */
  followOpenDiagramItems?(uri: string, items: { nodes: readonly string[]; edges: readonly string[] }): Promise<false | { change?: DiagramChange }>;
  /** Create new `.sysml` files with this text (saved at once) and add them to the model; rejects when one exists. */
  createFiles?(files: readonly { uri: string; text: string; createOnly?: boolean }[]): Promise<void>;
  /** Delete files made by `createFiles` and drop them from the model. */
  removeFiles?(uris: readonly string[]): Promise<void>;
  /** Apply or revert a forced change on the matching diagram files. */
  forceDiagramChange(change: DiagramChange, mode: "apply" | "revert"): Promise<ForceOutcome>;
  /** Why a document must not be edited (outside every workspace folder, excluded by `sysml.exclude`, ...), or undefined. */
  editBlocker?(uri: string): string | undefined;
  /** URIs of the user library folders (setting `sysml.libraries.folders`, D118); files below them are read-only. */
  libraryFolders?(): string[];
  /** Show the user a warning, with an optional action (a VS Code command). */
  warn?(message: string, action?: { label: string; command: string }): void;
  /**
   * A model edit was made from a diagram: record one undo entry there, as soon as the text is changed. `result` settles
   * when the operation is complete (to a text-only result if it failed after the text was changed).
   */
  recordUndoEntry?(originDiagram: string, description: string, result: Promise<OpOk>): void;
  /**
   * A diagram open in the diagram editor takes the reference changes of a planned update into its in-memory document (its
   * unsaved layout is kept) instead of having its file rewritten. False when the diagram is not open; else what the open
   * diagram took (`change`, reverted by the edit's undo).
   */
  followOpenDiagram?(uri: string, text: string): Promise<false | { change?: DiagramChange }>;
  /**
   * Why a file must not be written, checked only when an edit is applied (it may resolve symlinks on disk, so it is not
   * part of `editBlocker`, which views ask on every render).
   */
  writeBlocker?(uri: string): string | undefined;
  /** With `sysml.core` rust: plan an operation on the server (`model/plan`); the plan is applied by `applyAndSave` like any other. */
  serverPlan?(intent: ServerIntent | ServerIntent[], diagrams: readonly LoadedDiagram[]): Promise<PlanResult>;
  /** With the Rust core: the text the server's model holds for a document (what a server plan was computed from). */
  planText?(uri: string): string | undefined;
  /**
   * With a planner that keeps its own copy of the text (the Rust server): wait until that copy of each document equals its
   * current text (a file changed on disk reaches the server through the file watcher, later than the disk read here).
   */
  catchUp?(uris: readonly string[]): Promise<void>;
  /** How many plans the server has made, and a note that an edit was planned locally (it must not happen with the Rust core). */
  /** With `sysml.core` rust: a read-only report of the planner (`model/preview`: find and replace list, delete impact). */
  serverPreview?(params: object): Promise<unknown>;
  serverPlanCount?(): number | undefined;
  noteLocalPlan?(description: string): void;
}

export interface ForceOutcome {
  /** URIs written. */
  written: string[];
  /** URIs where writing or applying threw. */
  failed: string[];
  /** URIs the change could not be applied to (the diagram has parse errors). */
  skipped: string[];
}

export interface Origin {
  /** URI of the diagram the edit is made from (it gets the undo entry). */
  diagram?: string;
  /** Correlation id of the session or tool call the edit belongs to (log lines only). */
  logId?: string;
}

/** The same owner: the element itself, or another declaration of the same name in the same file. */
const ownerIs = (a: Element, b: Element): boolean => a === b || (a.qualifiedName !== undefined && a.qualifiedName === b.qualifiedName && a.uri === b.uri);

export interface AddSpec {
  /** Declaration kind, e.g. `part`, `part def`, `port`. */
  kind: string;
  name?: string;
  shortName?: string;
  /** Qualified name or name of the type (usages only). */
  type?: string;
  multiplicity?: string;
  /** `in`, `out` or `inout` for a port, item or attribute usage. */
  direction?: "in" | "out" | "inout";
  /** The start of a state: the name of the state it leads into (default: the only or first state). */
  target?: string;
  documentation?: string;
  /** Add a `ref` usage (`ref part x : T;`) instead of an owned one. */
  ref?: boolean;
  /** Metadata usages written with the declaration. */
  metadata?: MetadataSpec[];
  /** Value of an attribute usage (`= value`): a string, number, boolean or `{ raw }`. */
  value?: MetadataValue;
}

export interface Properties {
  name?: string;
  shortName?: string | null;
  /** Qualified name or name; `null` removes the type. */
  type?: string | null;
  multiplicity?: string | null;
  /** `in`, `out` or `inout` of a port, item or attribute usage; `null` removes it. */
  direction?: "in" | "out" | "inout" | null;
  /** `public`, `private` or `protected`; `null` removes the keyword. */
  visibility?: "public" | "private" | "protected" | null;
  /** `:>` subsetting, a feature or several separated by commas; `null` is not supported (nothing is removed). */
  subsets?: string;
  /** `:>>` redefinition, a feature or several separated by commas. */
  redefines?: string;
  documentation?: string | null;
  /** Value of a usage; `null` removes it. */
  value?: MetadataValue | null;
  /** Expression text (D110): an attribute value, a constraint body, a succession or transition guard; empty removes a guard. */
  expression?: string;
  /** Metadata usages (`#Tag` or `@Annotation { attr = value; }`) to add. */
  addMetadata?: MetadataSpec[];
  /** Names of metadata usages to remove. */
  removeMetadata?: string[];
}

export interface Target {
  element: Element;
  /** The element it is shown in, when that is not its owner (the usage that inherits it). */
  context?: Element;
}

import { dependentsOf } from "../edit/index.js";
import { referenceKey as referenceKeyOf } from "../shared/reference-key.js";
const dependentStatements = dependentsOf;

/** Whether a dotted path such as `engine.power` names an inherited feature of `el` (design D109). */
const inheritedPath = (index: ModelIndex, el: Element, path: string): boolean => typeof resolveRedefinePath(index, el, path) !== "string";

const nameOfUri = (uri: string) => decodeURIComponent(uri.split(/[?#]/, 1)[0]!.split("/").pop() ?? uri);

const unsavedMessage = (unsaved: readonly string[]): string =>
  `The edit was applied, but ${unsaved.map(nameOfUri).join(", ")} could not be saved. ${unsaved.length === 1 ? "It keeps" : "They keep"} the change as unsaved edits in the editor; save ${unsaved.length === 1 ? "it" : "them"} to keep the change on disk.`;

const fail = (reason: string, extra: Partial<OpFailure> = {}): OpFailure => ({ ok: false, reason, ...extra });
const info = (e: Element): ElementInfo => ({ uri: e.uri, kind: e.kind, ...(e.name !== undefined ? { name: e.name } : {}), ...(e.qualifiedName !== undefined ? { qualifiedName: e.qualifiedName } : {}) });

/** The nearest element that owns both (never one of the two themselves). */
export function commonOwner(a: Element, b: Element): Element | undefined {
  const chain = new Set<Element>();
  for (let o = a.owner; o; o = o.owner) chain.add(o);
  for (let o = b.owner; o; o = o.owner) if (chain.has(o)) return o;
  return undefined;
}

export { ALL_KINDS, DEFINITION_KINDS, USAGE_KINDS, allowedChildKinds };

/** The message for an element that is no longer in the model: said once it really changed, and naming it. */
function gone(what: string, el?: Element | Target | string): string {
  const e = el !== undefined && typeof el !== "string" && "element" in el ? el.element : el;
  const name = typeof e === "string" ? e : e?.qualifiedName ?? e?.name;
  return `${what}${name ? ` (${name})` : ""} is no longer in the model: it was renamed, moved or deleted since it was read. Refresh and try again.`;
}

export class ModelService {
  /** Operations are serialised: two edits never plan against the same text at once. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(private readonly host: ModelHost, private readonly logger: Logger = noopLogger) {}

  private get index(): ModelIndex {
    // With a server reader the TypeScript planners are not used (the server plans), so only its read methods are called.
    return (this.host.reader ?? this.host.index) as ModelIndex;
  }

  /** Operations that were queued or are running, by the method that queued them (for hang diagnostics). */
  private readonly pending = new Map<number, { name: string; since: number }>();
  private opSeq = 0;

  /** What is queued or running now, oldest first, for a test or log that waits on the queue and must say what it waits for. */
  pendingOperations(): string[] {
    const now = Date.now();
    return [...this.pending.values()].map((p) => `${p.name} (${now - p.since} ms)`);
  }

  /** Resolves once every operation queued so far has finished (its diagram follow-up included). */
  idle(): Promise<void> {
    return this.queue.then(() => undefined);
  }

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const id = ++this.opSeq;
    const name = /at (?:async )?(?:ModelService\.)?([\w$.]+)/.exec(new Error().stack?.split("\n")[2] ?? "")?.[1] ?? "operation";
    this.pending.set(id, { name, since: Date.now() });
    const r = this.queue.then(fn, fn);
    this.queue = r.then(() => undefined, () => undefined).finally(() => this.pending.delete(id));
    return r;
  }

  /**
   * Whether a name not yet written anywhere resolves from `el` by walking the owner scopes (`G::v` for `v` in `G::w`). The server's
   * reader only knows names the server resolved for text that exists, so a name about to be written needs this.
   */
  private nameInScope(name: string, el: Element): boolean {
    if (this.index.findByQualifiedName(name).length) return true;
    for (let o = el.owner; o; o = o.owner) {
      if (o.qualifiedName !== undefined && this.index.findByQualifiedName(`${o.qualifiedName}::${name.replace(/\./g, "::")}`).length) return true;
    }
    return false;
  }

  /** The element as it is in the current model (it may have been re-parsed since the caller read it). */
  private fresh(el: Element): Element | undefined {
    const state = this.index.getDocument(el.uri);
    if (!state) return undefined;
    let root = el;
    while (root.owner) root = root.owner;
    if (state.model.roots.includes(root)) return el;
    if (el.qualifiedName !== undefined) return this.index.findByQualifiedName(el.qualifiedName).find((x) => x.kind === el.kind && x.uri === el.uri);
    // An unnamed element of another model of the same text (the Rust server's mirror, #536): the one declared at the same place.
    if (state.text === undefined) return undefined;
    const at = (list: readonly Element[]): Element | undefined => {
      for (const x of list) {
        if (x.kind === el.kind && x.range.start.offset === el.range.start.offset && x.range.end.offset === el.range.end.offset) return x;
        if (x.range.start.offset <= el.range.start.offset && el.range.end.offset <= x.range.end.offset) {
          const hit = at(x.members);
          if (hit) return hit;
        }
      }
      return undefined;
    };
    return at(state.model.roots);
  }

  private spot(uri: string): SourceSpot | undefined {
    const e = this.index.getDocument(uri)?.errors[0];
    return e ? { uri, line: e.line, column: e.column } : undefined;
  }

  private failure(reason: string, uris: string[]): OpFailure {
    for (const u of uris) {
      const s = this.spot(u);
      if (s && /syntax error/.test(reason)) return fail(reason, { goToError: s });
    }
    return fail(reason);
  }

  /** Why `uri` must not be edited: library content, not a file on disk, or what the host says (outside the workspace, excluded). */
  blockedReason(uri: string): string | undefined {
    const n = nameOfUri(uri);
    if (isLibraryUri(uri)) return `${n} is standard library content, which is read-only.`;
    const lib = libraryRefusal(uri, this.host.libraryFolders?.() ?? [], n);
    if (lib) return lib;
    if (!uri.startsWith("file:")) return `${n} is not a file on disk, so it cannot be edited.`;
    return this.host.editBlocker?.(uri);
  }

  private guard(uris: readonly string[], writing = false): OpFailure | undefined {
    for (const u of new Set(uris)) {
      const why = this.blockedReason(u) ?? (writing ? this.host.writeBlocker?.(u) : undefined);
      if (why) return fail(why);
    }
    return undefined;
  }

  private refuseUndo<T extends object>(what: string, reason: string, out: T): T & { warning: string } {
    this.warn(`${what}: ${reason} Nothing was changed.`);
    return { ...out, warning: reason };
  }

  /** With the Rust core: the server plans (`model/plan`); undefined with the TypeScript core. */
  private get srv(): ((op: ServerIntent | ServerIntent[], closed?: readonly LoadedDiagram[]) => Promise<PlanResult>) | undefined {
    const f = this.host.serverPlan;
    return f ? (op, closed = []) => f(op, closed) : undefined;
  }

  private warn(message: string, action?: { label: string; command: string }): void {
    this.host.warn?.(message, action);
  }

  /** Plan, apply, save and force diagram changes; re-plans once when the text changed in between. */
  private async run(
    plan: () => PlanResult | OpFailure | Promise<PlanResult | OpFailure>,
    after: (plan: PlanOk, ctx: { before: ReadonlyMap<string, string> }) => { element?: () => Element | undefined; change?: () => DiagramChange | undefined; extra?: Partial<OpOk> },
    origin: Origin | undefined,
    touched: () => string[],
  ): Promise<OpResult> {
    const blockedTarget = this.guard(touched());
    if (blockedTarget) return blockedTarget;
    const timer = startTimer(this.logger, "debug", "model.edit", {}, origin?.logId);
    for (let attempt = 0; attempt < 2; attempt++) {
      await this.host.sync();
      const planned = this.host.serverPlanCount?.();
      const p = await plan();
      if (!p.ok) return this.failure(p.reason, touched());
      if (planned !== undefined && !this.externalPlan && this.host.serverPlanCount!() === planned) this.host.noteLocalPlan?.(p.description);
      // A server plan may change diagram files only (the server's `sysml_add_to_diagram` placing a new element on a closed diagram).
      if (p.edits.length === 0 && !p.newFiles?.length && !(this.externalPlan && p.diagramUpdates?.length)) return fail("Nothing to change.");
      // Every file the plan writes must be one the model may edit (inside the workspace, not excluded or a library).
      const blocked = this.guard([...p.edits.map((e) => e.uri), ...(p.newFiles ?? []).map((f) => f.uri), ...(p.diagramUpdates ?? []).map((u) => u.uri)], true);
      if (blocked) return blocked;
      // The one staleness check: everything the plan read or edits must still have the text it was computed from.
      const sources = p.sources ?? [];
      // Documents that are written (and diagram files) are read from the host as they are now; the others
      // are compared with the model the plan was computed from.
      const present = new Map<string, string | undefined>();
      const written = new Set([...p.edits.map((e) => e.uri), ...(p.diagramUpdates?.map((u) => u.uri) ?? [])]);
      // A plan made against the open diagrams' memory (the content sent with the tool call) is checked against that memory.
      const now = async (u: string) => (this.memoryDiagrams ? this.host.openDiagramText?.(u) : undefined) ?? (await this.host.currentText(u));
      for (const s of sources) if (written.has(s.uri)) present.set(s.uri, await now(s.uri));
      // A file the plan creates does not exist yet: its source is the empty text (createFiles refuses one that exists).
      const created = new Set((p.newFiles ?? []).filter((f) => !written.has(f.uri)).map((f) => f.uri));
      const read = (u: string): string | undefined => (present.has(u) ? present.get(u) : (this.host.planText?.(u) ?? this.index.getDocument(u)?.text));
      const stale = staleSources((u) => read(u) ?? (created.has(u) ? "" : undefined), p);
      if (!p.sources || stale.length) {
        logEvent(this.logger, "warn", "model.plan.stale", { files: stale.map(nameOfUri), external: this.externalPlan });
        // The planner may have planned from text older than the file's: let it catch up before planning again.
        await this.host.catchUp?.([...sources.map((s) => s.uri), ...written]);
        continue;
      }
      const base = new Map<string, string>();
      for (const uri of new Set(p.edits.map((e) => e.uri))) {
        const t = present.get(uri) ?? this.index.getDocument(uri)?.text;
        if (t === undefined) return fail(`${nameOfUri(uri)} is not loaded, so it cannot be edited.`);
        base.set(uri, t);
      }
      const record = makeRecord(p.edits, base, p.newFiles);
      const hooks = after(p, { before: base });
      const made = p.newFiles ?? [];
      if (made.length) {
        if (!this.host.createFiles) return fail("This host cannot create files.");
        try {
          await this.host.createFiles(made);
        } catch (e) {
          return fail(`The new file could not be created: ${e instanceof Error ? e.message : String(e)}`);
        }
      }
      const outcome: ApplyOutcome = p.edits.length === 0 ? { ok: true } : await this.host.applyAndSave(p.edits, sources);
      if (!outcome.ok && made.length) await this.host.removeFiles?.(made.map((f) => f.uri));
      if (!outcome.ok && outcome.stale) {
        logEvent(this.logger, "warn", "model.apply.stale", { files: [...written].map(nameOfUri), external: this.externalPlan });
        await this.host.catchUp?.([...written]);
        continue;
      }
      if (!outcome.ok) return fail(outcome.reason);
      timer.end({ intent: p.description.slice(0, 80), files: [...base.keys()].map(nameOfUri), from: origin?.diagram ? nameOfUri(origin.diagram) : undefined });
      // From here the edit IS applied (documents that could not be saved keep it as unsaved changes): everything
      // that belongs to the operation still happens, and the result says what was and was not saved.
      // The undo entry exists from the moment the text changed: an Undo pressed while the diagram files are still being
      // updated must reverse this edit, not the one before it. Its undo runs after this operation (they are serialized).
      let settle!: (r: OpOk) => void;
      const done = new Promise<OpOk>((r) => (settle = r));
      if (origin?.diagram && p.edits.length > 0) this.host.recordUndoEntry?.(origin.diagram, p.description, done);
      try {
        const result = await this.finish(p, record, base, sources, outcome, hooks);
        settle(result);
        return result;
      } catch (e) {
        // The text edit is saved but the rest failed: Undo still reverts the text (there is no diagram part to revert).
        settle({ ok: true, description: p.description, files: [...base.keys()], record, diagramFiles: [] });
        this.warn(`${p.description}: the text was changed, but the diagrams could not be updated (${e instanceof Error ? e.message : String(e)}); they may not match the model.`);
        throw e;
      }
    }
    return fail("The file changed while the edit was being prepared, twice. Nothing was changed; try again.");
  }

  /** The rest of an applied edit: diagram files, forced diagram changes, the result and its warnings. */
  private async finish(
    p: PlanOk,
    record: EditRecord,
    base: ReadonlyMap<string, string>,
    sources: readonly PlanSource[],
    outcome: { unsaved?: string[] },
    hooks: { element?: () => Element | undefined; change?: () => DiagramChange | undefined; extra?: Partial<OpOk> },
  ): Promise<OpOk> {
    {
      const unsaved = outcome.unsaved ?? [];
      await this.host.sync();
      const diagramFiles: string[] = [];
      const changedMeanwhile: string[] = [];
      // A plan the server made against the open diagrams names what a delete drops from them.
      // What open diagrams take from a server plan is part of the edit: its undo reverts it with the text.
      const followed: DiagramChange[] = [];
      const took = (uri: string, f: false | { change?: DiagramChange } | undefined) => {
        if (f && f.change && this.externalPlan) {
          followed.push(f.change);
          this.followedUris.push(uri);
        }
        return f !== false && f !== undefined;
      };
      if (this.externalPlan) for (const it of p.diagramItems ?? []) took(it.uri, await this.host.followOpenDiagramItems?.(it.uri, it));
      if (p.diagramUpdates?.length) {
        // A closed diagram is only written when its file still has the text the update was computed from.
        const fresh: DiagramUpdate[] = [];
        for (const u of p.diagramUpdates) {
          if (took(u.uri, await this.host.followOpenDiagram?.(u.uri, u.text))) continue;
          const src = sources.find((x) => x.uri === u.uri);
          if (src && sourceMatches(src, await this.host.currentText(u.uri))) fresh.push(u);
          else changedMeanwhile.push(u.uri);
        }
        if (fresh.length) await this.host.writeDiagramFiles(fresh);
        diagramFiles.push(...fresh.map((u) => u.uri));
      }
      const el = hooks.element?.();
      const forced = hooks.change?.();
      let diagramProblems: { failed: string[]; skipped: string[] } | undefined;
      if (forced) {
        const f = await this.host.forceDiagramChange(forced, "apply");
        diagramFiles.push(...f.written);
        if (f.failed.length || f.skipped.length) diagramProblems = { failed: f.failed, skipped: f.skipped };
      }
      const change = perDiagramChange([...followed, ...(forced ? [forced] : [])], p.description);
      const files = [...base.keys(), ...(p.newFiles ?? []).map((f) => f.uri)];
      const result: OpOk = {
        ok: true,
        description: p.description,
        files,
        ...(el ? { element: info(el) } : {}),
        ...(p.unjudged ? { unjudged: p.unjudged } : {}),
        ...(p.created ? { created: p.created } : {}),
        ...(p.remainingReferences ? { remainingReferences: p.remainingReferences } : {}),
        ...(p.skippedDiagrams?.length ? { skippedDiagrams: p.skippedDiagrams } : {}),
        record,
        ...(change ? { diagramChange: change } : {}),
        diagramFiles,
        ...(unsaved.length ? { saveError: { unsaved, message: unsavedMessage(unsaved) } } : {}),
        ...(diagramProblems ? { diagramProblems } : {}),
        ...(changedMeanwhile.length ? { diagramsChangedMeanwhile: changedMeanwhile } : {}),
        ...hooks.extra,
      };
      this.noteUnsaved(unsaved);
      if (diagramProblems) {
        const names = [...diagramProblems.failed, ...diagramProblems.skipped].map(nameOfUri);
        this.warn(`${p.description}: ${names.length} diagram file${names.length === 1 ? "" : "s"} could not be updated (${names.join(", ")}); ${names.length === 1 ? "it" : "they"} may not match the model.`);
      }
      if (changedMeanwhile.length) {
        this.warn(`${p.description}: ${changedMeanwhile.map(nameOfUri).join(", ")} changed on disk while the edit was being made and ${changedMeanwhile.length === 1 ? "was" : "were"} not updated; ${changedMeanwhile.length === 1 ? "it" : "they"} may refer to the old name.`);
      }
      return result;
    }
  }

  /** The user is told which files could not be saved, with a "Save All" action. */
  private noteUnsaved(unsaved: readonly string[]): void {
    if (unsaved.length) this.warn(unsavedMessage(unsaved), { label: "Save All", command: "workbench.action.files.saveAll" });
  }

  // ---- inherited rule ------------------------------------------------------------------------

  /** Resolves once the index reflects the open editors. */
  ready(): Promise<void> {
    return this.host.sync();
  }

  /** The refusal for an edit of a feature that `t.context` only inherits, or undefined. */
  refuseIfInherited(t: Target, what: string): OpFailure | undefined {
    return this.inheritedRefusal(t, what);
  }

  /**
   * Refuse an edit of a feature that `target.context` only inherits, or of anything beneath such a feature
   * (an own member of an inherited feature is part of the definition that declares it).
   */
  private inheritedRefusal(t: Target, what: string): OpFailure | undefined {
    if (!t.context) return undefined;
    // A target built from another model of the same text (the server's mirror, #536) is looked up in this index: the walk compares by identity.
    const element = this.fresh(t.element) ?? t.element, context = this.fresh(t.context) ?? t.context;
    const via = inheritedVia(this.index, element, context);
    if (!via) return undefined;
    const from = via.declaredIn;
    const def = from.name ?? from.kind;
    const name = t.element.name ?? t.element.kind;
    const where = via.member === t.element ? `'${name}' is inherited` : `'${name}' lies beneath '${via.member.name ?? via.member.kind}', which is inherited`;
    const spot = { uri: from.uri, line: (from.nameRange ?? from.range).start.line, column: (from.nameRange ?? from.range).start.column, name: from.qualifiedName ?? def };
    return fail(
      `${where} from ${def}${from.qualifiedName ? ` (${from.qualifiedName})` : ""}, so it cannot be ${what} from ${t.context.qualifiedName ?? t.context.name ?? "this element"}. Change it in ${def} instead (Go to Definition); that changes every usage of ${def}.`,
      { goToDefinition: spot },
    );
  }

  /** Locate an element by qualified name, also through inheritance (`Model::vehicle1::engine`). */
  find(qualifiedName: string): Target | undefined {
    return locate(this.index, qualifiedName);
  }

  /**
   * A name declared in an enclosing namespace of `from` (innermost first). The server's model resolves only the names the
   * text already writes, so a new name typed by the user is looked up here.
   */
  private inScope(text: string, from: Element): Element | undefined {
    for (let o: Element | undefined = from.owner; o; o = o.owner) {
      if (o.qualifiedName === undefined) continue;
      const hit = this.index.findByQualifiedName(`${o.qualifiedName}::${text}`)[0];
      if (hit) return hit;
    }
    return undefined;
  }

  private resolveType(text: string, from: Element): Element | OpFailure {
    const direct = this.index.findByQualifiedName(text)[0] ?? this.index.resolve(text, from) ?? this.inScope(text, from) ?? (/^\w+$/.test(text) ? this.index.findByQualifiedName(`ScalarValues::${text}`)[0] : undefined);
    return direct ?? fail(`No element named '${text}' was found to use as a type.`);
  }

  // ---- operations ----------------------------------------------------------------------------

  addElement(owner: Element, spec: AddSpec, opts: Origin & { placement?: Omit<Placement, "diagram"> & { diagram?: string }; context?: Element; /** Insert just above this member of the owner (default: at the end). */ before?: Element } = {}): Promise<OpResult> {
    return this.serial(async () => {
      if (opts.context) {
        const refusal = this.inheritedRefusal({ element: owner, context: opts.context }, "extended");
        if (refusal) return refusal;
      }
      let created: Element | undefined;
      const ownerQn = owner.qualifiedName;
      const pre = new Map<string, number>();
      const sig = (m: Element) => `${m.kind}\0${m.name ?? ""}\0${m.ends.join("|")}`;
      let ownerNow: Element | undefined;
      const findOwner = (): Element | undefined => {
        if (ownerQn !== undefined) return this.index.findByQualifiedName(ownerQn).find((x) => x.uri === owner.uri && x.kind === owner.kind) ?? this.index.findByQualifiedName(ownerQn)[0];
        return this.fresh(owner);
      };
      return this.run(
        () => {
          ownerNow = findOwner();
          if (!ownerNow) return fail(gone("The element to add to", owner));
          const kindWrong = kindProblem(ownerNow, spec.kind, this.index);
          if (kindWrong) return fail(kindWrong);
          if (spec.kind === "start" || spec.kind === "done") {
            const into = spec.target !== undefined && spec.kind === "start" ? ownerNow.members.find((m) => m.name === spec.target) : undefined;
            if (spec.target !== undefined && spec.kind === "start" && !into) return fail(`${ownerNow.name ?? ownerNow.kind} has no member named '${spec.target}' for the start to lead into.`);
            // The server names the target state by its element id, not by its name.
            if (this.srv) return this.srv({ op: "addPseudoNode", owner: ref(ownerNow), kind: spec.kind, ...(into ? { target: ref(into) } : {}) });
            return planAddPseudoNode(this.index, ownerNow, spec.kind, into);
          }
          pre.clear();
          for (const m of ownerNow.members) pre.set(sig(m), (pre.get(sig(m)) ?? 0) + 1);
          let type: Element | string | undefined;
          if (spec.type !== undefined && spec.type.trim() !== "") {
            const t = this.resolveType(spec.type.trim(), ownerNow);
            if ("ok" in t) return t;
            type = t;
          }
          const memberSpec = { kind: spec.ref ? `ref ${spec.kind}` : spec.kind, ...(spec.name !== undefined ? { name: spec.name } : {}), ...(spec.shortName ? { shortName: spec.shortName } : {}), ...(type !== undefined ? { type } : {}), ...(spec.multiplicity ? { multiplicity: spec.multiplicity } : {}), ...(spec.direction ? { direction: spec.direction } : {}) };
          let at: import("../edit/body.js").InsertPosition = "end";
          if (opts.before) {
            const bef = this.fresh(opts.before);
            const pos = bef && bef.owner && ownerIs(bef.owner, ownerNow) ? positionBefore(this.index, bef) : undefined;
            if (pos === undefined || pos === "same") return fail("The member the new element should go above is no longer in that owner; nothing was changed.");
            at = pos;
          }
          if (spec.ref && !ownerNow.isDefinition && !ownerNow.isUsage) return fail("A ref usage can only be added to a definition or a usage.");
          if (this.srv) {
            if (spec.kind === "start" || spec.kind === "done") return this.srv({ op: "addPseudoNode", owner: ref(ownerNow), kind: spec.kind, ...(spec.target !== undefined ? { target: spec.target } : {}) });
            let position: unknown = "end";
            if (opts.before) {
              const i = ownerNow.members.findIndex((m) => m.qualifiedName !== undefined ? m.qualifiedName === opts.before!.qualifiedName : m.range.start.offset === opts.before!.range.start.offset);
              if (i < 0) return fail("The member the new element should go above is no longer in that owner; nothing was changed.");
              position = i === 0 ? "start" : { after: ref(ownerNow.members[i - 1]!) };
            }
            const kw = spec.ref ? `ref ${spec.kind}` : spec.kind;
            const base: ServerIntent = { op: "create", owner: ref(ownerNow), kind: kw, ...(spec.name !== undefined ? { name: spec.name } : {}), ...(spec.shortName ? { shortName: spec.shortName } : {}), ...(spec.type?.trim() ? { type: spec.type.trim(), resolveType: true } : {}), ...(spec.multiplicity ? { multiplicity: spec.multiplicity } : {}), ...(spec.direction ? { direction: spec.direction } : {}), ...(spec.documentation ? { documentation: spec.documentation } : {}), ...(spec.value !== undefined ? { value: valueExpr(spec.value) } : {}), position };
            return this.srv(spec.metadata?.length ? { op: "withMetadata", base, owner: ref(ownerNow), keyword: spec.kind, specs: spec.metadata } : base);
          }
          if (!spec.documentation && !spec.metadata?.length && spec.value === undefined) return planInsertMember(this.index, ownerNow, memberSpec, at);
          const b = buildDeclaration(this.index, ownerNow, memberSpec);
          if (!b.ok) return b;
          const clash = nameClash(this.index, ownerNow, [spec.name, spec.shortName]);
          if (clash) return fail(clash);
          const md = spec.metadata?.length ? metadataParts(this.index, ownerNow, spec.metadata) : undefined;
          if (md && !md.ok) return md;
          const unit = detectIndentUnit(this.index.getDocument(ownerNow.uri)?.text ?? "");
          const inner = [...(md?.body ?? [])];
          if (spec.documentation) inner.push(newCommentDecl("doc", escapeTerminator(spec.documentation.replace(/\r\n/g, "\n").trim()), "\n", ""));
          let decl = b.text;
          if (spec.value !== undefined) {
            const vt = valueText(spec.value);
            if (vt === undefined) return fail("The value is not valid (give a string, number, boolean or { raw: \"source text\" } without a semicolon).");
            decl = decl.replace(/;$/, ` = ${vt};`);
          }
          if (md?.prefix) decl = decl.replace(/^((?:public|private|protected)\s+)?(?:ref\s+)?/, (m) => m + md.prefix);
          if (inner.length) decl = decl.replace(/;$/, ` {\n${inner.map((x) => unit + x.split("\n").join("\n" + unit)).join("\n")}\n}`);
          const ins = insertWithImports(this.index, ownerNow, [decl], [...b.needs, ...(md?.needs ?? [])], at);
          if (!ins.ok) return ins;
          return validatePlan(this.index, { ok: true, edits: ins.edits, description: `Add ${spec.kind} ${spec.name ?? ""} to ${ownerNow.name ?? ownerNow.kind}`.replace(/\s+/g, " ") });
        },
        () => ({
          element: () => {
            const o = findOwner();
            if (spec.kind === "start" || spec.kind === "done") return o ? virtualNode(o, spec.kind) : undefined;
            created = o ? o.members.find((m) => !((pre.get(sig(m)) ?? 0) > 0) && sig(m).startsWith(`${spec.kind}\0${spec.name ?? ""}\0`)) : undefined;
            if (!created && o && spec.name !== undefined) created = o.members.find((m) => m.name === spec.name);
            return created;
          },
          ...(opts.placement?.diagram
            ? { change: () => placeElementChange(this.index, () => (spec.kind === "start" || spec.kind === "done" ? (findOwner() ? virtualNode(findOwner()!, spec.kind) : undefined) : created ?? findOwner()?.members.find((m) => m.name === spec.name)), { diagram: opts.placement!.diagram!, ...(opts.placement!.parentNode !== undefined ? { parentNode: opts.placement!.parentNode } : {}), ...(opts.placement!.x !== undefined ? { x: opts.placement!.x } : {}), ...(opts.placement!.y !== undefined ? { y: opts.placement!.y } : {}) }, `Add ${spec.name ?? spec.kind}`) }
            : {}),
        }),
        opts.diagram ? { diagram: opts.diagram } : undefined,
        () => [owner.uri],
      );
    });
  }

  deleteElement(t: Target, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      const refusal = this.inheritedRefusal(t, "deleted");
      if (refusal) return refusal;
      await this.host.sync();
      const first = this.fresh(t.element);
      const top = first?.qualifiedName !== undefined ? [first.qualifiedName] : [];
      // Unnamed statements (successions, transitions, messages) are found in diagrams by their locators.
      const keys: string[] = [];
      return this.run(
        () => {
          const el = this.fresh(t.element);
          if (!el) return fail(gone("The element", t.element));
          keys.length = 0;
          for (const d of [el, ...dependentStatements(this.index, el)]) {
            const ref = d.qualifiedName === undefined ? referenceFor(d, this.index) : undefined;
            if (ref) keys.push(referenceKeyOf(ref));
          }
          // Start, done and implied successions come from the client's behaviour analysis, not the server: refused as the planner does.
          const implied = isSynthetic(el) || (el.kind === "succession" && el.owner !== undefined && analyze(this.index, el.owner).successions.some((x) => x.statement === el && x.implied));
          if (this.srv && !implied) return this.srv({ op: "deleteBehavior", id: ref(el) });
          return planDeleteBehavior(this.index, el);
        },
        () => ({ ...(top.length || keys.length ? { change: () => removeEntriesChange(top, `Delete ${t.element.name ?? t.element.kind}`, keys) } : {}) }),
        origin,
        () => [t.element.uri],
      );
    });
  }

  rename(t: Target, newName: string, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      const refusal = this.inheritedRefusal(t, "renamed");
      if (refusal) return refusal;
      let updated = 0;
      return this.run(
        async () => {
          const el = this.fresh(t.element);
          if (!el) return fail(gone("The element", t.element));
          // Read inside the plan, so a re-plan sees the diagram files as they are now.
          const closed = await this.host.closedDiagrams();
          const r = this.srv ? await this.srv({ op: "rename", id: ref(el), newName }, closed) : planRename(this.index, el, newName, { diagrams: closed });
          if (r.ok) updated = Math.max(0, r.edits.length - 1);
          return r;
        },
        () => ({ element: () => this.relocateRenamed(t.element, newName), extra: {} }),
        origin,
        () => [t.element.uri],
      ).then((r) => (r.ok ? { ...r, referencesUpdated: updated } : r));
    });
  }

  /** Set while a plan made elsewhere is applied: it was planned by the server, not locally. */
  private externalPlan = false;
  /** Set while applying an external plan made against the open diagrams' content in memory (not their files). */
  private memoryDiagrams = false;
  /** The open diagrams the external plan being applied changed (they get its undo entry). */
  private followedUris: string[] = [];

  /**
   * Applies a plan made elsewhere (the Rust server, for a tool call of `sysml mcp`: reverse request `sysml/applyPlan`) through
   * the same path as every other edit: staleness check, new files (removed again if the edit fails), one saved workspace
   * edit, diagram files. A plan that is stale is not re-planned here; the caller is told to call the tool again.
   */
  applyExternalPlan(plan: PlanOk, opts: { place?: { diagram: string; created?: string }; memoryDiagrams?: boolean } = {}): Promise<OpResult> {
    return this.serial(async () => {
      let first = true;
      this.externalPlan = true;
      this.memoryDiagrams = opts.memoryDiagrams === true;
      this.followedUris = [];
      const place = opts.place;
      let created: Element | undefined;
      try {
        return await this.run(
          () => {
            if (!first) return fail(STALE_PLAN);
            first = false;
            return plan;
          },
          // With `place` (a diagram open in an editor) the inserted element is placed there by the editor's placement path, in
          // the same edit: the diagram gets the undo entry, which reverses the text and the node together.
          () =>
            place
              ? {
                  element: () => (created = insertedElement(this.index, plan.edits, place.created)),
                  change: () => {
                    if (!created) return undefined;
                    const label = `Add ${created.name ?? created.kind}`;
                    const at = placeElementChange(this.index, () => created, { diagram: place.diagram }, label);
                    return created.qualifiedName === undefined ? addStatementChange(this.index, () => created, at, label) : at;
                  },
                }
              : { extra: {} },
          place ? { diagram: place.diagram } : undefined,
          () => [],
        ).then((r) => {
          // A plan from no diagram that changed open ones: the undo entry goes on the first, so Undo there reverses text and diagram together.
          const at = this.followedUris[0];
          if (r.ok && !place && at !== undefined && r.record.after.size > 0) this.host.recordUndoEntry?.(at, r.description, Promise.resolve(r));
          return r;
        });
      } finally {
        this.externalPlan = false;
        this.memoryDiagrams = false;
      }
    });
  }

  /** The direct and indirect effects of deleting `el` (design D109); nothing is changed. Counts nodes in closed diagram files (as saved) and open ones (as in memory). */
  async deleteImpact(el: Element): Promise<DeleteImpactReport> {
    await this.host.sync();
    const fresh = this.fresh(el) ?? el;
    if (this.host.serverPreview) {
      const open = (await this.host.openDiagrams?.()) ?? [];
      const r = (await this.host.serverPreview({ kind: "deleteImpact", id: ref(fresh), diagrams: (await this.host.closedDiagrams()).map((d) => ({ uri: d.uri, text: d.text })), refs: open.map((d) => ({ uri: d.uri, refs: (d.doc?.nodes ?? []).flatMap((n) => (n.ref !== undefined ? [n.ref] : [])) })) })) as DeleteImpactReport & { refused?: string };
      if (r.refused !== undefined) throw new Error(r.refused);
      return r;
    }
    return planDeleteImpact(this.index, fresh, [...(await this.host.closedDiagrams()), ...((await this.host.openDiagrams?.()) ?? [])]);
  }

  /**
   * A shorthand label such as `name <short> :> sub : Type [0..*]` or `:>> redefined` (design D109): the parts it gives are set
   * through the property planners as one edit; a part that is absent is left as it is. A syntax error names the offending token and changes nothing.
   */
  applyShorthand(t: Target, label: string, origin?: Origin): Promise<OpResult> {
    const p = parseShorthand(label);
    if (!p.ok) return Promise.resolve(fail(`Cannot read the label: ${p.reason}${p.token ? ` (at \`${p.token}\`)` : ""} Nothing was changed.`));
    const v = p.value;
    return this.setProperties(t, {
      ...(v.name !== undefined ? { name: v.name } : {}),
      ...(v.shortName !== undefined ? { shortName: v.shortName } : {}),
      ...(v.type !== undefined ? { type: v.type } : {}),
      ...(v.multiplicity !== undefined ? { multiplicity: v.multiplicity } : {}),
      ...(v.subsets ? { subsets: v.subsets.join(", ") } : {}),
      ...(v.redefines ? { redefines: v.redefines.join(", ") } : {}),
    }, origin);
  }

  /** Find and Replace in Model: the list of planned changes (nothing is changed). */
  previewFindReplace(o: FindReplaceOptions): Promise<FindReplaceResult> {
    return this.serial(async () => {
      await this.host.sync();
      if (this.host.serverPreview) return (await this.host.serverPreview({ kind: "findReplace", options: o, diagrams: [] })) as FindReplaceResult;
      return previewFindReplace(this.index, o);
    });
  }

  /**
   * Apply a find and replace as ONE edit (one undo entry, saved at once): names (declarations, references and
   * diagram files) and, when asked, documentation text. `only` limits it to the checked items of the preview.
   */
  findReplace(o: FindReplaceOptions, only?: ReadonlySet<string>, origin?: Origin): Promise<OpResult> {
    return this.serial(() =>
      this.run(
        async () => (this.srv ? this.srv({ op: "findReplace", find: o.find, replace: o.replace, ...(o.scope ? { scope: o.scope } : {}), ...(o.matchCase !== undefined ? { matchCase: o.matchCase } : {}), ...(o.wholeWord !== undefined ? { wholeWord: o.wholeWord } : {}), ...(only ? { only: [...only] } : {}) }, await this.host.closedDiagrams()) : planFindReplace(this.index, o, { diagrams: await this.host.closedDiagrams(), ...(only ? { only } : {}) })),
        () => ({ extra: {} }),
        origin,
        () => [],
      ),
    );
  }

  private relocateRenamed(old: Element, newName: string): Element | undefined {
    if (old.qualifiedName === undefined) return undefined;
    const parts = old.qualifiedName.split("::");
    parts[parts.length - 1] = quoteName(newName);
    return this.index.findByQualifiedName(parts.join("::"))[0];
  }

  setProperties(t: Target, props: Properties, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      const what = props.name !== undefined ? "renamed" : props.type !== undefined ? "retyped" : "changed";
      const refusal = this.inheritedRefusal(t, what);
      if (refusal) return refusal;
      let updated: number | undefined;
      return this.run(
        async () => {
          const el = this.fresh(t.element);
          if (!el) return fail(gone("The element", t.element));
          if (this.srv) {
            // With the Rust core every change is a planner operation; several together are planned against the same text and merged by the server.
            const id = ref(el);
            const ops: ServerIntent[] = [];
            let closed: LoadedDiagram[] = [];
            if (props.name !== undefined && props.name !== el.name) {
              ops.push({ op: "rename", id, newName: props.name });
              closed = await this.host.closedDiagrams();
            }
            if (props.type !== undefined) {
              if (props.type === null || props.type.trim() === "") {
                if (el.types.length) ops.push({ op: "setType", id });
              } else {
                const ty = this.resolveType(props.type.trim(), el);
                if ("ok" in ty) return ty;
                if (!(el.typeNames.length === 1 && this.index.resolve(el.typeNames[0]!, el) === ty)) ops.push({ op: "setType", id, typeId: ref(ty) });
              }
            }
            if (props.multiplicity !== undefined) {
              const m = props.multiplicity === null || props.multiplicity.trim() === "" ? undefined : props.multiplicity;
              const norm = m === undefined ? undefined : "[" + m.trim().replace(/^\[|\]$/g, "").replace(/\s+/g, "") + "]";
              if (norm !== el.multiplicity) ops.push({ op: "setMultiplicity", id, multiplicity: m ?? null });
            }
            if (props.direction !== undefined && (props.direction ?? undefined) !== el.direction) ops.push({ op: "setDirection", id, direction: props.direction });
            if (props.visibility !== undefined && (props.visibility ?? undefined) !== el.visibility) ops.push({ op: "setVisibility", id, visibility: props.visibility });
            for (const [field, op, cur] of [["subsets", "setSubsetting", el.subsets], ["redefines", "setRedefinition", el.redefines]] as const) {
              const raw = props[field];
              if (raw === undefined) continue;
              const refs = raw.split(",").map((x) => x.trim()).filter((x) => x !== "");
              if (refs.join(",") === cur.join(",")) continue;
              const unresolved = refs.find((r) => this.index.resolve(r, el) === undefined && (el.owner ? this.index.resolve(r, el.owner) : undefined) === undefined && !inheritedPath(this.index, el, r) && !this.nameInScope(r, el));
              if (unresolved !== undefined) return fail(`'${unresolved}' does not resolve to a feature; nothing was changed.`);
              ops.push({ op, id, refs });
            }
            if (props.shortName !== undefined) {
              const sn = props.shortName === null || props.shortName === "" ? undefined : props.shortName;
              if (sn !== el.shortName) ops.push({ op: "setShortName", id, shortName: sn ?? null });
            }
            if (props.value !== undefined) ops.push({ op: "setValue", id, value: props.value });
            if (props.expression !== undefined) ops.push({ op: "setExpression", id, expression: props.expression });
            if (props.documentation !== undefined) {
              const d = props.documentation === null || props.documentation === "" ? undefined : props.documentation;
              if (!(d !== undefined && d.trim() === "" && !el.members.some((m) => m.kind === "doc")) && (d ?? "") !== (el.documentation ?? "")) ops.push({ op: "setDocumentation", id, documentation: d ?? null });
            }
            if (props.removeMetadata?.length) ops.push({ op: "removeMetadata", id, names: props.removeMetadata });
            if (props.addMetadata?.length) ops.push({ op: "addMetadata", id, specs: props.addMetadata });
            if (!ops.length) return fail("Nothing to change: the element already has these values.");
            const r = await this.srv(ops.length === 1 ? ops[0]! : ops, closed);
            if (r.ok && ops.some((o) => o.op === "rename")) updated = Math.max(0, r.edits.length - 1);
            return r;
          }
          const plans: PlanResult[] = [];
          if (props.name !== undefined && props.name !== el.name) {
            const closed = await this.host.closedDiagrams();
            const r = planRename(this.index, el, props.name, { diagrams: closed });
            if (r.ok) updated = Math.max(0, r.edits.length - 1);
            plans.push(r);
          }
          if (props.type !== undefined) {
            if (props.type === null || props.type.trim() === "") {
              if (el.types.length) plans.push(planSetType(this.index, el, undefined));
            } else {
              const ty = this.resolveType(props.type.trim(), el);
              if ("ok" in ty) return ty;
              if (!(el.typeNames.length === 1 && this.index.resolve(el.typeNames[0]!, el) === ty)) plans.push(planSetType(this.index, el, ty));
            }
          }
          if (props.multiplicity !== undefined) {
            const m = props.multiplicity === null || props.multiplicity.trim() === "" ? undefined : props.multiplicity;
            const cur = el.multiplicity;
            const norm = m === undefined ? undefined : "[" + m.trim().replace(/^\[|\]$/g, "").replace(/\s+/g, "") + "]";
            if (norm !== cur) plans.push(planSetMultiplicity(this.index, el, m));
          }
          if (props.direction !== undefined) {
            const d = props.direction === null ? undefined : props.direction;
            if (d !== el.direction) plans.push(planSetDirection(this.index, el, d));
          }
          if (props.visibility !== undefined) {
            const v = props.visibility === null ? undefined : props.visibility;
            if (v !== el.visibility) plans.push(planSetVisibility(this.index, el, v));
          }
          for (const [field, plan, cur] of [["subsets", planSetSubsetting, el.subsets], ["redefines", planSetRedefinition, el.redefines]] as const) {
            const raw = props[field];
            if (raw === undefined) continue;
            const refs = raw.split(",").map((x) => x.trim()).filter((x) => x !== "");
            if (refs.join(",") === cur.join(",")) continue;
            const unresolved = refs.find((r) => this.index.resolve(r, el) === undefined && (el.owner ? this.index.resolve(r, el.owner) : undefined) === undefined && !inheritedPath(this.index, el, r));
            if (unresolved !== undefined) return fail(`'${unresolved}' does not resolve to a feature; nothing was changed.`);
            plans.push(plan(this.index, el, refs));
          }
          if (props.shortName !== undefined) {
            const s = props.shortName === null || props.shortName === "" ? undefined : props.shortName;
            if (s !== el.shortName) plans.push(planSetShortName(this.index, el, s));
          }
          let leadingDoc: string[] = [];
          if (props.value !== undefined) plans.push(planSetValue(this.index, el, props.value === null ? undefined : props.value));
          if (props.expression !== undefined) plans.push(planSetExpression(this.index, el, props.expression));
          if (props.documentation !== undefined) {
            const d = props.documentation === null || props.documentation === "" ? undefined : props.documentation;
            const hasDoc = el.members.some((m) => m.kind === "doc" && m.range.start.offset >= (el.bodyRange?.start.offset ?? Infinity));
            // A new doc and new metadata go into the body together: two separate insertions would overlap.
            if (d !== undefined && d.trim() === "" && !hasDoc) { /* nothing to write */ } else if (d !== undefined && !hasDoc && props.addMetadata?.length) leadingDoc = [newCommentDecl("doc", escapeTerminator(d.replace(/\r\n/g, "\n").trim()), "\n", "")];
            else if ((d ?? "") !== (el.documentation ?? "")) plans.push(planSetDocumentation(this.index, el, d));
          }
          if (props.removeMetadata?.length) plans.push(planRemoveMetadata(this.index, el, props.removeMetadata));
          if (props.addMetadata?.length) plans.push(planAddMetadata(this.index, el, props.addMetadata, leadingDoc));
          if (!plans.length) return fail("Nothing to change: the element already has these values.");
          return this.merge(plans);
        },
        () => ({
          element: () => (props.name !== undefined && props.name !== t.element.name ? this.relocateRenamed(t.element, props.name) : this.fresh(t.element)),
          extra: {},
        }),
        origin,
        () => [t.element.uri],
      ).then((r) => (r.ok && updated !== undefined ? { ...r, referencesUpdated: updated } : r));
    });
  }

  /** Several plans for one element as one: their edits must not overlap. */
  private merge(plans: PlanResult[]): PlanResult {
    const edits: TextEdit[] = [];
    const descriptions: string[] = [];
    let diagramUpdates: DiagramUpdate[] | undefined;
    let unjudged: UnjudgedReferences | undefined;
    let skippedDiagrams: string[] | undefined;
    const sources: PlanSource[] = [];
    const reads = new Set<string>();
    for (const p of plans) {
      if (!p.ok) return p;
      edits.push(...p.edits);
      descriptions.push(p.description);
      if (p.diagramUpdates) diagramUpdates = p.diagramUpdates;
      if (p.unjudged) unjudged = p.unjudged;
      if (p.skippedDiagrams) skippedDiagrams = p.skippedDiagrams;
      sources.push(...(p.sources ?? []));
      for (const r of p.reads ?? []) reads.add(r);
    }
    const merged: PlanOk = { ok: true, edits, description: descriptions.join("; "), ...(diagramUpdates ? { diagramUpdates } : {}), ...(unjudged ? { unjudged } : {}), ...(skippedDiagrams ? { skippedDiagrams } : {}), sources, reads: [...reads] };
    return validatePlan(this.index, merged);
  }

  connect(owner: Element, source: Target | string, target: Target | string, opts: Origin & { metadata?: MetadataSpec[]; /** Doc text written in the statement's body. */ documentation?: string; /** `connect a to b;` (default), `interface a to b;` or `bind a = b;`. */ form?: ConnectorForm; placement?: Omit<Placement, "diagram"> & { diagram?: string } } = {}): Promise<OpResult> {
    const form = opts.form ?? "connect";
    return this.serial(async () => {
      let created: Element | undefined;
      const sig = (m: Element) => `${m.kind}\0${m.name ?? ""}\0${m.ends.join("|")}`;
      const pre = new Map<string, number>();
      const ownerQn = owner.qualifiedName;
      const findOwner = () => (ownerQn !== undefined ? this.index.findByQualifiedName(ownerQn).find((x) => x.uri === owner.uri) : this.fresh(owner));
      return this.run(
        () => {
          const o = findOwner();
          if (!o) return fail(gone("The element to add the connection to", owner));
          pre.clear();
          for (const m of o.members) pre.set(sig(m), (pre.get(sig(m)) ?? 0) + 1);
          const a = typeof source === "string" ? source : this.freshEnd(source, o);
          const b = typeof target === "string" ? target : this.freshEnd(target, o);
          if (typeof a !== "string" && !a) return fail(gone("The source of the connection", source));
          if (typeof b !== "string" && !b) return fail(gone("The target of the connection", target));
          if (this.srv) {
            const base = { op: "connect", owner: ref(o), a: endOf(a as Element | string), b: endOf(b as Element | string), form, ...(opts.documentation ? { documentation: opts.documentation } : {}) };
            return this.srv(opts.metadata?.length ? { op: "withMetadata", base, owner: ref(o), keyword: form, specs: opts.metadata } : base);
          }
          return planWithMetadata(this.index, o, planConnect(this.index, o, a as Element | string, b as Element | string, form, opts.documentation), form, opts.metadata ?? []);
        },
        () => ({
          element: () => {
            created = findOwner()?.members.find((m) => m.kind === form && !((pre.get(sig(m)) ?? 0) > 0));
            return created;
          },
          ...(opts.placement?.diagram
            ? { change: () => placeElementChange(this.index, () => created, { diagram: opts.placement!.diagram!, ...(opts.placement!.parentNode !== undefined ? { parentNode: opts.placement!.parentNode } : {}) }, form === "bind" ? "Bind" : form === "interface" ? "Interface" : "Connect") }
            : {}),
        }),
        opts.diagram ? { diagram: opts.diagram } : undefined,
        () => [owner.uri],
      );
    });
  }

  // ---- behaviour: successions, transitions, messages ------------------------------------------

  /** A statement written into `owner` (a succession, transition or message), placed on the diagram it was drawn on. */
  private statementIn(owner: Element, kind: string, plan: (o: Element) => PlanResult | OpFailure | Promise<PlanResult | OpFailure>, opts: Origin & { placement?: Omit<Placement, "diagram"> & { diagram?: string } }, label: string): Promise<OpResult> {
    return this.serial(async () => {
      let created: Element | undefined;
      const sig = (m: Element) => `${m.kind}\0${m.name ?? ""}\0${m.ends.join("|")}\0${this.index.getDocument(m.uri)?.text.slice(m.range.start.offset, m.range.end.offset) ?? ""}`;
      const pre = new Map<string, number>();
      const ownerQn = owner.qualifiedName;
      const findOwner = () => (ownerQn !== undefined ? this.index.findByQualifiedName(ownerQn).find((x) => x.uri === owner.uri && x.kind === owner.kind) ?? this.index.findByQualifiedName(ownerQn)[0] : this.fresh(owner));
      let named: NonNullable<PlanOk["namedNodes"]> = [];
      return this.run(
        async () => {
          const o = findOwner();
          if (!o) return fail(gone("The element to add to", owner));
          pre.clear();
          for (const m of o.members) pre.set(sig(m), (pre.get(sig(m)) ?? 0) + 1);
          const p = await plan(o);
          named = p.ok ? p.namedNodes ?? [] : [];
          return p;
        },
        () => ({
          element: () => {
            const seen = new Map<string, number>();
            created = findOwner()?.members.find((m) => {
              if (m.kind !== kind) return false;
              const k = sig(m);
              const n = (seen.get(k) ?? 0) + 1;
              seen.set(k, n);
              return n > (pre.get(k) ?? 0);
            });
            return created;
          },
          change: () => {
            const stmt = addStatementChange(this.index, () => created, opts.placement?.diagram ? placeElementChange(this.index, () => created, { diagram: opts.placement.diagram }, label) : undefined, label);
            // Nodes the statement named follow in the same change, before the statement's edge is placed.
            return named.length ? composeChanges(nameNodesChange(named, label), stmt, label) : stmt;
          },
        }),
        opts.diagram ? { diagram: opts.diagram } : undefined,
        () => [owner.uri],
      );
    });
  }

  /**
   * `first a then b;` in the nearest common owner of the two nodes: `owner` itself, or the action or state between
   * them that holds both. An end nested below that owner is written as a dotted path (`first a then group.b;`).
   */
  addSuccession(owner: Element, source: Element, target: Element, opts: Origin & { guard?: string; context?: Element; placement?: Omit<Placement, "diagram"> & { diagram?: string } } = {}): Promise<OpResult> {
    const o = this.commonOwner(owner, source, target, "succession", opts.context);
    if (typeof o === "string") return Promise.resolve(fail(o));
    return this.statementIn(o, "succession", (o2) => {
      const a = this.resolveNode(o2, source, "source"), b = this.resolveNode(o2, target, "target");
      if (typeof a === "string") return fail(a);
      if (typeof b === "string") return fail(b);
      if (this.srv) return this.srv({ op: "addSuccession", owner: ref(o2), source: endOf(a), target: endOf(b), ...(opts.guard !== undefined ? { guard: opts.guard } : {}) });
      return planAddSuccession(this.index, o2, a, b, opts.guard);
    }, opts, "Add succession");
  }

  /** `flow from a.x to b.y;` in `owner`: the ends are dotted paths to features (pins), written as given. */
  addFlow(owner: Element, from: string, to: string, opts: Origin & { placement?: Omit<Placement, "diagram"> & { diagram?: string }; name?: string; itemType?: string; documentation?: string; metadata?: MetadataSpec[] } = {}): Promise<OpResult> {
    return this.statementIn(owner, "flow", (o2) => {
      const spec: FlowSpec = { ...(opts.name ? { name: opts.name } : {}), ...(opts.documentation ? { documentation: opts.documentation } : {}) };
      const it = opts.itemType?.trim();
      if (it) spec.itemType = this.index.findByQualifiedName(it)[0] ?? this.index.resolve(it, o2) ?? it;
      if (this.srv) {
        const base = { op: "flow", owner: ref(o2), from, to, ...(opts.name ? { name: opts.name } : {}), ...(opts.documentation ? { documentation: opts.documentation } : {}), ...(it ? { itemType: endOf(spec.itemType as Element | string) } : {}) };
        return this.srv(opts.metadata?.length ? { op: "withMetadata", base, owner: ref(o2), keyword: "flow", specs: opts.metadata } : base);
      }
      return planWithMetadata(this.index, o2, planFlow(this.index, o2, from, to, spec), "flow", opts.metadata ?? []);
    }, opts, "Add flow");
  }

  /** `allocate source to target;` in `owner` (default: the package of the source), placed on the origin diagram. */
  allocate(source: Element, target: Element, owner?: Element, origin?: Origin, metadata: MetadataSpec[] = []): Promise<OpResult> {
    return this.statementOp(
      ["allocation"],
      () => {
        const f = [source, target, ...(owner ? [owner] : [])].map((e) => this.fresh(e));
        if (f.some((e) => !e)) return fail(gone("An element"));
        if (this.srv) {
          const base = { op: "allocate", source: ref(f[0]!), target: ref(f[1]!), ...(owner ? { owner: ref(f[2]!) } : {}) };
          return this.srv(metadata.length ? { op: "withMetadata", base, owner: ref((owner ? f[2]! : enclosingPackage(f[0]!.owner ?? f[0]!)) ?? f[0]!), keyword: "allocate", specs: metadata } : base);
        }
        return planWithMetadata(this.index, (owner ? f[2]! : enclosingPackage(f[0]!.owner ?? f[0]!)) ?? f[0]!, planAllocate(this.index, f[0]!, f[1]!, owner ? f[2]! : undefined), "allocate", metadata);
      },
      () => [source.uri, ...(owner ? [owner.uri] : [])],
      origin,
      "Allocation",
    );
  }

  /** `transition first a [accept T] [if g] [do e] then b;` in the nearest common owner of the two states (see `addSuccession`). */
  addTransition(owner: Element, source: Element, target: Element, parts: TransitionParts = {}, opts: Origin & { context?: Element; placement?: Omit<Placement, "diagram"> & { diagram?: string } } = {}): Promise<OpResult> {
    const o = this.commonOwner(owner, source, target, "transition", opts.context);
    if (typeof o === "string") return Promise.resolve(fail(o));
    return this.statementIn(o, "transition", (o2) => {
      const a = this.resolveNode(o2, source, "source"), b = this.resolveNode(o2, target, "target");
      if (typeof a === "string") return fail(a);
      if (typeof b === "string") return fail(b);
      if (this.srv) return this.srv({ op: "addTransition", owner: ref(o2), source: endOf(a), target: endOf(b), ...parts });
      return planAddTransition(this.index, o2, a, b, parts);
    }, opts, "Add transition");
  }

  /** Where a statement between two nodes is written: the nearest element that holds both (at or below `owner`). */
  private commonOwner(owner: Element, source: Element, target: Element, what: string, context?: Element): Element | string {
    // Shown in a usage's diagram, an end it only inherits belongs to the definition: that is not changed from the usage (D18).
    if (context) {
      for (const e of [source, target]) {
        const refusal = this.inheritedRefusal({ element: e, context }, `connected by a ${what}`);
        if (refusal) return refusal.reason;
      }
    }
    const chain = (e: Element): Element[] => {
      const out: Element[] = [];
      // Both a start or done node and any other node are held by the element that owns them.
      for (let x: Element | undefined = e.owner; x; x = x.owner) out.push(x);
      return out;
    };
    const ca = chain(source), cb = chain(target);
    const shared = ca.find((x) => cb.includes(x));
    const label = (e: Element) => e.name ?? e.kind;
    if (!shared) return `The ${what} ends ${label(source)} and ${label(target)} are in different parts of the model (they have no common owner), so no ${what} can connect them.`;
    if (shared !== owner && !chain(shared).includes(owner)) {
      return `The ${what} ends ${label(source)} and ${label(target)} are not both inside ${owner.name ?? owner.kind}; their common owner is ${shared.name ?? shared.kind}.`;
    }
    if (context && shared !== context && !chain(shared).includes(context)) {
      return `The common owner of the ${what} ends (${label(shared)}) is not ${label(context)} or inside it, so the ${what} would change ${label(shared)} from another element's diagram. Change it in ${label(shared)} instead.`;
    }
    return shared;
  }

  /** `message [name] [of T] from a to b;` in the interaction `owner`, after its last message. */
  addMessage(owner: Element, from: string, to: string, spec: { name?: string; itemType?: string; /** `to` is a part to create in the same edit. */ newPart?: boolean; /** Write the message after the message with this index in time order, -1 before the first (default: after the last). */ after?: number } = {}, opts: Origin & { placement?: Omit<Placement, "diagram"> & { diagram?: string } } = {}): Promise<OpResult> {
    return this.statementIn(owner, "message", (o) => {
      const ms: MessageSpec = { ...(spec.name !== undefined && spec.name !== "" ? { name: spec.name } : {}), ...(spec.newPart ? { newPart: true } : {}) };
      if (spec.itemType !== undefined && spec.itemType.trim() !== "") {
        const t = this.index.findByQualifiedName(spec.itemType.trim())[0] ?? this.index.resolve(spec.itemType.trim(), o);
        ms.itemType = t ?? spec.itemType.trim();
      }
      if (this.srv) return this.srv({ op: "addMessage", owner: ref(o), from, to, ...(ms.newPart ? { newPart: true } : {}), ...(spec.after !== undefined ? { after: spec.after } : {}), ...(ms.name ? { name: ms.name } : {}), ...(ms.itemType ? { itemType: endOf(ms.itemType as Element | string) } : {}) });
      return planAddMessage(this.index, o, from, to, ms);
    }, opts, "Add message");
  }

  /** Change trigger, guard or effect of a transition: the whole statement is written again from its parts. */
  setTransition(transition: Element, parts: TransitionParts, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      let oldKey: string | undefined;
      let now: Element | undefined;
      let want: { src: string; tgt: string; trigger?: string; guard?: string; effect?: string } | undefined;
      const ownerQn = transition.owner?.qualifiedName;
      const norm = (x: string | undefined) => (x ?? "").replace(/\s+/g, " ").trim();
      return this.run(
        () => {
          const el = this.fresh(transition);
          if (!el) return fail(gone("The transition", transition));
          const rf = referenceFor(el, this.index);
          oldKey = rf ? referenceKeyOf(rf) : undefined;
          const info = el.owner ? analyze(this.index, el.owner).transitions.find((t) => t.statement === el) : undefined;
          if (info) want = { src: info.source.name ?? info.source.kind, tgt: info.target.name ?? info.target.kind, trigger: parts.trigger ?? info.trigger, guard: parts.guard ?? info.guard, effect: parts.effect ?? info.effect };
          if (this.srv) return this.srv({ op: "setTransition", id: ref(el), ...parts });
          return planSetTransition(this.index, el, parts);
        },
        () => ({
          element: () => {
            // The rewritten statement names its source: find it again by its ends and parts.
            const o = ownerQn !== undefined ? this.index.findByQualifiedName(ownerQn).find((x) => x.uri === transition.uri) : undefined;
            if (!o || !want) return undefined;
            const w = want;
            now = analyze(this.index, o).transitions.find((t) => (t.source.name ?? t.source.kind) === w.src && (t.target.name ?? t.target.kind) === w.tgt && norm(t.trigger) === norm(w.trigger) && norm(t.guard) === norm(w.guard) && norm(t.effect) === norm(w.effect))?.statement;
            return now;
          },
          change: () => retargetChange(oldKey, () => (now ? referenceFor(now, this.index) : undefined), "Change transition"),
        }),
        origin,
        () => [transition.uri],
      );
    });
  }

  /**
   * A new node of `kind` and the succession or transition from `source` to it, as one edit (one undo step). The node gets the
   * next free name of its kind in the source's owner; on a diagram it is placed at the placement, with the line.
   */
  addConnectedNode(source: Element, kind: string, relation: "succession" | "transition", opts: Origin & { context?: Element; placement?: Omit<Placement, "diagram"> & { diagram?: string }; /** The name of the new node (the next free one when absent). */ name?: string } = {}): Promise<OpResult> {
    return this.serial(async () => {
      if (opts.context) {
        const refusal = this.inheritedRefusal({ element: source, context: opts.context }, `connected by a ${relation}`);
        if (refusal) return refusal;
      }
      const owner = source.owner;
      if (!owner) return fail("The source has no owner, so there is nowhere to write the line.");
      let node: Element | undefined;
      let stmt: Element | undefined;
      let name = "";
      let named: NonNullable<PlanOk["namedNodes"]> = [];
      const ownerQn = owner.qualifiedName;
      const sig = (m: Element) => `${m.kind}\0${m.name ?? ""}\0${m.ends.join("|")}\0${this.index.getDocument(m.uri)?.text.slice(m.range.start.offset, m.range.end.offset) ?? ""}`;
      const pre = new Map<string, number>();
      const findOwner = () => (ownerQn !== undefined ? this.index.findByQualifiedName(ownerQn).find((x) => x.uri === owner.uri && x.kind === owner.kind) ?? this.index.findByQualifiedName(ownerQn)[0] : this.fresh(owner));
      const label = `Add ${kind} and ${relation}`;
      // Looked up again on every apply, so a redo does not use elements of an older index.
      // `done` is the action's one final node (virtual, no declaration): the line is found by what is new.
      const isDone = kind === "done";
      const locateNode = () => (isDone ? (findOwner() ? virtualNode(findOwner()!, "done") : undefined) : findOwner()?.members.find((m) => m.name === name));
      const locateStmt = () => (name === "" || isDone ? undefined : findOwner()?.members.find((m) => m.kind === relation && m.ends.some((e) => e.trim() === name)));
      return this.run(
        async () => {
          const o = findOwner();
          if (!o) return fail(gone("The element to add to", owner));
          const src = this.resolveNode(o, source, "source");
          if (typeof src === "string") return fail(src);
          pre.clear();
          for (const m of o.members) pre.set(sig(m), (pre.get(sig(m)) ?? 0) + 1);
          name = isDone ? "done" : opts.name ?? freeNodeName(this.index, o, kind);
          const p = this.srv ? await this.srv({ op: "addConnectedNode", owner: ref(o), source: endOf(src), kind, relation, name }) : planAddConnectedNode(this.index, o, src, kind, relation, name);
          named = p.ok ? p.namedNodes ?? [] : [];
          return p;
        },
        () => ({
          element: () => {
            node = locateNode();
            const seen = new Map<string, number>();
            stmt = locateStmt() ?? findOwner()?.members.find((m) => {
              if (m.kind !== relation) return false;
              const k = sig(m);
              const n = (seen.get(k) ?? 0) + 1;
              seen.set(k, n);
              return n > (pre.get(k) ?? 0);
            });
            return node;
          },
          change: () => {
            const d = opts.placement?.diagram;
            const place = d
              ? placeNodeAndLineChange(
                  placeElementChange(this.index, locateNode, { diagram: d, ...(opts.placement!.parentNode !== undefined ? { parentNode: opts.placement!.parentNode } : {}), ...(opts.placement!.x !== undefined ? { x: opts.placement!.x } : {}), ...(opts.placement!.y !== undefined ? { y: opts.placement!.y } : {}) }, label),
                  placeElementChange(this.index, () => locateStmt() ?? stmt, { diagram: d }, label),
                  label,
                )
              : undefined;
            const change = addStatementChange(this.index, () => locateStmt() ?? stmt, place, label);
            return named.length ? composeChanges(nameNodesChange(named, label), change, label) : change;
          },
        }),
        opts.diagram ? { diagram: opts.diagram } : undefined,
        () => [owner.uri],
      );
    });
  }

  /** Move one end of a succession, transition or item flow to `node`; the rest of the statement stays as written. */
  reconnect(statement: Element, end: "source" | "target", node: Element, opts: Origin & { context?: Element } = {}): Promise<OpResult> {
    return this.serial(async () => {
      if (opts.context) {
        for (const e of [statement, node]) {
          const refusal = this.inheritedRefusal({ element: e, context: opts.context }, "connected");
          if (refusal) return refusal;
        }
      }
      let oldKey: string | undefined;
      let nowStmt: Element | undefined;
      let endKey: string | undefined;
      let named: NonNullable<PlanOk["namedNodes"]> = [];
      let at = -1;
      const ownerQn = statement.owner?.qualifiedName;
      const findOwner = () => (ownerQn !== undefined ? this.index.findByQualifiedName(ownerQn).find((x) => x.uri === statement.uri) : statement.owner ? this.fresh(statement.owner) : undefined);
      const label = `Move ${end} of line`;
      return this.run(
        async () => {
          const el = this.fresh(statement);
          if (!el || !el.owner) return fail(gone("The line", statement));
          const target = this.resolveNode(el.owner, node, end);
          if (typeof target === "string") return fail(target);
          const rf = referenceFor(el, this.index);
          oldKey = rf ? referenceKeyOf(rf) : undefined;
          at = el.owner.members.indexOf(el);
          const p = this.srv ? await this.srv({ op: "reconnect", id: ref(el), end, node: endOf(target) }) : planReconnect(this.index, el, end, target);
          named = p.ok ? p.namedNodes ?? [] : [];
          const r = referenceFor(target, this.index);
          endKey = named.length ? `ref:${named[0]!.ref}` : r ? referenceKeyOf(r) : undefined;
          return p;
        },
        () => ({
          element: () => {
            nowStmt = at >= 0 ? findOwner()?.members[at] : undefined;
            return nowStmt;
          },
          change: () => {
            // Re-resolved on every apply: a redo runs against a later index than the first apply.
            const change = reconnectChange(oldKey, () => { const st = at >= 0 ? findOwner()?.members[at] : undefined; return st ? referenceFor(st, this.index) : undefined; }, end, () => endKey, label);
            return named.length ? composeChanges(nameNodesChange(named, label), change, label) : change;
          },
        }),
        opts.diagram ? { diagram: opts.diagram } : undefined,
        () => [statement.uri],
      );
    });
  }

  /** The node `el` stands for now, re-read from the current model: a start or done node of `owner`, or a node below it. */
  private resolveNode(owner: Element, el: Element, role: string): Element | string {
    if (isSynthetic(el) && (el.kind === "start" || el.kind === "done")) {
      if (el.owner?.qualifiedName !== undefined && el.owner.qualifiedName !== owner.qualifiedName) return `The ${role} ${el.kind} node belongs to ${el.owner.name ?? el.owner.kind}, not to ${owner.name ?? owner.kind}.`;
      return virtualNode(owner, el.kind);
    }
    const now = el.qualifiedName !== undefined ? this.index.findByQualifiedName(el.qualifiedName).find((x) => x.uri === el.uri && x.kind === el.kind) ?? this.index.findByQualifiedName(el.qualifiedName)[0] : this.fresh(el);
    if (!now) return `The ${role} ${el.name ?? el.kind} no longer exists in the model (it was renamed, moved or deleted since the diagram was drawn); reopen or refresh the diagram.`;
    return now;
  }

  private freshEnd(t: Target, owner: Element): Element | string | undefined {
    if (t.context) return this.pathFrom(owner, t);
    return this.fresh(t.element);
  }

  /** An end reached through inheritance, written as a chain from the owner (`vehicle1.engine.drive`). */
  private pathFrom(owner: Element, t: Target): string {
    const names: string[] = [];
    for (let e: Element | undefined = t.element; e && e !== t.context; e = e.owner) names.unshift(quoteName(e.name ?? ""));
    const ctx: string[] = [];
    for (let e: Element | undefined = t.context; e && e !== owner; e = e.owner) ctx.unshift(quoteName(e.name ?? ""));
    return [...ctx, ...names].join(".");
  }

  satisfy(requirement: Element, by: Element, owner?: Element, origin?: Origin): Promise<OpResult> {
    return this.statementOp(
      ["satisfy"],
      () => {
        const r = this.fresh(requirement);
        const b = this.fresh(by);
        const o = owner ? this.fresh(owner) : undefined;
        if (!r || !b || (owner && !o)) return fail(gone(!r ? "The requirement" : !b ? "The element that satisfies it" : "The element to add to", !r ? requirement : !b ? by : owner));
        if (this.srv) return this.srv({ op: "satisfy", requirement: ref(r), by: ref(b), ...(o ? { owner: ref(o) } : {}) });
        return planSatisfy(this.index, r, b, o);
      },
      () => [requirement.uri, ...(owner ? [owner.uri] : []), by.uri],
      origin,
      "Satisfy",
    );
  }

  /**
   * The entry, do or exit action of a state (D115): `add` writes `entry action a;`, `set` replaces the text of the action, `remove` deletes it.
   * A model edit saved at once, one undo step. A state a usage only inherits is not changed from the usage.
   */
  stateAction(t: Target, op: "add" | "set" | "remove", kind: StateActionKind, text?: string, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      const refusal = this.inheritedRefusal(t, "given another entry, do or exit action");
      if (refusal) return refusal;
      return this.run(
        () => {
          const st = this.fresh(t.element);
          if (!st) return fail(gone("The state", t.element));
          if (this.srv) {
            if (op !== "remove" && text === undefined) return fail(`Give the ${kind} action to write.`);
            return this.srv(op === "remove" ? { op: "removeStateAction", id: ref(st), kind } : { op: op === "add" ? "addStateAction" : "setStateAction", id: ref(st), kind, text });
          }
          if (op === "remove") return planRemoveStateAction(this.index, st, kind);
          if (text === undefined) return fail(`Give the ${kind} action to write.`);
          return op === "add" ? planAddStateAction(this.index, st, kind, text) : planSetStateAction(this.index, st, kind, text);
        },
        () => ({}),
        origin,
        () => [t.element.uri],
      );
    });
  }

  /** `:> target` on the usage `source` (D114): a model edit, saved at once. The source must be declared here, not inherited. */
  subset(source: Element, target: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([source, target], ([s, t]) => (this.srv ? this.srv({ op: "subset", source: ref(s!), target: ref(t!) }) : planSubset(this.index, s!, t!)), () => [source.uri], origin);
  }

  /** `:> target` on the definition `source`: a model edit, saved at once. The source must be declared here, not inherited. */
  specialize(source: Element, target: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([source, target], ([s, t]) => (this.srv ? this.srv({ op: "specialize", source: ref(s!), target: ref(t!) }) : planSpecialize(this.index, s!, t!)), () => [source.uri], origin);
  }

  /**
   * Create a relationship of `kind` from `source` to `target` as one model edit, saved at once (D96, D97). The table in the edit
   * layer decides whether the pair is valid; connect, flow, succession and transition go in the nearest common owner.
   */
  relate(source: Element, target: Element, kind: RelationshipKind, origin?: Origin & { placement?: Omit<Placement, "diagram"> & { diagram?: string } }): Promise<OpResult> {
    // With the server's model the table reads that model's elements: the ends are mapped by qualified name, never matched by identity.
    const [kindSource, kindTarget] = this.srv ? [this.fresh(source) ?? source, this.fresh(target) ?? target] : [source, target];
    const entry = relationshipKinds(this.index, kindSource, kindTarget, { deep: !this.srv }).find((k) => k.kind === kind);
    if (!entry) return Promise.resolve({ ok: false, reason: `Unknown relationship kind ${kind}.` });
    if (!entry.valid) return Promise.resolve({ ok: false, reason: entry.reason ?? `A ${kind} is not valid for this pair.` });
    const isReq = (e: Element) => e.kind === "requirement" || e.kind === "requirement def";
    switch (kind) {
      case "specialization": return this.specialize(source, target, origin);
      case "satisfy": return isReq(source) ? this.satisfy(source, target, undefined, origin) : this.satisfy(target, source, undefined, origin);
      case "verify": return isReq(source) ? this.verify(source, target, origin) : this.verify(target, source, origin);
      case "derivation": return this.derive(source, [target], undefined, origin);
      case "allocate": return this.allocate(source, target, undefined, origin);
      case "dependency": return this.dependency(source, target, undefined, origin);
      case "subsetting": return this.subset(source, target, origin);
      case "include": return this.plain([source, target], ([s, t]) => (this.srv ? this.srv({ op: "include", source: ref(s!), target: ref(t!) }) : planInclude(this.index, s!, t!)), () => [source.uri], origin);
      default: break;
    }
    const owner = kind === "succession" || kind === "transition" ? source.owner : commonOwner(source, target);
    if (!owner) return Promise.resolve({ ok: false, reason: `There is nowhere to put the ${kind}: the two elements have no common owner.` });
    if (kind === "connection") return this.connect(owner, { element: source }, { element: target }, origin ?? {});
    if (kind === "interface") return this.connect(owner, { element: source }, { element: target }, { ...(origin ?? {}), form: "interface" });
    if (kind === "binding") return this.connect(owner, { element: source }, { element: target }, { ...(origin ?? {}), form: "bind" });
    if (kind === "succession") return this.addSuccession(owner, source, target, origin ?? {});
    if (kind === "transition") return this.addTransition(owner, source, target, {}, origin ?? {});
    const path = (e: Element): string | undefined => {
      const names: string[] = [];
      for (let x: Element | undefined = e; x && x !== owner; x = x.owner) {
        if (x.name === undefined) return undefined;
        names.unshift(quoteName(x.name));
      }
      return names.length ? names.join(".") : undefined;
    };
    const a = path(source), b = path(target);
    if (a === undefined || b === undefined) return Promise.resolve({ ok: false, reason: "A flow end must be a named element inside the common owner." });
    return this.addFlow(owner, a, b, origin ?? {});
  }

  /**
   * `attribute :>> mass;` in `usage` for the feature it inherits (design D100): a model edit, saved at once.
   * The definition that declares the feature is never edited.
   */
  redefine(usage: Element, member: Element, spec: RedefineSpec = {}, origin?: Origin): Promise<OpResult> {
    return this.plain([usage, member], ([u, m]) => (this.srv ? this.srv({ op: "redefine", usage: ref(u!), member: ref(m!), ...redefineArgs(spec) }) : planRedefine(this.index, u!, m!, spec)), () => [usage.uri], origin);
  }

  /**
   * A part of a requirement (design D117): `require constraint`, `assume constraint`, `stakeholder s ::> partUsage;` or `frame concern`.
   * One model edit, saved at once; remove a part with `deleteElement`.
   */
  addRequirementPart(owner: Element, spec: { part: "require" | "assume"; name?: string; expression?: string } | { part: "stakeholder"; partUsage: Element; name?: string } | { part: "frame"; name?: string; concern?: Element }, origin?: Origin): Promise<OpResult> {
    const deps = spec.part === "stakeholder" ? [owner, spec.partUsage] : spec.part === "frame" && spec.concern ? [owner, spec.concern] : [owner];
    return this.plain(deps, ([o, d]) => {
      if (this.srv) return this.srv(spec.part === "stakeholder" ? { op: "addStakeholder", id: ref(o!), partUsage: ref(d!), ...(spec.name ? { name: spec.name } : {}) } : spec.part === "frame" ? { op: "addFramedConcern", id: ref(o!), ...(spec.name ? { name: spec.name } : {}), ...(d ? { concern: ref(d) } : {}) } : { op: "addRequirementConstraint", id: ref(o!), which: spec.part, ...(spec.name ? { name: spec.name } : {}), ...(spec.expression !== undefined ? { expression: spec.expression } : {}) });
      if (spec.part === "stakeholder") return planAddStakeholder(this.index, o!, d!, spec.name);
      if (spec.part === "frame") return planAddFramedConcern(this.index, o!, { ...(spec.name ? { name: spec.name } : {}), ...(d ? { concern: d } : {}) });
      return planAddRequirementConstraint(this.index, o!, spec.part, { ...(spec.name ? { name: spec.name } : {}), ...(spec.expression !== undefined ? { expression: spec.expression } : {}) });
    }, () => [owner.uri], origin);
  }


  /** `variation part def V { variant part a; }` (or a usage) in `owner` (design D116): a model edit, saved at once. Types are names or qualified names. */
  createVariation(owner: Element, spec: Omit<VariationSpec, "type" | "variants"> & { type?: string; variants?: { name: string; type?: string }[] }, origin?: Origin): Promise<OpResult> {
    return this.plain([owner], ([o]) => {
      const t = this.optionalType(spec.type, o!);
      if (t && "ok" in t) return t;
      const variants: { name: string; type?: Element }[] = [];
      for (const v of spec.variants ?? []) {
        const vt = this.optionalType(v.type, o!);
        if (vt && "ok" in vt) return vt;
        variants.push({ name: v.name, ...(vt ? { type: vt } : {}) });
      }
      if (this.srv) return this.srv({ op: "createVariation", owner: ref(o!), kind: spec.kind, ...(spec.definition ? { definition: true } : {}), name: spec.name, ...(t ? { type: { id: ref(t as Element) } } : {}), variants: variants.map((v) => ({ name: v.name, ...(v.type ? { type: { id: ref(v.type) } } : {}) })) });
      return planCreateVariation(this.index, o!, { kind: spec.kind, ...(spec.definition ? { definition: true } : {}), name: spec.name, ...(t ? { type: t } : {}), variants });
    }, () => [owner.uri], origin);
  }

  private optionalType(type: string | undefined, from: Element): Element | OpFailure | undefined {
    if (type === undefined || type.trim() === "") return undefined;
    return this.resolveType(type.trim(), from);
  }

  /** `variant part a;` in a variation. */
  addVariant(variation: Element, spec: { name: string; type?: string }, origin?: Origin): Promise<OpResult> {
    return this.plain([variation], ([v]) => {
      const t = this.optionalType(spec.type, v!);
      if (t && "ok" in t) return t;
      if (this.srv) return this.srv({ op: "addVariant", variation: ref(v!), name: spec.name, ...(t ? { type: { id: ref(t as Element) } } : {}) });
      return planAddVariant(this.index, v!, { name: spec.name, ...(t ? { type: t } : {}) });
    }, () => [variation.uri], origin);
  }

  /** Make an element a variation or an ordinary element again; or mark a member of a variation a variant. */
  setVariation(element: Element, on: boolean, origin?: Origin): Promise<OpResult> {
    return this.plain([element], ([e]) => (this.srv ? this.srv({ op: "setVariation", id: ref(e!), on }) : planSetVariation(this.index, e!, on)), () => [element.uri], origin);
  }

  markVariant(element: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([element], ([e]) => (this.srv ? this.srv({ op: "markVariant", id: ref(e!) }) : planMarkVariant(this.index, e!)), () => [element.uri], origin);
  }

  /** Choose (or, without `variant`, clear) the variant of a variation point in a usage: `part :>> engine = engine::four;` (design D116). */
  setVariant(usage: Element, point: Element, variant: Element | undefined, origin?: Origin): Promise<OpResult> {
    return this.plain([usage, point, ...(variant ? [variant] : [])], ([u, p, v]) => (this.srv ? this.srv({ op: "setVariant", usage: ref(u!), point: ref(p!), ...(v ? { variant: ref(v) } : {}) }) : planSetVariant(this.index, u!, p!, v)), () => [usage.uri], origin);
  }

  /** `attribute :>> engine.power;` in `usage` for a nested inherited feature (design D109). */
  redefinePath(usage: Element, path: string, spec: RedefineSpec = {}, origin?: Origin): Promise<OpResult> {
    return this.plain([usage], ([u]) => (this.srv ? this.srv({ op: "redefinePath", usage: ref(u!), path, ...redefineArgs(spec) }) : planRedefinePath(this.index, u!, path, spec)), () => [usage.uri], origin);
  }

  /** Change the kind keyword (`part def` to `item def`): a model edit, saved at once. */
  convert(element: Element, newKind: string, origin?: Origin): Promise<OpResult> {
    return this.plain([element], ([e]) => (this.srv ? this.srv({ op: "convert", id: ref(e!), kind: newKind }) : planConvert(this.index, e!, newKind)), () => [element.uri], origin);
  }

  /** In the declaration of `holder`, refer to `to` instead of `from`. */
  replaceReference(holder: Element, from: Element, to: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([holder, from, to], ([h, f, t]) => (this.srv ? this.srv({ op: "replaceReference", holder: ref(h!), from: ref(f!), to: ref(t!) }) : planReplaceReference(this.index, h!, f!, t!)), () => [holder.uri], origin);
  }

  /** Swap the two ends of a connection, binding, flow, dependency or succession. */
  reverse(relationship: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([relationship], ([r]) => (this.srv ? this.srv({ op: "reverse", id: ref(r!) }) : planReverse(this.index, r!)), () => [relationship.uri], origin);
  }

  /** `dependency from client to supplier;` in `owner` (default: the package of the client), placed on the origin diagram. */
  dependency(client: Element, supplier: Element, owner?: Element, origin?: Origin): Promise<OpResult> {
    return this.statementOp(
      ["dependency"],
      () => {
        const f = [client, supplier, ...(owner ? [owner] : [])].map((e) => this.fresh(e));
        if (f.some((e) => !e)) return fail(gone("An element"));
        if (this.srv) return this.srv({ op: "dependency", client: ref(f[0]!), supplier: ref(f[1]!), ...(owner ? { owner: ref(f[2]!) } : {}) });
        return planDependency(this.index, f[0]!, f[1]!, owner ? f[2]! : undefined);
      },
      () => [client.uri, ...(owner ? [owner.uri] : [])],
      origin,
      "Dependency",
    );
  }

  /**
   * An operation that writes a relationship statement (satisfy, verify, derivation connection). With `origin.diagram` the
   * new statement is also placed on that diagram as an edge (when both ends are shown) and the diagram gets the undo entry.
   */
  private statementOp(kinds: readonly string[], plan: () => PlanResult | OpFailure | Promise<PlanResult | OpFailure>, touched: () => string[], origin: Origin | undefined, label: string): Promise<OpResult> {
    return this.serial(async () => {
      const sig = (e: Element) => `${e.uri}\0${e.kind}\0${this.index.getDocument(e.uri)?.text.slice(e.range.start.offset, e.range.end.offset)}`;
      const pre = new Map<string, number>();
      const all = (): Element[] => {
        const out: Element[] = [];
        const walk = (e: Element) => {
          if (kinds.includes(e.kind)) out.push(e);
          e.members.forEach(walk);
        };
        for (const u of new Set(touched())) this.index.getDocument(u)?.model.roots.forEach(walk);
        return out;
      };
      let created: Element | undefined;
      return this.run(
        () => {
          pre.clear();
          for (const e of all()) pre.set(sig(e), (pre.get(sig(e)) ?? 0) + 1);
          return plan();
        },
        () => ({
          element: () => {
            const seen = new Map<string, number>();
            created = all().find((e) => {
              const k = sig(e);
              const n = (seen.get(k) ?? 0) + 1;
              seen.set(k, n);
              return n > (pre.get(k) ?? 0);
            });
            return created;
          },
          ...(origin?.diagram ? { change: () => placeElementChange(this.index, () => created, { diagram: origin.diagram! }, label) } : {}),
        }),
        origin,
        touched,
      );
    });
  }

  // ---- requirements and documents ------------------------------------------------------------

  /** Run a plan over fresh elements; `elements` are re-read from the current model right before planning. */
  private plain(elements: readonly (Element | undefined)[], plan: (fresh: Element[]) => PlanResult | OpFailure | Promise<PlanResult | OpFailure>, touched: () => string[], origin?: Origin, after: () => { element?: () => Element | undefined; change?: () => DiagramChange | undefined } = () => ({})): Promise<OpResult> {
    return this.serial(async () =>
      this.run(
        () => {
          const fresh: Element[] = [];
          for (const e of elements) {
            if (!e) continue;
            const f = this.fresh(e);
            if (!f) return fail(gone("An element", e));
            fresh.push(f);
          }
          return plan(fresh);
        },
        after,
        origin,
        touched,
      ),
    );
  }

  /** `verify <requirement>;` in the objective of a verification case, or in a new case named `{ create }`. */
  verify(requirement: Element, to: Element | { create: string; owner?: Element }, origin?: Origin): Promise<OpResult> {
    const target = "create" in to ? to.owner : to;
    return this.statementOp(
      ["verify"],
      () => {
        const r = this.fresh(requirement);
        const t = target ? this.fresh(target) : undefined;
        if (!r || (target && !t)) return fail(gone(!r ? "The requirement" : "The target", !r ? requirement : target));
        if (this.srv) return this.srv({ op: "verify", requirement: ref(r), ...("create" in to ? { create: to.create, ...(t ? { owner: ref(t) } : {}) } : { to: ref(t!) }) });
        return planVerify(this.index, r, "create" in to ? { create: to.create, ...(t ? { owner: t } : {}) } : t!);
      },
      () => [requirement.uri, ...(target ? [target.uri] : [])],
      origin,
      "Verify",
    );
  }

  /** `#derivation connection { end #original ::> original; end #derive ::> derived; ... }`. */
  derive(original: Element, derived: readonly Element[], owner?: Element, origin?: Origin): Promise<OpResult> {
    return this.statementOp(
      ["connection"],
      () => {
        const f = [original, ...derived, ...(owner ? [owner] : [])].map((e) => this.fresh(e));
        if (f.some((e) => !e)) return fail(gone("An element", [original, ...derived, ...(owner ? [owner] : [])][f.findIndex((e) => !e)]));
        if (this.srv) return this.srv({ op: "derivation", original: ref(f[0]!), derived: (f.slice(1, 1 + derived.length) as Element[]).map(ref), ...(owner ? { owner: ref(f[f.length - 1]!) } : {}) });
        return planDerivation(this.index, f[0]!, f.slice(1, 1 + derived.length) as Element[], owner ? f[f.length - 1]! : undefined);
      },
      () => [derived[0]?.uri ?? original.uri, ...(owner ? [owner.uri] : [])],
      origin,
      "Derivation",
    );
  }

  removeSatisfy(statement: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([statement], ([s]) => (this.srv ? this.srv({ op: "removeSatisfy", id: ref(s!) }) : planRemoveSatisfy(this.index, s!)), () => [statement.uri], origin);
  }

  removeVerify(statement: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([statement], ([s]) => (this.srv ? this.srv({ op: "removeVerify", id: ref(s!) }) : planRemoveVerify(this.index, s!)), () => [statement.uri], origin);
  }

  removeDerivation(connection: Element, derived?: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([connection, derived], (f) => (this.srv ? this.srv({ op: "removeDerivation", id: ref(f[0]!), ...(derived && f[1] ? { derived: ref(f[1]) } : {}) }) : planRemoveDerivation(this.index, f[0]!, derived ? f[1] : undefined)), () => [connection.uri], origin);
  }

  /** Reorder a declaration within its owner, or move it into another owner (refused when references would change meaning). */
  moveMember(element: Element, to: MoveTarget, origin?: Origin): Promise<OpResult> {
    const slots: (Element | undefined)[] = [element, to.owner, to.after, to.before];
    return this.plain(slots, (f) => {
      const [el, ...rest] = f;
      const it = rest[Symbol.iterator]();
      const mt: MoveTarget = { ...(to.position ? { position: to.position } : {}) };
      if (to.owner) mt.owner = it.next().value as Element;
      if (to.after) mt.after = it.next().value as Element;
      if (to.before) mt.before = it.next().value as Element;
      if (this.srv) return this.srv({ op: "moveMember", id: ref(el!), ...(mt.position ? { position: mt.position } : {}), ...(mt.owner ? { owner: ref(mt.owner) } : {}), ...(mt.after ? { after: ref(mt.after) } : {}), ...(mt.before ? { before: ref(mt.before) } : {}) });
      return planMoveMember(this.index, el!, mt);
    }, () => [...new Set([element.uri, ...(to.owner ? [to.owner.uri] : []), ...(to.after ? [to.after.uri] : []), ...(to.before ? [to.before.uri] : [])])], origin);
  }

  /**
   * Nesting by dropping (design D33): move the declaration of `t` into `owner` (the diagram's root for moving out),
   * rewriting references, as one edit. Features a usage only inherits are refused (D18).
   */
  nest(t: Target, owner: Element, origin?: Origin): Promise<OpResult> {
    return this.serial(async () => {
      const refusal = this.inheritedRefusal(t, "moved");
      if (refusal) return refusal;
      let nested: { oldQn: string; newQn: string; ends: NonNullable<PlanOk["nest"]>["endsChanges"] } | undefined;
      return this.run(
        async () => {
          const el = this.fresh(t.element);
          const ow = this.fresh(owner);
          if (!el) return fail(gone("The element", t.element));
          if (!ow) return fail(gone("The target", owner));
          const r = this.srv ? await this.srv({ op: "nest", id: ref(el), owner: ref(ow) }) : planNest(this.index, el, ow);
          if (r.ok && r.nest?.newQn) nested = { oldQn: r.nest.oldQn, newQn: r.nest.newQn, ends: r.nest.endsChanges };
          return r;
        },
        () => ({
          element: () => (nested ? this.index.findByQualifiedName(nested.newQn)[0] : undefined),
          change: () => (nested ? nestChange(nested.oldQn, nested.newQn, owner.qualifiedName ?? "", nested.ends, "Move into owner") : undefined),
        }),
        origin,
        () => [t.element.uri, owner.uri],
      );
    });
  }

  /**
   * Duplicate elements (design D108) as one edit and one undo step. With `origin.diagram`, each copy also gets a node in that
   * diagram: at `at` (diagram coordinates, relative to `parentNode`) when given for its original, else where the diagram puts it.
   */
  duplicate(elements: readonly Element[], opts: DuplicateOptions = {}, origin?: Origin, at: ReadonlyMap<Element, { x?: number; y?: number; parentNode?: string }> = new Map()): Promise<OpResult> {
    const slots: (Element | undefined)[] = [...elements, opts.owner];
    let createdFor: (string | null)[] = [];
    return this.plain(slots, async (f) => {
      const owner = opts.owner ? f[f.length - 1] : undefined;
      const els = opts.owner ? f.slice(0, -1) : f;
      const r = this.srv
        ? this.srv({ op: "duplicate", ids: els.map(ref), ...(owner ? { owner: ref(owner) } : {}), ...(opts.withContents !== undefined ? { withContents: opts.withContents } : {}), ...(opts.withReferences !== undefined ? { withReferences: opts.withReferences } : {}), ...(opts.name !== undefined ? { name: opts.name } : {}) })
        : planDuplicate(this.index, els, { ...opts, ...(owner ? { owner } : {}) });
      const rr = await r;
      createdFor = rr.ok ? rr.createdFor ?? [] : [];
      return rr;
    }, () => [...new Set([...elements.map((e) => e.uri), ...(opts.owner ? [opts.owner.uri] : [])])], origin, () => ({
      element: () => {
        const first = createdFor.find((n): n is string => n !== null);
        return first ? this.index.findByQualifiedName(first)[0] : undefined;
      },
      ...(origin?.diagram
        ? {
            change: () => {
              const diagram = origin.diagram!;
              const seen = new Set<string>();
              const changes: DiagramChange[] = [];
              createdFor.forEach((qn, i) => {
                if (qn === null || seen.has(qn)) return;
                seen.add(qn);
                const pos = at.get(elements[i]!);
                changes.push(placeElementChange(this.index, () => this.index.findByQualifiedName(qn)[0], { diagram, ...(pos?.parentNode !== undefined ? { parentNode: pos.parentNode } : {}), ...(pos?.x !== undefined ? { x: pos.x } : {}), ...(pos?.y !== undefined ? { y: pos.y } : {}) }, "Duplicate"));
              });
              return changes.reduce<DiagramChange | undefined>((acc, c) => (acc ? composeChanges(acc, c, "Duplicate") : c), undefined);
            },
          }
        : {}),
    }));
  }

  /** Export a package to its own new file (D118): moved or copied, with the references that go through it kept valid. */
  exportPackage(pkg: Element, opts: ExportPackageOptions, origin?: Origin): Promise<OpResult> {
    return this.serial(async () =>
      this.run(
        async () => {
          const p = this.fresh(pkg);
          if (!p) return fail(gone("An element", pkg));
          if (this.srv) return this.srv({ op: "exportPackage", id: ref(p), targetUri: opts.targetUri, ...(opts.mode ? { mode: opts.mode } : {}) }, await this.host.closedDiagrams());
          return planExportPackage(this.index, p, { ...opts, diagrams: await this.host.closedDiagrams() });
        },
        () => ({}),
        origin,
        () => [pkg.uri, opts.targetUri],
      ),
    );
  }

  /** Import wizard: `private import <target>::*;` into the package `owner`. */
  importPackage(owner: Element, target: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([owner, target], ([o, t]) => (this.srv ? this.srv({ op: "importPackage", owner: ref(o!), target: ref(t!) }) : planImportPackage(this.index, o!, t!)), () => [owner.uri], origin);
  }

  /** Replace the body of a `doc` or `comment` element (an empty text removes it). */
  setParagraph(comment: Element, text: string, origin?: Origin): Promise<OpResult> {
    return this.plain([comment], ([c]) => (this.srv ? this.srv({ op: "setCommentBody", id: ref(c!), body: text }) : planSetCommentBody(this.index, c!, text)), () => [comment.uri], origin);
  }

  /** A new `doc` (the first paragraph) or `comment` in a package. */
  addParagraph(pkg: Element, text: string, after?: Element, origin?: Origin): Promise<OpResult> {
    return this.plain([pkg, after], (f) => (this.srv ? this.srv({ op: "addParagraph", id: ref(f[0]!), body: text, ...(after && f[1] ? { after: ref(f[1]) } : {}) }) : planAddParagraph(this.index, f[0]!, text, after ? f[1] : undefined)), () => [pkg.uri], origin);
  }

  /** A new section (package) or appendix (package with `@Appendix;` and the library import when missing). */
  addSection(parent: Element, name: string, opts: { appendix?: boolean; after?: Element; before?: Element } = {}, origin?: Origin): Promise<OpResult> {
    return this.plain([parent, opts.after, opts.before], (f) => (this.srv ? this.srv({ op: "addSection", parent: ref(f[0]!), name, ...(opts.appendix ? { appendix: true } : {}), ...(opts.after ? { after: ref(f[1]!) } : {}), ...(opts.before ? { before: ref(f[2]!) } : {}) }) : planAddSection(this.index, f[0]!, name, { ...(opts.appendix ? { appendix: true } : {}), ...(opts.after ? { after: f[1]! } : {}), ...(opts.before ? { before: f[2]! } : {}) })), () => [parent.uri], origin);
  }

  /** A new requirement (usage or definition) with an optional id (short name) and documentation. */
  createRequirement(owner: Element, spec: { definition?: boolean; id?: string; name: string; documentation?: string; before?: Element }, origin?: Origin): Promise<OpResult> {
    return this.addElement(owner, {
      kind: spec.definition ? "requirement def" : "requirement",
      name: spec.name,
      ...(spec.id ? { shortName: spec.id } : {}),
      ...(spec.documentation ? { documentation: spec.documentation } : {}),
    }, { ...(origin?.diagram ? { diagram: origin.diagram } : {}), ...(spec.before ? { before: spec.before } : {}) });
  }

  // ---- undo and redo -------------------------------------------------------------------------

  /**
   * Reverse an operation: the inverse text edits (validated against the current text), then the diagram part.
   * When the text cannot be reverted because it changed, NOTHING is reverted, a warning is shown and the entry is
   * spent. When the text is already as it was before the edit (Undo in the text editor), only the diagram part is reverted.
   */
  undo(result: OpOk): Promise<{ textReverted: boolean; warning?: string }> {
    return this.serial(async () => {
      await this.host.sync();
      const created = result.record.created ?? [];
      const blocked = this.guard([...result.record.after.keys(), ...created.map((f) => f.uri)]);
      if (blocked) return this.refuseUndo("Undo", blocked.reason, { textReverted: false });
      const current = new Map<string, string | undefined>();
      for (const uri of [...result.record.after.keys(), ...created.map((f) => f.uri)]) current.set(uri, await this.host.currentText(uri));
      const plan = planUndo(result.record, current);
      let warning: string | undefined;
      if (!plan.ok) warning = plan.reason;
      else if (plan.edits.length > 0) {
        const o = await this.host.applyAndSave(plan.edits, [...result.record.after].map(([u, t]) => sourceOf(u, t)));
        if (!o.ok) warning = o.stale ? "The text changed while undoing; the edit was not reverted in the text." : o.reason;
        else this.noteUnsaved(o.unsaved ?? []);
      }
      if (warning) {
        this.warn(`Undo: ${warning} Nothing was undone.`);
        return { textReverted: false, warning };
      }
      await this.host.sync();
      for (const f of created) if ((await this.host.currentText(f.uri)) === f.text) await this.host.removeFiles?.([f.uri]);
      if (result.diagramChange) await this.host.forceDiagramChange(result.diagramChange, "revert");
      return { textReverted: true };
    });
  }

  redo(result: OpOk): Promise<{ textApplied: boolean; warning?: string }> {
    return this.serial(async () => {
      await this.host.sync();
      const created = result.record.created ?? [];
      const blocked = this.guard([...result.record.before.keys(), ...created.map((f) => f.uri)]);
      if (blocked) return this.refuseUndo("Redo", blocked.reason, { textApplied: false });
      const current = new Map<string, string | undefined>();
      for (const uri of [...result.record.before.keys(), ...created.map((f) => f.uri)]) current.set(uri, await this.host.currentText(uri));
      const plan = planRedo(result.record, current);
      let warning: string | undefined;
      if (!plan.ok) warning = plan.reason;
      else {
        // The files are created only once the plan has passed, so a refused redo leaves nothing behind.
        const missing = created.filter((f) => current.get(f.uri) === undefined);
        let madeFiles = false;
        if (missing.length) {
          try {
            await this.host.createFiles?.(missing);
            madeFiles = true;
          } catch (e) {
            warning = `The new file could not be created: ${e instanceof Error ? e.message : String(e)}`;
          }
        }
        if (!warning && plan.edits.length > 0) {
          const o = await this.host.applyAndSave(plan.edits, [...result.record.before].map(([u, t]) => sourceOf(u, t)));
          if (!o.ok) warning = o.stale ? "The text changed while redoing; the edit was not repeated in the text." : o.reason;
          else this.noteUnsaved(o.unsaved ?? []);
        }
        if (warning && madeFiles) await this.host.removeFiles?.(missing.map((f) => f.uri));
      }
      if (warning) {
        this.warn(`Redo: ${warning} Nothing was redone.`);
        return { textApplied: false, warning };
      }
      await this.host.sync();
      if (result.diagramChange) await this.host.forceDiagramChange(result.diagramChange, "apply");
      return { textApplied: true };
    });
  }
}

/**
 * The element a plan inserted: the one with the qualified name the tool reported (in an edited document), else the outermost
 * element (not an import) declared entirely inside text the plan inserted. Offsets of the edits are those before the edit.
 */
export function insertedElement(index: Pick<ModelIndex, "getDocument" | "findByQualifiedName">, edits: readonly TextEdit[], qn?: string): Element | undefined {
  const uris = new Set(edits.map((e) => e.uri));
  if (qn) {
    const hit = index.findByQualifiedName(qn);
    const el = hit.find((x) => uris.has(x.uri)) ?? hit[0];
    if (el) return el;
  }
  for (const uri of uris) {
    let shift = 0;
    const spans: [number, number][] = [];
    for (const e of edits.filter((x) => x.uri === uri).sort((a, b) => a.range.start - b.range.start)) {
      const start = e.range.start + shift;
      spans.push([start, start + e.newText.length]);
      shift += e.newText.length - (e.range.end - e.range.start);
    }
    const inside = (el: Element) => spans.some(([a, b]) => el.range.start.offset >= a && el.range.end.offset <= b);
    const walk = (els: readonly Element[]): Element | undefined => {
      for (const el of els) {
        if (el.kind !== "import" && inside(el)) return el;
        const m = walk(el.members);
        if (m) return m;
      }
      return undefined;
    };
    const found = walk(index.getDocument(uri)?.model.roots ?? []);
    if (found) return found;
  }
  return undefined;
}
