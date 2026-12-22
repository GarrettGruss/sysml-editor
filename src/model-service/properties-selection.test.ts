import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";
import { modelOf } from "../../test/support/model.js";
import { switchable } from "../../test/support/switchable.js";
import { nodeAtOffset, nodeForElement } from "../tree/tree-model.js";
import { PropertiesModel, type PropertiesState } from "./properties.js";

const U = "file:///w/m.sysml";
const TEXT = "package P { part a; part b; }";

const models: Record<string, typeof base> = {};
const base = await modelOf({ [U]: TEXT });
const a2 = await modelOf({ [U]: "package P { part a [2]; part b; }" });
const a3 = await modelOf({ [U]: "package P { part a [3]; part b; }" });
const withC = await modelOf({ [U]: "package P { part a; part b; part c; }" });
const noA = await modelOf({ [U]: "package P { part b; }" });
const noB = await modelOf({ [U]: "package P { part a; }" });
const renamed = await modelOf({ [U]: "package Q { part a; part b; }" });
Object.assign(models, {
  "package P { part a [2]; part b; }": a2,
  "package P { part a [3]; part b; }": a3,
  "package P { part a; part b; part c; }": withC,
  "package P { part b; }": noA,
  "package P { part a; }": noB,
  "package Q { part a; part b; }": renamed,
});

function setup() {
  const sw = switchable(base);
  const setDocument = (_u: string, text: string) => sw.set(models[text]!);
  const index = new Proxy(sw.reader, { get: (t, k) => (k === "setDocument" ? setDocument : Reflect.get(t, k)) }) as typeof sw.reader & { setDocument: typeof setDocument };
  const posted: PropertiesState[] = [];
  const model = new PropertiesModel(index, (s) => posted.push(s), { debounceMs: 100 });
  model.visible = true;
  const node = (qn: string) => nodeForElement(index, index.findByQualifiedName(qn)[0]!)!;
  const nameOf = (s: PropertiesState) => (s.kind === "element" ? s.fields.name.value : s.kind);
  return { index, posted, model, node, nameOf };
}

test("a new model is hidden until the view is shown", () => {
  const index = base;
  const posted: PropertiesState[] = [];
  const model = new PropertiesModel(index, (s) => posted.push(s));
  expect(model.visible).toBe(false);
  model.select(nodeForElement(index, index.findByQualifiedName("P::a")[0]!), "cursor");
  expect(model.builds).toBe(0);
  expect(posted).toEqual([]);
});

describe("PropertiesModel", () => {
  beforeEach(() => vi.useFakeTimers());
  afterEach(() => vi.useRealTimers());

  test("follows the tree, the diagram and the text cursor", () => {
    const { index, posted, model, node, nameOf } = setup();
    model.select(node("P::a"), "tree");
    model.select(node("P::b"), "diagram");
    const cursor = nodeAtOffset(index, U, TEXT.indexOf("part a") + 6)!;
    model.select(cursor, "cursor");
    expect(posted.map(nameOf)).toEqual(["a", "b", "a"]);
  });

  test("refreshes once, after the debounce, when the index changes", () => {
    const { index, posted, model, node } = setup();
    model.select(node("P::a"), "tree");
    index.setDocument(U, "package P { part a [2]; part b; }");
    model.revisionChanged();
    index.setDocument(U, "package P { part a [3]; part b; }");
    model.revisionChanged();
    expect(posted).toHaveLength(1);
    vi.advanceTimersByTime(150);
    expect(posted).toHaveLength(2);
    expect(posted[1]).toMatchObject({ kind: "element", fields: { multiplicity: { value: "[3]" } } });
  });

  test("does not post again when the selected element is unchanged", () => {
    const { index, posted, model, node } = setup();
    model.select(node("P::a"), "tree");
    index.setDocument(U, "package P { part a; part b; part c; }");
    model.revisionChanged();
    vi.advanceTimersByTime(150);
    expect(posted).toHaveLength(1);
  });

  test("selecting what is already shown builds nothing", () => {
    const { model, node } = setup();
    model.select(node("P::a"), "tree");
    const builds = model.builds;
    model.select(node("P::a"), "tree");
    expect(model.builds).toBe(builds);
  });

  test("shows removed when the element disappears", () => {
    const { index, posted, model, node } = setup();
    model.select(node("P::a"), "tree");
    index.setDocument(U, "package P { part b; }");
    model.revisionChanged();
    vi.advanceTimersByTime(150);
    expect(posted.at(-1)).toEqual({ kind: "removed" });
  });

  test("stays on the child when its parent is renamed", () => {
    const { index, posted, model, node } = setup();
    model.select(node("P::a"), "tree");
    index.setDocument(U, "package Q { part a; part b; }");
    model.revisionChanged();
    vi.advanceTimersByTime(150);
    expect(posted.at(-1)).toMatchObject({ kind: "element", qualifiedName: "Q::a", fields: { name: { value: "a" } } });
    expect(model.selected?.id).toContain("Q");
  });

  test("shows removed when the element is deleted with its siblings kept", () => {
    const { index, posted, model, node } = setup();
    model.select(node("P::b"), "tree");
    index.setDocument(U, "package P { part a; }");
    model.revisionChanged();
    vi.advanceTimersByTime(150);
    expect(posted.at(-1)).toEqual({ kind: "removed" });
  });

  test("builds nothing while hidden and catches up when shown", () => {
    const { posted, model, node } = setup();
    model.setVisible(false);
    model.select(node("P::a"), "tree");
    model.revisionChanged();
    vi.advanceTimersByTime(500);
    expect(model.builds).toBe(0);
    model.setVisible(true);
    expect(posted).toHaveLength(1);
  });

  test("resend repeats the state for a webview that just loaded", () => {
    const { posted, model, node } = setup();
    model.select(node("P::a"), "tree");
    model.resend();
    expect(posted).toHaveLength(2);
  });
});
