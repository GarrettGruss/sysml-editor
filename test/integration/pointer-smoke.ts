import * as assert from "node:assert";
import { copyFileSync, rmSync } from "node:fs";
import * as vscode from "vscode";
import type { Ctx } from "./diagram-interaction.js";
import type { DiagramDoc, Gesture, Metrics, MNode } from "./index.js";
import { Pointer, type Pt } from "./pointer.js";

type Test = [name: string, fn: () => Promise<void>];

/** Real-pointer scaffolding shared by the pointer tests: a scratch copy of a fixture diagram and a CDP mouse on its webview. */
export function pointerRig(c: Ctx) {
  const { api, folder } = c;
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const metrics = (name: string) => api.diagram.metrics(uriOf(name));
  const doc = (name: string) => api.diagram.state(uriOf(name)).doc as DiagramDoc;
  const gesture = (name: string, g: Gesture) => api.diagram.gesture(uriOf(name), g);
  const close = async () => {
    await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
    await vscode.commands.executeCommand("workbench.action.closeAllEditors");
  };
  /** Open a scratch copy of a fixture, hand over a real mouse, and clean up. */
  const withPointer = (fixture: string, tmp: string, fn: (f: string, mouse: Pointer) => Promise<void>) => async () => {
    copyFileSync(uriOf(fixture).fsPath, uriOf(tmp).fsPath);
    let mouse: Pointer | undefined;
    try {
      await api.diagram.open(uriOf(tmp));
      await c.eventually(async () => assert.ok((await metrics(tmp)).nodes.length > 0), `${tmp} rendered`);
      await vscode.commands.executeCommand("vscode.open", uriOf(tmp));
      mouse = await Pointer.connect();
      await fn(tmp, mouse);
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
    } finally {
      mouse?.close();
      await close();
      rmSync(uriOf(tmp).fsPath, { force: true });
    }
  };
  /** Viewport point of a canvas point. */
  const at = async (f: string, mouse: Pointer, p: Pt): Promise<Pt> => mouse.at((await metrics(f)).view, p);
  const centre = (n: MNode): Pt => ({ x: n.x + n.w / 2, y: n.y + n.h / 2 });
  const top = (m: Metrics) => m.nodes.filter((n) => n.parent === undefined && n.attachedTo === undefined);
  /** Selected nodes and lines, however the lines were selected. */
  const all = async (f: string) => { const m = await metrics(f); return [...new Set([...m.selected, ...(m.selectedLines ?? [])])]; };
  return { uriOf, doc, all, metrics, gesture, withPointer, at, centre, top, sleep: (ms: number) => new Promise((r) => setTimeout(r, ms)) };
}

export function pointerSmokeTests(c: Ctx): Test[] {
  const r = pointerRig(c);
  return [
    ["real pointer: a click through the DevTools protocol selects the node under it", r.withPointer("ports-general.sysmld", "tmp-ptr-smoke.sysmld", async (f, mouse) => {
      const n = r.top(await r.metrics(f))[0]!;
      await mouse.click(await r.at(f, mouse, r.centre(n)));
      await c.eventually(async () => assert.deepStrictEqual((await r.metrics(f)).selected, [n.id]), "the clicked node is selected");
    })],
  ];
}
