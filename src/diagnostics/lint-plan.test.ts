import { describe, expect, it } from "vitest";
import { indexUsable, planFileChange, planIndexChange, runBatched } from "./lint-plan.js";

describe("indexUsable", () => {
  it("recovers after a rejected first load once a reload brought documents", async () => {
    let docs = 0;
    const ready = () => Promise.reject(new Error("server never answered"));
    expect(await indexUsable(ready, () => docs > 0)).toBe(false);
    docs = 3;
    expect(await indexUsable(ready, () => docs > 0)).toBe(true);
  });
  it("is usable once ready resolves", async () => {
    expect(await indexUsable(() => Promise.resolve(), () => false)).toBe(true);
  });
});

const workspace = Array.from({ length: 500 }, (_, i) => `file:///w/d${i}.sysmld`);

describe("lint plan (500 diagrams)", () => {
  it("lints one file for a file change", () => {
    expect(planFileChange(workspace[7]!)).toEqual([workspace[7]]);
  });
  it("lints only open + flagged on an index change, without duplicates", () => {
    const plan = planIndexChange([workspace[1]!, workspace[2]!], [workspace[2]!, workspace[3]!]);
    expect(plan).toEqual([workspace[1], workspace[2], workspace[3]]);
  });
  it("lints nothing on an index change when nothing is open or flagged", () => {
    expect(planIndexChange([], [])).toEqual([]);
  });
  it("initial pass yields per batch and can be cancelled", async () => {
    let yields = 0;
    const n = await runBatched(workspace, 10, async () => {}, async () => void yields++, () => false);
    expect(n).toBe(500);
    expect(yields).toBe(50);
    let linted = 0;
    const m = await runBatched(workspace, 10, async () => void linted++, async () => {}, () => linted >= 15);
    expect(m).toBe(15);
  });
});
