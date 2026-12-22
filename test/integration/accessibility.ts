import * as assert from "node:assert";
import { copyFileSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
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

/** Accessibility checks in the real webviews (D203, D204): axe-core in the diagram editor, the requirements editor and the Properties view, in each theme kind, and one scenario by keyboard alone. */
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
    ["accessibility (axe-core): the diagram editor, plain and with the shortcut list open, in the four theme kinds, has no finding that docs/accessibility.md does not accept", async () => {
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
          return [["plain", plain], ["shortcuts", dialog]];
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
        const bad = await inThemes("properties", page, async () => [["element", await page.axe(src, TAGS)]]);
        assert.deepStrictEqual(bad, [], `axe findings that are not accepted:\n${bad.join("\n")}`);
      } finally {
        page.close();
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
        await c.eventually(async () => assert.ok(await page.eval<boolean>("!!document.querySelector('[role=dialog]') && document.activeElement.className === 'shortcuts-close'")), "? showed the list with the focus inside");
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
  ]);
}
