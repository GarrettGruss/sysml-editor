import * as assert from "node:assert";
import { readFileSync } from "node:fs";
import type { Ctx } from "./diagram-interaction.js";
import { pointerRig } from "./pointer-smoke.js";

type Test = [name: string, fn: () => Promise<void>];

/** Real-pointer regressions of the v0.8.1 pointer fixes (#461, #463, #464, #466, #468, #469). */
export function pointerTests(c: Ctx): Test[] {
  const r = pointerRig(c);
  /** States without nested states, so a click at the centre hits the state itself. */
  const states = async (f: string) => { const m = await r.metrics(f); return m.nodes.filter((n) => n.shape === "state" && n.attachedTo === undefined && !m.nodes.some((x) => x.parent === n.id)); };
  return [
    ["#468 a real double-click on a node opens the rename editor, with Lasso mode off and on", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-dbl.sysmld", async (f, mouse) => {
      for (const lasso of [false, true]) {
        await r.gesture(f, { kind: "lassoMode", on: lasso });
        const n = (await states(f))[0]!;
        await mouse.doubleClick(await r.at(f, mouse, { x: n.x + n.w / 2, y: n.y + 14 }));
        await c.eventually(async () => assert.strictEqual((await r.metrics(f)).inline?.purpose, "rename"), `the rename editor opens (lasso ${lasso})`);
        await r.gesture(f, { kind: "inline", text: "", end: "escape" });
        await c.eventually(async () => assert.strictEqual((await r.metrics(f)).inlineEditor, false), "the editor closed");
      }
    })],

    ["#468 two quick right-clicks, or a right-click then a left-click, on a node are not a double-click", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-rbtn.sysmld", async (f, mouse) => {
      const n = (await states(f))[0]!;
      const p = await r.at(f, mouse, { x: n.x + n.w / 2, y: n.y + 14 });
      await mouse.click(p, { button: "right" });
      await mouse.click(p, { button: "right" });
      await r.sleep(300);
      assert.strictEqual((await r.metrics(f)).inline, undefined, "no rename editor over the context menu");
      await mouse.click(p, { button: "right" });
      await mouse.click(p);
      await r.sleep(300);
      assert.strictEqual((await r.metrics(f)).inline, undefined, "a right-click then a left-click is not a double-click");
    })],

    ["#466 Ctrl+click and Shift+click add to and remove from the selection on a freshly opened diagram, with Lasso mode off and on", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-multi.sysmld", async (f, mouse) => {
      const [a, b] = await states(f);
      for (const lasso of [false, true]) {
        await r.gesture(f, { kind: "lassoMode", on: lasso });
        for (const mod of ["ctrl", "shift"] as const) {
          if (lasso) await r.gesture(f, { kind: "select", id: a!.id }); else await mouse.click(await r.at(f, mouse, r.centre(a!)));
          await mouse.modClick(await r.at(f, mouse, r.centre(b!)), mod);
          await c.eventually(async () => assert.deepStrictEqual([...(await r.metrics(f)).selected].sort(), [a!.id, b!.id].sort(), `${mod}+click adds`), `${mod} adds (lasso ${lasso})`);
          await mouse.modClick(await r.at(f, mouse, r.centre(b!)), mod);
          await c.eventually(async () => assert.deepStrictEqual((await r.metrics(f)).selected, [a!.id], `${mod}+click removes`), `${mod} removes (lasso ${lasso})`);
        }
      }
    })],

    ["#466 Shift+click and Ctrl+click toggle a transition in a mixed selection", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-multi-line.sysmld", async (f, mouse) => {
      const m = await r.metrics(f);
      const e = m.edges.find((x) => x.points.length >= 2 && !x.label?.includes("Turn"))!;
      const mid = e.points[Math.floor(e.points.length / 2) - 1]!, nx = e.points[Math.floor(e.points.length / 2)]!;
      const p = await r.at(f, mouse, { x: (mid.x + nx.x) / 2, y: (mid.y + nx.y) / 2 });
      const [a] = (await states(f)).filter((n) => n.id !== e.source && n.id !== e.target);
      for (const mod of ["shift", "ctrl"] as const) {
        await mouse.click(await r.at(f, mouse, r.centre(a!)));
        await mouse.modClick(p, mod);
        await c.eventually(async () => assert.deepStrictEqual((await r.all(f)).sort(), [a!.id, e.id].sort(), `${mod}+click adds the line`), `${mod} adds the line`);
        await mouse.modClick(p, mod);
        await c.eventually(async () => assert.deepStrictEqual(await r.all(f), [a!.id], `${mod}+click removes the line`), `${mod} removes the line`);
      }
    })],

    ["#469 #1036 the quick-connect squares show on the selected node only, stay while the pointer is elsewhere, and a press on each starts a line", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-handles.sysmld", async (f, mouse) => {
      const n = (await states(f))[0]!;
      const sysmlBefore = readFileSync(r.uriOf("states.sysml").fsPath);
      const from = await r.at(f, mouse, r.centre(n));
      await mouse.move(from);
      const sq = async (side: string) => mouse.eval<{ x: number; y: number } | null>(`(() => { const e = document.querySelector('[data-connect-handle="${side}"]'); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + b.height / 2 }; })()`);
      assert.ok(!(await sq("R")), "hovering a node that is not selected shows no squares");
      await mouse.click(from);
      await c.eventually(async () => assert.ok(await sq("R"), "the squares show on the selected node"), "squares shown");
      await mouse.move({ x: 2, y: 2 });
      assert.ok(await sq("R"), "the squares stay while the pointer is elsewhere");
      for (const side of ["R", "L", "U", "D"]) {
        if (!(await sq(side))) await r.gesture(f, { kind: "select", id: n.id });
        await mouse.move(from);
        await c.eventually(async () => assert.ok(await sq(side), "the squares are shown"), "squares shown");
        const target = (await sq(side))!;
        await mouse.hoverThenMove(from, target, 2);
        const now = await sq(side);
        assert.ok(now, `the ${side} square is still there when the pointer reaches it`);
        await mouse.mouse("mousePressed", target, { buttons: 1, clicks: 1 });
        const away = { x: (await mouse.origin()).x + 4, y: (await mouse.origin()).y + 4 }; // empty canvas: releasing there writes nothing
        await mouse.mouse("mouseMoved", away, { buttons: 1 });
        assert.ok(await mouse.eval(`!!document.querySelector('[data-ghost]')`), `pressing the ${side} square starts a line`);
        await mouse.mouse("mouseReleased", away);
        await r.gesture(f, { kind: "key", key: "Escape" });
        await mouse.move({ x: 2, y: 2 });
      }
      assert.ok(readFileSync(r.uriOf("states.sysml").fsPath).equals(sysmlBefore), "the handle drags wrote nothing to the model");
    })],

    ["#461 a click on empty canvas outside the enclosing frame ends the selection of a transition", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-confirm.sysmld", async (f, mouse) => {
      const m = await r.metrics(f);
      const e = m.edges.find((x) => x.points.length >= 2)!;
      const i = Math.floor(e.points.length / 2) - 1;
      const p = await r.at(f, mouse, { x: (e.points[i]!.x + e.points[i + 1]!.x) / 2, y: (e.points[i]!.y + e.points[i + 1]!.y) / 2 });
      await mouse.click(p);
      await c.eventually(async () => assert.deepStrictEqual((await r.metrics(f)).selected, [e.id]), "the transition is selected");
      const o = await mouse.origin();
      await mouse.click({ x: o.x + 4, y: o.y + 4 });
      await c.eventually(async () => assert.deepStrictEqual((await r.metrics(f)).selected, []), "the outside click ends the selection");
    })],

    ["#464 a context menu opened near the bottom edge stays inside the window", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-menu.sysmld", async (f, mouse) => {
      const n = (await states(f))[0]!;
      const h = await mouse.eval<number>("window.innerHeight");
      const w = await mouse.eval<number>("window.innerWidth");
      const o = await mouse.origin();
      const now = await r.at(f, mouse, r.centre(n));
      await mouse.drag({ x: o.x + 4, y: o.y + 4 }, { x: o.x + 4, y: o.y + 4 + (h - 6 - now.y) });
      const at = await r.at(f, mouse, r.centre(n));
      assert.ok(at.y > h - 40, `the node is near the bottom (${at.y} of ${h})`);
      await mouse.click(at, { button: "right" });
      await c.eventually(async () => assert.ok((await r.metrics(f)).menu.length > 0), "the menu opened");
      const rect = await mouse.eval<{ top: number; bottom: number; left: number; right: number }>("(() => { const b = document.querySelector('.ctx-menu').getBoundingClientRect(); return { top: b.top, bottom: b.bottom, left: b.left, right: b.right }; })()");
      assert.ok(rect.bottom <= h + 0.5 && rect.top >= 0 && rect.right <= w + 0.5 && rect.left >= 0, `the menu is fully visible: ${JSON.stringify(rect)} in ${w}x${h}`);
    })],

    ["#463 a Ctrl drag moves a node and pins it; a plain drag moves it without pinning", r.withPointer("lamp-state-transition.sysmld", "tmp-ptr-pin.sysmld", async (f, mouse) => {
      const pinned = (id: string) => (r.doc(f).nodes.find((x) => x.id === id)?.style as { pinned?: boolean } | undefined)?.pinned === true;
      const [a, b] = await states(f);
      await mouse.drag(await r.at(f, mouse, r.centre(a!)), await r.at(f, mouse, { x: r.centre(a!).x + 40, y: r.centre(a!).y + 24 }));
      await c.eventually(async () => assert.ok((await r.metrics(f)).nodes.find((x) => x.id === a!.id)!.x !== a!.x, "the plain drag moved the node"), "moved");
      assert.strictEqual(pinned(a!.id), false, "a plain drag does not pin");
      await mouse.drag(await r.at(f, mouse, r.centre(b!)), await r.at(f, mouse, { x: r.centre(b!).x + 40, y: r.centre(b!).y + 24 }), { mods: ["ctrl"] });
      await c.eventually(async () => assert.ok(pinned(b!.id), "the Ctrl drag pinned the node"), "pinned");
      await c.eventually(async () => assert.ok((await r.metrics(f)).nodes.find((x) => x.id === b!.id)!.x !== b!.x, "the Ctrl drag moved it"), "moved");
    })],
  ];
}
