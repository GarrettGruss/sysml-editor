import { execFileSync } from "node:child_process";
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
const binary = path.join(repo, "target", "debug", process.platform === "win32" ? "sysml.exe" : "sysml");
const cacheDir = path.join(repo, "node_modules", ".cache", "sysml-model");

/** Leading URI path segments shared by every document: the folder the test pretends the files are in. */
function commonDir(uris: string[]): string {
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

function runBinary(files: Record<string, string>, library: boolean): string {
  if (!existsSync(binary)) throw new Error(`${binary} is missing: run "cargo build -p sysml-cli" (npm test does this first)`);
  const uris = Object.keys(files);
  const base = commonDir(uris);
  const dir = realpathSync(mkdtempSync(path.join(tmpdir(), "sysml-model-")));
  try {
    for (const uri of uris) {
      if (!uri.startsWith(base + "/")) throw new Error(`modelOf: ${uri} is not under ${base}`);
      const file = path.join(dir, ...decodeURIComponent(uri.slice(base.length + 1)).split("/"));
      mkdirSync(path.dirname(file), { recursive: true });
      writeFileSync(file, files[uri]!);
    }
    const args = ["model", "documents", "--no-project", "--workspace", dir, "--format", "json"];
    if (library) args.push("--library");
    let out: string;
    try {
      out = execFileSync(binary, args, { encoding: "utf8", maxBuffer: 256 * 1024 * 1024, stdio: ["ignore", "pipe", "pipe"] });
    } catch (e) {
      const err = e as { stdout?: string; stderr?: string };
      throw new Error(`sysml model documents failed: ${err.stderr || err.stdout || String(e)}`);
    }
    const envelope = JSON.parse(out) as { data: unknown };
    // The temporary folder stands for `base` in every URI.
    const prefix = new URL("file://" + dir.split(path.sep).join("/")).href.replace(/\/$/, "");
    return JSON.stringify(envelope.data).split(prefix).join(base);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

function documentsOf(files: Record<string, string>, library: boolean): DocumentsResult {
  if (!existsSync(binary)) throw new Error(`${binary} is missing: run "cargo build -p sysml-cli" (npm test does this first)`);
  const st = statSync(binary);
  const hash = createHash("sha256");
  hash.update(`${st.size}:${Math.floor(st.mtimeMs)}:${library}\n`);
  for (const uri of Object.keys(files).sort()) hash.update(`${uri}\0${files[uri]}\0`);
  const cache = path.join(cacheDir, hash.digest("hex") + ".json");
  let text: string;
  if (existsSync(cache)) text = readFileSync(cache, "utf8");
  else {
    text = runBinary(files, library);
    mkdirSync(cacheDir, { recursive: true });
    const tmp = `${cache}.${process.pid}.tmp`;
    writeFileSync(tmp, text);
    renameSync(tmp, cache);
  }
  return JSON.parse(text) as DocumentsResult;
}

/** The model of `files` (document URI to text), read by the Rust core. */
export async function modelOf(files: Record<string, string>, options: ModelOptions = {}): Promise<ServerIndex> {
  const answer = documentsOf(files, options.library ?? true);
  const index = new ServerIndex(
    { request: <T>() => Promise.resolve(answer as unknown as T), onChanged: () => () => {} },
    { key: (u) => u, include: (k) => /\.(sysml|kerml)$/.test(k), retries: 1 },
  );
  await index.ready;
  return index;
}
