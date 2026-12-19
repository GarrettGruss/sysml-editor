// Corpus cases of the batch 3 requirements operations: tagging (metadata, values), requirement parts,
// verify, derivation, document sections and paragraphs.
// Anonymous elements (verify and satisfy statements, derivation connections) have no qualified name, so a case
// names the owner as its target and the statement as a `path` of { kind, n } steps (the n-th member of that kind).
import type { Element } from "../../src/shared/model/types.js";
import {
  planAddMetadata, planWithMetadata, planRemoveMetadata, planSetValue, planAddRequirementConstraint, planAddStakeholder, planAddFramedConcern,
  planVerify, planRemoveVerify, planRemoveSatisfy, planDerivation, planRemoveDerivation, planAddSection, planAddParagraph,
  planConnect, planFlow, planAllocate, planDependency, type MetadataSpec, type MetadataValue, type PlanResult,
} from "../../src/edit/index.js";
import { isVerifyStatement, verifiedRequirement } from "../../src/requirements/relations.js";
import type { Ctx, E } from "./ctx.js";

const used = new Map<string, number>();
/** At most `max` cases of a category over the whole corpus. */
function take(key: string, max: number): boolean {
  const n = used.get(key) ?? 0;
  if (n >= max) return false;
  used.set(key, n + 1);
  return true;
}

interface Step {
  kind: string;
  n: number;
}
/** The element reached from `el` through `path`. */
function walkPath(el: Element, path: Step[]): Element {
  let cur = el;
  for (const s of path) cur = cur.members.filter((m) => m.kind === s.kind)[s.n]!;
  return cur;
}
/** The path of `el` below its nearest named owner, and that owner. */
function pathOf(el: Element): { owner: Element; path: Step[] } | undefined {
  const path: Step[] = [];
  let cur = el;
  while (cur.qualifiedName === undefined) {
    const o = cur.owner;
    if (!o) return undefined;
    path.unshift({ kind: cur.kind, n: o.members.filter((m) => m.kind === cur.kind).indexOf(cur) });
    cur = o;
  }
  return { owner: cur, path };
}

/** The specs as recorded in the golden file: values as ordered [name, value] pairs (a JSON object loses its order in some readers). */
const wire = (specs: MetadataSpec[]) => specs.map((s) => (s.values ? { ...s, values: Object.entries(s.values) } : s));

const RAT: MetadataSpec = { name: "ModelingMetadata::Rationale", values: { explanation: "Corpus rationale." } };

export function requirementsCases(c: Ctx): void {
  const { named, usages, wsi } = c;
  const uris = [...c.texts.keys()];
  const rich = uris.some((u) => u.includes("fixtures/requirements/"));
  const eref = (x: E) => x.ref;
  const src = (e: Element) => c.texts.get(e.uri)!.slice(e.range.start.offset, e.range.end.offset);
  const pkgOf = (e: Element): E | undefined => {
    for (let o = e.owner; o; o = o.owner) if (o.kind === "package") return c.all.find((x) => x.el === o);
    return undefined;
  };
  const inPkg = (x: E, n: number) => named.filter((y) => y.el.owner === x.el && y.el.kind !== "import").slice(0, n);

  // ---- tagging
  const tagTargets = named.filter((x) => x.el.owner !== undefined && !["import", "alias", "doc", "comment"].includes(x.el.kind));
  const add = (t: E, specs: MetadataSpec[], key: string, max: number) => {
    if (take(key, max)) c.rec("addMetadata", t, { specs: wire(specs) }, () => planAddMetadata(c.ix, c.fresh(t), specs));
  };
  for (const t of c.choose(tagTargets, 2, wsi)) add(t, [RAT], "addMetadata:ann", 4);
  for (const t of c.choose(tagTargets.filter((x) => x.el.isUsage), 1, wsi + 1)) add(t, [{ name: "ModelingMetadata::Rationale", hash: true }], "addMetadata:hash", 2);
  for (const t of c.choose(tagTargets.filter((x) => x.el.isDefinition), 1, wsi)) add(t, [{ name: "Rationale", values: { explanation: "Short name resolved through an import." } }], "addMetadata:short", 2);
  for (const t of c.choose(tagTargets, 1, wsi + 3)) {
    add(t, [{ name: "ModelingMetadata::StatusInfo", values: { status: { raw: "ModelingMetadata::StatusKind::open" }, originator: "corpus", owner: "me" } }, { name: "ModelingMetadata::Issue", hash: false }], "addMetadata:multi", 1);
  }
  for (const t of c.choose(tagTargets, 1, wsi + 2)) {
    add(t, [{ name: "NoSuchMetadataDef" }], "addMetadata:unknown", 1);
    add(t, [{ name: "ModelingMetadata::Rationale", values: { explanation: { raw: "a; b" } } }], "addMetadata:semicolon", 1);
    add(t, [{ name: "ModelingMetadata::Rationale", hash: true, values: { explanation: "x" } }], "addMetadata:hashvalues", 1);
  }
  for (const t of c.choose(tagTargets.filter((x) => x.el.members.some((m) => m.kind === "metadata")), 1, wsi)) {
    const m = t.el.members.find((x) => x.kind === "metadata")!;
    const nm = /^(?:@|metadata\s+)\s*([A-Za-z_][\w:]*)/.exec(src(m))?.[1];
    if (nm) add(t, [{ name: nm }], "addMetadata:existing", 2);
  }

  // metadata written on a statement the plan creates
  const pairsIn = (owner: E) => {
    const ms = c.members(owner).filter((m) => m.el.isUsage && ["part", "port", "item"].includes(c.lastWord(m.el)));
    return ms.length >= 2 ? ([ms[0]!, ms[ms.length - 1]!] as const) : undefined;
  };
  const withMeta = (owner: E, inner: Record<string, unknown>, keyword: string, specs: MetadataSpec[], base: () => PlanResult, key: string, max: number) => {
    if (take(key, max)) c.rec("withMetadata", owner, { inner, keyword, specs: wire(specs) }, () => planWithMetadata(c.ix, c.fresh(owner), base(), keyword, specs));
  };
  for (const o of c.choose(c.containers.filter((x) => pairsIn(x)), 2, wsi)) {
    const [a, b] = pairsIn(o)!;
    const inner = { op: "connect", aRef: eref(a), bRef: eref(b), form: "connect" };
    const base = () => planConnect(c.ix, c.fresh(o), c.freshRef(a.ref), c.freshRef(b.ref), "connect");
    withMeta(o, inner, "connect", [RAT], base, "withMetadata:connect", 3);
    withMeta(o, inner, "connect", [{ name: "ModelingMetadata::Rationale", hash: true }], base, "withMetadata:hash", 2);
    withMeta(o, inner, "flow", [RAT], base, "withMetadata:mismatch", 1);
    withMeta(o, inner, "connect", [{ name: "NoSuchMetadataDef" }], base, "withMetadata:unknown", 1);
  }
  for (const o of c.choose(c.containers.filter((x) => pairsIn(x)), 2, wsi + 1)) {
    const [a, b] = pairsIn(o)!;
    const spec = { name: `zzFlow${wsi}`, documentation: "Carries items." };
    const inner = { op: "flow", from: `${a.el.name}.out1`, to: `${b.el.name}.in1`, ...spec };
    withMeta(o, inner, "flow", [RAT], () => planFlow(c.ix, c.fresh(o), inner.from, inner.to, spec), "withMetadata:flow", 2);
    const plain = { op: "flow", from: `${a.el.name}.out1`, to: `${b.el.name}.in1` };
    withMeta(o, plain, "flow", [RAT, { name: "ModelingMetadata::Issue" }], () => planFlow(c.ix, c.fresh(o), plain.from, plain.to, {}), "withMetadata:flow2", 1);
  }
  for (const p of c.choose(named.filter((x) => x.el.kind === "package" && inPkg(x, 2).filter((y) => y.el.kind !== "package").length >= 2), 2, wsi)) {
    const [a, b] = inPkg(p, 8).filter((y) => y.el.kind !== "package").slice(0, 2) as [E, E];
    withMeta(p, { op: "allocate", aRef: eref(a), bRef: eref(b) }, "allocate", [RAT], () => planAllocate(c.ix, c.fresh(a), c.freshRef(b.ref), c.fresh(p)), "withMetadata:allocate", 2);
    withMeta(p, { op: "dependency", aRef: eref(a), bRef: eref(b) }, "dependency", [{ name: "ModelingMetadata::Rationale", hash: true }], () => planDependency(c.ix, c.fresh(a), c.freshRef(b.ref), c.fresh(p)), "withMetadata:dependency", 2);
  }

  // removing metadata
  const hashNames = (e: Element): string[] => {
    const m = /^\s*((?:#[A-Za-z_][\w:]*\s+)+)/.exec(src(e));
    return m ? [...m[1]!.matchAll(/#([A-Za-z_][\w:]*)/g)].map((x) => x[1]!) : [];
  };
  const annNames = (e: Element): string[] => e.members.filter((m) => m.kind === "metadata").map((m) => /^(?:@|metadata\s+)\s*([A-Za-z_][\w:]*)/.exec(src(m))?.[1]).filter((x): x is string => x !== undefined);
  const rem = (t: E, names: string[], key: string, max: number) => {
    if (take(key, max)) c.rec("removeMetadata", t, { names }, () => planRemoveMetadata(c.ix, c.fresh(t), names));
  };
  for (const t of c.choose(named.filter((x) => annNames(x.el).length > 0), 2, wsi)) rem(t, [annNames(t.el)[0]!], "removeMetadata:ann", 4);
  for (const t of c.choose(named.filter((x) => annNames(x.el).length > 0), 1, wsi + 1)) rem(t, ["@" + annNames(t.el)[0]!], "removeMetadata:at", 2);
  for (const t of c.choose(named.filter((x) => hashNames(x.el).length > 0), 2, wsi)) rem(t, ["#" + hashNames(t.el)[0]!], "removeMetadata:hash", 4);
  for (const t of c.choose(named.filter((x) => annNames(x.el).length + hashNames(x.el).length > 1), 1, wsi)) rem(t, [...annNames(t.el), ...hashNames(t.el)], "removeMetadata:all", 2);
  for (const t of c.choose(tagTargets, 1, wsi)) {
    rem(t, ["NoSuchTag"], "removeMetadata:none", 1);
    rem(t, [], "removeMetadata:empty", 1);
  }

  // values
  const setV = (t: E, value: MetadataValue | null, key: string, max: number) => {
    if (take(key, max)) c.rec("setValue", t, { value }, () => planSetValue(c.ix, c.fresh(t), value ?? undefined));
  };
  const attrs = usages.filter((x) => x.el.kind === "attribute");
  const valued = attrs.filter((x) => / = /.test(src(x.el)) && !x.el.bodyRange);
  const bare = attrs.filter((x) => !/(=|default)/.test(src(x.el)));
  for (const t of c.choose(valued, 1, wsi)) setV(t, "corpus value", "setValue:str", 2);
  for (const t of c.choose(valued, 1, wsi + 1)) setV(t, 42, "setValue:num", 2);
  for (const t of c.choose(valued, 1, wsi + 2)) setV(t, { raw: "1 + 2" }, "setValue:raw", 2);
  for (const t of c.choose(valued, 1, wsi + 3)) setV(t, null, "setValue:remove", 2);
  for (const t of c.choose(bare, 1, wsi)) setV(t, true, "setValue:bool", 2);
  for (const t of c.choose(bare, 1, wsi + 1)) setV(t, "He said \"hi\"\n", "setValue:esc", 1);
  for (const t of c.choose(bare, 1, wsi + 2)) setV(t, null, "setValue:novalue", 1);
  for (const t of c.choose(valued, 1, wsi)) setV(t, { raw: "a; b" }, "setValue:badraw", 1);
  for (const t of c.choose(c.defs, 1, wsi)) setV(t, 1, "setValue:def", 1);
  for (const t of c.choose(usages.filter((x) => x.el.kind === "part"), 1, wsi)) setV(t, 5, "setValue:part", 1);

  // ---- requirement parts
  const reqUsages = named.filter((x) => x.el.kind === "requirement");
  const reqDefs = named.filter((x) => x.el.kind === "requirement def");
  const reqs = [...reqUsages, ...reqDefs];
  const perWs = rich ? 6 : 2;
  const partUsages = usages.filter((x) => x.el.kind === "part");
  const constraint = (t: E, which: "require" | "assume", spec: { name?: string; expression?: string }, key: string, max: number) => {
    if (take(key, max)) c.rec("addRequirementConstraint", t, { which, ...spec }, () => planAddRequirementConstraint(c.ix, c.fresh(t), which, spec));
  };
  for (const t of c.choose(reqs, perWs, wsi)) {
    constraint(t, "require", { name: `zzReq${wsi}`, expression: "mass <= 100" }, "constraint:req", 4);
    constraint(t, "assume", {}, "constraint:assume", 3);
  }
  for (const t of c.choose(reqs, 1, wsi + 1)) {
    constraint(t, "require", { expression: "x > 0 && { y }" }, "constraint:braces", 2);
    constraint(t, "assume", { name: "dupName", expression: "a }" }, "constraint:unbalanced", 1);
    constraint(t, "require", { expression: "a // c" }, "constraint:comment", 1);
  }
  for (const t of c.choose(reqs.filter((x) => c.members(x).length > 0), 1, wsi)) {
    constraint(t, "require", { name: c.members(t)[0]!.el.name! }, "constraint:clash", 2);
  }
  for (const t of c.choose(c.defs.filter((x) => x.el.kind === "part def"), 1, wsi)) constraint(t, "require", { name: "zz" }, "constraint:notreq", 1);

  const stake = (t: E, part: E, name: string | undefined, key: string, max: number) => {
    if (take(key, max)) c.rec("addStakeholder", t, { partRef: eref(part), ...(name ? { name } : {}) }, () => planAddStakeholder(c.ix, c.fresh(t), c.freshRef(part.ref), name));
  };
  if (partUsages.length) {
    for (const t of c.choose(reqs, perWs + 1, wsi)) stake(t, partUsages[(wsi + count(c, "addStakeholder")) % partUsages.length]!, count(c, "addStakeholder") % 2 === 0 ? undefined : `zzStake${wsi}`, "stake:ok", 9);
    for (const t of c.choose(reqs, 1, wsi + 1)) if (reqs.length) stake(t, reqs.find((r) => r !== t) ?? t, undefined, "stake:notpart", 1);
    for (const t of c.choose(c.defs.filter((x) => x.el.kind === "part def"), 1, wsi)) stake(t, partUsages[0]!, undefined, "stake:notreq", 1);
  }
  const concernDefs = c.defs.filter((x) => x.el.kind === "concern def");
  const frame = (t: E, concern: E | undefined, name: string | undefined, key: string, max: number) => {
    if (take(key, max)) c.rec("addFramedConcern", t, { ...(concern ? { concernRef: eref(concern) } : {}), ...(name ? { name } : {}) }, () => planAddFramedConcern(c.ix, c.fresh(t), { ...(name ? { name } : {}), ...(concern ? { concern: c.freshRef(concern.ref) } : {}) }));
  };
  for (const t of c.choose(reqs, perWs + 1, wsi)) frame(t, undefined, count(c, "addFramedConcern") % 2 === 0 ? undefined : `zzFrame${wsi}`, "frame:plain", 8);
  for (const t of c.choose(reqs, 1, wsi)) if (concernDefs[0]) frame(t, concernDefs[0], undefined, "frame:typed", 3);
  for (const t of c.choose(reqs, 1, wsi + 1)) {
    const wrong = c.defs.find((x) => x.el.kind !== "concern def");
    if (wrong) frame(t, wrong, undefined, "frame:wrong", 2);
  }
  for (const t of c.choose(c.defs.filter((x) => x.el.kind === "part def"), 1, wsi)) frame(t, undefined, undefined, "frame:notreq", 1);

  // ---- verify
  const cases = named.filter((x) => x.el.kind === "verification" || x.el.kind === "verification def");
  const verifyCreate = (t: E, name: string, key: string, max: number, owner?: E) => {
    if (take(key, max)) c.rec("verify", t, { create: name, ...(owner ? { ownerRef: eref(owner) } : {}) }, () => planVerify(c.ix, c.fresh(t), { create: name, ...(owner ? { owner: c.freshRef(owner.ref) } : {}) }));
  };
  const verifyIn = (t: E, k: E, key: string, max: number) => {
    if (take(key, max)) c.rec("verify", t, { toRef: eref(k) }, () => planVerify(c.ix, c.fresh(t), c.freshRef(k.ref)));
  };
  for (const t of c.choose(reqs, rich ? 4 : 1, wsi)) verifyCreate(t, `zzVerify${wsi}`, "verify:create", 5);
  for (const t of c.choose(reqUsages, rich ? 3 : 1, wsi + 1)) if (cases.length) verifyIn(t, cases[(wsi + t.el.name!.length) % cases.length]!, "verify:existing", 5);
  for (const t of c.choose(reqDefs, 1, wsi)) if (cases.length) verifyIn(t, cases[0]!, "verify:def", 2);
  for (const t of c.choose(reqs, 1, wsi + 2)) {
    const dup = cases.find((k) => k.el.members.find((m) => m.kind === "objective")?.members.some((m) => isVerifyStatement(m) && verifiedRequirement(c.ix, m) === t.el));
    if (dup) verifyIn(t, dup, "verify:dup", 2);
  }
  for (const t of c.choose(c.defs.filter((x) => x.el.kind === "part def"), 1, wsi)) verifyCreate(t, "zzVerifyBad", "verify:notreq", 1);
  for (const t of c.choose(reqs, 1, wsi)) if (cases.length) verifyIn(t, t, "verify:notcase", 1);
  for (const t of c.choose(reqs, 1, wsi)) verifyCreate(t, "  ", "verify:emptyname", 1);
  for (const t of c.choose(reqs, 1, wsi)) if (named.length) verifyCreate(t, "zzVerifyElsewhere", "verify:owner", 2, named.find((x) => x.el.kind === "package"));

  // removing verify and satisfy statements
  const statements = (kinds: string[]) => {
    const out: { owner: E; path: Step[]; el: Element }[] = [];
    const walk = (e: Element) => {
      if (kinds.includes(e.kind)) {
        const p = pathOf(e);
        const owner = p && c.all.find((x) => x.el === p.owner);
        if (p && owner) out.push({ owner, path: p.path, el: e });
      }
      e.members.forEach(walk);
    };
    for (const x of c.all) if (x.el.owner === undefined) walk(x.el);
    return out;
  };
  const recPath = (op: string, s: { owner: E; path: Step[] }, extra: Record<string, unknown>, run: () => PlanResult) => c.rec(op, s.owner, { path: s.path, ...extra }, run);
  for (const s of c.choose(statements(["verify", "verify requirement"]), 12, wsi)) {
    if (take("removeVerify", 12)) recPath("removeVerify", s, {}, () => planRemoveVerify(c.ix, walkPath(c.fresh(s.owner), s.path)));
  }
  for (const s of c.choose(statements(["satisfy"]), 4, wsi)) {
    if (take("removeSatisfy", 8)) recPath("removeSatisfy", s, {}, () => planRemoveSatisfy(c.ix, walkPath(c.fresh(s.owner), s.path)));
  }
  for (const t of c.choose(named.filter((x) => x.el.kind === "part"), 1, wsi)) {
    if (take("removeVerify:bad", 1)) c.rec("removeVerify", t, { path: [] }, () => planRemoveVerify(c.ix, c.fresh(t)));
    if (take("removeSatisfy:bad", 1)) c.rec("removeSatisfy", t, { path: [] }, () => planRemoveSatisfy(c.ix, c.fresh(t)));
  }

  // ---- derivation
  const derive = (original: E, derived: E[], owner: E | undefined, key: string, max: number) => {
    if (take(key, max)) {
      c.rec("derivation", original, { derivedRefs: derived.map(eref), ...(owner ? { ownerRef: eref(owner) } : {}) }, () => planDerivation(c.ix, c.fresh(original), derived.map((d) => c.freshRef(d.ref)), owner ? c.freshRef(owner.ref) : undefined));
    }
  };
  const bySiblings = reqUsages.filter((x) => reqUsages.some((y) => y !== x && y.el.owner === x.el.owner));
  for (const r of c.choose(bySiblings, rich ? 5 : 2, wsi)) {
    const sib = reqUsages.filter((y) => y !== r && y.el.owner === r.el.owner);
    derive(r, [sib[0]!], undefined, "derive:one", 6);
    if (sib.length > 1) derive(r, sib.slice(0, 2), undefined, "derive:two", 2);
  }
  for (const r of c.choose(reqUsages.filter((x) => statements(["connection"]).some((s) => s.owner.el === x.el.owner)), 2, wsi)) {
    const sib = reqUsages.filter((y) => y !== r && y.el.owner === r.el.owner);
    if (sib.length) derive(r, [sib[sib.length - 1]!], undefined, "derive:existing", 3);
  }
  for (const r of c.choose(reqUsages, 1, wsi)) {
    derive(r, [r], undefined, "derive:self", 1);
    derive(r, [], undefined, "derive:none", 1);
  }
  for (const r of c.choose(reqDefs, 1, wsi)) if (reqUsages[0]) derive(r, [reqUsages[0]], undefined, "derive:def", 1);
  for (const r of c.choose(reqUsages, 1, wsi + 1)) {
    const other = reqUsages.find((y) => y !== r);
    if (other) derive(r, [other, other], undefined, "derive:twice", 1);
  }
  for (const r of c.choose(reqUsages, 1, wsi)) {
    const other = reqUsages.find((y) => y !== r);
    const owner = named.find((x) => x.el.kind === "package");
    if (other && owner) derive(r, [other], owner, "derive:owner", 2);
  }
  for (const conn of c.choose(statements(["connection"]).filter((s) => s.el.kind === "connection"), 10, wsi)) {
    const d = c.freshRef(conn.owner.ref);
    void d;
    const ends = conn.el.members.filter((m) => m.references.length > 0);
    if (ends.length === 0) continue;
    const refName = ends[ends.length - 1]!.references[0]!;
    const target = reqUsages.find((x) => x.el.name === refName);
    if (take("removeDerivation:whole", 4)) recPath("removeDerivation", conn, {}, () => planRemoveDerivation(c.ix, walkPath(c.fresh(conn.owner), conn.path)));
    if (target && take("removeDerivation:one", 8)) recPath("removeDerivation", conn, { derivedRef: eref(target) }, () => planRemoveDerivation(c.ix, walkPath(c.fresh(conn.owner), conn.path), c.freshRef(target.ref)));
  }
  for (const t of c.choose(reqUsages, 1, wsi)) if (take("removeDerivation:bad", 1)) c.rec("removeDerivation", t, { path: [] }, () => planRemoveDerivation(c.ix, c.fresh(t)));

  // ---- sections and paragraphs
  const packages = named.filter((x) => x.el.kind === "package");
  const section = (parent: E, name: string, opts: { appendix?: boolean; after?: E; before?: E }, key: string, max: number) => {
    if (take(key, max)) {
      c.rec("addSection", parent, { name, ...(opts.appendix ? { appendix: true } : {}), ...(opts.after ? { afterRef: eref(opts.after) } : {}), ...(opts.before ? { beforeRef: eref(opts.before) } : {}) }, () =>
        planAddSection(c.ix, c.fresh(parent), name, { ...(opts.appendix ? { appendix: true } : {}), ...(opts.after ? { after: c.freshRef(opts.after.ref) } : {}), ...(opts.before ? { before: c.freshRef(opts.before.ref) } : {}) }));
    }
  };
  for (const p of c.choose(packages, 2, wsi)) section(p, `zzSection${wsi}`, {}, "section:end", 3);
  for (const p of c.choose(packages, 1, wsi + 1)) section(p, `zz Appendix ${wsi}`, { appendix: true }, "section:appendix", 3);
  for (const p of c.choose(packages.filter((x) => c.members(x).some((m) => m.el.kind === "package")), 2, wsi)) {
    const kids = c.members(p).filter((m) => m.el.kind === "package");
    section(p, `zzAfter${wsi}`, { after: kids[0]! }, "section:after", 3);
    section(p, `zzBefore${wsi}`, { before: kids[kids.length - 1]! }, "section:before", 3);
  }
  for (const p of c.choose(packages.filter((x) => c.members(x).some((m) => m.el.kind === "package")), 1, wsi + 1)) {
    const kids = c.members(p).filter((m) => m.el.kind === "package");
    section(p, `zzBoth${wsi}`, { after: kids[0]!, before: kids[kids.length - 1]! }, "section:both", 1);
    section(p, kids[0]!.el.name!, {}, "section:clash", 1);
  }
  for (const p of c.choose(packages, 1, wsi)) {
    section(p, "  ", {}, "section:empty", 1);
    section(p, "Two\nLines", {}, "section:multiline", 1);
  }
  for (const p of c.choose(named.filter((x) => x.el.kind === "part def"), 1, wsi)) section(p, "zzNoSection", {}, "section:notpkg", 1);

  const para = (pkg: E, body: string, after: E | undefined, key: string, max: number) => {
    if (take(key, max)) c.rec("addParagraph", pkg, { body, ...(after ? { afterRef: eref(after) } : {}) }, () => planAddParagraph(c.ix, c.fresh(pkg), body, after ? c.freshRef(after.ref) : undefined));
  };
  for (const p of c.choose(packages.filter((x) => !x.el.members.some((m) => m.kind === "doc")), 2, wsi)) para(p, "A first paragraph.", undefined, "para:doc", 3);
  for (const p of c.choose(packages.filter((x) => x.el.members.some((m) => m.kind === "doc")), 2, wsi)) para(p, "Another paragraph.\nWith two lines.", undefined, "para:comment", 4);
  for (const p of c.choose(packages.filter((x) => x.el.members.some((m) => m.kind === "doc" || m.kind === "comment")), 1, wsi + 1)) {
    const m = p.el.members.find((x) => x.kind === "doc" || x.kind === "comment")!;
    const e = c.all.find((x) => x.el === m);
    if (e) para(p, "After a given paragraph.", e, "para:after", 2);
  }
  for (const p of c.choose(packages, 1, wsi + 1)) para(p, "Tricky */ terminator and a very long line that goes on and on and on past the short comment limit of the writer.", undefined, "para:long", 2);
  for (const p of c.choose(packages, 1, wsi)) para(p, " \n ", undefined, "para:empty", 1);
  for (const p of c.choose(named.filter((x) => x.el.kind === "part def"), 1, wsi)) para(p, "Into a part definition.", undefined, "para:notpkg", 1);
  void pkgOf;
}

function count(c: Ctx, op: string): number {
  return c.count(op);
}
