import { execFileSync, spawn, type ChildProcessWithoutNullStreams } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, renameSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import * as path from "node:path";
import { ServerIndex, type DocumentsResult } from "../../src/client/server-index.js";

/**
 * A model from SysML text for unit tests, built by the Rust core: the files are written to a temporary folder, `sysml model
 * documents` (the language server's `model/documents` answer) reads them, and a `ServerIndex` is fed that answer. Results are cached
 * on disk by content hash (and the binary's size and mtime), so a warm `npm test` does not start the binary.
 */

export interface ModelOptions {
  /** Include the library documents the files resolve into (default true). */
  library?: boolean;
}

const repo = path.resolve(import.meta.dirname, "../..");
const exe = process.platform === "win32" ? "sysml.exe" : "sysml";
/**
 * `$SYSML_BIN`, else the newest of the `test-bin` build (`npm test` builds it: optimized, about 8x faster than debug on a large
 * workspace), the debug build and the release build (acceptance grading may have only a release build).
 */
/** The `sysml` binary the unit tests run (`modelOf` here and the planner server in plan-server.ts). */
export const binary =
  process.env["SYSML_BIN"] ??
  ["test-bin", "debug", "release"]
    .map((profile) => path.join(repo, "target", profile, exe))
    .filter((p) => existsSync(p))
    .sort((a, b) => statSync(b).mtimeMs - statSync(a).mtimeMs)[0] ??
  path.join(repo, "target", "test-bin", exe);
const cacheDir = path.join(repo, "node_modules", ".cache", "sysml-model");

/** Leading URI path segments shared by every document: the folder the test pretends the files are in. */
function commonDir(uris: string[]): string {
  if (uris.length === 0) return "file:///w";
  const dirs = uris.map((u) => u.slice(0, u.lastIndexOf("/")).split("/"));
  const first = dirs[0]!;
  let n = first.length;
  for (const d of dirs) {
    let i = 0;
    while (i < n && i < d.length && d[i] === first[i]) i++;
    n = i;
  }
  return first.slice(0, n).join("/");
}

/** One `sysml model documents --serve` child per test worker, started on first use; it serializes library documents once. */
let child: { proc: ChildProcessWithoutNullStreams; pending: ((line: string) => void)[]; buffer: string; stderr: string } | undefined;

function server(): NonNullable<typeof child> {
  if (child && child.proc.exitCode === null && !child.proc.killed) return child;
  const proc = spawn(binary, ["model", "documents", "--serve"], { stdio: ["pipe", "pipe", "pipe"] });
  const c = { proc, pending: [] as ((line: string) => void)[], buffer: "", stderr: "" };
  proc.stdout.setEncoding("utf8");
  proc.stdout.on("data", (chunk: string) => {
    c.buffer += chunk;
    for (let i = c.buffer.indexOf("\n"); i >= 0; i = c.buffer.indexOf("\n")) {
      const line = c.buffer.slice(0, i);
      c.buffer = c.buffer.slice(i + 1);
      c.pending.shift()?.(line);
    }
  });
  proc.stderr.on("data", (chunk: Buffer) => (c.stderr += chunk.toString()));
  const fail = () => {
    for (const p of c.pending.splice(0)) p(JSON.stringify({ error: `sysml model documents --serve exited: ${c.stderr}` }));
  };
  proc.on("exit", fail);
  proc.on("error", fail);
  proc.unref();
  (proc.stdout as unknown as { unref(): void }).unref?.();
  (proc.stderr as unknown as { unref(): void }).unref?.();
  (proc.stdin as unknown as { unref(): void }).unref?.();
  process.once("exit", () => proc.kill());
  child = c;
  return c;
}

function ask(dir: string, library: boolean): Promise<string> {
  const c = server();
  return new Promise((resolve, reject) => {
    c.pending.push((line) => {
      const answer = JSON.parse(line) as { data?: unknown; error?: string };
      if (answer.error !== undefined) reject(new Error(`sysml model documents failed: ${answer.error}`));
      else resolve(JSON.stringify(answer.data));
    });
    c.proc.stdin.write(JSON.stringify({ workspace: dir, library }) + "\n");
  });
}

async function runBinary(files: Record<string, string>, library: boolean): Promise<string> {
  if (!existsSync(binary)) throw new Error(`${binary} is missing: run "cargo build -p sysml-cli --profile test-bin" (npm test does this first)`);
  const all = Object.keys(files);
  // Documents that are not files (a library or an unsaved buffer) are read as files of their own and named by their URI again.
  const uris = all.filter((u) => u.startsWith("file:"));
  const others = all.filter((u) => !u.startsWith("file:"));
  const base = commonDir(uris);
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "sysml-model-")));
  const aliases = new Map<string, string>();
  try {
    for (const uri of uris) {
      if (!uri.startsWith(base + "/")) throw new Error(`modelOf: ${uri} is not under ${base}`);
      const file = path.join(dir, ...decodeURIComponent(uri.slice(base.length + 1)).split("/"));
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, files[uri]!);
    }
    others.forEach((uri, i) => {
      const file = path.join(dir, `__other${i}__`, (decodeURIComponent(uri).split(/[/:]/).pop() || "doc") + (/\.(sysml|kerml)$/.test(uri) ? "" : ".sysml"));
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, files[uri]!);
      aliases.set(new URL("file://" + file.split(path.sep).join("/")).href, uri);
    });
    let data: string;
    try {
      data = await ask(dir, library);
    } catch {
      // The persistent child failed: fall back to one process for this call.
      const args = ["model", "documents", "--no-project", "--workspace", dir, "--format", "json"];
      if (library) args.push("--library");
      let out: string;
      try {
        out = execFileSync(binary, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
      } catch (e) {
        const err = e as { stdout?: string; stderr?: string };
        throw new Error(`sysml model documents failed: ${err.stderr || err.stdout || String(e)}`);
      }
      data = JSON.stringify((JSON.parse(out) as { data: unknown }).data);
    }
    // The temporary folder stands for `base` in every URI.
    const prefix = new URL("file://" + dir.split(path.sep).join("/")).href.replace(/\/$/, "");
    let out = data.split(prefix).join(base);
    for (const [aliasUri, original] of aliases) out = out.split(aliasUri.replace(prefix, base)).join(original);
    return out;
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/** The Rust core's `model/documents` answer for `files` (cached on disk by content). */
export async function documentsOf(files: Record<string, string>, library: boolean): Promise<DocumentsResult> {
  if (!existsSync(binary)) throw new Error(`${binary} is missing: run "cargo build -p sysml-cli --profile test-bin" (npm test does this first)`);
  const st = statSync(binary);
  const hash = createHash("sha256");
  hash.update(`${st.size}:${Math.floor(st.mtimeMs)}:${library}\n`);
  for (const uri of Object.keys(files).sort()) hash.update(`${uri}\0${files[uri]}\0`);
  const cache = path.join(cacheDir, hash.digest("hex") + ".json");
  let text: string;
  if (existsSync(cache)) text = readFileSync(cache, "utf8");
  else {
    text = await runBinary(files, library);
    mkdirSync(cacheDir, { recursive: true });
    const tmp = `${cache}.${process.pid}.tmp`;
    writeFileSync(tmp, text);
    renameSync(tmp, cache);
  }
  return JSON.parse(text) as DocumentsResult;
}

/** The model of `files` (document URI to text), read by the Rust core. */
export async function modelOf(files: Record<string, string>, options: ModelOptions = {}): Promise<ServerIndex> {
  const answer = await documentsOf(files, options.library ?? true);
  const index = new ServerIndex(
    { request: <T>() => Promise.resolve(answer as unknown as T), onChanged: () => () => {} },
    { key: (u) => u, include: (k) => /\.(sysml|kerml)$/.test(k), retries: 1 },
  );
  await index.ready;
  return index;
}
