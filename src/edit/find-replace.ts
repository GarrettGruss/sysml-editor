/**
 * Find and replace over the model (D101). Names go through the same reference scan as the rename planner (one scan,
 * one parse per changed file and one resolution check for ALL matches, not one per match); documentation changes only
 * the text inside `doc` comments. The scope defaults to names.
 */
import { type ModelIndex } from "../model/index.js";
import { quoteName, splitQualified, unquoteName } from "../shared/model/names.js";
import { type Element } from "../shared/model/types.js";
import { checkDocument, describeElement } from "./guard.js";
import { escapeTerminator, unescapeTerminator } from "../shared/terminator.js";
import { scanReferences, type Snapshot } from "./refscan.js";
import { collides, joinQn, namedOwnerQn, segKey, updateDiagrams, type LoadedDiagram } from "./rename.js";
import { isBlockComment, tokenize } from "./text.js";
import { fail, type PlanFailure, type PlanOk, type PlanResult, type TextEdit, type UnjudgedReferences } from "./types.js";
import { checkResolutionPreserved, validatePlan } from "./validate.js";

export type FindReplaceScope = "names" | "documentation" | "both";

export interface FindReplaceOptions {
  find: string;
  replace: string;
  /** Default `names`. */
  scope?: FindReplaceScope;
  matchCase?: boolean;
  wholeWord?: boolean;
}

/** One planned change, listed in the preview. */
export interface FindReplaceItem {
  /** Stable across preview and plan: `name:<qualified name or uri#offset>` or `doc:<uri>#<offset>`. */
  id: string;
  kind: "name" | "documentation";
  /** Qualified name (or description) of the element. */
  element: string;
  oldText: string;
  newText: string;
  uri: string;
  /** 0-based. */
  line: number;
}

export interface FindReplacePreview {
  ok: true;
  items: FindReplaceItem[];
  /** Matches in read-only (library) files, which are never changed. */
  skippedReadOnly: number;
  /** Files with syntax errors (or not yet checked) that hold matches and are skipped. */
  skippedFiles: string[];
}

export interface FindReplaceRefusal {
  ok: false;
  reason: string;
  /** Name clashes found, one sentence each. */
  clashes?: string[];
}

export type FindReplaceResult = FindReplacePreview | FindReplaceRefusal;

export interface FindReplacePlanOptions {
  /** Diagram files to keep in step. */
  diagrams?: readonly LoadedDiagram[];
  /** Apply only the items with these ids (the checked ones of the preview); default all. */
  only?: ReadonlySet<string>;
}

interface Match {
  item: FindReplaceItem;
  /** Name items: every declaration of the element (a namespace declared in several files). */
  decls?: Element[];
  newName?: string;
  /** Documentation items: the edit. */
  edit?: TextEdit;
}

interface Collected {
  ok: true;
  matches: Match[];
  skippedReadOnly: number;
  skippedFiles: string[];
}

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

function matcher(o: FindReplaceOptions): RegExp {
  const body = escapeRe(o.find);
  const word = o.wholeWord ? `(?<![\\p{L}\\p{N}_])${body}(?![\\p{L}\\p{N}_])` : body;
  return new RegExp(word, o.matchCase ? "gu" : "giu");
}

function fileOf(uri: string): string {
  const base = uri.split(/[?#]/, 1)[0]!.split("/").pop() ?? uri;
  try {
    return decodeURIComponent(base);
  } catch {
    return base;
  }
}

const ownerKey = (el: Element): string => (el.owner ? (el.owner.qualifiedName ?? `anon:${el.owner.uri}:${el.owner.range.start.offset}`) : "<root>");
const idOf = (el: Element) => `name:${el.qualifiedName ?? `${el.uri}#${el.nameRange!.start.offset}`}`;

/** The stretches of a comment token's text that are free text: not the delimiters and not the ` * ` margins. */
function freeSpans(raw: string): [number, number][] {
  const spans: [number, number][] = [];
  const end = raw.length - 2;
  let pos = 2;
  let first = true;
  while (pos <= end) {
    let nl = raw.indexOf("\n", pos);
    if (nl < 0 || nl > end) nl = end;
    let from = pos;
    const lead = /^[ \t]*\*/.exec(raw.slice(from, nl));
    if (lead && !first) from += lead[0].length;
    else if (first && raw[2] === "*") from += 1; // the second star of `/**`
    if (from < nl) spans.push([from, nl]);
    pos = nl + 1;
    first = false;
  }
  return spans;
}

function docEdit(el: Element, text: string, re: RegExp, replacement: string): { edit: TextEdit; oldText: string; newText: string; line: number } | undefined {
  const tok = tokenize(text).find((t) => isBlockComment(t) && t.start >= el.range.start.offset && t.end <= el.range.end.offset);
  if (!tok) return undefined;
  let out = "";
  let last = 0;
  let firstOld: string | undefined;
  let firstNew = "";
  let firstAt = 0;
  for (const [a, b] of freeSpans(tok.text)) {
    const stored = tok.text.slice(a, b);
    // Match on the displayed text, then escape the whole result: a match next to `*` or `/` cannot form `*/`.
    const seg = unescapeTerminator(stored);
    const replacedShown = seg.replace(re, () => replacement);
    if (replacedShown === seg) continue;
    if (firstOld === undefined) {
      firstOld = seg.trim();
      firstNew = replacedShown.trim();
      firstAt = a;
    }
    out += tok.text.slice(last, a) + escapeTerminator(replacedShown);
    last = b;
  }
  if (firstOld === undefined) return undefined;
  const lines = (s: string) => s.match(/\n/g)?.length ?? 0;
  const line = text.slice(0, tok.start).split("\n").length - 1 + lines(tok.text.slice(0, firstAt));
  return { edit: { uri: el.uri, range: { start: tok.start, end: tok.end }, newText: out + tok.text.slice(last) }, oldText: firstOld, newText: firstNew, line };
}

function* walk(el: Element): Generator<Element> {
  yield el;
  for (const m of el.members) yield* walk(m);
}

function collect(index: ModelIndex, o: FindReplaceOptions): Collected | PlanFailure {
  if (o.find === "") return fail("Give the text to find.");
  if (/[\u0000-\u001f\u007f]/.test(o.replace)) return fail("The replacement must be a single line of text without control characters.");
  const scope = o.scope ?? "names";
  const re = matcher(o);
  const test = (s: string) => {
    re.lastIndex = 0;
    return re.test(s);
  };
  const names = scope !== "documentation";
  const docs = scope !== "names";
  const matches: Match[] = [];
  const groups = new Map<string, Match>();
  let skippedReadOnly = 0;
  const skippedFiles: string[] = [];
  for (const uri of index.uris()) {
    const state = index.getDocument(uri);
    if (!state) continue;
    const readOnly = index.isReadOnly(uri);
    const editable = !readOnly && checkDocument(index, uri).ok;
    let hits = 0;
    for (const root of state.model.roots) {
      for (const el of walk(root)) {
        if (names && el.name !== undefined && el.nameRange && !el.nameImplicit && el.kind !== "import" && el.kind !== "expose" && test(el.name)) {
          hits++;
          if (!editable) continue;
          const newName = el.name.replace(re, () => o.replace);
          if (newName === el.name) continue;
          const id = idOf(el);
          const g = groups.get(id);
          if (g) {
            g.decls!.push(el);
            continue;
          }
          const m: Match = {
            item: { id, kind: "name", element: describeElement(el), oldText: el.name, newText: newName, uri, line: el.nameRange.start.line },
            decls: [el],
            newName,
          };
          groups.set(id, m);
          matches.push(m);
        } else if (docs && el.kind === "doc" && el.documentation !== undefined && test(el.documentation)) {
          hits++;
          if (!editable) continue;
          const d = docEdit(el, state.text, re, o.replace);
          if (!d || d.edit.newText === state.text.slice(d.edit.range.start, d.edit.range.end)) continue;
          matches.push({
            item: { id: `doc:${uri}#${d.edit.range.start}`, kind: "documentation", element: el.owner ? describeElement(el.owner) : fileOf(uri), oldText: d.oldText, newText: d.newText, uri, line: d.line },
            edit: d.edit,
          });
        }
      }
    }
    if (hits > 0 && readOnly) skippedReadOnly += hits;
    else if (hits > 0 && !editable) skippedFiles.push(uri);
  }
  return { ok: true, matches, skippedReadOnly, skippedFiles };
}

/** Clashes among the chosen name matches: with existing siblings, or two renamed elements taking the same name. */
function findClashes(index: ModelIndex, names: Match[]): string[] {
  const all = new Set<Element>(names.flatMap((m) => m.decls!));
  const out: string[] = [];
  const taken = new Map<string, Match>();
  for (const m of names) {
    const el = m.decls![0]!;
    const quoted = quoteName(m.newName!);
    const clash = collides(index, el, [...all], m.newName!);
    const where = el.owner ? describeElement(el.owner) : "the top level";
    if (clash) out.push(`'${m.item.oldText}' in ${where} would be renamed to '${m.newName}', which ${describeElement(clash)} already uses (${fileOf(clash.uri)}:${clash.range.start.line + 1}).`);
    const key = `${ownerKey(el)}\0${m.newName}`;
    const other = taken.get(key);
    if (other) out.push(`'${other.item.oldText}' and '${m.item.oldText}' in ${where} would both be named ${quoted}.`);
    else taken.set(key, m);
  }
  return out;
}

/** The list of planned changes (nothing is parsed or resolved); refused when the names would clash. */
export function previewFindReplace(index: ModelIndex, o: FindReplaceOptions): FindReplaceResult {
  const c = collect(index, o);
  if (!c.ok) return c;
  const clashes = findClashes(index, c.matches.filter((m) => m.item.kind === "name"));
  if (clashes.length) return { ok: false, reason: `Cannot replace '${o.find}' with '${o.replace}': ${clashes.length} name clash${clashes.length === 1 ? "" : "es"}. Nothing was changed.`, clashes };
  return { ok: true, items: c.matches.map((m) => m.item), skippedReadOnly: c.skippedReadOnly, skippedFiles: c.skippedFiles };
}

/**
 * The plan for the chosen items: every name declaration and reference found by ONE reference scan, every documentation
 * edit, merged into one `PlanOk`. The plan is parsed once per changed file and its references are resolved once.
 */
export function planFindReplace(index: ModelIndex, o: FindReplaceOptions, opts: FindReplacePlanOptions = {}): PlanResult {
  const c = collect(index, o);
  if (!c.ok) return c;
  const chosen = opts.only ? c.matches.filter((m) => opts.only!.has(m.item.id)) : c.matches;
  if (chosen.length === 0) return fail("Nothing to replace.");
  const names = chosen.filter((m) => m.item.kind === "name");
  const clashes = findClashes(index, names);
  if (clashes.length) return fail(`Cannot replace '${o.find}' with '${o.replace}': ${clashes.slice(0, 5).join(" ")}${clashes.length > 5 ? ` (and ${clashes.length - 5} more)` : ""} Nothing was changed.`);

  const edits = new Map<string, TextEdit>();
  const put = (e: TextEdit) => edits.set(`${e.uri}\0${e.range.start}`, e);
  for (const m of chosen) if (m.edit) put(m.edit);
  let references = 0;
  let snapshot: Snapshot | undefined;
  const plan: PlanOk = { ok: true, edits: [], description: "", reads: index.uris().filter((u) => !index.isReadOnly(u)) };
  if (names.length) {
    const re = matcher(o);
    const decls = names.flatMap((m) => m.decls!);
    const rename = new Map<string, string>();
    for (const m of names) for (const d of m.decls!) if (d.qualifiedName !== undefined) rename.set(segKey(d.qualifiedName), m.newName!);
    snapshot = new Map();
    const scan = scanReferences(index, decls, { snapshot });
    for (const m of names) for (const d of m.decls!) put({ uri: d.uri, range: { start: d.nameRange!.start.offset, end: d.nameRange!.end.offset }, newText: quoteName(m.newName!) });
    const newTok = new Map<number, string>();
    for (const r of scan.replacements) {
      const text = quoteName(unquoteName(r.tok.text).replace(re, () => o.replace));
      newTok.set(r.tok.start, text);
      put({ uri: r.uri, range: { start: r.tok.start, end: r.tok.end }, newText: text });
    }
    references = scan.replacements.length;
    const unjudged: UnjudgedReferences = { count: scan.unjudged.length, locations: scan.unjudged.slice(0, 5), skippedDocuments: scan.skippedDocuments };
    if (unjudged.count > 0 || unjudged.skippedDocuments.length > 0) plan.unjudged = unjudged;
    if (opts.diagrams?.length) {
      const skipped = opts.diagrams.filter((d) => !d.doc).map((d) => d.uri);
      if (skipped.length) plan.skippedDiagrams = skipped;
      const endsChanges = scan.endsChanges.map((ch) => ({
        ownerQn: namedOwnerQn(ch.holder),
        kind: ch.holder.kind,
        oldEnds: [...ch.holder.ends],
        newEnds: ch.holder.ends.map((end) => (end === ch.oldText ? ch.tokens.map((t) => (ch.replaced.has(t.start) ? (newTok.get(t.start) ?? t.text) : t.text)).join("") : end)),
      }));
      const mapQn = (s: string): string | undefined => {
        const segs = splitQualified(s);
        let changed = false;
        const out = segs.map((seg, i) => {
          const n = rename.get(segs.slice(0, i + 1).join("\0"));
          if (n === undefined) return seg;
          changed = true;
          return n;
        });
        return changed ? joinQn(out) : undefined;
      };
      const upd = updateDiagrams(opts.diagrams, mapQn, endsChanges);
      if ("ok" in upd) return upd;
      if (upd.updates.length) {
        plan.diagramUpdates = upd.updates;
        plan.sources = upd.sources;
      }
    }
  }
  plan.edits = [...edits.values()];
  const nDocs = chosen.length - names.length;
  const parts = [
    names.length ? `${names.length} name${names.length === 1 ? "" : "s"} (${references} reference${references === 1 ? "" : "s"} updated)` : "",
    nDocs ? `${nDocs} documentation text${nDocs === 1 ? "" : "s"}` : "",
  ].filter(Boolean);
  plan.description = `Replace '${o.find}' with '${o.replace}' in ${parts.join(" and ")}`;
  const valid = validatePlan(index, plan);
  return snapshot ? checkResolutionPreserved(index, valid, { before: snapshot }) : valid;
}
