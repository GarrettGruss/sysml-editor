/** An in-memory `ModelHost` for tests (not part of the extension bundle). */
import { applyEdits, groupByUri } from "../shared/edit/text.js";
import { sourceMatches } from "../shared/edit/hash.js";
import { type PlanSource, type TextEdit } from "../shared/edit/types.js";
import { withoutGroupMembers } from "../shared/diagram-groups.js";
import { type LoadedDiagram } from "../shared/edit/rename.js";
import { documentsOf } from "../../test/support/model.js";
import { ServerIndex } from "../client/server-index.js";
import type { ModelReader } from "../shared/model/reader.js";
import { testPlanner } from "../../test/support/plan-server.js";
import { baseOf, plannedFollow, structuralChange } from "../diagram/planned-change.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import type { DiagramChange } from "./diagram-changes.js";
import type { ApplyOutcome, ClosedWrite, ForceOutcome, ModelHost, OpOk } from "./service.js";

export class FakeHost implements ModelHost {
  /** The model of `buffers`, read by the Rust core; `reload()` (which every change of the buffers awaits) fetches it again, as the server's change notification does. */
  readonly index: ServerIndex = new ServerIndex(
    { request: async <T>() => (await documentsOf(this.files(), false)) as unknown as T, onChanged: () => () => {} },
    { key: (u) => u, include: () => true, retries: 1 },
  );
  private loaded = "";

  private files(): Record<string, string> {
    return Object.fromEntries([...this.buffers].filter(([u]) => /\.(sysml|kerml)$/.test(u) || !u.startsWith("file:")));
  }
  /** The Rust server plans every edit: its planner is fed the documents of `buffers` (see `test/support/plan-server.ts`). */
  private readonly server = testPlanner(this, () => new Map([...this.buffers].filter(([u]) => /\.(sysml|kerml)$/.test(u))));
  serverPlan: ModelHost["serverPlan"] = (intent, diagrams, project) => this.server.planner.plan(intent, diagrams, project);
  serverPreview: ModelHost["serverPreview"] = (params) => this.server.planner.preview(params);
  planText(uri: string): string | undefined {
    return this.server.textOf(uri);
  }

  /** Read the model of the open buffers again (the server's answer for exactly these texts, no standard library). */
  async reload(): Promise<void> {
    // Same texts: the same model, so the elements a test holds stay the model's own objects.
    const key = JSON.stringify(this.files());
    if (key === this.loaded) return;
    this.loaded = key;
    await this.index.ready;
    await this.index.reload();
  }

  /** Open buffer text per document. */
  readonly buffers = new Map<string, string>();
  /** Text on disk per document. */
  readonly disk = new Map<string, string>();
  readonly applied: TextEdit[][] = [];
  readonly saves: string[] = [];
  /** Diagram files: last saved text (disk) and in-memory document. */
  readonly diagramDisk = new Map<string, string>();
  readonly diagramMemory = new Map<string, DiagramDocument>();
  readonly entries: { origin: string; description: string; result: Promise<OpOk> }[] = [];
  /** Runs once before the next apply (to simulate a change between planning and applying). */
  beforeApply?: () => void;
  /** Saving fails for every document (true) or for the listed ones. */
  failSave: boolean | Set<string> = false;
  /** Documents the host refuses to edit, with the reason. */
  readonly blocked = new Map<string, string>();
  readonly warnings: { message: string; action?: { label: string; command: string } }[] = [];
  /** Diagram files whose forced change throws. */
  readonly failDiagrams = new Set<string>();

  async addDocument(uri: string, text: string): Promise<void> {
    this.buffers.set(uri, text);
    this.disk.set(uri, text);
    await this.reload();
  }

  addDiagram(uri: string, text: string, open = false): void {
    this.diagramDisk.set(uri, text);
    if (open) {
      const r = parseDiagram(text);
      if (!r.ok) throw new Error("bad diagram");
      this.diagramMemory.set(uri, r.doc);
    }
  }

  diagramOnDisk(uri: string): DiagramDocument {
    const r = parseDiagram(this.diagramDisk.get(uri)!);
    if (!r.ok) throw new Error("bad diagram on disk");
    return r.doc;
  }

  async sync(): Promise<void> {
    await this.reload();
  }

  openDiagramText(uri: string): string | undefined {
    const d = this.diagramMemory.get(uri);
    return d ? serializeDiagram(d) : undefined;
  }

  async currentText(uri: string): Promise<string | undefined> {
    return this.buffers.get(uri) ?? this.diagramDisk.get(uri);
  }

  async savedText(uri: string): Promise<string | undefined> {
    return this.disk.get(uri) ?? this.diagramDisk.get(uri);
  }

  async applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome> {
    const hook = this.beforeApply;
    this.beforeApply = undefined;
    hook?.();
    const edited = new Set(edits.map((e) => e.uri));
    for (const s of sources) if (edited.has(s.uri) && !sourceMatches(s, this.buffers.get(s.uri))) return { ok: false, stale: true };
    for (const u of edited) if (!sources.some((s) => s.uri === u)) return { ok: false, stale: true };
    this.applied.push([...edits]);
    for (const [uri, es] of groupByUri([...edits])) {
      this.buffers.set(uri, applyEdits(this.buffers.get(uri)!, es));
    }
    await this.reload();
    const unsaved: string[] = [];
    for (const uri of new Set(edits.map((e) => e.uri))) {
      if (this.failSave === true || (this.failSave && this.failSave.has(uri))) {
        unsaved.push(uri);
        continue;
      }
      this.disk.set(uri, this.buffers.get(uri)!);
      this.saves.push(uri);
    }
    return unsaved.length ? { ok: true, unsaved } : { ok: true };
  }

  libraries: string[] = [];
  /** Folders of dependencies of open projects (read-only, not by the library setting). */
  dependencyFolders: string[] = [];

  dependencyFolderUris(): string[] {
    return this.dependencyFolders;
  }

  libraryFolders(): string[] {
    return [...this.libraries, ...this.dependencyFolders];
  }

  /** Files only the write path refuses (outside the workspace once symlinks are resolved), and how often it was asked. */
  readonly writeBlocked = new Map<string, string>();
  writeChecks = 0;

  writeBlocker(uri: string): string | undefined {
    this.writeChecks++;
    return this.writeBlocked.get(uri);
  }

  editBlocker(uri: string): string | undefined {
    return this.blocked.get(uri);
  }

  warn(message: string, action?: { label: string; command: string }): void {
    this.warnings.push({ message, ...(action ? { action } : {}) });
  }

  async closedDiagrams(): Promise<LoadedDiagram[]> {
    const out: LoadedDiagram[] = [];
    for (const [uri, text] of this.diagramDisk) {
      if (this.diagramMemory.has(uri)) continue;
      const r = parseDiagram(text);
      out.push(r.ok ? { uri, doc: r.doc, text } : { uri, text });
    }
    return out;
  }

  async openDiagrams(): Promise<LoadedDiagram[]> {
    return [...this.diagramMemory].map(([uri, doc]) => ({ uri, doc }));
  }

  async createFiles(files: readonly { uri: string; text: string; createOnly?: boolean }[]): Promise<void> {
    for (const f of files) if (f.createOnly !== false && (this.disk.has(f.uri) || this.buffers.has(f.uri))) throw new Error("already exists");
    for (const f of files) {
      this.buffers.set(f.uri, f.text);
      this.disk.set(f.uri, f.text);
    }
    await this.reload();
  }

  async removeFiles(uris: readonly string[]): Promise<void> {
    for (const u of uris) {
      this.buffers.delete(u);
      this.disk.delete(u);
    }
    await this.reload();
  }

  /** Planned updates an open diagram followed in memory. */
  readonly followed: { uri: string; text: string }[] = [];

  async followOpenDiagram(uri: string, text: string, base?: string): Promise<false | { change?: DiagramChange }> {
    const cur = this.diagramMemory.get(uri);
    if (!cur) return false;
    this.followed.push({ uri, text });
    const next = parseDiagram(text);
    if (!next.ok) return {};
    // As the diagram editor: the open diagram takes the references and the nodes and lines, in memory.
    const { change } = plannedFollow(cur, next.doc, uri, baseOf(cur, base));
    if (change) this.diagramMemory.set(uri, change.apply(cur, { uri, sourceOf: makeSourceMapper("file:///w") }));
    return change ? { change } : {};
  }

  readonly followedItems: { uri: string; nodes: readonly string[]; edges: readonly string[] }[] = [];

  async followOpenDiagramItems(uri: string, items: { nodes: readonly string[]; edges: readonly string[] }, base?: string): Promise<false | { change?: DiagramChange }> {
    const cur = this.diagramMemory.get(uri);
    if (!cur) return false;
    this.followedItems.push({ uri, ...items });
    const gone = new Set([...items.nodes, ...items.edges]);
    const change = structuralChange(cur, withoutGroupMembers({ ...cur, nodes: cur.nodes.filter((n) => !gone.has(n.id)), edges: cur.edges.filter((e) => !gone.has(e.id)) }, gone), uri, baseOf(cur, base));
    if (change) this.diagramMemory.set(uri, change.apply(cur, { uri, sourceOf: makeSourceMapper("file:///w") }));
    return change ? { change } : {};
  }

  /** Runs once before the next write of a closed diagram (to simulate an editor opening it meanwhile). */
  beforeClosedWrite?: () => void;

  async writeClosedDiagram(uri: string, expect: string, text: string): Promise<ClosedWrite> {
    const hook = this.beforeClosedWrite;
    this.beforeClosedWrite = undefined;
    hook?.();
    if (this.diagramMemory.has(uri)) return "open";
    const now = this.diagramDisk.get(uri);
    if (now === undefined) return "gone";
    if (now !== text && now !== expect) return "changed";
    this.diagramDisk.set(uri, text);
    return "written";
  }

  async forceDiagramChange(change: DiagramChange, mode: "apply" | "revert", closedOnly = false): Promise<ForceOutcome> {
    const written: string[] = [];
    const failed: string[] = [];
    const skipped: string[] = [];
    const closed: ForceOutcome["closed"] = [];
    for (const uri of this.diagramDisk.keys()) {
      if (change.target !== "all" && change.target.uri !== uri) continue;
      if (closedOnly && this.diagramMemory.has(uri)) continue;
      if (this.failDiagrams.has(uri)) {
        failed.push(uri);
        continue;
      }
      const ctx = { uri, sourceOf: makeSourceMapper("file:///w") };
      const f = mode === "apply" ? change.apply : change.revert;
      const saved = parseDiagram(this.diagramDisk.get(uri)!);
      if (!saved.ok) skipped.push(uri);
      if (saved.ok) {
        const next = f.call(change, saved.doc, ctx);
        const text = serializeDiagram(next);
        if (text !== this.diagramDisk.get(uri)) {
          if (!this.diagramMemory.has(uri)) closed.push({ uri, before: this.diagramDisk.get(uri)!, after: text });
          this.diagramDisk.set(uri, text);
          written.push(uri);
        }
      }
      const mem = this.diagramMemory.get(uri);
      if (mem) this.diagramMemory.set(uri, f.call(change, mem, ctx));
    }
    return { written, failed, skipped, closed };
  }

  recordUndoEntry(origin: string, description: string, result: Promise<OpOk>): void {
    this.entries.push({ origin, description, result });
  }
}
