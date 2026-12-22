import * as assert from "node:assert";
import { readFileSync, rmSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { waitSettled } from "./settled.js";
import type { Ctx } from "./diagram-interaction.js";

type Test = [name: string, fn: () => Promise<void>];

/** The Markdown preview (D120, #402): a linked diagram is drawn read-only, a bad link shows a message, and the drawing follows the model. */
export function markdownPreviewTests(c: Ctx): Test[] {
  const { api, folder } = c;
  const file = (n: string) => path.join(folder.fsPath, n);
  const model = (attr: string) => `package PrevPkg {\n  part def Engine { attribute ${attr}; }\n}\n`;
  return [
    ["the Markdown preview draws a linked diagram read-only, shows a message for a missing file, and follows the model", async () => {
      // Renders before this test (other Markdown files earlier in the session) are not compared.
      const ownFrom = api.markdownPreview.renderLog().length;
      const files = ["tmp-prev.sysml", "tmp-prev.sysmld", "tmp-prev.md"];
      writeFileSync(file(files[0]!), model("mass"));
      writeFileSync(file(files[1]!), JSON.stringify({ version: 1, kind: "general", root: "PrevPkg", sources: [files[0]], nodes: [{ id: "n0", ref: "PrevPkg::Engine" }], edges: [] }, null, 2));
      writeFileSync(file(files[2]!), "# Notes\n\n[Engine diagram](tmp-prev.sysmld)\n\n[Gone](tmp-missing.sysmld)\n\nStill rendered text.\n");
      // The preview opens beside the editor: a file the host opens for a report then opens in the other group and does not cover the preview.
      // The preview script reports by clicking a link to a scratch file next to the Markdown file; the host opens it.
      const scratch: string[] = ["tmp-prev-error.txt"];
      for (let l = 1; l <= 40; l++) scratch.push(`tmp-prev-drawn-n1-l${l}.txt`);
      for (const f of scratch) writeFileSync(file(f), "");
      const before = files.map((f) => readFileSync(file(f), "utf8"));
      const seen: string[] = [];
      const sub = vscode.workspace.onDidOpenTextDocument((d) => { const n = path.basename(d.uri.fsPath); if (n.startsWith("tmp-prev-")) seen.push(n); });
      // A document that stays loaded after its tab was closed does not fire onDidOpenTextDocument again when a restarted preview script
      // reports again (a refresh during the draw), so tab opens count as reports too.
      const tabSub = vscode.window.tabGroups.onDidChangeTabs((e) => { for (const t of e.opened) if (/^tmp-prev-.*\.txt$/.test(t.label) && !seen.includes(t.label)) seen.push(t.label); });
      // A reported file opens in the preview's group and hides the preview: close those tabs, which shows the preview again.
      const closer = setInterval(() => { const t = vscode.window.tabGroups.all.flatMap((g) => g.tabs).filter((x) => /^tmp-prev-.*\.txt$/.test(x.label)); if (t.length) void vscode.window.tabGroups.close(t); }, 50);
      const drawnLines = () => seen.filter((n) => /^tmp-prev-drawn-n1-l\d+\.txt$/.test(n)).map((n) => Number(/-l(\d+)\./.exec(n)![1]));
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName("PrevPkg::Engine").length > 0), "the model is indexed", 30_000);
        // The host half: the markdown-it plugin keeps both links and adds a placeholder with the resolved diagram, or the message.
        const html = String(await vscode.commands.executeCommand("markdown.api.render", await vscode.workspace.openTextDocument(file(files[2]!))));
        assert.ok(/<a [^>]*href="tmp-prev\.sysmld"/.test(html), `the link stays a link: ${html}`);
        assert.ok(html.includes('class="sysml-diagram"') && html.includes("data-sysml-vm="), `the diagram placeholder follows the link: ${html.slice(0, 600)}`);
        assert.ok(!/class="marker"|data-marker|drill-strip|drill-path/.test(html), "the preview has no marker, path or button of the drill-down");
        assert.ok(/Diagram not shown: tmp-missing\.sysmld was not found/.test(html), "the missing file shows a message under its link");
        assert.ok(html.includes("Still rendered text."), "the rest of the preview renders");
        api.markdownPreview.setReporting(true);
        await vscode.window.showTextDocument(vscode.Uri.file(file(files[2]!)), { viewColumn: vscode.ViewColumn.One });
        await vscode.commands.executeCommand("markdown.showPreviewToSide", vscode.Uri.file(file(files[2]!)));
        await c.eventually(async () => {
          // A preview that reloaded without drawing (the model settled late) is asked again while no report has come.
          if (drawnLines().length === 0 && !vscode.window.tabGroups.all.flatMap((g) => g.tabs).some((t) => /^tmp-prev-.*\.txt$/.test(t.label))) void vscode.commands.executeCommand("markdown.preview.refresh");
          assert.ok(drawnLines().length > 0, `the preview script drew the diagram (opened: ${seen.join(", ")})`);
          assert.ok(seen.includes("tmp-prev-error.txt"), `the preview script showed the message (opened: ${seen.join(", ")})`);
        }, "the preview draws the diagram and the message", 30_000);
        // Live update: the model changes while the preview is open, so the drawing gets another line.
        const rev0 = api.model.index.revision;
        const linesBefore = Math.max(...api.markdownPreview.renderLog().slice(ownFrom).map((r) => r.lines));
        writeFileSync(file(files[0]!), `package PrevPkg {\n  part def Engine { attribute mass; attribute torque; }\n}\n`);
        // A report opens a file in the preview's group, which hides the preview until the tab is closed, and a hidden preview drops
        // the update. So wait until the preview is showing, and ask for a refresh on every poll while it is not drawn yet.
        const showing = () => !vscode.window.tabGroups.all.flatMap((g) => g.tabs).some((t) => /^tmp-prev-.*\.txt$/.test(t.label));
        await c.eventually(async () => assert.ok(showing(), "the report tabs are closed"), "the preview is showing", 10_000);
        // The webview draws a changed model the same way as the first one, but it can only report by opening a file in the preview's group,
        // which hides the preview and stalls its script on CI (#441), so the follow is checked on the host: the render after the edit
        // embeds the new attribute, at a newer index revision.
        await c.eventually(async () => {
          if (showing()) void vscode.commands.executeCommand("markdown.preview.refresh");
          const last = api.markdownPreview.renderLog().at(-1)!;
          assert.ok(last.lines > linesBefore && last.revision > rev0, `the render follows the model (before: ${linesBefore} lines at revision ${rev0}; ${api.markdownPreview.stats()})`);
        }, "the preview renders the changed model", 30_000);
        // Read-only: neither the Markdown nor the diagram file changed.
        await waitSettled(vscode.Uri.file(file(files[1]!)), { equals: before[1]! }, 10_000, "the diagram file is unchanged");
        await waitSettled(vscode.Uri.file(file(files[2]!)), { equals: before[2]! }, 10_000, "the Markdown file is unchanged");
      } finally {
        sub.dispose();
        tabSub.dispose();
        clearInterval(closer);
        api.markdownPreview.setReporting(false);
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const f of [...files, ...scratch]) rmSync(file(f), { force: true });
      }
    }],
  ];
}
