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
      const files = ["tmp-prev.sysml", "tmp-prev.sysmld", "tmp-prev.md"];
      writeFileSync(file(files[0]!), model("mass"));
      writeFileSync(file(files[1]!), JSON.stringify({ version: 1, kind: "general", root: "PrevPkg", sources: [files[0]], nodes: [{ id: "n0", ref: "PrevPkg::Engine" }], edges: [] }, null, 2));
      writeFileSync(file(files[2]!), "# Notes\n\n[Engine diagram](tmp-prev.sysmld)\n\n[Gone](tmp-missing.sysmld)\n\nStill rendered text.\n");
      // The preview opens beside the editor: a file the host opens for a report then opens in the other group and does not cover the preview.
      // The preview script reports by clicking a link to a scratch file next to the Markdown file; the host opens it.
      const scratch: string[] = ["tmp-prev-error.txt"];
      for (let l = 1; l <= 40; l++) scratch.push(`tmp-prev-drawn-n1-l${l}.txt`);
      for (let l = 1; l <= 15; l++) for (const k of ["one-same", "one-new", "catch"]) scratch.push(`tmp-prev-dbg-${k}-${l}.txt`);
      for (const f of scratch) writeFileSync(file(f), "");
      const before = files.map((f) => readFileSync(file(f), "utf8"));
      const seen: string[] = [];
      const sub = vscode.workspace.onDidOpenTextDocument((d) => { const n = path.basename(d.uri.fsPath); if (n.startsWith("tmp-prev-")) seen.push(n); });
      // A reported file opens in the preview's group and hides the preview: close those tabs, which shows the preview again.
      const closer = setInterval(() => { const t = vscode.window.tabGroups.all.flatMap((g) => g.tabs).filter((x) => /^tmp-prev-.*\.txt$/.test(x.label)); if (t.length) void vscode.window.tabGroups.close(t); }, 50);
      const drawnLines = () => seen.filter((n) => /^tmp-prev-drawn-n1-l\d+\.txt$/.test(n)).map((n) => Number(/-l(\d+)\./.exec(n)![1]));
      try {
        await c.eventually(async () => assert.ok(api.model.index.findByQualifiedName("PrevPkg::Engine").length > 0), "the model is indexed", 30_000);
        // The host half: the markdown-it plugin keeps both links and adds a placeholder with the resolved diagram, or the message.
        const html = String(await vscode.commands.executeCommand("markdown.api.render", await vscode.workspace.openTextDocument(file(files[2]!))));
        assert.ok(/<a [^>]*href="tmp-prev\.sysmld"/.test(html), `the link stays a link: ${html}`);
        assert.ok(html.includes('class="sysml-diagram"') && html.includes("data-sysml-vm="), `the diagram placeholder follows the link: ${html.slice(0, 600)}`);
        assert.ok(/Diagram not shown: tmp-missing\.sysmld was not found/.test(html), "the missing file shows a message under its link");
        assert.ok(html.includes("Still rendered text."), "the rest of the preview renders");
        api.markdownPreview.setReporting(true);
        await vscode.window.showTextDocument(vscode.Uri.file(file(files[2]!)), { viewColumn: vscode.ViewColumn.One });
        await vscode.commands.executeCommand("markdown.showPreviewToSide", vscode.Uri.file(file(files[2]!)));
        await c.eventually(async () => {
          assert.ok(drawnLines().length > 0, `the preview script drew the diagram (opened: ${seen.join(", ")})`);
          assert.ok(seen.includes("tmp-prev-error.txt"), `the preview script showed the message (opened: ${seen.join(", ")})`);
        }, "the preview draws the diagram and the message", 30_000);
        const first = Math.min(...drawnLines());
        // Live update: the model changes while the preview is open, so the drawing gets another line.
        const rev0 = api.model.index.revision;
        writeFileSync(file(files[0]!), `package PrevPkg {\n  part def Engine { attribute mass; attribute torque; }\n}\n`);
        { // DIAG #441
          const t0 = Date.now();
          while (api.model.index.revision === rev0 && Date.now() - t0 < 8000) await new Promise((r) => setTimeout(r, 100));
          const open = vscode.workspace.textDocuments.filter((d) => /tmp-prev/.test(d.uri.fsPath)).map((d) => `${path.basename(d.uri.fsPath)}:dirty=${d.isDirty}`);
          console.log(`[DIAG441] rev ${rev0} -> ${api.model.index.revision} after ${Date.now() - t0}ms; torque=${api.model.index.findByQualifiedName("PrevPkg::Engine::torque").length}; pendingDetails=${api.model.index.pendingDetails().length}; open=${open.join(",")}`);
        }
        // A report opens a file in the preview's group, which hides the preview until the tab is closed, and a hidden preview drops
        // the update. So wait until the preview is showing, and ask for a refresh on every poll while it is not drawn yet.
        const showing = () => !vscode.window.tabGroups.all.flatMap((g) => g.tabs).some((t) => /^tmp-prev-.*\.txt$/.test(t.label));
        await c.eventually(async () => assert.ok(showing(), "the report tabs are closed"), "the preview is showing", 10_000);
        await c.eventually(async () => {
          if (showing() && Math.max(...drawnLines()) <= first) void vscode.commands.executeCommand("markdown.preview.refresh");
          assert.ok(Math.max(...drawnLines()) > first, `the drawing follows the model (opened: ${seen.join(", ")}; ${api.markdownPreview.stats()}; tabs: ${vscode.window.tabGroups.all.map((g) => `${g.viewColumn}[${g.tabs.map((t) => `${t.label}${t.isActive ? "*" : ""}`).join("|")}]`).join(" ")})`);
        }, "the preview draws the changed model", 30_000);
        // Read-only: neither the Markdown nor the diagram file changed.
        await waitSettled(vscode.Uri.file(file(files[1]!)), { equals: before[1]! }, 10_000, "the diagram file is unchanged");
        await waitSettled(vscode.Uri.file(file(files[2]!)), { equals: before[2]! }, 10_000, "the Markdown file is unchanged");
      } finally {
        sub.dispose();
        clearInterval(closer);
        api.markdownPreview.setReporting(false);
        await vscode.commands.executeCommand("workbench.action.closeAllEditors");
        for (const f of [...files, ...scratch]) rmSync(file(f), { force: true });
      }
    }],
  ];
}
