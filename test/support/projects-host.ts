import { mkdirSync, mkdtempSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ModelChanged } from "../../src/client/model-requests.js";
import { ModelReaders } from "../../src/client/model-readers.js";
import { ServerPlanner } from "../../src/client/plan-requests.js";
import type { ProjectsReply } from "../../src/client/project-options.js";
import { FakeHost } from "../../src/model-service/fake-host.js";
import type { ApplyOutcome } from "../../src/model-service/service.js";
import type { PlanSource, TextEdit } from "../../src/shared/edit/types.js";
import type { LoadedDiagram } from "../../src/shared/edit/rename.js";
import { Session } from "./plan-server.js";

/**
 * A test host over the real server with one model per project (`projects`): each top folder of `files` is a workspace folder in
 * a temporary directory. SysML files are open in editors, except those named in `closed`, which the server reads from disk.
 */
export class ProjectsHost extends FakeHost {
  readonly dir = realpathSync(mkdtempSync(path.join(tmpdir(), "sysml-projects-")));
  readonly session: Session;
  readonly readers: ModelReaders;
  private readonly closed: Set<string>;
  private readonly versions = () => Object.fromEntries([...this.session.docs].map(([u, d]) => [u, d.version]));

  constructor(files: Record<string, string>, closed: readonly string[] = []) {
    super();
    this.closed = new Set(closed.map((f) => this.uri(f)));
    for (const [name, text] of Object.entries(files)) {
      mkdirSync(path.dirname(path.join(this.dir, name)), { recursive: true });
      writeFileSync(path.join(this.dir, name), text);
      if (!name.endsWith(".sysml")) continue;
      this.buffers.set(this.uri(name), text);
      this.disk.set(this.uri(name), text);
    }
    const folders = [...new Set(Object.keys(files).map((f) => f.split("/")[0]!))].map((f) => this.uri(f));
    const session = (this.session = new Session(folders[0], folders));
    const listeners = new Set<(e: ModelChanged) => void>();
    session.onNotification = (method, params) => {
      if (method === "model/changed") for (const l of [...listeners]) l(params as ModelChanged);
    };
    this.readers = new ModelReaders(
      {
        // No standard library: these models do not use it, and it takes seconds to load.
        request: async <T>(m: string, p: unknown) => (await session.ready, session.request<T>(m, "library" in (p as object) ? { ...(p as object), library: false } : p)),
        onChanged: (l) => (listeners.add(l), () => void listeners.delete(l)),
      },
      { key: (u) => u, include: () => true, editorTexts: () => this.buffers, listProjects: async () => (await session.ready, (await session.request<ProjectsReply>("sysml/projects", {})).models) },
    );
    (this as { index: unknown }).index = this.readers;
    const planner = new ServerPlanner((m, p) => session.request(m, p), this.versions);
    this.serverPlan = async (intent, diagrams, project) => planner.plan(intent, project === undefined ? diagrams : [...diagrams, ...this.openElsewhere(project)], project);
    this.serverPreview = (params) => planner.preview(params);
  }

  /** As `VsCodeModelHost.otherProjectsDiagrams`. */
  private openElsewhere(project: string): LoadedDiagram[] {
    return [...this.diagramMemory.keys()].filter((u) => this.readers.projectOf(u) !== project).map((uri) => ({ uri, text: this.diagramDisk.get(uri)! }));
  }

  uri(name: string): string {
    return pathToFileURL(path.join(this.dir, name)).href;
  }

  text(name: string): string {
    return this.buffers.get(this.uri(name))!;
  }

  override planText(uri: string): string | undefined {
    return this.readers?.textOf(uri);
  }

  override async reload(): Promise<void> {
    if (!this.readers) return;
    await this.session.sync(new Map([...this.buffers].filter(([u]) => !this.closed.has(u))));
    await this.readers.settled();
  }

  override async applyAndSave(edits: readonly TextEdit[], sources: readonly PlanSource[]): Promise<ApplyOutcome> {
    const r = await super.applyAndSave(edits, sources);
    const changes = [...new Set(edits.map((e) => e.uri))].map((uri) => (writeFileSync(fileURLToPath(uri), this.disk.get(uri)!), { uri, type: 2 }));
    this.session.notify("workspace/didChangeWatchedFiles", { changes });
    await this.reload();
    return r;
  }

  dispose(): void {
    this.readers.dispose();
    this.session.dispose();
    rmSync(this.dir, { recursive: true, force: true });
  }
}
