import { mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { pathToFileURL } from "node:url";
import { ServerIndex, type DocumentsResult, type ServerIndexSource } from "../../src/client/server-index.js";
import type { ModelChanged } from "../../src/client/model-requests.js";
import type { Element } from "../../src/shared/model/types.js";
import { Session } from "./plan-server.js";

let library: Promise<DocumentsResult> | undefined;

/**
 * The real language server on a temporary folder with a `ServerIndex` that follows its `model/changed` notifications, as in the
 * open editor; `differences` compares it with an index loaded from scratch (what the CLI or a reopened window shows).
 */
export class LiveIndex {
  readonly dir = realpathSync(mkdtempSync(path.join(tmpdir(), "sysml-live-")));
  readonly session: Session;
  readonly index: ServerIndex;
  /** The notifications so far. */
  readonly changes: ModelChanged[] = [];
  private readonly source: ServerIndexSource;
  private readonly texts = new Map<string, string>();

  constructor(files: Record<string, string>, make: (s: ServerIndexSource, o: ConstructorParameters<typeof ServerIndex>[1]) => ServerIndex = (s, o) => new ServerIndex(s, o)) {
    for (const [name, text] of Object.entries(files)) {
      writeFileSync(path.join(this.dir, name), text);
      this.texts.set(this.uri(name), text);
    }
    const session = (this.session = new Session(pathToFileURL(this.dir).href));
    const listeners = new Set<(e: ModelChanged) => void>();
    session.onNotification = (method, params) => {
      if (method !== "model/changed") return;
      this.changes.push(params as ModelChanged);
      for (const l of [...listeners]) l(params as ModelChanged);
    };
    this.source = {
      request: async <T>(m: string, p: unknown) => {
        await session.ready;
        if (!(p as { library?: boolean }).library) return session.request<T>(m, p);
        // The library is the same for every index and takes seconds to serialize: fetched once per test worker.
        library ??= session.request<DocumentsResult>(m, { uris: [], library: true });
        const own = await session.request<DocumentsResult>(m, { ...(p as object), library: false });
        return { ...own, documents: [...own.documents, ...(await library).documents] } as T;
      },
      onChanged: (l) => (listeners.add(l), () => void listeners.delete(l)),
    };
    this.index = make(this.source, { ...this.options, editorTexts: () => this.texts });
  }

  private readonly options = { key: (u: string) => u, include: (k: string) => k.endsWith(".sysml") };

  uri(name: string): string {
    return pathToFileURL(path.join(this.dir, name)).href;
  }

  /** Write files (`null` deletes one), tell the server as the file watcher does, and wait until the index has them. */
  async write(files: Record<string, string | null>): Promise<void> {
    const changes = Object.entries(files).map(([name, text]) => {
      const uri = this.uri(name);
      const type = text === null ? 3 : this.texts.has(uri) ? 2 : 1;
      if (text === null) {
        rmSync(path.join(this.dir, name));
        this.texts.delete(uri);
        this.index.expectFiles([], [uri]);
      } else {
        writeFileSync(path.join(this.dir, name), text);
        this.texts.set(uri, text);
        this.index.expectFiles([uri], []);
      }
      return { uri, type };
    });
    this.session.notify("workspace/didChangeWatchedFiles", { changes });
    await this.index.settled();
  }

  /** Each name an element writes whose resolution differs from a fresh load, or is not an element of the model shown. */
  async differences(): Promise<string[]> {
    const raw = await this.source.request<DocumentsResult>("model/documents", { library: false });
    const fresh = new ServerIndex({ request: (m, p) => this.source.request(m, p), onChanged: () => () => {} }, this.options);
    await fresh.ready;
    const out: string[] = [];
    const flat = (ix: ServerIndex, uri: string): Element[] => {
      const all: Element[] = [];
      const walk = (e: Element) => (all.push(e), e.members.forEach(walk));
      ix.getDocument(uri)?.model.roots.forEach(walk);
      return all;
    };
    const shown = new Set(this.index.uris().filter((u) => u.startsWith("file:")).flatMap((u) => flat(this.index, u)));
    const name = (e: Element | undefined) => (e ? `${e.uri.split("/").pop()}#${e.kind} ${e.qualifiedName ?? "?"}@${e.range.start.offset}` : "nothing");
    for (const d of raw.documents) {
      const live = flat(this.index, d.uri);
      const want = flat(fresh, d.uri);
      if (live.length !== want.length) out.push(`${d.uri}: ${live.length} elements, not ${want.length}`);
      const order: number[] = [];
      const walk = (i: number): void => (order.push(i), d.elements[i]!.members.forEach(walk));
      d.roots.forEach(walk);
      order.forEach((i, at) => {
        for (const n of Object.keys(d.elements[i]!.resolved)) {
          const got = live[at] && this.index.resolve(n, live[at]);
          const exp = fresh.resolve(n, want[at]!);
          if (name(got) !== name(exp)) out.push(`${name(want[at])}: ${n} is ${name(got)}, not ${name(exp)}`);
          else if (got?.uri.startsWith("file:") && !shown.has(got)) out.push(`${name(want[at])}: ${n} is not the element shown`);
        }
      });
    }
    return out;
  }

  dispose(): void {
    this.index.dispose();
    this.session.dispose();
    rmSync(this.dir, { recursive: true, force: true });
  }
}
