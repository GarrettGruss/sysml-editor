import { describe, expect, test } from "vitest";
import { ModelIndex } from "../model/index.js";
import { browseModel, browserLevel, type BrowserItem } from "./browser.js";

const TEXT = `package A {
  part def Engine { attribute power; }
  part def Motor;
  package Sub { part def Deep; }
  part def Vehicle { part engine : Engine; }
}
package B { part def Other; }
`;
const setup = () => {
  const ix = new ModelIndex();
  ix.setDocument("file:///w/m.sysml", TEXT);
  return ix;
};
const defs = (e: { kind: string }) => e.kind === "part def";

describe("model browser", () => {
  test("the top level lists the packages that hold a choice, a package opens to its members", () => {
    const ix = setup();
    const top = browserLevel(ix, undefined, { accept: defs });
    expect(top.map((r) => [r.label, r.action])).toEqual([["$(chevron-right) A", "open"], ["$(chevron-right) B", "open"]]);
    const a = browserLevel(ix, ix.findByQualifiedName("A")[0]!, { accept: defs });
    expect(a.map((r) => r.label)).toEqual(["$(arrow-up) Up", "Engine", "Motor", "$(chevron-right) Sub", "Vehicle"]);
    expect(a.some((r) => r.label === "Engine" && r.action === "select")).toBe(true);
    expect(a.some((r) => r.label === "$(chevron-right) Sub" && r.action === "open")).toBe(true);
  });

  test("containers with nothing choosable are hidden; a choosable container can be selected itself", () => {
    const ix = setup();
    const only = (e: { name?: string }) => e.name === "Deep";
    expect(browserLevel(ix, undefined, { accept: only }).map((r) => r.label)).toEqual(["$(chevron-right) A"]);
    const sub = browserLevel(ix, ix.findByQualifiedName("A::Sub")[0]!, { accept: (e) => e.kind === "package" || only(e) });
    expect(sub.some((r) => r.action === "select" && r.label.includes("Select Sub"))).toBe(true);
  });

  test("browseModel walks levels until a selection, and Up goes back", async () => {
    const ix = setup();
    const asked: string[][] = [];
    const answers = ["$(chevron-right) A", "$(chevron-right) Sub", "$(arrow-up) Up", "Motor"];
    const pick = async (items: readonly BrowserItem[]) => {
      asked.push(items.map((i) => i.label));
      const want = answers.shift();
      return items.find((i) => i.label === want);
    };
    const chosen = await browseModel(ix, pick, { title: "t", accept: defs });
    expect(chosen?.qualifiedName).toBe("A::Motor");
    expect(asked).toHaveLength(4);
  });

  test("cancelling and an empty model return undefined", async () => {
    const ix = setup();
    expect(await browseModel(ix, async () => undefined, { title: "t", accept: defs })).toBeUndefined();
    expect(await browseModel(ix, async () => undefined, { title: "t", accept: () => false })).toBeUndefined();
  });
});
