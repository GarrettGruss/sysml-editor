import { describe, expect, test } from "vitest";
import { LEGEND, gutterCells, matrixMenuItems, menuItems, nestHow, statusClass } from "./doc-menu.js";

const ctx = { editable: true, hasChildren: true, childrenHidden: false, canMoveUp: true, canMoveDown: true, hasSubject: false };

describe("requirement action palette (D168)", () => {
  test("lists the approved items in order", () => {
    expect(menuItems(ctx).map((m) => m.label)).toEqual([
      "Child requirement", "Sibling requirement", "Assume constraint", "Require constraint", "Subject", "Attribute", "Stakeholder", "Framed concern",
      "Satisfied by…", "Verified by…", "Derive from…",
      "Hide children", "Show children", "Move up", "Move down", "Nest", "Un-nest", "Rename", "Show in Diagram", "Reveal in Model view", "Delete",
    ]);
    expect(menuItems(ctx).filter((m) => m.group === "Add")).toHaveLength(8);
    expect(menuItems(ctx).filter((m) => m.group === "Trace")).toHaveLength(3);
  });
  test("Hide children only when shown, Show children only when hidden, neither on a leaf", () => {
    const on = (c: Partial<typeof ctx>, a: string) => menuItems({ ...ctx, ...c }).find((m) => m.action === a)!.disabled;
    expect([on({}, "hide-children"), on({}, "show-children")]).toEqual([false, true]);
    expect([on({ childrenHidden: true }, "hide-children"), on({ childrenHidden: true }, "show-children")]).toEqual([true, false]);
    expect([on({ hasChildren: false }, "hide-children"), on({ hasChildren: false }, "show-children")]).toEqual([true, true]);
  });
  test("Subject is disabled when the requirement has one, own or inherited", () => {
    expect(menuItems({ ...ctx, hasSubject: true }).find((m) => m.action === "add-subject")!.disabled).toBe(true);
    expect(menuItems(ctx).find((m) => m.action === "add-subject")!.disabled).toBe(false);
  });
  test("moves are disabled at the ends and everything but Reveal on a read-only requirement", () => {
    const on = (c: Partial<typeof ctx>, a: string) => menuItems({ ...ctx, ...c }).find((m) => m.action === a)!.disabled;
    expect([on({ canMoveUp: false }, "move-up"), on({ canMoveDown: false }, "move-down")]).toEqual([true, true]);
    const ro = menuItems({ ...ctx, editable: false });
    expect(ro.filter((m) => !m.disabled).map((m) => m.action)).toEqual(["hide-children", "show-in-diagram", "reveal"]);
  });
});

describe("tree lines (D171)", () => {
  test("a top-level requirement has no gutter", () => {
    expect(gutterCells([], 0, true)).toEqual([]);
  });
  test("one level in: a branch with later siblings, an elbow for the last", () => {
    expect(gutterCells([], 1, true)).toEqual(["t"]);
    expect(gutterCells([], 1, false)).toEqual(["l"]);
  });
  test("deeper: a continuing line where an ancestor has later siblings, blank where not", () => {
    expect(gutterCells([true], 2, true)).toEqual(["v", "t"]);
    expect(gutterCells([false], 2, false)).toEqual(["", "l"]);
    expect(gutterCells([true, false], 3, false)).toEqual(["v", "", "l"]);
  });
});

describe("status tint (D172)", () => {
  test("red, amber and blue; covered and absent have none", () => {
    expect(["not satisfied", "partly satisfied", "no verification", "no method", "covered", undefined].map(statusClass)).toEqual(["st-red", "st-amber", "st-blue", "st-violet", "", ""]);
  });
  test("the legend names the six states", () => {
    expect(LEGEND.map((l) => l.cls)).toEqual(["st-red", "st-amber", "st-blue", "st-violet", "st-open", ""]);
  });
});

describe("matrix row palette (#795)", () => {
  test("lists the matrix actions in order", () => {
    expect(matrixMenuItems({ editable: true }).map((m) => m.action)).toEqual(["add-sub", "satisfied-by", "verified-by", "derive-from", "remove-from-table", "show-in-diagram", "reveal", "delete"]);
  });
  test("read-only rows disable the edits but keep Remove from table and Reveal", () => {
    const off = matrixMenuItems({ editable: false }).filter((m) => m.disabled).map((m) => m.action);
    expect(off).toEqual(["add-sub", "satisfied-by", "verified-by", "derive-from", "delete"]);
    expect(matrixMenuItems({ editable: true }).some((m) => m.disabled)).toBe(false);
  });
});

describe("Nest and Un-nest (D202)", () => {
  const off = (c: object, a: string) => menuItems({ ...ctx, ...c }).find((m) => m.action === a)!.disabled;
  test("Nest needs a requirement before, Un-nest a requirement around, both an editable one", () => {
    expect([off({}, "nest"), off({}, "unnest")]).toEqual([true, true]);
    expect([off({ canNest: true }, "nest"), off({ canUnnest: true }, "unnest")]).toEqual([false, false]);
    expect(off({ canNest: true, editable: false }, "nest")).toBe(true);
    expect(menuItems(ctx).find((m) => m.action === "nest")!.key).toBe("Alt+Shift+Right");
  });
  test("Nest moves into the requirement before; Un-nest moves next to the parent, after it", () => {
    expect(nestHow({ prevQn: "P::a" }, "nest")).toEqual({ ownerQn: "P::a" });
    expect(nestHow({}, "nest")).toBeUndefined();
    expect(nestHow({ parent: { qn: "P::a", ownerQn: "P", nextQn: "P::b" } }, "unnest")).toEqual({ ownerQn: "P", beforeQn: "P::b" });
    expect(nestHow({ parent: { qn: "P::a", ownerQn: "P" } }, "unnest")).toEqual({ ownerQn: "P" });
    expect(nestHow({ prevQn: "P::a" }, "unnest")).toBeUndefined();
  });
});

describe("derivation and diagram actions of the palette (#982)", () => {
  const derivations = [{ dir: "from" as const, label: "R1 massLimit" }, { dir: "to" as const, label: "R3", blocked: "written by hand" }];
  test("one Remove derivation item per derivation, in the Trace group, in Document and Matrix", () => {
    for (const items of [menuItems({ ...ctx, derivations }), matrixMenuItems({ editable: true, derivations })]) {
      const rm = items.filter((m) => m.action === "remove-derivation");
      expect(rm.map((m) => [m.label, m.group, m.arg, m.disabled])).toEqual([["Remove derivation from R1 massLimit", "Trace", 0, false], ["Remove derivation to R3", "Trace", 1, false]]);
      expect(rm[1]!.reason).toBe("written by hand");
      expect(rm[0]!.reason).toBeUndefined();
      expect(items.some((m) => m.action === "show-in-diagram" && !m.disabled)).toBe(true);
    }
  });
  test("a read-only requirement cannot remove a derivation but can show itself in a diagram", () => {
    const items = matrixMenuItems({ editable: false, derivations });
    expect(items.filter((m) => m.action === "remove-derivation").every((m) => m.disabled)).toBe(true);
    expect(items.find((m) => m.action === "show-in-diagram")!.disabled).toBe(false);
  });
});
