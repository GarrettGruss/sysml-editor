import { describe, expect, it, test } from "vitest";
import { PendingFollow, type RevealBy, SelectionOrder, selectionForOpenDiagrams, shouldFollowInTree } from "./selection-follow.js";
import { HostTurns, PageTurns, type Turns } from "./selection-turns.js";

describe("PendingFollow", () => {
  it("ends after its window from the first miss; a later miss of the same node does not extend it", () => {
    let t = 0;
    const p = new PendingFollow(() => t, 2000, 5);
    p.missed("a");
    t = 1500;
    p.missed("a");
    expect(p.pending).toBe("a");
    t = 2000;
    expect(p.pending).toBeUndefined();
    expect(p.retry("a")).toBe(false);
  });
  it("allows a fixed number of retries, then ends", () => {
    const p = new PendingFollow(() => 0, 2000, 2);
    p.missed("a");
    expect(p.retry("a")).toBe(true);
    p.missed("a");
    expect(p.retry("a")).toBe(true);
    expect(p.retry("a")).toBe(false);
    expect(p.pending).toBeUndefined();
  });
  it("a different node or clear ends it", () => {
    const p = new PendingFollow(() => 0);
    p.missed("a");
    expect(p.retry("b")).toBe(false);
    p.clear();
    expect(p.pending).toBeUndefined();
  });
});

describe("shouldFollowInTree", () => {
  const base = { enabled: true, treeVisible: true, selectedNodeId: "a", nodeId: "b" };
  it("follows a selection into a visible tree", () => expect(shouldFollowInTree(base)).toBe(true));
  it("never reveals a hidden tree, which would open its view", () => expect(shouldFollowInTree({ ...base, treeVisible: false })).toBe(false));
  it("does nothing when the setting is off or the node is already selected", () => {
    expect(shouldFollowInTree({ ...base, enabled: false })).toBe(false);
    expect(shouldFollowInTree({ ...base, selectedNodeId: "b" })).toBe(false);
  });
});

describe("selectionForOpenDiagrams", () => {
  const hits = [
    { uri: "file:///a.sysmld", itemId: "n1" },
    { uri: "file:///b.sysmld", itemId: "n7" },
    { uri: "file:///a.sysmld", itemId: "n2" },
  ];

  test("selects the nodes in each open diagram that shows the elements", () => {
    const open = new Map<string, readonly string[]>([["file:///a.sysmld", []], ["file:///b.sysmld", ["n3"]]]);
    expect([...selectionForOpenDiagrams(hits, open)]).toEqual([["file:///a.sysmld", ["n1", "n2"]], ["file:///b.sysmld", ["n7"]]]);
  });

  test("never opens a diagram that is closed", () => {
    expect(selectionForOpenDiagrams(hits, new Map([["file:///b.sysmld", []]])).has("file:///a.sysmld")).toBe(false);
  });

  test("leaves a diagram whose selection already matches", () => {
    expect(selectionForOpenDiagrams(hits, new Map([["file:///b.sysmld", ["n7"]]])).size).toBe(0);
  });
});

/**
 * The tree, the extension and one page per diagram, joined as `extension.ts`, `diagram-editor.ts` and the page's `main.ts` join them. Nothing
 * arrives by itself: each test says in which order the messages and the answers of the tree come. Node "x" of the tree is item "x" of every diagram.
 */
class Bench {
  readonly order = new SelectionOrder<{ id: string }>();
  tree: string[] = [];
  readonly pages: { turns: PageTurns; host: HostTurns; shown: string[]; up: { ids: string[]; t: Turns }[]; down: { ids: string[]; t: Turns }[] }[];
  /** Reveals VS Code has not carried out yet, oldest first. */
  readonly reveals: (() => void)[] = [];

  constructor(n = 1) {
    this.pages = Array.from({ length: n }, () => ({ turns: new PageTurns(), host: new HostTurns(), shown: [], up: [], down: [] }));
  }
  /** The user selects in page `i`; the message waits. */
  click(ids: string[], i = 0): void {
    const p = this.pages[i]!;
    p.shown = ids;
    p.up.push({ ids, t: p.turns.report() });
  }
  shift(id: string, i = 0): void { this.click([...this.pages[i]!.shown, id], i); }
  /** The extension reads the oldest waiting message of page `i`. */
  read(i = 0): void {
    const p = this.pages[i]!, m = p.up.shift()!;
    if (p.host.receive(m.t) !== "user") return;
    this.order.diagramSelected();
    const id = m.ids.at(-1);
    if (id !== undefined && this.order.target(this.tree[0]) !== id) this.reveal(id, "diagram");
  }
  reveal(id: string, by: RevealBy): void {
    const r = this.order.reveal(id, by);
    this.reveals.push(() => {
      if (this.tree.length !== 1 || this.tree[0] !== id) this.event([id]);
      this.order.settled(r);
    });
  }
  /** The user selects in the tree. */
  choose(...ids: string[]): void { this.event(ids); }
  /** A refresh drops the tree's selection. */
  drop(): void { this.event([]); }
  private event(ids: string[]): void {
    this.tree = ids;
    const r = this.order.treeSelected(ids.map((id) => ({ id })));
    if (r.putBack) this.reveal(r.putBack.id, "diagram");
    if (!r.follow) return;
    this.order.followed();
    for (const p of this.pages) p.down.push({ ids, t: p.host.ask() });
  }
  /** Page `i` handles the oldest `select` sent to it. */
  obey(i = 0): void {
    const p = this.pages[i]!, m = p.down.shift()!;
    if (p.turns.accept(m.t)) p.shown = m.ids;
  }
  /** Everything still waiting arrives. */
  settle(): void {
    for (let n = 0; n < 100; n++) {
      this.reveals.shift()?.();
      this.pages.forEach((p, i) => { if (p.up.length) this.read(i); if (p.down.length) this.obey(i); });
    }
  }
}

describe("a selection is never replaced by an older one (#1075)", () => {
  it("click, Shift+click, Shift+click: all three stay, whenever the tree answers", () => {
    // `a` = the next click and its message, `t` = the tree carries out the next reveal: every order of the two.
    const orders = (a: number, t: number): string[] => (a === 0 && t === 0 ? [""] : [...(a ? orders(a - 1, t).map((o) => `a${o}`) : []), ...(t ? orders(a, t - 1).map((o) => `t${o}`) : [])]);
    for (const o of orders(3, 3)) {
      const b = new Bench(), clicks = ["n1", "n2", "n3"];
      for (const c of o) {
        if (c === "a") { b.shift(clicks.shift()!); b.read(); } else b.reveals.shift()?.();
        while (b.pages[0]!.down.length) b.obey();
      }
      b.settle();
      expect(b.pages[0]!.shown, o).toEqual(["n1", "n2", "n3"]);
      expect(b.tree, o).toEqual(["n3"]);
    }
  });

  it("the restore of an older tree selection after a refresh does not reach the diagram, at any moment between the clicks", () => {
    for (let at = 0; at <= 3; at++) for (const user of [true, false]) for (const early of [true, false]) {
      const b = new Bench();
      // Selected before, by the user in the tree or through a diagram; a refresh drops it.
      if (user) b.choose("n2"); else { b.click(["n2"]); b.read(); }
      b.settle();
      b.drop();
      b.pages[0]!.shown = [];
      ["n1", "n2", "n3"].forEach((id, i) => {
        if (i === at) { b.reveal("n2", "restore"); if (early) b.reveals.pop()!(); }
        b.shift(id);
        b.read();
      });
      if (at === 3) b.reveal("n2", "restore");
      b.settle();
      expect(b.pages[0]!.shown, `restore before click ${at + 1}, by ${user ? "user" : "diagram"}`).toEqual(["n1", "n2", "n3"]);
    }
  });

  it("a restored tree selection the diagrams never followed still reaches them", () => {
    const o = new SelectionOrder<{ id: string }>();
    expect(o.treeSelected([{ id: "vehicle" }]).follow).toBe(true); // found nothing: the model of the diagrams lags
    o.treeSelected([]);
    const r = o.reveal("vehicle", "restore");
    expect(o.treeSelected([{ id: "vehicle" }]).follow).toBe(true);
    o.settled(r);
    o.followed();
    o.treeSelected([]);
    o.reveal("vehicle", "restore");
    expect(o.treeSelected([{ id: "vehicle" }]).follow).toBe(false);
  });

  it("a slow reveal of the text cursor or a command does not replace what was selected in a diagram since; asked for after it, it does", () => {
    const b = new Bench();
    b.reveal("old", "other");
    b.click(["n1"]);
    b.read();
    b.settle();
    expect(b.pages[0]!.shown).toEqual(["n1"]);
    b.reveal("new", "other");
    b.settle();
    expect(b.pages[0]!.shown).toEqual(["new"]);
  });

  it("a click in the tree directly after a click in the diagram wins at once, there and in the tree", () => {
    const b = new Bench();
    b.click(["n1"]);
    b.read();
    b.choose("n2"); // the reveal of n1 is still running
    b.obey();
    expect(b.pages[0]!.shown).toEqual(["n2"]);
    b.settle(); // n1 is revealed now: the tree goes back to n2
    expect(b.tree).toEqual(["n2"]);
    expect(b.pages[0]!.shown).toEqual(["n2"]);
  });

  it("the same node again in the tree, after its reveal was answered, is the user's", () => {
    const b = new Bench();
    b.shift("n1");
    b.shift("n2");
    b.read();
    b.read();
    b.settle();
    b.choose("n1");
    b.choose("n2");
    b.settle();
    expect(b.pages[0]!.shown).toEqual(["n2"]);
  });

  it("going back to the node the tree still shows, while another is being revealed, leaves the tree at the newest", () => {
    const b = new Bench();
    for (const id of ["n1", "n2", "n1"]) { b.click([id]); b.read(); if (id === "n1" && b.reveals.length === 1) b.reveals.shift()!(); }
    b.settle();
    expect(b.tree).toEqual(["n1"]);
  });

  it("back to a node whose older reveal is still running, after a click in the tree: all views end at it", () => {
    const b = new Bench();
    b.click(["n1"]);
    b.read();
    b.choose("n2");
    b.obey();
    b.click(["n1"]);
    b.read();
    b.settle();
    expect(b.tree).toEqual(["n1"]);
    expect(b.pages[0]!.shown).toEqual(["n1"]);
  });

  it("reveals carried out in another order: the tree ends at the newest, and a late one does not reach the diagrams", () => {
    for (const by of ["diagram", "other"] as const) {
      const b = new Bench();
      b.click(["n1"]);
      b.read();
      if (by === "diagram") { b.click(["n2"]); b.read(); } else b.reveal("n2", by);
      b.reveals.reverse();
      b.settle();
      expect(b.tree, by).toEqual(["n2"]);
      expect(b.pages[0]!.shown, by).toEqual(["n2"]);
    }
  });

  it("a reveal that VS Code never answers blocks nothing once something else was selected", () => {
    const b = new Bench();
    b.click(["n1"]);
    b.read();
    b.reveals.length = 0;
    b.click(["n2"]);
    b.read();
    b.settle();
    expect(b.order.target(undefined)).toBeUndefined();
    b.click(["n1"]);
    b.read();
    b.settle();
    expect(b.tree).toEqual(["n1"]);
  });

  it("only what is no echo of a reveal is the user's, without a time window", () => {
    const o = new SelectionOrder<{ id: string }>();
    const r = o.reveal("a", "diagram");
    expect(o.treeSelected([{ id: "a" }]).user).toBe(false);
    o.settled(r);
    expect(o.treeSelected([{ id: "b" }]).user).toBe(true);
    o.settled(o.reveal("b", "other")); // shown already: no event
    expect(o.treeSelected([{ id: "a" }]).user).toBe(true);
    expect(o.treeSelected([{ id: "b" }]).user).toBe(true);
  });

  it("a click the extension has not read yet stays when a tree selection crosses it", () => {
    const b = new Bench();
    b.choose("n9");
    b.click(["n1"]);
    b.settle();
    expect(b.pages[0]!.shown).toEqual(["n1"]);
    expect(b.tree).toEqual(["n1"]);
  });

  it("two pages (two diagrams, or a split editor): the tree reaches both, except the one where the user selected since", () => {
    const b = new Bench(2);
    b.choose("n9");
    b.shift("n1", 1);
    b.obey(0);
    b.obey(1);
    expect(b.pages.map((p) => p.shown)).toEqual([["n9"], ["n1"]]);
    b.settle();
    b.choose("n2");
    b.settle();
    expect(b.pages.map((p) => p.shown)).toEqual([["n2"], ["n2"]]);
  });
});

describe("the numbers of a page and the extension", () => {
  it("what a redraw leaves is not the user's choice, and is stale when the page did not have the newest select", () => {
    const page = new PageTurns(), host = new HostTurns();
    expect(host.receive(page.report())).toBe("user");
    expect(host.receive(page.notByUser(() => page.report()))).toBe("page");
    const select = host.ask();
    const crossed = page.notByUser(() => page.report());
    expect(page.accept(select)).toBe(true);
    expect(host.receive(crossed)).toBe("stale");
    expect(host.receive(page.notByUser(() => page.report()))).toBe("page");
    expect(host.receive(page.report())).toBe("user");
  });
  it("a page loaded again counts from the start", () => {
    const host = new HostTurns();
    const old = new PageTurns();
    old.report();
    host.receive(old.report());
    host.reset();
    const page = new PageTurns();
    expect(page.accept(host.ask())).toBe(true);
    expect(host.receive(page.report())).toBe("user");
  });
});
