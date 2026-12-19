/** The DoDAF annotation library: selecting elements by metadata (D76) and copying the file (D85). No `vscode` import. */
import type { Element } from "../shared/model/types.js";
import { supertypesOf } from "../shared/model/inherited.js";
import { type ModelReader } from "../shared/model/reader.js";
import { ServerIndex } from "../client/server-index.js";

export const DODAF_PACKAGE = "DoDAF";
export const DODAF_FILE_NAME = "DoDAF.sysml";
export const NASA_SE_FILE_NAME = "NasaSE.sysml";

/** The metadata annotations of `el` as written: `#Name` prefixes and owned `@Name` / `metadata Name` members. */
export function annotationNames(index: ModelReader, el: Element): string[] {
  const text = index.getDocument(el.uri)?.text;
  if (text === undefined) return [];
  const out: string[] = [];
  const head = text.slice(el.range.start.offset, el.range.end.offset);
  const prefix = /^(?:\s*#\s*((?:[^\s#;{}:]|::)+))+/.exec(head);
  if (prefix) for (const m of prefix[0].matchAll(/#\s*((?:[^\s#;{}:]|::)+)/g)) out.push(m[1]!);
  for (const m of el.members) {
    if (m.kind !== "metadata" || m.uri !== el.uri) continue;
    const body = text.slice(m.range.start.offset, m.range.end.offset);
    const t = /^(?:@|metadata\b)\s*(?:[^\s;{}:]+\s*(?::|typed\s+by)\s*)?((?:[^\s;{}:]|::)+)/.exec(body);
    if (t) out.push(t[1]!);
  }
  return out;
}

/**
 * The metadata definition a tag name of `el` names: the model's own resolution. The server's model (`sysml.core` rust,
 * `ServerIndex`) resolves only the names an element writes in its declaration, not a prefix `#Tag`; with it, a tag it
 * leaves unresolved is looked up in the element's scopes as SysML does: each enclosing namespace (innermost first), then
 * what that namespace imports. A tag that names nothing in scope stays unresolved (the AV-2 gap reports it).
 */
export function resolveTag(index: ModelReader, name: string, el: Element): Element | undefined {
  const r = index.resolve(name, el);
  if (r || !(index instanceof ServerIndex)) return r;
  return scopedMetadataDef(index, name, el);
}

/** `name` looked up from `el` through its enclosing namespaces and their imports; only a `metadata def` is accepted. */
export function scopedMetadataDef(index: ModelReader, name: string, el: Element): Element | undefined {
  const def = (qn: string): Element | undefined => index.findByQualifiedName(qn).find((e) => e.kind === "metadata def");
  if (name.includes("::")) {
    const whole = def(name);
    if (whole) return whole;
  }
  // From the element itself: a metadata member of a package (`@ArchitectureDescription`) sees what the package imports.
  for (let o: Element | undefined = el; o; o = o.owner) {
    if (o.qualifiedName !== undefined) {
      const own = def(`${o.qualifiedName}::${name}`);
      if (own) return own;
    }
    for (const m of o.members) {
      const imp = m.importInfo;
      if (!imp) continue;
      const hit = imp.wildcard ? def(`${imp.target}::${name}`) : imp.target === name || imp.target.endsWith(`::${name}`) ? def(imp.target) : undefined;
      if (hit) return hit;
    }
  }
  return undefined;
}

/** Whether `el` is a reference usage (`ref item x : Def;`): it cites a definition, it is not an instance of it. */
export function isRefUsage(index: ModelReader, el: Element): boolean {
  if (!el.isUsage) return false;
  const text = index.getDocument(el.uri)?.text.slice(el.range.start.offset, el.range.end.offset);
  return text !== undefined && /^(?:(?:#\s*(?:[^\s#;{}:]|::)+|private|public|protected|abstract|readonly|derived|end|in|out|inout)\s+)*ref\b/.test(text);
}

/** The metadata definition named by `def` (a qualified name, or the element). */
function definitionOf(index: ModelReader, def: string | Element): Element | undefined {
  if (typeof def !== "string") return def;
  return index.findByQualifiedName(def).find((e) => e.kind === "metadata def") ?? index.findByQualifiedName(`${DODAF_PACKAGE}::${def}`)[0];
}

/** Every element annotated with the metadata definition `def`, in document order. Unannotated elements and unresolved annotations are not selected. Unless `directOnly`, usages typed by a tagged definition are selected in its place. */
export function selectByMetadata(index: ModelReader, def: string | Element, directOnly = false): Element[] {
  const target = definitionOf(index, def);
  if (!target) return [];
  const tags = (el: Element): boolean => annotationNames(index, el).some((name) => resolveTag(index, name, el) === target);
  const out: Element[] = [];
  const all: Element[] = [];
  const visit = (el: Element): void => {
    if (el.kind !== "metadata" && el.kind !== "doc" && el.kind !== "import" && (el.isUsage || el.isDefinition || el.kind === "package")) {
      all.push(el);
      if (tags(el)) out.push(el);
    }
    for (const m of el.members) visit(m);
  };
  for (const uri of index.uris()) for (const r of index.getDocument(uri)?.model.roots ?? []) visit(r);
  // A usage typed by a tagged definition counts as tagged (#193).
  const defs = new Set(out.filter((e) => e.isDefinition));
  if (directOnly || defs.size === 0) return out;
  const chosen = new Set(out);
  const typedBy = (e: Element): Element | undefined => e.isUsage && !isRefUsage(index, e) ? e.typeNames.map((t) => index.resolve(t, e)).find((d) => d !== undefined && defs.has(d)) : undefined;
  const typed = all.filter((e) => typedBy(e));
  // A definition with typed usages is replaced by them: the usages carry the allocations and flows.
  const replaced = new Set(typed.map(typedBy));
  return all.filter((e) => (chosen.has(e) && !replaced.has(e)) || typed.includes(e));
}

/** The file operations `addLibrary` needs; the extension supplies `vscode.workspace.fs`, tests a fake. */
export interface LibraryFs {
  exists(path: string): Promise<boolean>;
  readText(path: string): Promise<string>;
  writeText(path: string, text: string): Promise<void>;
  mkdirs(path: string): Promise<void>;
}

export interface AddLibraryResult {
  status: "copied" | "exists";
  /** Destination path of the library file. */
  path: string;
}

/** Copy a shipped library file (`DoDAF.sysml` by default) from `source` into `destDir`. An existing file is never overwritten. */
export async function addLibrary(fs: LibraryFs, source: string, destDir: string, fileName: string = DODAF_FILE_NAME): Promise<AddLibraryResult> {
  const path = `${destDir.replace(/\/+$/, "")}/${fileName}`;
  if (await fs.exists(path)) return { status: "exists", path };
  const text = await fs.readText(source);
  await fs.mkdirs(destDir);
  await fs.writeText(path, text);
  return { status: "copied", path };
}

/** The DoDAF library tag (`System`, `OperationalPerformer`, ...) of `el`: its own, else that of its types and supertypes. */
export function dodafTag(index: ModelReader, el: Element, seen = new Set<Element>()): string | undefined {
  if (seen.has(el)) return undefined;
  seen.add(el);
  for (const n of annotationNames(index, el)) {
    const r = resolveTag(index, n, el);
    if (r?.name && r.qualifiedName === `${DODAF_PACKAGE}::${r.name}` && r.kind === "metadata def") return r.name;
  }
  for (const t of supertypesOf(index, el)) {
    const r = dodafTag(index, t, seen);
    if (r) return r;
  }
  return undefined;
}
