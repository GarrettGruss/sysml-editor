// Corpus cases of the batch 3 structural operations: nest, convert, replaceReference, reverse, duplicate,
// variability (addVariant, createVariation, setVariation, markVariant, setVariant), include, moveMember, deleteImpact.
// Most cases come from the hand-written workspace test/fixtures/plan-corpus; the release examples add a few more.
import {
  planAddVariant, planCreateVariation, planDuplicate, planInclude, planMarkVariant, planMoveMember, planNest, planReplaceReference, planReverse,
  planSetVariant, planSetVariation, planConvert, planDeleteImpact, convertTargets, nestProblem, type PlanResult,
} from "../../src/edit/index.js";
import { isVariant, isVariation, variantsOf } from "../../src/shared/model/variability.js";
import { type Element } from "../../src/shared/model/types.js";
import type { Ctx, E } from "./ctx.js";

export function structuralCases(c: Ctx): void {
  const fx = [...c.texts.keys()].some((u) => u.includes("test/fixtures/plan-corpus"));
  /** Generic workspaces contribute only a few cases per operation, so the hand-written one always has room. */
  const room = (op: string, generic: number) => fx || c.count(op) < generic;
  const q = (qn: string): E | undefined => c.all.find((x) => x.ref.qn === qn && x.ref.nth === 0);
  const safe = (run: () => PlanResult): (() => PlanResult) => () => {
    try {
      return run();
    } catch (e) {
      return { ok: false, reason: `threw ${String(e)}` };
    }
  };
  const rec = (op: string, t: E | undefined, args: Record<string, unknown>, run: () => PlanResult) => {
    if (t) c.rec(op, t, args, safe(run));
  };
  const el = (t: E) => c.fresh(t);
  const ref = (e: E) => c.freshRef(e.ref);
  const pairs = (xs: [string, ...string[]][]) => xs.map(([a, ...rest]) => [q(a), ...rest.map(q)] as (E | undefined)[]);

  if (fx) {
    // nest
    for (const [a, b] of pairs([
      ["Structure::spare", "Structure::garage"], ["Structure::vehicle1::spare", "Structure::garage"], ["Structure::garage::carA", "Structure::vehicle1"],
      ["Structure::Drive::stop", "Structure::Drive"], ["Structure::Machine::on::idle", "Structure::Machine"], ["Structure::Machine::off", "Structure::Machine::on"],
      ["Structure::other", "Structure::Inner"], ["Structure::Drive::start", "Structure::Machine"], ["Structure::vehicle1::motor", "Structure::Inner::gear1"],
      ["Structure::Inner::gear1", "Structure::vehicle1"], ["Structure::Engine", "Structure::Inner"], ["Structure::vehicle1::front", "Structure::garage"],
      ["Structure::spare", "Structure::vehicle1::front"], ["Structure::loose", "Structure::Orphan"],
    ]))
      if (a && b) rec("nest", a, { ownerRef: b.ref }, () => planNest(c.ix, el(a), ref(b)));
    // convert
    for (const [qn, kind] of [
      ["Structure::Wheel", "item def"], ["Structure::Cab", "item def"], ["Structure::Fuel", "part def"], ["Structure::vehicle1::spare", "item"], ["Structure::garage::carA", "item"],
      ["Structure::Drive::stop", "state"], ["Structure::Machine::on", "action"], ["Structure::Drive", "state def"], ["Structure::Machine", "action def"], ["Structure::spare", "item"],
      ["Structure::Engine", "attribute def"], ["Structure::Machine::off", "state"], ["Structure::Orphan", "item def"], ["Structure::loose", "item"], ["Structure::Lone", "state def"],
      ["Structure::LoneState", "action def"], ["Variability::Plain", "item def"],
    ] as const)
      rec("convert", q(qn), { kind }, () => planConvert(c.ix, el(q(qn)!), kind));
    // replaceReference
    for (const [h, f, t] of [
      ["Structure::garage::carA", "Structure::Vehicle", "Structure::Truck"], ["Structure::vehicle1::motor", "Structure::Engine", "Structure::Wheel"],
      ["Structure::dep1", "Structure::Vehicle", "Structure::Truck"], ["Structure::dep2", "Structure::Cab", "Structure::Wheel"],
      ["Structure::garage::carB", "Structure::Vehicle", "Structure::Truck"], ["Structure::dep1", "Structure::Vehicle", "Structure::Fuel"],
      ["Structure::Truck", "Structure::Vehicle", "Structure::Cab"], ["Structure::Truck", "Structure::Vehicle", "Structure::Inner::Gear"],
      ["Structure::vehicle1::link", "Structure::vehicle1::front", "Structure::vehicle1::motor"], ["Structure::vehicle1::bnd", "Structure::vehicle1::rear", "Structure::vehicle1::spare"],
      ["Structure::other", "Structure::Cab", "Structure::Inner::Gear"], ["Structure::spare", "Structure::Engine", "Structure::Engine"], ["Structure::Drive::s1", "Structure::Drive::start", "Structure::Drive::stop"],
    ])
      rec("replaceReference", q(h), { fromRef: q(f)?.ref, toRef: q(t)?.ref }, () => planReplaceReference(c.ix, el(q(h)!), ref(q(f)!), ref(q(t)!)));
    // reverse
    for (const qn of ["Structure::vehicle1::bnd", "Structure::dep1", "Structure::dep2", "Structure::Drive::s1", "Structure::Drive::s2", "Structure::vehicle1::link", "Structure::Machine::t1", "Structure::vehicle1", "Structure::Drive"])
      rec("reverse", q(qn), {}, () => planReverse(c.ix, el(q(qn)!)));
    // duplicate
    const dup = (qns: string[], opts: { owner?: string; withContents?: boolean; withReferences?: boolean; name?: string } = {}) => {
      const els = qns.map(q);
      if (els.some((x) => !x)) return;
      const owner = opts.owner ? q(opts.owner) : undefined;
      rec("duplicate", els[0], { refs: els.map((x) => x!.ref), ownerRef: owner?.ref, withContents: opts.withContents, withReferences: opts.withReferences, name: opts.name }, () =>
        planDuplicate(c.ix, els.map((x) => el(x!)), { ...(owner ? { owner: ref(owner) } : {}), withContents: opts.withContents, withReferences: opts.withReferences, name: opts.name }));
    };
    dup(["Structure::Engine"]);
    dup(["Structure::vehicle1"]);
    dup(["Structure::vehicle1"], { withContents: false });
    dup(["Structure::Vehicle"], { withReferences: false });
    dup(["Structure::spare"], { owner: "Structure::vehicle1" });
    dup(["Structure::Wheel"], { owner: "Structure::Inner" });
    dup(["Structure::Wheel"], { name: "MyWheel" });
    dup(["Structure::Wheel"], { name: "Cab" });
    dup(["Structure::Wheel", "Structure::Cab"]);
    dup(["Structure::Engine", "Structure::Engine::power"]);
    dup(["Structure::Machine::off"], { owner: "Structure::Machine::on" });
    dup(["Structure::Drive::start"], { owner: "Structure::Machine" });
    dup(["Structure::Inner"]);
    dup(["Structure::Engine"], { owner: "Structure::Engine::fuel" });
    // move
    for (const [qn, args] of [
      ["Structure::Engine::fuel", { after: "Structure::Engine::power" }], ["Structure::Vehicle::mass", { position: "start" }], ["Structure::Vehicle::engine", { position: "end" }],
      ["Structure::Vehicle::tank", { before: "Structure::Vehicle::engine" }], ["Structure::Vehicle::wheels", { after: "Structure::Vehicle::mass" }], ["Structure::vehicle1::spare", { position: "start" }],
      ["Structure::vehicle1::spare", { owner: "Structure::garage" }], ["Structure::other", { owner: "Structure::Inner" }], ["Structure::Wheel", { owner: "Structure::Inner" }],
      ["Structure::Vehicle::mass", { position: "end" }], ["Structure::Engine", { owner: "Structure::Engine::power" }], ["Structure::Structure", {}], ["Structure::vehicle1::rear", { before: "Structure::vehicle1::front" }],
      ["Structure::Drive::stop", { before: "Structure::Drive::start" }],
    ] as [string, { owner?: string; position?: string; after?: string; before?: string }][]) {
      const t = q(qn) ?? c.all.find((x) => x.ref.qn === "Structure");
      const [o, a, b] = [args.owner, args.after, args.before].map((x) => (x ? q(x) : undefined));
      rec("moveMember", t, { ownerRef: o?.ref, position: args.position, afterRef: a?.ref, beforeRef: b?.ref }, () =>
        planMoveMember(c.ix, el(t!), { ...(o ? { owner: ref(o) } : {}), ...(args.position ? { position: args.position as "start" | "end" } : {}), ...(a ? { after: ref(a) } : {}), ...(b ? { before: ref(b) } : {}) }));
    }
    // variability
    for (const [qn, name, typeQn, type] of [
      ["Variability::Choice", "mid", "Variability::Cyl4", undefined], ["Variability::Vehicle::engine", "e8", undefined, "Cyl6"], ["Variability::Bare", "only", undefined, undefined],
      ["Variability::Choice", "right", undefined, undefined], ["Variability::Plain", "x", undefined, undefined], ["Variability::Mixed", "  ", undefined, undefined], ["Variability::Mixed", "v3", "Variability::Cyl6", undefined],
      ["Variability::Choice", "odd name", undefined, undefined], ["Variability::Vehicle::engine", "e4", undefined, undefined],
    ] as const) {
      const t = q(qn);
      const ty = typeQn ? q(typeQn) : undefined;
      rec("addVariant", t, { name, typeRef: ty?.ref, type }, () => planAddVariant(c.ix, el(t!), { name, ...(ty ? { type: ref(ty) } : type ? { type } : {}) }));
    }
    for (const [ownerQn, spec] of [
      ["Variability", { kind: "part", definition: true, name: "Gearbox", variants: [{ name: "a" }, { name: "b", type: "Variability::Cyl4" }] }],
      ["Variability", { kind: "item", name: "fuel", variants: [] }], ["Variability", { kind: "port", definition: true, name: "Link", variants: [] }],
      ["Variability", { kind: "foo", name: "z", variants: [] }], ["Variability", { kind: "part", definition: true, name: "Z", type: "Engine", variants: [] }],
      ["Variability", { kind: "part", definition: true, name: "Engine", variants: [] }], ["Variability", { kind: "part", definition: true, name: "Dup", variants: [{ name: "a" }, { name: "a" }] }],
      ["Variability::Plain", { kind: "part", name: "inner", variants: [{ name: "x" }] }], ["Variability", { kind: "part", name: "choiceUse", type: "Variability::Vehicle", variants: [{ name: "q" }] }],
      ["Variability", { kind: "attribute", definition: true, name: "Rate", variants: [{ name: "low" }, { name: "high" }] }], ["Variability", { kind: "connection", name: "c", variants: [] }],
      ["Variability", { kind: "action", definition: true, name: "Step", variants: [{ name: "one" }] }],
    ] as [string, { kind: string; definition?: boolean; name: string; type?: string; variants: { name: string; type?: string }[] }][]) {
      const t = q(ownerQn);
      rec("createVariation", t, { spec }, () => planCreateVariation(c.ix, el(t!), spec));
    }
    for (const [qn, on] of [
      ["Variability::Plain", true], ["Variability::Options::a", true], ["Variability::Vehicle::engine", true], ["Variability::Base", true], ["Variability::Bare", false], ["Variability::Choice", false],
      ["Variability::Plain", false], ["Variability::myCar", true], ["Variability::Vehicle::mass", true], ["Variability::Choice::left", true], ["Variability::Vehicle::engine", false],
      ["Variability::Mixed", false], ["Variability::Vehicle", true],
    ] as const)
      rec("setVariation", q(qn), { on }, () => planSetVariation(c.ix, el(q(qn)!), on));
    for (const qn of ["Variability::Mixed::v2", "Variability::Mixed::v1", "Variability::Mixed::x", "Variability::Options::a", "Variability::Choice::left", "Variability::Vehicle::engine::e4", "Variability::Vehicle::mass", "Variability::Mixed"])
      rec("markVariant", q(qn), {}, () => planMarkVariant(c.ix, el(q(qn)!)));
    for (const [u, p, v] of [
      ["Variability::myCar", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e4"], ["Variability::chosen", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e4"],
      ["Variability::chosen", "Variability::Vehicle::engine", undefined], ["Variability::chosen2", "Variability::Vehicle::engine", undefined], ["Variability::myCar", "Variability::Vehicle::engine", undefined],
      ["Variability::chosen2", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e6"], ["Variability::other", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e4"],
      ["Variability::Plain", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e4"], ["Variability::myCar", "Variability::Vehicle::mass", undefined], ["Variability::myCar", "Variability::Vehicle::engine", "Variability::Choice::left"],
      ["Variability::chosen", "Variability::Vehicle::engine", "Variability::Vehicle::engine::e6"],
    ] as const) {
      const [ue, pe, ve] = [q(u), q(p), v ? q(v) : undefined];
      if (ue && pe) rec("setVariant", ue, { pointRef: pe.ref, variantRef: ve?.ref }, () => planSetVariant(c.ix, el(ue), ref(pe), ve ? ref(ve) : undefined));
    }
    // include
    for (const [s, t, name] of [
      ["Cases::Checkout", "Cases::Pay", undefined], ["Cases::shop", "Cases::Login", undefined], ["Cases::Checkout", "Cases::Browse", "browsing"], ["Cases::plain", "Cases::Browse", undefined],
      ["Cases::Customer", "Cases::Pay", undefined], ["Cases::Checkout", "Cases::shop", undefined], ["Cases::Login", "Cases::Login", undefined], ["Cases::Checkout", "Cases::Policy", undefined],
      ["Cases::Checkout", "Cases::Login", "login"], ["Cases::Checkout", "Cases::Login", undefined], ["Cases::Browse", "Cases::Pay", "toPay"], ["Cases::shop", "Cases::Pay", undefined],
    ] as const) {
      const [se, te] = [q(s), q(t)];
      if (se && te) rec("include", se, { targetRef: te.ref, name }, () => planInclude(c.ix, el(se), ref(te), name));
    }
    // deleteImpact
    for (const qn of ["Structure::Engine", "Structure::Vehicle", "Structure::vehicle1::front", "Structure::Drive::run", "Structure::Machine::on", "Structure::dep1", "Structure", "Structure::vehicle1", "Cases::Login", "Variability::Vehicle::engine"]) {
      const t = q(qn);
      if (t) c.recResult("deleteImpact", t, {}, planDeleteImpact(c.ix, el(t)));
    }
  }

  // ---- generic workspaces: a few cases per operation
  const fams = c.named.filter((x) => x.el.isUsage && nestFam(x.el) !== undefined && x.el.owner);
  function nestFam(e: Element): string | undefined {
    return e.kind === "part" || e.kind === "action" || e.kind === "state" ? e.kind : undefined;
  }
  if (!fx) {
    if (room("nest", 5))
      for (const t of c.choose(fams, 2, c.wsi)) {
        const target = c.named.find((x) => x.el !== t.el && x.el !== t.el.owner && nestFam(x.el) === nestFam(t.el) && !nestProblem(t.el, x.el));
        if (target) rec("nest", t, { ownerRef: target.ref }, () => planNest(c.ix, el(t), ref(target)));
      }
    if (room("convert", 6))
      for (const t of c.choose(c.named.filter((x) => convertTargets(x.el).length > 0), 2, c.wsi)) {
        const kind = convertTargets(t.el)[0]! + (t.el.isDefinition ? " def" : "");
        rec("convert", t, { kind }, () => planConvert(c.ix, el(t), kind));
      }
    if (room("replaceReference", 5))
      for (const t of c.choose(c.usages.filter((x) => x.el.types.length === 1), 3, c.wsi)) {
        const from = c.ix.resolve(t.el.typeNames[0]!, t.el.owner ?? t.el);
        const fromE = from && c.all.find((x) => x.el === from);
        const toE = fromE && c.defs.find((x) => x.el.kind === from!.kind && x.el !== from);
        if (fromE && toE) rec("replaceReference", t, { fromRef: fromE.ref, toRef: toE.ref }, () => planReplaceReference(c.ix, el(t), ref(fromE), ref(toE)));
      }
    if (room("reverse", 6))
      for (const t of c.choose(c.named.filter((x) => ["bind", "dependency", "succession", "connect"].includes(x.el.kind) && x.el.ends.length === 2), 2, c.wsi)) rec("reverse", t, {}, () => planReverse(c.ix, el(t)));
    if (room("duplicate", 6))
      for (const t of c.choose(c.named.filter((x) => x.el.owner && x.el.kind !== "import" && x.el.kind !== "expose"), 2, c.wsi))
        rec("duplicate", t, { refs: [t.ref] }, () => planDuplicate(c.ix, [el(t)]));
    if (room("moveMember", 6))
      for (const t of c.choose(c.named.filter((x) => x.el.owner && x.el.owner.members.length > 1), 3, c.wsi))
        rec("moveMember", t, { position: "start" }, () => planMoveMember(c.ix, el(t), { position: "start" }));
    if (room("deleteImpact", 6))
      for (const t of c.choose(c.named, 3, c.wsi)) c.recResult("deleteImpact", t, {}, planDeleteImpact(c.ix, el(t)));
    if (room("setVariation", 4))
      for (const t of c.choose(c.named.filter((x) => isVariation(c.ix, x.el)), 2, c.wsi)) rec("setVariation", t, { on: false }, () => planSetVariation(c.ix, el(t), false));
    if (room("markVariant", 4))
      for (const t of c.choose(c.named.filter((x) => x.el.owner && isVariation(c.ix, x.el.owner) && !isVariant(c.ix, x.el)), 2, c.wsi)) rec("markVariant", t, {}, () => planMarkVariant(c.ix, el(t)));
    if (room("addVariant", 4))
      for (const t of c.choose(c.named.filter((x) => isVariation(c.ix, x.el) && variantsOf(c.ix, x.el).length > 0), 2, c.wsi)) rec("addVariant", t, { name: "zzVariant" }, () => planAddVariant(c.ix, el(t), { name: "zzVariant" }));
    if (room("createVariation", 4))
      for (const t of c.choose(c.named.filter((x) => x.el.kind === "package"), 2, c.wsi)) {
        const spec = { kind: "part", definition: true, name: "zzVar", variants: [{ name: "one" }, { name: "two" }] };
        rec("createVariation", t, { spec }, () => planCreateVariation(c.ix, el(t), spec));
      }
    if (room("include", 4))
      for (const t of c.choose(c.named.filter((x) => x.el.kind === "use case" || x.el.kind === "use case def"), 2, c.wsi)) {
        const target = c.defs.find((x) => x.el.kind === "use case def" && x.el !== t.el);
        if (target) rec("include", t, { targetRef: target.ref }, () => planInclude(c.ix, el(t), ref(target)));
      }
  }
}
