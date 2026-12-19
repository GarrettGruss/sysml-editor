/**
 * Parse cache for the bundled standard library. Free of `vscode`: the storage directory is injected.
 *
 * The cache is one JSON file holding the serialized models of the clean library documents, keyed
 * by the extension version and a hash of every library file (path and text). A key mismatch, a
 * missing or unreadable file is a miss and the library is parsed as usual; the cache is then
 * rewritten. Cache problems never fail the load.
 */
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { mkdir, readdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join, relative, sep } from "node:path";
import type { ModelIndex } from "./index.js";
import { collect, type LoadedLibrary } from "./library.js";
import { LIBRARY_URI_SCHEME } from "../shared/model/library-uri.js";
import { deserializeModel, serializeModel, type SerializedModel } from "./serialize.js";

const FORMAT = 1;
const PREFIX = "library-cache-";

interface CacheFile {
  format: number;
  key: string;
  docs: Record<string, SerializedModel>;
}

export interface CachedLibraryOptions {
  /** Directory the cache file lives in (for example `context.globalStorageUri.fsPath`); no caching when omitted. */
  cacheDir?: string;
  /** Extension version plus a build identity (for example a hash of the extension bundle), part of the cache key. */
  version: string;
  chunk?: number;
  yieldFn?: () => Promise<void>;
  cancelled?: () => boolean;
}

export interface CachedLibraryResult extends LoadedLibrary {
  cache: "hit" | "miss" | "off";
}

/** Same as `loadLibraryChunked`, but documents found in a valid cache are not parsed. */
export async function loadLibraryCached(index: ModelIndex, dir: string, opts: CachedLibraryOptions): Promise<CachedLibraryResult> {
  const chunk = opts.chunk ?? 25;
  const yieldFn = opts.yieldFn ?? (() => new Promise<void>((r) => setTimeout(r, 0)));
  const files: string[] = [];
  collect(dir, files);
  files.sort();
  const result: CachedLibraryResult = { uris: [], failed: [], sysmlTexts: [], cache: opts.cacheDir ? "miss" : "off" };
  const entries: [string, string][] = [];
  const hash = createHash("sha256");
  for (const f of files) {
    try {
      const rel = relative(dir, f).split(sep).map(encodeURIComponent).join("/");
      const uri = `${LIBRARY_URI_SCHEME}:///${rel}`;
      const text = readFileSync(f, "utf8");
      entries.push([uri, text]);
      hash.update(uri).update("\0").update(text).update("\0");
      if (f.endsWith(".sysml")) result.sysmlTexts.push(text);
      result.uris.push(uri);
    } catch (e) {
      result.failed.push({ path: f, error: String(e) });
    }
  }
  const key = `${opts.version}:${hash.digest("hex")}`;
  const cached = opts.cacheDir ? await readCache(opts.cacheDir, key) : undefined;
  if (cached) {
    result.cache = "hit";
    for (const [uri, text] of entries) {
      const m = cached.docs[uri];
      if (m) index.seedParsed(uri, text, { model: deserializeModel(m), errors: [] });
    }
  }
  for (let i = 0; i < entries.length; i += chunk) {
    if (opts.cancelled?.()) return result;
    index.setDocuments(entries.slice(i, i + chunk));
    await yieldFn();
  }
  if (opts.cacheDir && !cached && !opts.cancelled?.()) {
    const docs: Record<string, SerializedModel> = {};
    for (const [uri] of entries) {
      const d = index.getDocument(uri);
      if (d && d.errors.length === 0 && !d.detailsPending) docs[uri] = serializeModel(d.model);
    }
    await writeCache(opts.cacheDir, { format: FORMAT, key, docs });
  }
  return result;
}

/** One file per key, so windows running different builds do not overwrite each other. */
function fileFor(key: string): string {
  return `${PREFIX}${createHash("sha256").update(key).digest("hex").slice(0, 16)}.json`;
}

async function readCache(dir: string, key: string): Promise<CacheFile | undefined> {
  try {
    const c = JSON.parse(await readFile(join(dir, fileFor(key)), "utf8")) as CacheFile;
    return c.format === FORMAT && c.key === key && c.docs ? c : undefined;
  } catch {
    return undefined;
  }
}

async function writeCache(dir: string, c: CacheFile): Promise<void> {
  try {
    await mkdir(dir, { recursive: true });
    const name = fileFor(c.key);
    const tmp = join(dir, `${name}.${process.pid}.tmp`);
    await writeFile(tmp, JSON.stringify(c));
    await rename(tmp, join(dir, name));
    // Older caches are never read again; another window's file is recreated by that window on its next start.
    for (const f of await readdir(dir)) if (f.startsWith(PREFIX) && f.endsWith(".json") && f !== name) await rm(join(dir, f), { force: true });
  } catch {
    /* the cache is an optimization only */
  }
}
