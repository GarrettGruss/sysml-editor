/** The VS Code implementation of the diagram service the agent tools use (see `DiagramService`). */
import * as vscode from "vscode";
import { entryExists, fsPathToToolPath, resolveToolPath, type FolderInfo } from "../agent-paths.js";
import { SurfaceTracker, type SurfaceSnapshot } from "../agent-tools/editor-surfaces.js";
import { layoutSize, layoutVerdict, savedCrossings, validateDiagramPath } from "./agent/diagram-tools.js";
import { ToolError, type DiagramContent, type EditorState, type DiagramFileInfo, type DiagramImage, type DiagramService, type DiagramWriteResult } from "../agent-tools/types.js";
import { crossingStore } from "./crossing-store.js";
import { diagramTargetFolder, type DiagramFiles } from "./commands.js";
import type { DiagramEditorProvider } from "./diagram-editor.js";
import { applyDiagramStyle } from "./edits.js";
import type { BarSummary } from "./protocol.js";
import { isFlagged } from "./style.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { defaultDiagramFileName, uniqueFileName } from "./new-diagram.js";
import { makeIndexFilter } from "../util/exclude.js";
import { writeIfUnchanged } from "./agent-guards.js";
import { createDiagramFile, writeDiagramFile } from "./write-uri.js";
import { makeSourceMapper, type SourceMapper } from "./resolve.js";

const decoder = new TextDecoder();
const encoder = new TextEncoder();

import { withoutLayout } from "./visibility.js";

const sourceMapperFor = (uri: vscode.Uri): SourceMapper => makeSourceMapper(vscode.workspace.getWorkspaceFolder(uri)?.uri.toString(), uri.toString());


export class VsCodeDiagramService implements DiagramService {
  /** Writes are serialised so that two tool calls on one diagram never interleave. */
  private queue: Promise<unknown> = Promise.resolve();

  constructor(
    private readonly provider: DiagramEditorProvider,
    private readonly files: DiagramFiles,
    private readonly folders: () => FolderInfo[],
    private readonly tracker: SurfaceTracker = new SurfaceTracker(),
  ) {}

  surfaces(): SurfaceSnapshot {
    return this.tracker.snapshot();
  }

  isTrusted(): boolean {
    return vscode.workspace.isTrusted;
  }

  private serial<T>(fn: () => Promise<T>): Promise<T> {
    const r = this.queue.then(fn, fn);
    this.queue = r.catch(() => undefined);
    return r;
  }

  /** The same exclusion as the diagram file index: `sysml.exclude` plus `files.exclude`. */
  private isExcluded = (rel: string): boolean => {
    const sysml = vscode.workspace.getConfiguration("sysml").get<string[]>("exclude", ["**/node_modules/**"]);
    const files = vscode.workspace.getConfiguration("files").get<Record<string, unknown>>("exclude");
    return makeIndexFilter(sysml, files)(rel);
  };

  /** Checks containment by real path (symlinks) and exclusion before any read or write. */
  private async toUri(path: string): Promise<vscode.Uri> {
    return vscode.Uri.file(await resolveToolPath(this.folders(), path, this.isExcluded));
  }

  private toPath(uri: vscode.Uri): string | undefined {
    return uri.scheme === "file" ? fsPathToToolPath(this.folders(), uri.fsPath) : undefined;
  }

  /** The URI of an existing diagram file for a workspace-relative path (checked like every diagram path); throws `ToolError` otherwise. */
  async uriForPath(path: string): Promise<string> {
    const problem = validateDiagramPath(path);
    if (problem) throw new ToolError(`Invalid diagram path "${path}": ${problem}. Use sysml_list_diagrams for the available paths.`);
    const uri = await this.toUri(path);
    if (!(await Promise.resolve(vscode.workspace.fs.stat(uri)).then(() => true, () => false))) throw new ToolError(`No diagram file "${path}". Use sysml_list_diagrams for the available paths.`);
    return uri.toString();
  }

  editorState(): EditorState {
    const s = this.provider.editorState();
    const a = s.active && this.toPath(vscode.Uri.parse(s.active.uri));
    const open = s.open.flatMap((u) => this.toPath(vscode.Uri.parse(u)) ?? []).sort();
    return a !== undefined && s.active ? { active: { path: a, focused: s.active.focused, ...(s.active.hover !== undefined ? { hover: s.active.hover } : {}), selection: s.active.selection }, open } : { open };
  }

  async list(): Promise<DiagramFileInfo[]> {
    await this.files.ready;
    const uris = new Set([...this.files.index.allUris(), ...this.provider.openUris()]);
    const out: DiagramFileInfo[] = [];
    for (const key of uris) {
      const uri = vscode.Uri.parse(key);
      const path = this.toPath(uri);
      if (path === undefined) continue;
      const open = this.provider.openDocument(uri);
      const doc = open ? open.state.doc : this.files.index.get(key);
      if (doc) out.push({ path, open: open !== undefined, ...(open ? { unsaved: open.state.dirty } : {}), doc });
      else out.push({ path, open: open !== undefined, ...(open ? { unsaved: open.state.dirty } : {}), problems: open?.state.problems ?? [{ path: "", message: "not a valid diagram file" }] });
    }
    return out;
  }

  private async load(uri: vscode.Uri, path: string): Promise<DiagramDocument> {
    return (await this.loadText(uri, path)).doc;
  }

  private async loadText(uri: vscode.Uri, path: string): Promise<{ text: string; doc: DiagramDocument }> {
    let text: string;
    try {
      text = decoder.decode(await vscode.workspace.fs.readFile(uri));
    } catch {
      throw new ToolError(`No diagram file "${path}". Use sysml_list_diagrams for the available paths.`);
    }
    const r = parseDiagram(text);
    if (!r.ok) throw new ToolError(`"${path}" is not a valid diagram file: ${r.problems.slice(0, 5).map((p) => `${p.path} ${p.message}`.trim()).join("; ")}`);
    return { text, doc: r.doc };
  }

  /**
   * The line crossings the webview last measured for an open diagram (D148). A closed diagram reports none to the tools: its
   * last count would appear or change whenever a short-lived render editor measured it, so two reads could disagree.
   */
  private crossingsOf(uri: vscode.Uri, open: boolean): Pick<DiagramContent, "crossings"> {
    const m = open ? crossingStore.get(uri.toString()) : undefined;
    return m ? { crossings: { ...m, open } } : {};
  }

  private idsOf(uri: vscode.Uri): Pick<DiagramContent, "elementOfId"> {
    const r = this.provider.idResolverFor(uri);
    return r ? { elementOfId: r } : {};
  }

  async read(path: string): Promise<DiagramContent> {
    const uri = await this.toUri(path);
    const open = this.provider.openDocument(uri);
    if (open) {
      const doc = open.state.doc;
      if (!doc) throw new ToolError(`"${path}" is open but is not a valid diagram file: ${(open.state.problems ?? []).slice(0, 5).map((p) => `${p.path} ${p.message}`.trim()).join("; ")}`);
      return { path, open: true, unsaved: open.state.dirty, doc, sourceOf: sourceMapperFor(uri), ...this.crossingsOf(uri, true), ...this.idsOf(uri) };
    }
    return { path, open: false, unsaved: false, doc: await this.load(uri, path), sourceOf: sourceMapperFor(uri), ...this.crossingsOf(uri, false), ...this.idsOf(uri) };
  }

  async reload(path: string): Promise<boolean> {
    const open = this.provider.openDocument(await this.toUri(path));
    if (!open || open.state.dirty) return false;
    await this.provider.revertCustomDocument(open);
    return true;
  }

  async renderImage(path: string, format: "png" | "svg" = "png"): Promise<DiagramImage> {
    try {
      const c = await this.read(path);
      const out = await this.provider.renderImage(await this.toUri(path), serializeDiagram(c.doc), format);
      return format === "svg" ? { ok: true, svg: out } : { ok: true, png: new Uint8Array(Buffer.from(out, "base64")) };
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e) };
    }
  }

  create(request: Parameters<DiagramService["create"]>[0]): Promise<DiagramWriteResult> {
    return this.serial(async () => {
      let uri: vscode.Uri;
      if (request.path !== undefined) {
        uri = await this.toUri(request.path);
        if (await entryExists(uri.fsPath)) throw new ToolError(`"${request.path}" already exists; existing diagrams are never overwritten. Choose another path, or omit path.`);
        // A file deleted on disk can still be open in an editor, which would keep its old content over the new file (#757).
        if (this.provider.openDocument(uri)) throw new ToolError(`"${request.path}" is still open in a diagram editor (its file may have been deleted). Close the editor first, or choose another path.`);
      } else {
        const target = diagramTargetFolder(request.root);
        if (!target) throw new ToolError("No workspace folder is open, so there is nowhere to create a diagram.");
        const taken = new Set((await Promise.resolve(vscode.workspace.fs.readDirectory(target.dir)).then((d) => d, () => [] as [string, vscode.FileType][])).map(([n]) => n));
        uri = vscode.Uri.joinPath(target.dir, uniqueFileName(defaultDiagramFileName(request.root.name ?? "diagram"), (n) => taken.has(n)));
      }
      const path = this.toPath(uri);
      if (path === undefined) throw new ToolError("The diagram would be outside the workspace.");
      await this.toUri(path); // real path and exclusion checks for the default location too
      const sourceOf = sourceMapperFor(uri);
      const doc = request.make(sourceOf);
      const text = serializeDiagram(doc);
      await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(uri, ".."));
      if (await entryExists(uri.fsPath)) throw new ToolError(`"${path}" appeared in the meantime; nothing was written.`);
      await createDiagramFile(uri, encoder.encode(text));
      this.files.index.set(uri.toString(), text);
      return { applied: "file", doc, sourceOf, path };
    });
  }

  edit(path: string, label: string, change: (doc: DiagramDocument, sourceOf: SourceMapper) => DiagramDocument | undefined): Promise<DiagramWriteResult> {
    return this.serial(async () => {
      const uri = await this.toUri(path);
      const sourceOf = sourceMapperFor(uri);
      for (;;) {
        const open = this.provider.openDocument(uri);
        if (open) {
          const cur = open.state.doc;
          if (!cur) throw new ToolError(`"${path}" is open but is not a valid diagram file, so it cannot be edited.`);
          const next = change(cur, sourceOf);
          if (!next) return { applied: "none", doc: cur, sourceOf, path };
          // Undoable by the user, and left unsaved: the tab shows it as modified.
          this.provider.edit(open, next, `${label} (agent)`);
          return { applied: "editor", doc: open.state.doc ?? next, sourceOf, path };
        }
        const { text, doc: cur } = await this.loadText(uri, path);
        const next = change(cur, sourceOf);
        if (!next) return { applied: "none", doc: cur, sourceOf, path };
        if (await this.write(uri, text, next)) return { applied: "file", doc: next, sourceOf, path };
        // The diagram was opened in an editor while we worked: take the open-document path.
      }
    });
  }

  /** Writes a closed diagram unless it changed on disk since `before` was read; false when an editor opened it meanwhile. */
  private async write(uri: vscode.Uri, before: string, doc: DiagramDocument): Promise<boolean> {
    const text = serializeDiagram(doc);
    const r = await writeIfUnchanged(
      { read: async () => decoder.decode(await vscode.workspace.fs.readFile(uri)), write: (t) => writeDiagramFile(uri, encoder.encode(t)) },
      before,
      text,
      () => this.provider.openDocument(uri) !== undefined,
    );
    if (r === "open") return false;
    this.files.index.set(uri.toString(), text);
    return true;
  }

  layout(path: string, direction?: "down" | "right" | "left" | "up", force = false, replacePlaced = false, maxElements = 20): Promise<DiagramWriteResult> {
    return this.serial(async () => {
      const uri = await this.toUri(path);
      const sourceOf = sourceMapperFor(uri);
      const open = this.provider.openDocument(uri);
      const answer = (doc: DiagramDocument, bar: BarSummary | undefined, v: { crossingsBefore?: number; crossingsAfter?: number; kept: boolean }, note: string, placedKept: number): NonNullable<DiagramWriteResult["layout"]> => ({
        ...(v.crossingsBefore !== undefined ? { crossingsBefore: v.crossingsBefore } : {}),
        ...(v.crossingsAfter !== undefined ? { crossingsAfter: v.crossingsAfter } : {}),
        kept: v.kept,
        note,
        ...(bar ? { meetsBar: bar.meetsBar, problems: bar.problems.slice(0, 10), line: bar.meetsBar ? "ok" : bar.problems.map((p) => `${p.code}: ${p.message}`).join("; ") } : {}),
        size: layoutSize(doc, maxElements),
        ...(placedKept ? { placedKept } : {}),
      });
      const keptCount = (doc: DiagramDocument): number => (replacePlaced ? 0 : doc.nodes.filter((n) => isFlagged(n, "placed") && !isFlagged(n, "pinned")).length);
      if (!open) {
        // A closed diagram is not opened in an editor tab (D217): a temporary panel lays it out and the file is written. Pinned nodes and
        // nodes placed by hand keep their box; `replacePlaced` lays the latter out too. Nothing is written when the previous layout is better.
        for (;;) {
          const { text, doc: cur } = await this.loadText(uri, path);
          const dirDoc = (direction ? applyDiagramStyle(cur, { layoutDirection: direction }) : undefined) ?? cur;
          const stripped = withoutLayout(cur, dirDoc, replacePlaced);
          let laid: Awaited<ReturnType<DiagramEditorProvider["layoutClosed"]>>;
          try {
            laid = await this.provider.layoutClosed(uri, serializeDiagram(stripped));
          } catch (e) {
            throw new ToolError(`The layout could not be computed: ${e instanceof Error ? e.message : String(e)}`);
          }
          if (!laid.doc) throw new ToolError("The layout could not be computed: the diagram does not parse.");
          const v = layoutVerdict(cur, laid.doc, force || direction !== undefined, {});
          if (v.kept) return { applied: "none", doc: cur, sourceOf, path, layout: answer(cur, undefined, v, `The new layout has more line crossings (${v.crossingsAfter}) than the current one (${v.crossingsBefore}), so the file was left as it is. Pass force: true to apply it.`, keptCount(cur)) };
          if (await this.write(uri, text, laid.doc))
            return { applied: "file", doc: laid.doc, sourceOf, path, layout: answer(laid.doc, laid.bar, v, `The diagram was laid out and saved in the file. Line crossings ${v.crossingsBefore} before, ${v.crossingsAfter} after.`, keptCount(cur)) };
        }
      }
      const before = open.state.doc;
      if (!before) throw new ToolError(`"${path}" is open but is not a valid diagram file, so it cannot be laid out.`);
      const was = JSON.stringify(before);
      const styled = direction ? applyDiagramStyle(before, { layoutDirection: direction }) : undefined;
      if (styled) this.provider.edit(open, styled, "Layout Direction (agent)");
      // The new layout is compared with the current one before it is applied: a worse one is refused (no edit, nothing unsaved, #769).
      // A new direction always takes the new layout (the old one ran the other way).
      const base = open.state.doc ?? before;
      let verdict: ReturnType<typeof layoutVerdict> | undefined;
      const barBefore = crossingStore.get(uri.toString())?.bar;
      let barAfter: BarSummary | undefined;
      try {
        barAfter = await this.provider.autoLayout(open, (next, bar) => {
          verdict = layoutVerdict(base, next, force || styled !== undefined, { before: barBefore, after: bar });
          return !verdict.kept;
        }, !replacePlaced);
      } catch (e) {
        throw new ToolError(`The layout could not be computed: ${e instanceof Error ? e.message : String(e)}`);
      }
      const now = open.state.doc ?? before;
      const changed = JSON.stringify(now) !== was;
      const unsaved = open.state.dirty ? " The diagram has unsaved changes until the user saves it." : "";
      if (!verdict) return { applied: changed ? "editor" : "none", doc: now, sourceOf, path, layout: answer(now, barBefore, { kept: false }, `The editor produced no new layout.${unsaved}`, keptCount(now)) };
      const { crossingsBefore, crossingsAfter, kept } = verdict;
      const note = kept
        ? `The new layout has more line crossings (${crossingsAfter}) than the current one (${crossingsBefore}), so it was not applied and the previous layout was kept. Pass force: true to apply it.${unsaved}`
        : `Line crossings ${crossingsBefore} before, ${crossingsAfter} after.${unsaved}`;
      return { applied: changed ? "editor" : "none", doc: now, sourceOf, path, layout: answer(now, kept ? barBefore : barAfter, verdict, note, keptCount(now)) };
    });
  }
}
