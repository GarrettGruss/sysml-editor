// Run the TypeScript edit planner over a corpus of operations and dump the plans as the golden
// file the Rust edit planner is compared with (crates/sysml-core/tests/golden/plan/corpus.json).
// Sources are only read (the planner never writes); offsets are converted to UTF-8 byte offsets.
// Usage: npx tsx scripts/dump-plan-edits.ts [out.json]
import { readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { ModelIndex } from "../src/model/index.js";
import { inheritedMembers } from "../src/shared/model/inherited.js";
import { type Element } from "../src/shared/model/types.js";
import { loadLibrary } from "../src/model/library.js";
import {
  planDeleteElement, planInsertMember, planRename, planSetMultiplicity, planSetShortName, planSetVisibility, type PlanResult,
  planSetType, planSetDocumentation, planSetCommentBody, planSetDirection, planSetExpression, expressionText, planConnect, planFlow,
  planAllocate, planSatisfy, planDependency, planSpecialize, planSubset, planRedefine, planRedefinePath, planSetSubsetting, planSetRedefinition,
} from "../src/edit/index.js";
import type { Ctx } from "./plan-corpus/ctx.js";
import { structuralCases } from "./plan-corpus/structural.js";
import { requirementsCases } from "./plan-corpus/requirements.js";
import { behaviorCases } from "./plan-corpus/behavior.js";
import { packageCases } from "./plan-corpus/packages.js";
import { diagramCases } from "./plan-corpus/diagrams.js";
import { parseDiagram } from "../src/shared/diagram-format.js";
import { sourceOf } from "../src/edit/hash.js";
import type { LoadedDiagram } from "../src/edit/index.js";

const root = join(import.meta.dirname, "..");
const out = process.argv[2] ?? join(root, "crates/sysml-core/tests/golden/plan/corpus.json");

function sysmlFiles(dir: string): string[] {
  const r: string[] = [];
  for (const e of readdirSync(dir).sort()) {
    const p = join(dir, e);
    if (statSync(p).isDirectory()) r.push(...sysmlFiles(p));
    else if (e.endsWith(".sysml")) r.push(p);
  }
  return r;
}

interface Workspace {
  name: string;
  files: string[];
}

const workspaces: Workspace[] = [];
const examples = sysmlFiles(join(root, "fixtures/sysml-v2-release/sysml/src/examples")).filter((f) => {
  const lines = readFileSync(f, "utf8").split("\n").length;
  return lines >= 30 && lines <= 400;
});
const stride = Math.max(1, Math.floor(examples.length / 28));
for (let i = 0; i < examples.length && workspaces.length < 28; i += stride) workspaces.push({ name: relative(root, examples[i]!), files: [examples[i]!] });
for (const d of ["requirements", "dodaf-example", "run12", "run13", "dodaf-run6"]) {
  const files = sysmlFiles(join(root, "test/fixtures", d)).slice(0, 6);
  if (files.length) workspaces.push({ name: `test/fixtures/${d}`, files });
}

// Hand-written workspace of the batch 3 structural operations (nest, variability, use cases, ...).
for (const d of ["plan-corpus"]) {
  const files = sysmlFiles(join(root, "test/fixtures", d));
  if (files.length) workspaces.push({ name: `test/fixtures/${d}`, files });
}
// Behavior fixtures (states, actions, interactions) used by the behavior operations.
workspaces.push({ name: "test/fixtures/behavior-basic", files: ["actions", "states", "interaction"].map((n) => join(root, `test/fixtures/workspace-basic/${n}.sysml`)) });
for (const f of ["self-transitions.sysml", "run14/model.sysml", "run18/model.sysml"]) workspaces.push({ name: `test/fixtures/${f}`, files: [join(root, "test/fixtures", f)] });
// Two files with nested packages and references across them (export, import, find and replace).
workspaces.push({ name: "test/fixtures/plan-packages", files: sysmlFiles(join(root, "test/fixtures/plan-packages")) });

// Diagram files (.sysmld, version 1) loaded next to a workspace, for the cases that keep them in step.
const diagramFiles: Record<string, string[]> = {
  "test/fixtures/run12": sysmlFiles0(join(root, "test/fixtures/run12"), ".sysmld"),
  "test/fixtures/run13": sysmlFiles0(join(root, "test/fixtures/run13"), ".sysmld"),
  "test/fixtures/plan-packages": sysmlFiles0(join(root, "crates/sysml-core/tests/golden/plan/diagrams"), ".sysmld"),
};
function sysmlFiles0(dir: string, ext: string): string[] {
  return readdirSync(dir).filter((e) => e.endsWith(ext)).sort().map((e) => join(dir, e));
}

const bytes = (text: string, off: number) => (/^[\x00-\x7f]*$/.test(text) ? off : Buffer.byteLength(text.slice(0, off)));

function walk(e: Element, f: (e: Element) => void) {
  f(e);
  e.members.forEach((m) => walk(m, f));
}

/** Evenly spaced pick of at most n items. */
function pick<T>(xs: T[], n: number): T[] {
  if (xs.length <= n) return xs;
  return Array.from({ length: n }, (_, i) => xs[Math.floor((i * xs.length) / n)]!);
}

const corpus: unknown[] = [];
const diagramWorkspaces: Record<string, string[]> = {};
/** Cases recorded per operation of the property and relationship batch: about this many, spread over the workspaces. */
const CAP = 14;
const taken = new Map<string, number>();
/** Evenly spaced pick of at most n items, starting at a rotation that differs per workspace. */
function choose<T>(xs: T[], n: number, rotation: number): T[] {
  if (xs.length === 0) return [];
  const rot = xs.length > 1 ? rotation % xs.length : 0;
  return pick([...xs.slice(rot), ...xs.slice(0, rot)], n);
}
let wsi = -1;
for (const ws of workspaces) {
  wsi++;
  const ix = new ModelIndex();
  loadLibrary(ix, join(root, "fixtures/sysml-v2-release/sysml.library")); // as the extension does
  const texts = new Map<string, string>();
  const uriOf = (f: string) => "file:///ws/" + relative(root, f);
  for (const f of ws.files) {
    const t = readFileSync(f, "utf8");
    texts.set(uriOf(f), t);
    ix.setDocument(uriOf(f), t);
  }
  if ([...texts.keys()].some((u) => ix.getDocument(u)!.errors.length > 0)) continue;
  // Elements in document order with their qualified-name occurrence index.
  const all: { el: Element; ref: { uri: string; qn: string; nth: number } }[] = [];
  for (const [uri] of texts) {
    const seen = new Map<string, number>();
    for (const r of ix.getDocument(uri)!.model.roots)
      walk(r, (el) => {
        if (el.qualifiedName === undefined) return;
        const nth = seen.get(el.qualifiedName) ?? 0;
        seen.set(el.qualifiedName, nth + 1);
        all.push({ el, ref: { uri, qn: el.qualifiedName, nth } });
      });
  }
  const named = all.filter((x) => x.el.name !== undefined && x.el.kind !== "import");
  const diagrams: LoadedDiagram[] = (diagramFiles[ws.name] ?? []).map((f) => {
    const text = readFileSync(f, "utf8");
    const parsed = parseDiagram(text);
    return { uri: "file:///ws/" + relative(root, f), text, ...(parsed.ok ? { doc: parsed.doc } : {}) };
  });
  if (diagrams.length) diagramWorkspaces[ws.name] = diagrams.map((d) => d.uri.slice("file:///ws/".length));
  const record = (op: string, target: (typeof all)[number], args: Record<string, unknown>, run: () => PlanResult, withDiagrams = false) => {
    const r = run();
    const entry: Record<string, unknown> = { workspace: ws.name, op, target: target.ref, args };
    if (withDiagrams) entry.diagrams = true;
    if (r.ok) {
      entry.ok = true;
      entry.sources = (r.sources ?? []).map((s) => [s.uri.slice("file:///ws/".length), s.length, s.hash]).sort((a, b) => (a[0]! < b[0]! ? -1 : a[0]! > b[0]! ? 1 : 0));
      if (r.diagramUpdates?.length) entry.diagramUpdates = r.diagramUpdates.map((d) => ({ uri: d.uri, text: d.text })).sort((a, b) => (a.uri < b.uri ? -1 : 1));
      if (r.skippedDiagrams?.length) entry.skippedDiagrams = [...r.skippedDiagrams].sort();
      if (r.nest) entry.nest = r.nest;
      entry.edits = r.edits
        .map((e) => ({ uri: e.uri, start: bytes(texts.get(e.uri)!, e.range.start), end: bytes(texts.get(e.uri)!, e.range.end), newText: e.newText }))
        .sort((a, b) => (a.uri < b.uri ? -1 : a.uri > b.uri ? 1 : a.start - b.start || a.end - b.end));
      if (r.newFiles?.length) entry.newFiles = r.newFiles.map((f) => ({ uri: f.uri, text: f.text }));
      entry.unjudged = r.unjudged?.count ?? 0;
      entry.remaining = r.remainingReferences ? { count: r.remainingReferences.count, unjudged: r.remainingReferences.unjudged ?? 0 } : null;
    } else {
      entry.ok = false;
      entry.reason = r.reason;
    }
    corpus.push(entry);
  };
  const fresh = (t: (typeof all)[number]) => ix.findByQualifiedName(t.ref.qn).filter((e) => e.uri === t.ref.uri)[t.ref.nth]!;
  for (const t of pick(named, 8)) record("rename", t, { newName: `${t.el.name}Renamed` }, () => planRename(ix, fresh(t), `${t.el.name}Renamed`));
  for (const t of pick(named.filter((x) => x.el.name!.includes(" ") || /^[A-Z]/.test(x.el.name!)), 3)) record("rename", t, { newName: "New Name" }, () => planRename(ix, fresh(t), "New Name"));
  for (const t of pick(named, 8)) record("delete", t, {}, () => planDeleteElement(ix, fresh(t)));
  const owners = all.filter((x) => ["package", "part def", "part", "item def", "port def", "action def", "requirement def", "attribute def"].includes(x.el.kind));
  pick(owners, 8).forEach((t, i) => {
    const position = i % 2 === 0 ? "end" : "start";
    record("create", t, { kind: "part", name: `zzNew${i}`, position }, () => planInsertMember(ix, fresh(t), { kind: "part", name: `zzNew${i}` }, position));
    if (i % 3 === 0) record("create", t, { kind: "attribute", name: `zzAttr${i}`, type: "Real", multiplicity: "0..1", position }, () => planInsertMember(ix, fresh(t), { kind: "attribute", name: `zzAttr${i}`, type: "Real", multiplicity: "0..1" }, position));
    if (i % 3 === 1) record("create", t, { decl: `part zzDecl${i};`, position }, () => planInsertMember(ix, fresh(t), `part zzDecl${i};`, position));
  });
  const usages = named.filter((x) => x.el.isUsage);
  for (const t of pick(usages, 6)) {
    record("setShortName", t, { shortName: "zz1" }, () => planSetShortName(ix, fresh(t), "zz1"));
    record("setMultiplicity", t, { multiplicity: "0..1" }, () => planSetMultiplicity(ix, fresh(t), "0..1"));
  }
  for (const t of pick(named.filter((x) => x.el.shortName !== undefined), 4)) record("setShortName", t, { shortName: null }, () => planSetShortName(ix, fresh(t), undefined));
  for (const t of pick(usages.filter((x) => x.el.multiplicity !== undefined), 4)) record("setMultiplicity", t, { multiplicity: null }, () => planSetMultiplicity(ix, fresh(t), undefined));
  for (const t of pick(named.filter((x) => x.el.owner), 6)) record("setVisibility", t, { visibility: "private" }, () => planSetVisibility(ix, fresh(t), "private"));
  for (const t of pick(named.filter((x) => x.el.visibility), 3)) record("setVisibility", t, { visibility: null }, () => planSetVisibility(ix, fresh(t), undefined));

  // ---- batch 2: property and relationship edits
  type E = (typeof all)[number];
  const freshRef = (r: { uri: string; qn: string; nth: number }) => ix.findByQualifiedName(r.qn).filter((e) => e.uri === r.uri)[r.nth]!;
  const rec2 = (op: string, target: E, args: Record<string, unknown>, run: () => PlanResult) => {
    if ((taken.get(op) ?? 0) >= CAP) return;
    taken.set(op, (taken.get(op) ?? 0) + 1);
    record(op, target, args, run);
  };
  const count = (op: string) => taken.get(op) ?? 0;
  const defs = named.filter((x) => x.el.isDefinition);
  const members = (x: E) => named.filter((y) => y.el.owner === x.el);
  const lastWord = (e: Element) => e.kind.split(" ").pop()!;
  // setType: replace by text, by an element of the matching kind, remove, and a refused definition.
  const typed = usages.filter((x) => x.el.types.length === 1 && x.el.kind !== "port");
  for (const t of choose(typed, 3, wsi)) rec2("setType", t, { type: "ScalarValues::Real" }, () => planSetType(ix, fresh(t), "ScalarValues::Real"));
  for (const t of choose(typed, 2, wsi + 1)) rec2("setType", t, { type: null }, () => planSetType(ix, fresh(t), undefined));
  for (const t of choose(usages.filter((x) => x.el.types.length === 0 && ["part", "item", "attribute"].includes(x.el.kind)), 2, wsi)) {
    const d = defs.find((x) => x.el.kind === t.el.kind + " def" && x.el.owner === t.el.owner) ?? defs.find((x) => x.el.kind === t.el.kind + " def");
    if (d) rec2("setType", t, { typeRef: d.ref }, () => planSetType(ix, fresh(t), freshRef(d.ref)));
  }
  for (const t of choose(typed, 1, wsi + 2)) {
    const d = defs.find((x) => x.el.kind === t.el.kind + " def" && x.el.name !== t.el.types[0]);
    if (d) rec2("setType", t, { typeRef: d.ref }, () => planSetType(ix, fresh(t), freshRef(d.ref)));
  }
  for (const t of choose(defs, 1, wsi)) rec2("setType", t, { type: "X" }, () => planSetType(ix, fresh(t), "X"));
  // documentation
  const withoutDoc = named.filter((x) => !x.el.members.some((m) => m.kind === "doc"));
  const withDoc = named.filter((x) => x.el.members.some((m) => m.kind === "doc"));
  for (const t of choose(withoutDoc, 2, wsi)) rec2("setDocumentation", t, { documentation: "Corpus documentation." }, () => planSetDocumentation(ix, fresh(t), "Corpus documentation."));
  for (const t of choose(withDoc, 2, wsi)) {
    rec2("setDocumentation", t, { documentation: "Changed documentation." }, () => planSetDocumentation(ix, fresh(t), "Changed documentation."));
    rec2("setDocumentation", t, { documentation: null }, () => planSetDocumentation(ix, fresh(t), undefined));
  }
  for (const t of choose(withoutDoc, 1, wsi + 1)) rec2("setDocumentation", t, { documentation: null }, () => planSetDocumentation(ix, fresh(t), undefined));
  for (const t of choose(all.filter((x) => (x.el.kind === "comment" || x.el.kind === "doc") && x.el.name !== undefined), 3, wsi)) {
    rec2("setCommentBody", t, { body: "Replaced body." }, () => planSetCommentBody(ix, fresh(t), "Replaced body."));
    rec2("setCommentBody", t, { body: "" }, () => planSetCommentBody(ix, fresh(t), ""));
  }
  // direction
  const directed = usages.filter((x) => ["port", "item", "attribute"].includes(lastWord(x.el)));
  for (const t of choose(directed.filter((x) => !x.el.direction), 3, wsi)) rec2("setDirection", t, { direction: "in" }, () => planSetDirection(ix, fresh(t), "in"));
  for (const t of choose(directed.filter((x) => x.el.direction), 3, wsi)) {
    rec2("setDirection", t, { direction: "out" }, () => planSetDirection(ix, fresh(t), "out"));
    rec2("setDirection", t, { direction: null }, () => planSetDirection(ix, fresh(t), undefined));
  }
  for (const t of choose(usages.filter((x) => lastWord(x.el) === "part"), 1, wsi)) rec2("setDirection", t, { direction: "in" }, () => planSetDirection(ix, fresh(t), "in"));
  // expression
  for (const t of choose(usages.filter((x) => expressionText(ix, x.el) !== undefined), 3, wsi)) rec2("setExpression", t, { expression: "42" }, () => planSetExpression(ix, fresh(t), "42"));
  for (const t of choose(usages.filter((x) => x.el.kind === "attribute" && expressionText(ix, x.el) === undefined), 2, wsi)) rec2("setExpression", t, { expression: "7" }, () => planSetExpression(ix, fresh(t), "7"));
  for (const t of choose(named.filter((x) => x.el.kind.includes("constraint")), 2, wsi)) rec2("setExpression", t, { expression: "true" }, () => planSetExpression(ix, fresh(t), "true"));
  for (const t of choose(defs.filter((x) => x.el.kind === "part def"), 1, wsi)) rec2("setExpression", t, { expression: "1" }, () => planSetExpression(ix, fresh(t), "1"));
  for (const t of choose(usages.filter((x) => x.el.kind === "attribute"), 1, wsi + 1)) rec2("setExpression", t, { expression: "1; 2" }, () => planSetExpression(ix, fresh(t), "1; 2"));
  // connectors, flows
  const pairsIn = (owner: E, kinds: string[]) => {
    const ms = members(owner).filter((m) => m.el.isUsage && kinds.includes(lastWord(m.el)));
    return ms.length >= 2 ? ([ms[0]!, ms[ms.length - 1]!] as const) : undefined;
  };
  const containers = all.filter((x) => x.el.kind.includes("def") || x.el.kind === "part");
  for (const o of choose(containers.filter((x) => pairsIn(x, ["part", "port", "item"])), 5, wsi)) {
    const [a, b] = pairsIn(o, ["part", "port", "item"])!;
    const form = (["connect", "interface", "bind"] as const)[count("connect") % 3]!;
    rec2("connect", o, { aRef: a.ref, bRef: b.ref, form }, () => planConnect(ix, fresh(o), freshRef(a.ref), freshRef(b.ref), form));
  }
  for (const o of choose(containers.filter((x) => pairsIn(x, ["part", "port", "item", "action"])), 5, wsi)) {
    const [a, b] = pairsIn(o, ["part", "port", "item", "action"])!;
    const spec = count("flow") % 2 === 0 ? { name: `zzFlow${wsi}`, documentation: "Carries items." } : {};
    rec2("flow", o, { from: `${a.el.name}.out1`, to: `${b.el.name}.in1`, ...spec }, () => planFlow(ix, fresh(o), `${a.el.name}.out1`, `${b.el.name}.in1`, spec));
  }
  const pairList: (readonly [E, E])[] = [];
  const nonPkg = named.filter((x) => x.el.kind !== "package");
  for (let i = 0; i + 1 < nonPkg.length && pairList.length < 12; i += 2) pairList.push([nonPkg[i]!, nonPkg[nonPkg.length - 1 - i]!]);
  for (const [a, b] of choose(pairList, 3, wsi)) {
    rec2("allocate", a, { targetRef: b.ref }, () => planAllocate(ix, fresh(a), freshRef(b.ref)));
    rec2("dependency", a, { supplierRef: b.ref }, () => planDependency(ix, fresh(a), freshRef(b.ref)));
  }
  const reqs = named.filter((x) => x.el.kind.includes("requirement"));
  const partUsages = usages.filter((x) => x.el.kind === "part");
  for (const r of choose(reqs, 3, wsi)) {
    const by = partUsages[(wsi + count("satisfy")) % Math.max(1, partUsages.length)];
    if (by) rec2("satisfy", r, { byRef: by.ref }, () => planSatisfy(ix, fresh(r), freshRef(by.ref)));
  }
  for (const a of choose(defs.filter((x) => x.el.kind === "part def"), 1, wsi)) rec2("satisfy", a, { byRef: a.ref }, () => planSatisfy(ix, fresh(a), freshRef(a.ref)));
  // specialization and subsetting
  for (const kind of ["part def", "item def", "port def", "action def", "attribute def", "requirement def"]) {
    const ds = defs.filter((x) => x.el.kind === kind);
    if (ds.length >= 2) {
      const a = ds[0]!;
      const b = ds[ds.length - 1]!;
      rec2("specialize", a, { targetRef: b.ref }, () => planSpecialize(ix, fresh(a), freshRef(b.ref)));
      if (kind === "part def" || kind === "item def") rec2("specialize", b, { targetRef: a.ref }, () => planSpecialize(ix, fresh(b), freshRef(a.ref)));
    }
  }
  for (const t of choose(usages, 1, wsi)) rec2("specialize", t, { targetRef: t.ref }, () => planSpecialize(ix, fresh(t), freshRef(t.ref)));
  for (const o of choose(containers.filter((x) => members(x).filter((m) => m.el.isUsage && lastWord(m.el) === "part").length >= 2), 4, wsi)) {
    const ms = members(o).filter((m) => m.el.isUsage && lastWord(m.el) === "part");
    const a = ms[ms.length - 1]!;
    const b = ms[0]!;
    rec2("subset", a, { targetRef: b.ref }, () => planSubset(ix, fresh(a), freshRef(b.ref)));
  }
  for (const t of choose(usages, 1, wsi)) rec2("subset", t, { targetRef: t.ref }, () => planSubset(ix, fresh(t), freshRef(t.ref)));
  // redefinition
  const inheriting = usages.map((u) => ({ u, inh: inheritedMembers(ix, u.el).map((i) => i.member).filter((m) => m.name !== undefined && m.qualifiedName !== undefined) })).filter((x) => x.inh.length > 0);
  for (const { u, inh } of choose(inheriting, 5, wsi)) {
    const m = inh[count("redefine") % inh.length]!;
    const mref = all.find((x) => x.el === m)?.ref;
    if (!mref) continue;
    const spec = count("redefine") % 2 === 0 ? { multiplicity: "1", value: "5" } : {};
    rec2("redefine", u, { memberRef: mref, ...spec }, () => planRedefine(ix, fresh(u), freshRef(mref), spec));
  }
  for (const { u, inh } of choose(inheriting.filter((x) => x.inh.some((m) => m.members.some((c) => c.name !== undefined))), 3, wsi)) {
    const m = inh.find((x) => x.members.some((c) => c.name !== undefined))!;
    const path = `${m.name}.${m.members.find((c) => c.name !== undefined)!.name}`;
    rec2("redefinePath", u, { path }, () => planRedefinePath(ix, fresh(u), path));
  }
  for (const { u, inh } of choose(inheriting, 2, wsi + 1)) rec2("redefinePath", u, { path: inh[0]!.name }, () => planRedefinePath(ix, fresh(u), inh[0]!.name!));
  for (const t of choose(usages, 1, wsi)) rec2("redefine", t, { memberRef: t.ref }, () => planRedefine(ix, fresh(t), freshRef(t.ref)));
  // header subsetting and redefinition
  for (const t of choose(usages, 4, wsi)) rec2("setSubsetting", t, { refs: ["zzBase"] }, () => planSetSubsetting(ix, fresh(t), ["zzBase"]));
  for (const t of choose(usages.filter((x) => x.el.subsets.length > 0), 3, wsi)) rec2("setSubsetting", t, { refs: ["zzA", "zzB"] }, () => planSetSubsetting(ix, fresh(t), ["zzA", "zzB"]));
  for (const t of choose(usages, 3, wsi + 1)) rec2("setRedefinition", t, { refs: ["zzBase"] }, () => planSetRedefinition(ix, fresh(t), ["zzBase"]));
  for (const t of choose(usages.filter((x) => x.el.redefines.length > 0), 3, wsi)) rec2("setRedefinition", t, { refs: ["zzA"] }, () => planSetRedefinition(ix, fresh(t), ["zzA"]));
  for (const t of choose(defs, 1, wsi)) rec2("setSubsetting", t, { refs: ["zzBase"] }, () => planSetSubsetting(ix, fresh(t), ["zzBase"]));

  // ---- batch 3: structural, requirements and behavior operations (one generator per group)
  const ctx: Ctx = {
    ix, wsi, texts, all, named, usages, defs, containers, members, lastWord, choose, pick, fresh, freshRef, count,
    rec: (op, target, args, run) => rec2(op, target, args, run),
    diagrams,
    recD: (op, target, args, run, cap = 14) => {
      const k = op + "+diagrams";
      if ((taken.get(k) ?? 0) >= cap) return;
      taken.set(k, (taken.get(k) ?? 0) + 1);
      record(op, target, args, run, true);
    },
    recResultD: (op, target, args, result) => {
      const k = op + "+diagrams";
      if ((taken.get(k) ?? 0) >= 12) return;
      taken.set(k, (taken.get(k) ?? 0) + 1);
      corpus.push({ workspace: ws.name, op, target: target.ref, args, ok: true, result, diagrams: true });
    },
    recResult: (op, target, args, result) => {
      if ((taken.get(op) ?? 0) >= CAP) return;
      taken.set(op, (taken.get(op) ?? 0) + 1);
      corpus.push({ workspace: ws.name, op, target: target.ref, args, ok: true, result });
    },
  };
  structuralCases(ctx);
  requirementsCases(ctx);
  behaviorCases(ctx);
  packageCases(ctx);
  diagramCases(ctx);
}

const workspaceFiles: Record<string, string[]> = {};
for (const w of workspaces) workspaceFiles[w.name] = w.files.map((f) => relative(root, f));
writeFileSync(out, JSON.stringify({ workspaces: workspaceFiles, diagrams: diagramWorkspaces, cases: corpus }) + "\n");
console.log(`wrote ${corpus.length} cases to ${out}`);
