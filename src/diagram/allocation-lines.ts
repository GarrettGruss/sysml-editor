/**
 * `@Allocation { source; target | targetGlob; }` records drawn as derived `allocation` lines (#731).
 * Same result as `crates/sysml-core/src/tools/diagram_model.rs`. No `vscode` import.
 *
 * `sysml-core` must not depend on `sysml-physical`, so the Rust core parses the small record shape
 * itself (`alloc_record.rs`); this is the TypeScript counterpart. The TypeScript model has no element
 * IDs, so `.sysml/ids.json` is read here: an entry's `path` is the owner-ID chain and then the name.
 */
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";

/** Value of `key = "..."` in a block, unescaped. */
function field(block: string, key: string): string | undefined {
  const re = new RegExp(`(?<![A-Za-z0-9_])${key}\\s*=\\s*"((?:[^"\\\\]|\\\\.)*)"`);
  const m = re.exec(block);
  return m ? m[1]!.replace(/\\(.)/g, "$1") : undefined;
}

function blockAfter(text: string, marker: string): string | undefined {
  const at = text.indexOf(marker);
  if (at < 0) return undefined;
  const open = text.indexOf("{", at + marker.length);
  if (open < 0 || text.slice(at + marker.length, open).trim() !== "") return undefined;
  let inStr = false;
  for (let i = open; i < text.length; i++) {
    const c = text[i]!;
    if (inStr) {
      if (c === "\\") i++;
      else if (c === '"') inStr = false;
    } else if (c === '"') inStr = true;
    else if (c === "}") return text.slice(open, i + 1);
  }
  return undefined;
}

/** Glob match over `/` paths: `*` and `?` in a segment, `**` for any segments; a pattern without `/` matches at any depth. */
export function globMatch(pattern: string, path: string): boolean {
  let pat = pattern.replace(/\\/g, "/").replace(/^\.\//, "");
  if (!pat.includes("/")) pat = `**/${pat}`;
  const p = pat.split("/");
  const s = path.split("/").filter((x) => x !== "");
  const seg = (a: string, b: string): boolean => new RegExp(`^${a.replace(/[.+^${}()|[\]\\]/g, "\\$&").replace(/\*/g, ".*").replace(/\?/g, ".")}$`).test(b);
  const go = (i: number, j: number): boolean => {
    if (i === p.length) return j === s.length;
    if (p[i] === "**") {
      for (let k = j; k <= s.length; k++) if (go(i + 1, k)) return true;
      return false;
    }
    return j < s.length && seg(p[i]!, s[j]!) && go(i + 1, j + 1);
  };
  return go(0, 0);
}

/** Resolves an `e_` ID to its element. */
export type IdResolver = (id: string) => Element | undefined;

/** An ID resolver from the text of `.sysml/ids.json`: an entry's `path` is its owner's ID (if any) then its name, so the qualified name follows the owner chain. */
export function idResolverFromSidecar(sidecarText: string, index: ModelReader): IdResolver {
  let entries: Record<string, { path: string[] }> = {};
  try {
    entries = (JSON.parse(sidecarText) as { elements?: typeof entries }).elements ?? {};
  } catch {
    return () => undefined;
  }
  const qnOf = (id: string, depth = 0): string | undefined => {
    const path = entries[id]?.path;
    const name = path?.at(-1);
    if (!path || !name || depth > 100) return undefined;
    if (path.length < 2) return name;
    const owner = qnOf(path[0]!, depth + 1);
    return owner === undefined ? undefined : `${owner}::${name}`;
  };
  return (id) => {
    const qn = qnOf(id);
    return qn === undefined ? undefined : index.findByQualifiedName(qn)[0];
  };
}

/** Finds `.sysml/ids.json` in the diagram's folder or the nearest ancestor up to `stop`, and builds a resolver; re-read only when the file changes. */
export function sidecarResolverCache(readText: (path: string) => { text: string; stamp: number } | undefined): (diagramPath: string, stop: string | undefined, index: ModelReader) => IdResolver | undefined {
  const cache = new Map<string, { stamp: number; index: ModelReader; resolver: IdResolver }>();
  return (diagramPath, stop, index) => {
    let dir = diagramPath.replace(/[\\/][^\\/]*$/, "");
    for (let i = 0; i < 50 && dir; i++) {
      const file = `${dir}/.sysml/ids.json`;
      const got = readText(file);
      if (got) {
        const hit = cache.get(file);
        if (hit && hit.stamp === got.stamp && hit.index === index) return hit.resolver;
        const resolver = idResolverFromSidecar(got.text, index);
        cache.set(file, { stamp: got.stamp, index, resolver });
        return resolver;
      }
      if (stop !== undefined && dir === stop) break;
      const up = dir.replace(/[\\/][^\\/]*$/, "");
      if (up === dir) break;
      dir = up;
    }
    return undefined;
  };
}

function textOf(index: ModelReader, el: Element): string | undefined {
  return index.getDocument(el.uri)?.text.slice(el.range.start.offset, el.range.end.offset);
}

/** The `[source, target]` node pairs of every `@Allocation` record whose ends are both drawn. */
export function allocationLines(index: ModelReader, allocations: readonly Element[], nodeOfElement: ReadonlyMap<Element, string>, byId: IdResolver): [string, string][] {
  const out: [string, string][] = [];
  const codePaths: [string, string][] = [];
  for (const [el, id] of nodeOfElement) {
    if (el.kind !== "part") continue;
    const text = textOf(index, el);
    const path = text === undefined ? undefined : field(blockAfter(text, "@CodeRef") ?? "", "path");
    if (path !== undefined) codePaths.push([id, path]);
  }
  for (const m of allocations) {
    const text = textOf(index, m);
    const body = text === undefined ? undefined : blockAfter(text, "@Allocation");
    if (body === undefined) continue;
    const src = field(body, "source");
    const a = src === undefined ? undefined : byId(src);
    const aid = a ? nodeOfElement.get(a) : undefined;
    if (aid === undefined) continue;
    const target = field(body, "target");
    const glob = field(body, "targetGlob");
    if (target !== undefined) {
      const b = byId(target);
      const bid = b ? nodeOfElement.get(b) : undefined;
      if (bid !== undefined) out.push([aid, bid]);
    } else if (glob !== undefined) {
      for (const [bid, path] of codePaths) if (globMatch(glob, path)) out.push([aid, bid]);
    }
  }
  return out;
}
