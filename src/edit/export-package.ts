/**
 * Export a package to its own file (design D118, #65): move it (the declaration leaves its file) or copy it (it stays).
 * References that go through the old qualified name are rewritten and imports are added so every name still resolves,
 * or the plan is refused. Nothing here imports `vscode`.
 */
import { type ModelIndex } from "../model/index.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { quoteName, splitQualified } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { insertDecls } from "./body.js";
import { declStart } from "./decl.js";
import { checkElement, describeElement } from "./guard.js";
import { walkReferences } from "./refscan.js";
import { joinQn, updateDiagrams, type LoadedDiagram } from "./rename.js";
import { applyEdits, groupByUri, lineIndent, lineStart } from "./text.js";
import { fail, type PlanOk, type PlanResult, type TextEdit } from "./types.js";
import { validatePlan } from "./validate.js";

export interface ExportPackageOptions {
  /** URI key of the new file; must end in `.sysml` and not exist yet. */
  targetUri: string;
  /** `move` removes the declaration from its file (default); `copy` leaves it. */
  mode?: "move" | "copy";
  /** Diagram files to keep in step: a moved nested package changes the qualified names they refer to (as a rename does). */
  diagrams?: readonly LoadedDiagram[];
}

const isPackage = (e: Element) => e.kind === "package" || e.kind === "library package";
const inside = (e: Element, root: Element): boolean => {
  for (let x: Element | undefined = e; x; x = x.owner) if (x === root) return true;
  return false;
};

const swap = (qn: string, oldSegs: readonly string[], newSegs: readonly string[]): string => {
  const segs = splitQualified(qn);
  if (segs.length < oldSegs.length || !oldSegs.every((o, i) => segs[i] === o)) return qn;
  return [...newSegs, ...segs.slice(oldSegs.length)].join("::");
};

type Lists = Map<string, (string | undefined)[][]>;

function collect(index: ModelIndex, isInside: (e: Element) => boolean, skip: (e: Element) => boolean = () => false): { outside: Lists; inside: (string | undefined)[][] } {
  const outside: Lists = new Map();
  const ins: (string | undefined)[][] = [];
  walkReferences(index, (v) => {
    if (skip(v.holder)) return;
    const q = v.resolved.map((x) => x?.qualifiedName);
    if (isInside(v.holder)) ins.push(q);
    else outside.set(v.uri, [...(outside.get(v.uri) ?? []), q]);
  });
  return { outside, inside: ins };
}

export function planExportPackage(index: ModelIndex, pkg: Element, opts: ExportPackageOptions): PlanResult {
  const mode = opts.mode ?? "move";
  if (!isPackage(pkg)) return fail(`${describeElement(pkg)} is not a package; only packages can be exported.`);
  if (isLibraryUri(pkg.uri) || index.isReadOnly(pkg.uri)) return fail(`${describeElement(pkg)} is standard library or read-only content, so it cannot be exported.`);
  const c = checkElement(index, pkg);
  if (!c.ok) return c;
  if (pkg.name === undefined || pkg.qualifiedName === undefined) return fail(`${describeElement(pkg)} has no name, so it cannot be exported.`);
  if (!opts.targetUri.toLowerCase().endsWith(".sysml")) return fail("The new file must have the extension .sysml.");
  if (isLibraryUri(opts.targetUri) || index.isReadOnly(opts.targetUri)) return fail("The new file would be standard library or read-only content, so a package cannot be exported there.");
  if (index.getDocument(opts.targetUri)) return fail(`${opts.targetUri.split("/").pop()} already exists; choose a new file name.`);
  const nested = pkg.owner !== undefined;
  if (!nested && mode === "copy") return fail(`A copy of the top-level package ${pkg.name} would declare it twice; move it instead.`);
  const oldQn = pkg.qualifiedName;
  const newQn = quoteName(pkg.name);
  const clash = nested ? index.findByQualifiedName(newQn) : [];
  if (clash.length > 0) return fail(`A top-level package named ${pkg.name} already exists${clash.every((x) => isLibraryUri(x.uri)) ? " in the standard library" : ""}, so the exported package would clash with it; export it under another name (rename it first).`);
  const text = c.state.text;
  const ds = declStart(text, pkg);
  const end = pkg.range.end.offset;
  const indent = lineIndent(text, ds);
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const body = text.slice(ds, end).split(/\r?\n/).map((l, i) => (i > 0 && indent && l.startsWith(indent) ? l.slice(indent.length) : l)).join(eol);

  const edits: TextEdit[] = [];
  if (mode === "move") {
    let s = ds;
    let e = end;
    const ls = lineStart(text, ds);
    if (text.slice(ls, ds).trim() === "") {
      s = ls;
      const rest = /^[ \t]*(\r?\n)?/.exec(text.slice(end))!;
      e = end + rest[0].length;
    }
    edits.push({ uri: pkg.uri, range: { start: s, end: e }, newText: "" });
    if (nested) {
      // Qualified references through the old owner would stop resolving: write the new name instead.
      walkReferences(index, (v) => {
        if (inside(v.holder, pkg)) return;
        const k = v.resolved.findIndex((x) => x === pkg);
        if (k >= 1) edits.push({ uri: v.uri, range: { start: v.names[0]!.start, end: v.names[k]!.end }, newText: newQn });
      });
    }
  }
  const oldSegs = splitQualified(oldQn);
  const newSegs = splitQualified(newQn);

  const before = collect(index, (e) => inside(e, pkg));
  const build = (withImport: boolean): { texts: Map<string, string>; fileText: string } | PlanResult => {
    let fileText = body;
    if (withImport && pkg.owner?.qualifiedName !== undefined && pkg.bodyRange) {
      const open = pkg.bodyRange.start.offset - ds;
      fileText = body.slice(0, open + 1) + `${eol}  private import ${pkg.owner.qualifiedName}::*;` + body.slice(open + 1);
    }
    fileText += eol;
    const texts = new Map<string, string>();
    for (const [uri, es] of groupByUri(edits)) {
      try {
        texts.set(uri, applyEdits(index.getDocument(uri)!.text, es));
      } catch (err) {
        return fail(`The planned edits for ${uri.split("/").pop()} conflict (${(err as Error).message}); nothing was changed.`);
      }
    }
    texts.set(opts.targetUri, fileText);
    return { texts, fileText };
  };
  let importAdded = false;
  const check = (texts: Map<string, string>): string | undefined => {
    const scratch = index.withTexts(texts);
    const moved = scratch.findByQualifiedName(newQn).find((x) => x.uri === opts.targetUri);
    if (!moved) return "The exported package could not be checked.";
    // The import this plan adds is not one of the package's own references.
    const added = (e: Element) => e.uri === opts.targetUri && e.kind === "import" && e.owner === moved && importAdded && e.range.start.offset === moved.members[0]?.range.start.offset;
    const after = collect(scratch, (e) => e.uri === opts.targetUri, added);
    if (after.inside.length !== before.inside.length) return "The references inside the package could not be checked.";
    for (let i = 0; i < before.inside.length; i++) {
      for (let k = 0; k < before.inside[i]!.length; k++) {
        const b = before.inside[i]![k];
        if (b !== undefined && after.inside[i]![k] !== swap(b, oldSegs, newSegs)) return `A name inside ${pkg.name} would refer to ${after.inside[i]![k] ?? "nothing"} instead of ${b}.`;
      }
    }
    if (mode === "move") {
      for (const [uri, list] of before.outside) {
        const now = after.outside.get(uri) ?? [];
        if (now.length !== list.length) return `The references in ${uri.split("/").pop()} could not be checked.`;
        // A rewritten reference has fewer segments, so only what the whole reference reaches is compared.
        for (let i = 0; i < list.length; i++) {
          const b = list[i]![list[i]!.length - 1];
          const a = now[i]![now[i]!.length - 1];
          if (b !== undefined && a !== swap(b, oldSegs, newSegs)) return `A reference in ${uri.split("/").pop()} would reach ${a ?? "nothing"} instead of ${b}.`;
        }
      }
    }
    return undefined;
  };

  let problem: string | undefined;
  let fileText: string | undefined;
  for (const withImport of nested ? [false, true] : [false]) {
    importAdded = withImport;
    const b = build(withImport);
    if ("ok" in b) return b;
    problem = check(b.texts);
    if (!problem) {
      fileText = b.fileText;
      break;
    }
  }
  if (problem || fileText === undefined) return fail(`${problem ?? "The export could not be checked."} Nothing was changed.`);

  const plan: PlanOk = {
    ok: true,
    edits,
    newFiles: [{ uri: opts.targetUri, text: fileText }],
    reads: [pkg.uri],
    description: `${mode === "move" ? "Move" : "Copy"} ${describeElement(pkg)} to ${decodeURIComponent(opts.targetUri.split("/").pop() ?? "")}`,
  };
  if (mode === "move" && nested && opts.diagrams?.length) {
    const skipped = opts.diagrams.filter((d) => !d.doc).map((d) => d.uri);
    if (skipped.length) plan.skippedDiagrams = skipped;
    const from = oldSegs;
    const upd = updateDiagrams(opts.diagrams, (q) => {
      const segs = splitQualified(q);
      if (segs.length < from.length || !from.every((o, i) => segs[i] === o)) return undefined;
      return joinQn([...newSegs, ...segs.slice(from.length)]);
    }, []);
    if ("ok" in upd) return upd;
    if (upd.updates.length) {
      plan.diagramUpdates = upd.updates;
      plan.sources = upd.sources;
    }
  }
  return validatePlan(index, plan);
}

/** Import wizard (D118): `private import <target>::*;` at the start of the package `owner`, so the names of another file's package resolve. */
export function planImportPackage(index: ModelIndex, owner: Element, target: Element): PlanResult {
  if (!isPackage(owner)) return fail(`${describeElement(owner)} is not a package; imports are added to a package.`);
  if (!isPackage(target) || target.qualifiedName === undefined) return fail(`${describeElement(target)} is not a named package, so it cannot be imported.`);
  if (owner === target) return fail("A package cannot import itself.");
  if (isLibraryUri(owner.uri) || index.isReadOnly(owner.uri)) return fail(`${describeElement(owner)} is standard library or read-only content.`);
  const want = `${target.qualifiedName}::*`;
  if (owner.members.some((m) => m.kind === "import" && m.importInfo?.wildcard && m.importInfo.target.replace(/\s+/g, "") === target.qualifiedName)) return fail(`${describeElement(owner)} already imports ${target.qualifiedName}.`);
  const r = insertDecls(index, owner, [`private import ${want};`], "start");
  if (!r.ok) return r;
  return validatePlan(index, { ok: true, edits: r.edits, description: `Import ${target.qualifiedName} into ${describeElement(owner)}` });
}
