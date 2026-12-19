import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import type { Element } from "../shared/model/types.js";

function build(src: string): ModelIndex {
  const index = new ModelIndex();
  index.setDocument("file:///t.sysml", src);
  return index;
}
const one = (index: ModelIndex, qn: string): Element => {
  const r = index.findByQualifiedName(qn);
  expect(r.length, qn).toBe(1);
  return r[0]!;
};

describe("members inherited through typing", () => {
  const src = `package Pkg {
    part def Engine { part piston; }
    part def Vehicle { part engine : Engine; }
    part def Car :> Vehicle;
    part myVehicle : Vehicle;
    part myCar : Car { part own; }
    part def A :> B;
    part def B :> A { part lp; }
    part chain : Engine;
  }`;
  it("resolves a qualified name through the usage's type", () => {
    const index = build(src);
    const engine = one(index, "Pkg::Vehicle::engine");
    expect(index.resolve("myVehicle::engine", one(index, "Pkg"))).toBe(engine);
    expect(index.resolve("Pkg::myVehicle::engine", one(index, "Pkg"))).toBe(engine);
  });
  it("resolves a simple name from inside the usage", () => {
    const index = build(src);
    expect(index.resolve("engine", one(index, "Pkg::myVehicle"))).toBe(one(index, "Pkg::Vehicle::engine"));
  });
  it("follows specialization and feature chains", () => {
    const index = build(src);
    const pkg = one(index, "Pkg");
    expect(index.resolve("myCar::engine::piston", pkg)).toBe(one(index, "Pkg::Engine::piston"));
    expect(index.resolve("myCar.engine", pkg)).toBe(one(index, "Pkg::Vehicle::engine"));
  });
  it("prefers own members and does not invent names", () => {
    const index = build(src);
    const pkg = one(index, "Pkg");
    expect(index.resolve("myCar::own", pkg)).toBe(one(index, "Pkg::myCar::own"));
    expect(index.resolve("myVehicle::nothing", pkg)).toBeUndefined();
  });
  it("terminates on specialization cycles", () => {
    const index = build(src);
    const pkg = one(index, "Pkg");
    expect(index.resolve("A::lp", pkg)).toBe(one(index, "Pkg::B::lp"));
    expect(index.resolve("A::missing", pkg)).toBeUndefined();
  });
  it("updates after an edit", () => {
    const index = build(src);
    expect(index.resolve("myVehicle::wheel", one(index, "Pkg"))).toBeUndefined();
    index.setDocument("file:///t.sysml", src.replace("part engine : Engine;", "part engine : Engine; part wheel;"));
    expect(index.resolve("myVehicle::wheel", one(index, "Pkg"))).toBeDefined();
  });
  it("keeps supertype memos: repeated lookups populate superMemo and do not grow cuts", () => {
    const index = build(src);
    const pkg = one(index, "Pkg");
    const resolver = (index as unknown as { resolver: { superMemo: Map<unknown, unknown>; cuts: number } }).resolver;
    index.resolve("myCar::engine::piston", pkg);
    expect(resolver.superMemo.size).toBeGreaterThan(0);
    const cuts = resolver.cuts;
    for (let i = 0; i < 20; i++) index.resolve("myCar::engine::piston", pkg);
    expect(resolver.cuts).toBe(cuts);
  });
  it("a redefinition hides the redefined feature", () => {
    const index = build(`package Q {
      part def Vehicle { part engine; }
      part def Car :> Vehicle { part e2 :>> engine; }
      part def Car2 :> Vehicle { part :>> engine; }
      part myCar : Car;
      part myCar2 : Car2;
    }`);
    const q = one(index, "Q");
    const vehicleEngine = one(index, "Q::Vehicle::engine");
    expect(index.resolve("myCar::engine", q)).not.toBe(vehicleEngine);
    expect(index.resolve("myCar::engine", q)).toBeUndefined();
    const redef = index.findByQualifiedName("Q::Car2::engine")[0];
    expect(redef).toBeDefined();
    expect(redef).not.toBe(vehicleEngine);
    expect(index.resolve("myCar2::engine", q)).toBe(redef);
    expect(index.resolve("engine", one(index, "Q::Car2"))).toBe(redef);
    // the redefinition's own redefines clause still reaches the inherited feature
    expect(index.resolve("engine", redef!)).toBe(vehicleEngine);
  });
});
