import { describe, expect, it } from "vitest";
import { ModelRequests, RustModelTree, codicon, itemData, type ModelChanged, type TreeNodeDto } from "./model-requests.js";

const range = { start: { line: 0, character: 8 }, end: { line: 0, character: 11 } };
const node = (id: string, over: Partial<TreeNodeDto> = {}): TreeNodeDto => ({
  id,
  kind: "part def",
  icon: "part-def",
  label: "Car",
  description: "part def",
  qualifiedName: "Vehicle::Car",
  uri: "file:///w/a.sysml",
  isRoot: false,
  hasChildren: true,
  range,
  selectionRange: range,
  ...over,
});

function fake(answers: Record<string, unknown>) {
  const calls: { method: string; params: unknown }[] = [];
  const listeners = new Set<(e: ModelChanged) => void>();
  const requests = new ModelRequests({
    request: <T>(method: string, params: unknown) => {
      calls.push({ method, params });
      const a = answers[method + ":" + JSON.stringify(params)];
      return a === undefined ? Promise.reject(new Error("unknown id")) : Promise.resolve(a as T);
    },
    onChanged: (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
  });
  return { requests, calls, fire: (e: ModelChanged) => listeners.forEach((l) => l(e)), listeners };
}

describe("model requests", () => {
  it("sends the request names and parameters of the spec", async () => {
    const f = fake({
      'model/tree:{}': { revision: 1, nodes: [] },
      'model/tree:{"parent":"e_1"}': { revision: 1, nodes: [] },
      'model/element:{"id":"e_1"}': { id: "e_1" },
      'model/validate:{}': { revision: 1, errors: 0, warnings: 0, files: [] },
      'model/validate:{"uri":"file:///a.sysml"}': { revision: 1, errors: 0, warnings: 0, files: [] },
    });
    await f.requests.tree();
    await f.requests.tree("e_1");
    await f.requests.element("e_1");
    await f.requests.validate();
    await f.requests.validate("file:///a.sysml");
    expect(f.calls.map((c) => c.method)).toEqual(["model/tree", "model/tree", "model/element", "model/validate", "model/validate"]);
  });
});

describe("tree item data", () => {
  it("maps a node to what the view shows", () => {
    const d = itemData(node("e_1"));
    expect(d).toMatchObject({ id: "e_1", label: "Car", description: "part def", codicon: "symbol-class", expandable: true, tooltip: "Vehicle::Car (part def)" });
    expect(itemData(node("e_2", { description: null, hasChildren: false, qualifiedName: null })).description).toBeUndefined();
  });

  it("falls back to a generic icon", () => {
    expect(codicon("package")).toBe("package");
    expect(codicon("nope")).toBe("symbol-misc");
  });
});

describe("RustModelTree", () => {
  it("fetches roots and children by ID and remembers parents", async () => {
    const f = fake({
      'model/tree:{}': { revision: 1, nodes: [node("e_root", { isRoot: true, label: "Vehicle", icon: "package" })] },
      'model/tree:{"parent":"e_root"}': { revision: 1, nodes: [node("e_car")] },
    });
    const t = new RustModelTree(f.requests);
    const roots = await t.children();
    expect(roots.map((n) => n.label)).toEqual(["Vehicle"]);
    const kids = await t.children("e_root");
    expect(kids.map((n) => n.id)).toEqual(["e_car"]);
    expect(t.parent("e_car")).toBe("e_root");
    expect(t.parent("e_root")).toBeUndefined();
    expect(t.node("e_car")?.label).toBe("Car");
  });

  it("treats an element that is gone as having no children", async () => {
    const t = new RustModelTree(fake({}).requests);
    expect(await t.children("e_gone")).toEqual([]);
  });

  it("refreshes on model/changed until disposed", () => {
    const f = fake({});
    const t = new RustModelTree(f.requests);
    let n = 0;
    t.onDidChange(() => n++);
    f.fire({ revision: 2, changed: ["file:///a.sysml"], affected: [] });
    expect(n).toBe(1);
    t.dispose();
    f.fire({ revision: 3, changed: [], affected: [] });
    expect(n).toBe(1);
    expect(f.listeners.size).toBe(0);
  });
});
