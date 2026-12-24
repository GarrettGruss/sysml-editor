/** The VS Code implementation of the diagram service the agent tools use (see `DiagramService`). */
import * as vscode from "vscode";
import { entryExists, entryGone, fsPathToToolPath, resolveToolPath, type FolderInfo } from "../agent-paths.js";
import { SurfaceTracker, type SurfaceSnapshot } from "../agent-tools/editor-surfaces.js";
import { barLine, barWords, judgeBar, layoutSize, layoutVerdict, validateDiagramPath } from "./agent/diagram-tools.js";
import { ToolError, type DiagramContent, type EditorState, type LayoutOptions, type DiagramFileInfo, type DiagramImage, type DiagramService, type DiagramWriteResult } from "../agent-tools/types.js";
import { crossingStore } from "./crossing-store.js";
import { diagramTargetFolder, type DiagramFiles } from "./commands.js";
import type { DiagramEditorProvider } from "./diagram-editor.js";
import { applyDiagramStyle } from "./edits.js";
import type { BarSummary } from "./protocol.js";
import { isFlagged, layoutDirectionOf } from "./style.js";
import { parseDiagram, serializeDiagram, type DiagramDocument } from "../shared/diagram-format.js";
import { defaultDiagramFileName, uniqueFileName } from "./new-diagram.js";
import { makeIndexFilter } from "../util/exclude.js";
import { sourceMatches } from "../shared/edit/hash.js";
import { writeIfUnchanged } from "./agent-guards.js";
import { createDiagramFile, writeExistingDiagramFile } from "./write-uri.js";
import type { SourceMapper } from "./resolve.js";
import { workspaceSourceMapper } from "./source-mapper.js";
import { routesSaid } from "./layout-routes.js";

const decoder = new TextDecoder();
const encoder = new TextEncoder();

const sourceMapperFor = (uri: vscode.Uri): SourceMapper => workspaceSourceMapper(uri, uri.toString());


/** A layout decision with the two bars it was made on. */
type Verdict = ReturnType<typeof layoutVerdict> & { before?: BarSummary; after?: BarSummary };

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
    return a !== undefined && s.active ? { active: { path: a, focused: s.active.focused, ...(s.active.hover !== undefined ? { hover: s.active.hover } : {}), selection: s.active.selection, ...(s.active.row ? { row: s.active.row } : {}) }, open } : { open };
  }

  /**
   * An editor still holds the document of a file that is gone from the disk: tools say nothing about such a file (it does not exist).
   * A diagram of New Diagram that was never saved has no file on purpose, and is a diagram like any other.
   */
  private async gone(uri: vscode.Uri): Promise<boolean> {
    const open = this.provider.openDocument(uri);
    return open !== undefined && !open.pending && uri.scheme === "file" && (await entryGone(uri.fsPath));
  }

  /**
   * The open diagrams with the content they hold, without those whose file is gone. With `saved` also without those that were never saved:
   * a build writes the file of either.
   */
  async openContents(saved = false): Promise<{ uri: string; text: string }[]> {
    const out: { uri: string; text: string }[] = [];
    for (const d of this.provider.openContents()) {
      const uri = vscode.Uri.parse(d.uri);
      if (await this.gone(uri)) continue;
      if (saved && this.provider.openDocument(uri)?.pending) continue;
      out.push(d);
    }
    return out;
  }

  private noFile(path: string, uri: vscode.Uri): ToolError {
    const dirty = this.provider.openDocument(uri)?.state.dirty;
    return new ToolError(`No diagram file "${path}"${dirty ? " (its open editor still holds unsaved changes; save the editor to write the file again)" : ""}. Use sysml_list_diagrams for the available paths.`);
  }

  async list(): Promise<DiagramFileInfo[]> {
    await this.files.ready;
    const uris = new Set([...this.files.index.allUris(), ...this.provider.openUris()]);
    const out: DiagramFileInfo[] = [];
    for (const key of uris) {
      const uri = vscode.Uri.parse(key);
      const path = this.toPath(uri);
      if (path === undefined) continue;
      if (await this.gone(uri)) continue;
      const open = this.provider.openDocument(uri);
      const doc = open ? open.state.doc : this.files.index.get(key);
      if (doc) out.push({ path, uri: key, open: open !== undefined, ...(open ? { unsaved: open.state.dirty } : {}), doc });
      else out.push({ path, uri: key, open: open !== undefined, ...(open ? { unsaved: open.state.dirty } : {}), problems: open?.state.problems ?? [{ path: "", message: "not a valid diagram file" }] });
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
    if (await this.gone(uri)) throw this.noFile(path, uri);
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
        // A file deleted on disk can still be open in an editor, which would keep its old content over the new file (#757): the file is
        // written and the editor reads it again, unless the editor holds changes that would be lost.
        const held = this.provider.openDocument(uri);
        if (held?.pending) throw new ToolError(`"${request.path}" is open as a new diagram that was not saved yet; save or close it, or choose another path.`);
        if (held?.state.dirty) throw new ToolError(`"${request.path}" was deleted on disk but its open editor holds unsaved changes; save the editor to write the file again, or close it and discard them.`);
      } else {
        const target = diagramTargetFolder(request.root);
        if (!target) throw new ToolError("No workspace folder is open, so there is nowhere to create a diagram.");
        const taken = new Set((await Promise.resolve(vscode.workspace.fs.readDirectory(target.dir)).then((d) => d, () => [] as [string, vscode.FileType][])).map(([n]) => n));
        // The name of a diagram that is open without a file (never saved, or its file was deleted) is not free either.
        for (const u of this.provider.openUris()) {
          const open = vscode.Uri.parse(u);
          if (vscode.Uri.joinPath(open, "..").toString() === target.dir.toString()) taken.add(open.path.split("/").pop()!);
        }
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
      const stale = this.provider.openDocument(uri);
      // An edit made while the file was written is kept; saving then asks which of the two to take.
      if (stale && !stale.state.dirty) await this.provider.revertCustomDocument(stale);
      return { applied: "file", doc, sourceOf, path };
    });
  }

  edit(path: string, label: string, change: (doc: DiagramDocument, sourceOf: SourceMapper) => DiagramDocument | undefined): Promise<DiagramWriteResult> {
    return this.serial(async () => {
      const uri = await this.toUri(path);
      const sourceOf = sourceMapperFor(uri);
      if (await this.gone(uri)) throw this.noFile(path, uri);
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
      { read: async () => decoder.decode(await vscode.workspace.fs.readFile(uri)), write: async (t) => { if (!(await writeExistingDiagramFile(uri, encoder.encode(t)))) throw new ToolError("the diagram file was deleted in the meantime; nothing was written"); } },
      before,
      text,
      () => this.provider.openDocument(uri) !== undefined,
    );
    if (r === "open") return false;
    this.files.index.set(uri.toString(), text);
    return true;
  }

  unsavedPaths(): string[] {
    const out: string[] = [];
    for (const key of this.provider.openUris()) {
      const uri = vscode.Uri.parse(key);
      const path = this.toPath(uri);
      if (path !== undefined && this.provider.openDocument(uri)?.state.dirty) out.push(path);
    }
    return out;
  }

  writeText(path: string, text: string, created: boolean, source?: { length: number; hash: string }): Promise<void> {
    return this.serial(async () => {
      const uri = await this.toUri(path);
      const open = this.provider.openDocument(uri);
      if (created && (await entryExists(uri.fsPath))) throw new ToolError(`"${path}" appeared in the meantime; it was not overwritten.`);
      if (open) {
        if (created && open.state.dirty) throw new ToolError(`"${path}" has no file, but its open editor holds unsaved changes; save the editor to write the file, or close it, and build again.`);
        if (open.state.dirty) throw new ToolError(`"${path}" is open with changes that are not saved; save or close it first.`);
        const r = parseDiagram(text);
        if (!r.ok) throw new ToolError(`The new "${path}" is not a valid diagram file.`);
        this.provider.edit(open, r.doc, "Build Diagrams");
        await this.provider.saveCustomDocument(open);
        return;
      }
      if (created) {
        await vscode.workspace.fs.createDirectory(vscode.Uri.joinPath(uri, ".."));
        await createDiagramFile(uri, encoder.encode(text));
      } else {
        const now = await Promise.resolve(vscode.workspace.fs.readFile(uri)).then((b) => decoder.decode(b), () => undefined);
        if (now === undefined || (source && !sourceMatches({ uri: uri.toString(), ...source }, now))) throw new ToolError("the file changed on disk during the build; it was not overwritten, build again");
        if (!(await writeExistingDiagramFile(uri, encoder.encode(text)))) throw new ToolError("the file was deleted during the build; it was not made again, build again");
      }
      this.files.index.set(uri.toString(), text);
    });
  }

  saveOpen(path: string): Promise<void> {
    return this.serial(async () => {
      const open = this.provider.openDocument(await this.toUri(path));
      if (open?.state.dirty) await this.provider.saveCustomDocument(open);
    });
  }

  layout(path: string, direction?: "down" | "right" | "left" | "up", force = false, replacePlaced = false, maxElements = 20, opts: LayoutOptions = {}): Promise<DiagramWriteResult> {
    return this.serial(async () => {
      const judged = (b: BarSummary | undefined): BarSummary | undefined => b && judgeBar(b, opts.maxCrossings);
      const verdict = (base: DiagramDocument, next: DiagramDocument, always: boolean, before: BarSummary | undefined, after: BarSummary | undefined): Verdict => {
        const v = layoutVerdict(base, next, always, { before, after });
        const good = opts.keepGood === true && !always && before?.meetsBar === true && base.nodes.some((n) => n.x !== undefined && n.y !== undefined);
        return { ...v, kept: v.kept || good, before, after };
      };
      const turn = direction === undefined && opts.keepDirection !== true;
      const uri = await this.toUri(path);
      const sourceOf = sourceMapperFor(uri);
      if (await this.gone(uri)) throw this.noFile(path, uri);
      /** Told when the layout runs another way than the diagram said. */
      const ranOther = (was: DiagramDocument, now: DiagramDocument): string => { const d = layoutDirectionOf(now); return turn && d && d !== layoutDirectionOf(was) ? ` It now runs ${d} (stored), because no layout met the bar the other way.` : ""; };
      const answer = (doc: DiagramDocument, bar: BarSummary | undefined, v: Verdict | undefined, note: string): NonNullable<DiagramWriteResult["layout"]> => {
        const placedKept = replacePlaced ? 0 : doc.nodes.filter((n) => isFlagged(n, "placed") && !isFlagged(n, "pinned")).length;
        const met = bar?.meetsBar === true;
        // What an agent needs to know first: whether it is done, and if not, what is left to do.
        const lead = met
          ? (this.provider.openDocument(uri)?.state.dirty ? "The diagram meets the bar; it only has to be saved. " : "Done: the diagram meets the bar and is saved. ")
          : !bar ? "" : placedKept
            ? `Not done: ${placedKept} node${placedKept === 1 ? "" : "s"} placed by hand kept their place; replacePlaced: true lays them out too. `
            : `Not done: this is the best automatic layout; see \`line\`. ${layoutSize(doc, maxElements).over ? "Split the diagram, or" : "To change it,"} pass \`strategy\` or \`groups\`. `;
        return {
          ...(v ? { crossingsBefore: v.crossingsBefore, crossingsAfter: v.crossingsAfter } : {}),
          kept: v?.kept ?? false,
          note: lead + note,
          ...(bar ? { meetsBar: bar.meetsBar, problems: bar.problems.slice(0, 10), line: barLine(bar), ...(bar.turns !== undefined ? { turns: bar.turns } : {}) } : {}),
          // Told, not stored (D216): the strategy of the layout that was drawn and every layout that was tried.
          ...(bar?.strategy !== undefined && !v?.kept ? { strategy: bar.strategy } : {}),
          ...(bar?.candidates?.length && !v?.kept ? { candidates: bar.candidates } : {}),
          size: layoutSize(doc, maxElements),
          ...(placedKept ? { placedKept } : {}),
          // Lines the user routed by hand (#1073): kept while they fit, drawn again otherwise.
          ...(bar?.routesKept || bar?.routesRedrawn ? { keptRoutes: bar.routesKept ?? 0, redrawnRoutes: bar.routesRedrawn ?? 0, ...(bar.routesCrossings ? { routesCrossings: bar.routesCrossings } : {}), ...(bar.routesProblems ? { routesProblems: bar.routesProblems } : {}) } : {}),
        };
      };
      const measured = (v: Verdict): string => (v.before && v.after ? `Before: ${barWords(v.before)}; new: ${barWords(v.after)}.` : `Line crossings ${v.crossingsBefore} before, ${v.crossingsAfter} in the new layout.`);
      const refused = (v: Verdict): string => `The new layout is not better than the current one, so the current one was kept. ${measured(v)}${v.before?.meetsBar ? "" : " Pass force: true to apply the new one."}`;
      const failed = (e: unknown): ToolError => (e instanceof ToolError ? e : new ToolError(`The layout could not be computed: ${e instanceof Error ? e.message : String(e)}`));

      if (!this.provider.openDocument(uri)) {
        // A closed diagram (D217): a temporary panel measures the saved layout and the new one, and the better one is in the file afterwards.
        const { text, doc: cur } = await this.loadText(uri, path);
        const turned = direction || opts.swimlanes !== undefined ? applyDiagramStyle(cur, { ...(direction ? { layoutDirection: direction } : {}), ...(opts.swimlanes !== undefined ? { swimlanes: opts.swimlanes } : {}) }) : undefined;
        let v: Verdict | undefined;
        try {
          const laid = await this.provider.layoutClosed(uri, turned ? serializeDiagram(turned) : text, (_base, next, drawnBefore, drawnAfter) => {
            const before = judged(drawnBefore), after = judged(drawnAfter);
            // Compared with the file, not with the panel's document: a file without positions has no layout to keep.
            v = verdict(cur, next, force || turned !== undefined, before, after);
            return !v.kept;
          }, !replacePlaced, turn);
          const same = JSON.stringify(laid.doc) === JSON.stringify(cur);
          if (same) return { applied: "none", doc: cur, sourceOf, path, layout: answer(cur, judged(laid.bar), v, v?.kept ? refused(v) : "The layout is the one the file already has.") };
          if (await this.write(uri, text, laid.doc)) {
            const saved = "The file was saved; this cannot be undone in the editor (the earlier file is only in version control).";
            const what = v?.kept ? `${refused(v)} Nodes that had no position were placed.` : `The diagram was laid out.${v ? ` ${measured(v)}` : ""}${ranOther(cur, laid.doc)}`;
            return { applied: "file", doc: laid.doc, sourceOf, path, layout: answer(laid.doc, judged(laid.bar), v, `${what} ${saved}`) };
          }
        } catch (e) {
          crossingStore.delete(uri.toString()); // what the panel measured is not in the file
          throw failed(e);
        }
        // An editor opened the diagram meanwhile: it is laid out there, below, and stays unsaved.
      }
      const open = this.provider.openDocument(uri);
      const before = open?.state.doc;
      if (!open || !before) throw new ToolError(`"${path}" is open but is not a valid diagram file, so it cannot be laid out.`);
      const was = JSON.stringify(before);
      const styled = direction || opts.swimlanes !== undefined ? applyDiagramStyle(before, { ...(direction ? { layoutDirection: direction } : {}), ...(opts.swimlanes !== undefined ? { swimlanes: opts.swimlanes } : {}) }) : undefined;
      if (styled) this.provider.edit(open, styled, opts.swimlanes !== undefined && !direction ? (opts.swimlanes ? "Show Swimlanes (agent)" : "Hide Swimlanes (agent)") : "Layout Direction (agent)", opts.swimlanes !== undefined);
      // The new layout is compared with the current one before it is applied: a worse one is refused (no edit, nothing unsaved, #769).
      // A new direction always takes the new layout (the old one ran the other way).
      const base = open.state.doc ?? before;
      let v: Verdict | undefined;
      try {
        await this.provider.autoLayout(open, (next, drawnAfter) => {
          // Read here, not earlier: by now the webview has drawn and measured every edit made before this call.
          const drawn = judged(crossingStore.get(uri.toString())?.bar), after = judged(drawnAfter);
          v = verdict(base, next, force || styled !== undefined, drawn, after);
          return !v.kept;
        }, !replacePlaced, turn);
      } catch (e) {
        throw failed(e);
      }
      const now = open.state.doc ?? before;
      const applied = JSON.stringify(now) !== was ? "editor" as const : "none" as const;
      const unsaved = open.state.dirty ? " The diagram has unsaved changes until the user saves it." : "";
      const bar = !v ? judged(crossingStore.get(uri.toString())?.bar) : v.kept ? v.before : v.after;
      const note = !v ? "The layout is the one the diagram already has." : v.kept ? refused(v) : measured(v) + ranOther(base, now);
      return { applied, doc: now, sourceOf, path, layout: answer(now, bar, v, note + (routesSaid(bar) ? ` ${routesSaid(bar)}` : "") + unsaved) };
    });
  }
}
