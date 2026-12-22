import * as assert from "node:assert";
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { viaLm } from "./diagram-agent.js";
import type { Ctx } from "./diagram-interaction.js";
import type { ReqScope } from "./index.js";
import { parseAccepted, unaccepted, type Surface } from "./axe-accepted.js";
import { type AxeViolation, Page } from "./pointer.js";
import { elementRoots } from "./tree-util.js";

type Test = [name: string, fn: () => Promise<void>];

/** The four theme kinds (D204): the built-in themes, and what the page's body class says once the webview follows. */
const THEMES: { kind: string; theme: string; is(c: DOMTokenList): boolean }[] = [
  { kind: "dark", theme: "Default Dark Modern", is: (c) => c.contains("vscode-dark") && !c.contains("vscode-high-contrast") },
  { kind: "light", theme: "Default Light Modern", is: (c) => c.contains("vscode-light") && !c.contains("vscode-high-contrast") },
  { kind: "hcDark", theme: "Default High Contrast", is: (c) => c.contains("vscode-high-contrast") && !c.contains("vscode-high-contrast-light") },
  { kind: "hcLight", theme: "Default High Contrast Light", is: (c) => c.contains("vscode-high-contrast-light") },
];
/** The rules that axe is asked for: WCAG 2.0 to 2.2 level A and AA, and its best practices. */
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

/** Accessibility checks in the real webviews (D203, D204): axe-core in the diagram editor, the requirements editor, the Properties view and the Markdown preview, in each theme kind, and scenarios by keyboard alone. */
export function accessibilityTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const root = path.resolve(__dirname, "../../..");
  const axeSource = () => readFileSync(path.join(root, "node_modules", "axe-core", "axe.min.js"), "utf8");
  const accepted = () => parseAccepted(readFileSync(path.join(root, "docs", "accessibility.md"), "utf8"));
  const uriOf = (name: string) => vscode.Uri.joinPath(folder, name);
  const label = (n: { id: string }) => String(api.provider.getTreeItem(n as never).label);

  /** Run `check` once in each theme kind with the page following the theme; the theme setting is reset afterwards. Returns the unaccepted findings. */
  const inThemes = async (surface: Surface, page: Page, check: (kind: string) => Promise<[state: string, found: AxeViolation[]][]>): Promise<string[]> => {
    const cfg = vscode.workspace.getConfiguration();
    const bad: string[] = [];
    const known = accepted();
    const t0 = Date.now();
    try {
      for (const t of THEMES) {
        await cfg.update("workbench.colorTheme", t.theme, vscode.ConfigurationTarget.Global);
        await c.eventually(async () => assert.ok(await page.eval<boolean>(`(${t.is.toString()})(document.body.classList)`), `${surface} follows ${t.theme}`), `${surface} follows ${t.theme}`, 30000);
        await sleep(200);
        for (const [state, found] of await check(t.kind)) {
          for (const v of found) console.log(`  axe ${surface}/${t.kind}/${state}: ${v.id} (${v.impact}) x${v.nodes} ${v.first}${unaccepted([v], surface, known).length ? "  NOT ACCEPTED" : ""}`);
          bad.push(...unaccepted(found, surface, known).map((v) => `${surface}/${t.kind}/${state}: ${v.id} (${v.impact}) x${v.nodes}: ${v.help}; ${v.first}`));
        }
      }
    } finally {
      await cfg.update("workbench.colorTheme", undefined, vscode.ConfigurationTarget.Global);
    }
    console.log(`  axe ${surface}: four themes in ${Date.now() - t0} ms`);
    return bad;
  };

  const withDiagram = async (tmp: string, fn: (page: Page) => Promise<void>) => {
    copyFileSync(uriOf("ports-general.sysmld").fsPath, uriOf(tmp).fsPath);
    let page: Page | undefined;
    try {
      await api.diagram.open(uriOf(tmp));
      await c.eventually(async () => assert.ok((await api.diagram.metrics(uriOf(tmp))).nodes.length > 0), `${tmp} rendered`);
      await vscode.commands.executeCommand("vscode.open", uriOf(tmp));
      page = await Page.connect("svg.diagram");
      await fn(page);
      assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
    } finally {
      page?.close();
      await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
      await vscode.commands.executeCommand("workbench.action.closeAllEditors");
      rmSync(uriOf(tmp).fsPath, { force: true });
    }
  };

  /** Each test prints how long it took: the cost of the checks in CI (group 12). */
  const timed = (tests: Test[]): Test[] => tests.map(([name, fn]): Test => [name, async () => {
    const t0 = Date.now();
    try { await fn(); } finally { console.log(`  accessibility test time: ${Date.now() - t0} ms`); }
  }]);

  return timed([
    ["accessibility (axe-core): the diagram editor, plain, with the shortcut list and with the menu of a selected node open, in the four theme kinds, has no finding that docs/accessibility.md does not accept", async () => {
      await withDiagram("tmp-axe-diagram.sysmld", async (page) => {
        const src = axeSource();
        const bad = await inThemes("diagram", page, async () => {
          const plain = await page.axe(src, TAGS);
          await page.eval("document.querySelector('svg.diagram').focus()");
          await page.key("?", ["shift"]);
          await c.eventually(async () => assert.ok(await page.eval<boolean>("!!document.querySelector('[role=dialog]')")), "the shortcut list opened");
          const dialog = await page.axe(src, TAGS);
          await page.key("Escape");
          await c.eventually(async () => assert.ok(await page.eval<boolean>("!document.querySelector('[role=dialog]')")), "the shortcut list closed");
          // A selected node (Properties filled) with its menu open.
          await page.key("Home");
          await page.key("F10", ["shift"]);
          await c.eventually(async () => assert.ok(await page.eval<boolean>("!!document.querySelector('.ctx-menu')")), "the menu opened");
          const menu = await page.axe(src, TAGS);
          await page.key("Escape");
          await page.key("Escape");
          return [["plain", plain], ["shortcuts", dialog], ["menu", menu]];
        });
        assert.deepStrictEqual(bad, [], `axe findings that are not accepted:\n${bad.join("\n")}`);
      });
    }],

    ["accessibility (axe-core): the requirements editor, Document and Matrix views, in the four theme kinds, has no finding that docs/accessibility.md does not accept", async () => {
      // A requirements package of its own, as the requirements tests make one: the fixture under another name.
      const pkg = "AxeReq", file = "tmp-axe-req.sysml";
      const text = readFileSync(path.join(root, "test", "fixtures", "requirements", "vehicle-spec.sysml"), "utf8").replace(/VehicleSpec/g, pkg);
      writeFileSync(uriOf(file).fsPath, text);
      const scope: ReqScope = { kind: "package", qualifiedName: pkg };
      await vscode.workspace.openTextDocument(uriOf(file));
      for (let attempt = 0; attempt < 4; attempt++) {
        try {
          await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`${pkg}::Safety`).length > 0), `${pkg} is in the model`, 40000);
          break;
        } catch (e) {
          if (attempt === 3) throw e;
          writeFileSync(uriOf(file).fsPath, text); // ask again, as the requirements tests do
        }
      }
      await c.eventually(async () => assert.ok(!api.model.index.getDocument(uriOf(file).toString())?.detailsPending), "details settled", 120000);
      await api.requirements.open(scope, "document");
      let page: Page | undefined;
      try {
        await c.eventually(async () => assert.ok((await api.requirements.metrics(scope)).document.outline.length > 0), "the document is drawn", 30000);
        page = await Page.connect("#app > *");
        const src = axeSource();
        const bad = await inThemes("requirements", page, async () => {
          const out: [string, AxeViolation[]][] = [];
          for (const view of ["document", "matrix"] as const) {
            await api.requirements.setView(scope, view);
            await c.eventually(async () => assert.strictEqual((await api.requirements.metrics(scope)).view, view), `${view} shown`, 30000);
            await sleep(200);
            out.push([view, await page!.axe(src, TAGS)]);
            // A requirement selected, with its menu open.
            await page!.eval(`(() => { const e = document.querySelector(${JSON.stringify(view === "document" ? ".item .drag-handle" : "tr[data-kind=requirement]")}); (e.closest(".item") ?? e).click(); (e.tabIndex >= 0 ? e : e.querySelector("button, a, input, [tabindex]")).focus(); })()`);
            await page!.key("F10", ["shift"]);
            await c.eventually(async () => assert.ok(await page!.eval<boolean>("!!document.querySelector('.item-menu')")), `the menu opened in the ${view}`);
            out.push([`${view} menu`, await page!.axe(src, TAGS)]);
            await page!.key("Escape");
          }
          return out;
        });
        assert.deepStrictEqual(bad, [], `axe findings that are not accepted:\n${bad.join("\n")}`);
        assert.deepStrictEqual(api.requirements.errors(), [], "no webview errors");
      } finally {
        page?.close();
        await api.requirements.close(scope).catch(() => undefined);
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        rmSync(uriOf(file).fsPath, { force: true });
      }
    }],

    ["accessibility (axe-core): the Properties view, in the four theme kinds, has no finding that docs/accessibility.md does not accept", async () => {
      await vscode.commands.executeCommand("sysmlProperties.focus");
      const roots = await elementRoots(api);
      assert.ok(roots.length > 0, "the tree has elements");
      api.properties.select(roots[0]!);
      await c.eventually(async () => assert.strictEqual((api.properties.state() as { kind?: string } | undefined)?.kind, "element"), `the view shows ${label(roots[0]!)}`, 15000);
      const page = await Page.connect("#root > *");
      try {
        const src = axeSource();
        // The view is transparent over the side bar, whose colour axe cannot see: it would judge against white.
        await page.eval("document.documentElement.style.background = 'var(--vscode-sideBar-background)'");
        const bad = await inThemes("properties", page, async () => [["element", await page.axe(src, TAGS)]]);
        assert.deepStrictEqual(bad, [], `axe findings that are not accepted:\n${bad.join("\n")}`);
      } finally {
        page.close();
      }
    }],

    ["accessibility (axe-core): the Markdown preview with a diagram and its text summary, in the four theme kinds, has no finding that docs/accessibility.md does not accept", async () => {
      const files = { "tmp-axe-prev.sysml": "package AxePrev {\n  part def Sys {\n    part a;\n    part b;\n    connection link connect a to b;\n  }\n}\n",
        "tmp-axe-prev.sysmld": JSON.stringify({ version: 1, kind: "interconnection", root: "AxePrev::Sys", sources: ["tmp-axe-prev.sysml"], nodes: [{ id: "n1", ref: "AxePrev::Sys::a" }, { id: "n2", ref: "AxePrev::Sys::b" }], edges: [{ id: "e1", ref: "AxePrev::Sys::link", source: "n1", target: "n2" }] }),
        "tmp-axe-prev.md": "# Notes\n\n[The system](tmp-axe-prev.sysmld)\n\nMore text.\n" };
      for (const [f, t] of Object.entries(files)) writeFileSync(uriOf(f).fsPath, t);
      let page: Page | undefined;
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName("AxePrev::Sys::link").length > 0), "AxePrev is in the model", 60000);
        await vscode.commands.executeCommand("markdown.showPreview", uriOf("tmp-axe-prev.md"));
        await c.eventually(async () => { 
          try { page ??= await Page.connect(".sysml-diagram-summary"); } catch (e) { void vscode.commands.executeCommand("markdown.preview.refresh"); throw e; } // the model may have settled after the first render
        }, "the preview draws the diagram", 30000);
        const src = axeSource();
        const bad = await inThemes("preview", page!, async () => {
          // The preview is drawn again with a theme: wait for the summary, and open it.
          await c.eventually(async () => assert.ok(await page!.eval<boolean>("!!document.querySelector('.sysml-diagram-summary')")), "the summary is there");
          await page!.eval("document.querySelector('.sysml-diagram-summary').open = true");
          return [["diagram", await page!.axe(src, TAGS, ".sysml-diagram")]]; // the page around it is VS Code's own
        });
        assert.deepStrictEqual(bad, [], `axe findings that are not accepted:\n${bad.join("\n")}`);
        const text = await page!.eval<string>("document.querySelector('.sysml-diagram-summary').textContent");
        assert.ok(["part a", "part b", "connection link to b"].every((t) => text.includes(t)), `the summary names the nodes and the connection: ${text}`);
      } finally {
        page?.close();
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const f of Object.keys(files)) rmSync(uriOf(f).fsPath, { force: true });
      }
    }],

    ["accessibility: keyboard alone in the diagram editor: Tab selects, Shift+F10 opens the menu, Escape closes it, ? shows the shortcuts and Escape returns to the canvas, F2 renames", async () => {
      const f = "tmp-axe-keys.sysmld";
      await withDiagram(f, async (page) => {
        const m = () => api.diagram.metrics(uriOf(f));
        // The one step that is not a key: the focus is put in the page, as Tab from the editor tab does for a person.
        await page.eval("document.querySelector('svg.diagram').focus()");
        // Tab moves the selection through the items; stop at the first node that can be renamed.
        let id: string | undefined;
        for (let i = 0; i < 8 && id === undefined; i++) {
          await page.key("Tab");
          await c.eventually(async () => assert.strictEqual((await m()).selected.length + ((await m()).selectedLines?.length ?? 0) > 0, true), "Tab selected an item");
          const x = await m();
          const n = x.nodes.find((q) => x.selected.length === 1 && q.id === x.selected[0]);
          if (n && !n.inherited && n.attachedTo === undefined) id = n.id;
        }
        assert.ok(id, "Tab reached a node that can be renamed");
        await page.key("F10", ["shift"]);
        await c.eventually(async () => assert.ok((await m()).menu.length > 0), "Shift+F10 opened the menu");
        await page.key("Escape");
        await c.eventually(async () => assert.strictEqual((await m()).menu.length, 0), "Escape closed the menu");
        assert.strictEqual(await page.eval<boolean>("document.activeElement === document.querySelector('svg.diagram')"), true, "the canvas has the focus again");
        await page.key("?", ["shift"]);
        await c.eventually(async () => assert.ok(await page.eval<boolean>("!!document.querySelector('[role=dialog]') && document.activeElement.className === 'shortcuts-scroll'")), "? showed the list with the focus inside");
        await page.key("Escape");
        await c.eventually(async () => assert.ok(await page.eval<boolean>("!document.querySelector('[role=dialog]') && document.activeElement === document.querySelector('svg.diagram')")), "Escape closed the list and the canvas has the focus");
        await page.key("F2");
        await c.eventually(async () => assert.ok(await page.eval<boolean>("!!document.querySelector('.inline-editor') && document.activeElement === document.querySelector('.inline-editor')")), "F2 opened the name field");
        await page.eval("document.activeElement.select()");
        await page.type("AxeKeys");
        await page.key("Enter");
        await c.eventually(async () => assert.ok((await m()).nodes.find((q) => q.id === id)?.text?.includes("AxeKeys"), "the node shows the new name"), "the rename was applied", 30000);
      });
    }],

    ["accessibility: a Satisfies row in Properties whose requirement is only on another diagram opens that diagram with the requirement selected", async () => {
      const one = uriOf("tmp-axe-sat-a.sysmld"), two = uriOf("tmp-axe-sat-b.sysmld"), model = "tmp-axe-sat.sysml";
      writeFileSync(uriOf(model).fsPath, "package AxeSat {\n  requirement range;\n  part engine;\n  satisfy range by engine;\n}\n");
      const diagram = (ref: string) => JSON.stringify({ version: 1, kind: "general", root: "AxeSat", sources: [model], nodes: [{ id: "n1", ref }], edges: [] });
      writeFileSync(one.fsPath, diagram("AxeSat::engine"));
      writeFileSync(two.fsPath, diagram("AxeSat::range"));
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName("AxeSat::range").length > 0), "AxeSat is in the model", 60000);
        await api.diagram.open(one);
        await c.eventually(async () => assert.strictEqual((await api.diagram.metrics(one)).nodes.length, 1), "the part is drawn");
        await api.diagram.gesture(one, { kind: "select", id: "n1" });
        // The rows come from the host after the selection.
        await c.eventually(async () => {
          if (api.diagram.activeUri() !== two.toString()) await api.diagram.gesture(one, { kind: "relationRow", text: "range (outside this diagram)" }).catch(() => undefined);
          assert.strictEqual(api.diagram.activeUri(), two.toString());
        }, "the diagram of the requirement is open", 30000);
        await c.eventually(async () => assert.deepStrictEqual((await api.diagram.metrics(two)).selected, ["n1"]), "with the requirement selected", 20000);
      } finally {
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const u of [one, two, uriOf(model)]) rmSync(u.fsPath, { force: true });
      }
    }],

    ["accessibility: keyboard alone, a diagram from start to end: a node and a line are selected, a part is placed, two parts are connected, the inside is opened and left", async () => {
      const pkg = "AxeKb", model = "tmp-axe-kb.sysml", file = uriOf("tmp-axe-kb.sysmld");
      const read = () => readFileSync(uriOf(model).fsPath, "utf8");
      writeFileSync(uriOf(model).fsPath, `package ${pkg} {\n  part def Handling {\n    part queue;\n  }\n  part def Centre {\n    part calls : Handling;\n    part map;\n    connection feed connect map to calls;\n  }\n}\n`);
      let page: Page | undefined;
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName(`${pkg}::Centre::feed`).length > 0), `${pkg} is in the model`, 60000);
        const made = await viaLm("sysml_create_diagram", { root: `${pkg}::Centre`, kind: "interconnection", path: "tmp-axe-kb.sysmld" });
        assert.ok(JSON.parse(made.text).created, made.text);
        await api.diagram.open(file);
        await c.eventually(async () => assert.ok((await api.diagram.metrics(file)).edges.length === 1), "the diagram is drawn");
        page = await Page.connect("svg.diagram");
        const p = page, m = () => api.diagram.metrics(file);
        const nodeId = async (name: string) => (await m()).nodes.find((n) => n.text?.includes(name))?.id;
        await p.eval("document.querySelector('svg.diagram').focus()"); // as Tab from the editor tab does for a person
        /** Tab to the node whose text has `name`, from the first item on. */
        const tabToNode = async (name: string) => {
          const id = await nodeId(name);
          assert.ok(id, `a node ${name}`);
          await p.key("Home");
          for (let i = 0; i < 12 && (await m()).selected.join() !== id; i++) await p.key("Tab");
          assert.deepStrictEqual((await m()).selected, [id], `Tab selects ${name}`);
        };
        /** Leave the canvas past its last item, Tab to a tool of the palette and choose it with Enter. */
        const tool = async (kind: string) => {
          await p.key("End");
          for (let i = 0; i < 25; i++) { await p.key("Tab"); if (await p.eval<boolean>(`document.activeElement.dataset.kind === ${JSON.stringify(kind)}`)) break; }
          assert.ok(await p.eval<boolean>(`document.activeElement.dataset.kind === ${JSON.stringify(kind)}`), `Tab reaches the tool ${kind}`);
          await p.key("Enter");
          await c.eventually(async () => assert.ok(await p.eval<boolean>("document.activeElement === document.querySelector('svg.diagram')")), "the canvas has the focus with the tool");
        };
        // A node, then a line.
        await tabToNode("map");
        await p.key("Tab");
        const agent = vscode.workspace.getConfiguration("sysml.agent");
        await agent.update("uiControl", true, vscode.ConfigurationTarget.Global); // else the tool says only that it is off
        await c.eventually(async () => {
          const said = (JSON.parse((await viaLm("sysml_ui_state", {})).text) as { announcements: { name: string; text: string }[] }).announcements.find((x) => x.name.endsWith("tmp-axe-kb.sysmld"))?.text;
          assert.match(said ?? "", /^connection feed from map to calls/);
        }, "the line of map is next, and sysml_ui_state reports what was said");
        // Place a part.
        await tool("part");
        await p.key("Home");
        await p.key("Enter");
        await c.eventually(async () => assert.ok(await p.eval<boolean>("document.activeElement.matches('input, textarea')")), "the name field has the focus");
        await p.eval("document.activeElement.select()");
        await p.type("logger");
        await p.key("Enter");
        await c.eventually(async () => assert.match(read(), /part logger;/), "the part is written", 30000);
        await c.eventually(async () => assert.ok(await nodeId("logger")), "and drawn", 30000);
        // Connect map to it.
        await tool("connection");
        await tabToNode("map");
        await p.key("Enter");
        await tabToNode("logger");
        await p.key("Enter");
        await c.eventually(async () => assert.match(read(), /connect map to logger/), "the connection is written", 30000);
        await p.key("Escape"); // the tool, when it is still active
        // Open the inside, and go up from there.
        await tabToNode("calls");
        await p.key("Enter");
        await c.eventually(async () => assert.notStrictEqual(api.diagram.activeUri(), file.toString()), "the inside is open", 30000);
        const inside = vscode.Uri.parse(api.diagram.activeUri()!);
        await c.eventually(async () => assert.ok((await api.diagram.metrics(inside)).nodes.length > 0), "the inside is drawn", 30000);
        let q: Page | undefined;
        await c.eventually(async () => { q ??= await Page.connect("svg.diagram g[data-node]", "document.hasFocus()"); }, "the inside has the focus", 20000);
        await q!.key("Enter", ["shift"]);
        await c.eventually(async () => assert.strictEqual(api.diagram.activeUri(), file.toString()), "Shift+Enter goes up", 30000);
        q!.close();
        assert.deepStrictEqual(api.diagram.errors(), [], "no webview errors");
      } finally {
        await vscode.workspace.getConfiguration("sysml.agent").update("uiControl", undefined, vscode.ConfigurationTarget.Global);
        page?.close();
        for (let i = 0; i < 10 && vscode.window.tabGroups.all.some((g) => g.tabs.length); i++) await vscode.commands.executeCommand("workbench.action.revertAndCloseActiveEditor");
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        rmSync(file.fsPath, { force: true });
        rmSync(uriOf(model).fsPath, { force: true });
      }
    }],
  ]);
}
