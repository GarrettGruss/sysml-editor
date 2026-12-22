import * as assert from "node:assert";
import { readFileSync, writeFileSync } from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
async function until(what: string, f: () => boolean | Promise<boolean>, ms = 20000): Promise<void> {
  const end = Date.now() + ms;
  while (Date.now() < end && !(await f())) await sleep(100);
  assert.ok(await f(), `timeout waiting for ${what}`);
}
/** The lines without their indent: the indent unit is the formatter's business, the spacing within a line is the test's. */
const lines = (text: string): string[] => text.split("\n").map((l) => l.trim());

const MESSY = "package F{\n/* c */\n  part def   A ;  // keep\n   part  b : A;\n   part  c : A;\n}\n";
const TIDY = ["package F {", "/* c */", "part def A; // keep", "part b : A;", "part c : A;", "}", ""];
const KERML = "package K{\n   class   S;   // k\n  class  T;\n}\n";
const KERML_TIDY = ["package K {", "class S; // k", "class T;", "}", ""];

async function open(file: string, text: string, folder: string): Promise<{ doc: vscode.TextDocument; editor: vscode.TextEditor; uri: vscode.Uri }> {
  const uri = vscode.Uri.file(path.join(folder, file));
  writeFileSync(uri.fsPath, text);
  const doc = await vscode.workspace.openTextDocument(uri);
  const editor = await vscode.window.showTextDocument(doc);
  return { doc, editor, uri };
}

async function replaceAll(doc: vscode.TextDocument, text: string): Promise<void> {
  const e = new vscode.WorkspaceEdit();
  e.replace(doc.uri, new vscode.Range(0, 0, doc.lineCount, 0), text);
  assert.ok(await vscode.workspace.applyEdit(e), "the edit applied");
}

/** Format Document, Format Selection, Format on Save and the two project commands, in a real window with the Rust server (D238, D240). */
export async function formatTests(folder: string): Promise<void> {
  // The server needs a moment to read the files the test creates.
  const flat = async (name: string, text: string) => {
    writeFileSync(path.join(folder, name), text);
  };

  // Format Document on an unsaved buffer: comments kept, the cursor stays on the same token.
  {
    const { doc, editor } = await open("fmt-doc.sysml", "package F {\n}\n", folder);
    await replaceAll(doc, MESSY);
    assert.ok(doc.isDirty, "the buffer is unsaved");
    const at = new vscode.Position(3, "   part  b".length - 1);
    editor.selection = new vscode.Selection(at, at);
    await until("Format Document", async () => {
      await vscode.commands.executeCommand("editor.action.formatDocument");
      return lines(doc.getText()).join("|") === TIDY.join("|");
    });
    assert.ok(doc.isDirty, "Format Document left the buffer unsaved");
    assert.strictEqual(readFileSync(doc.uri.fsPath, "utf8"), "package F {\n}\n", "the disk still has the saved text");
    const word = doc.getText(doc.getWordRangeAtPosition(editor.selection.active));
    assert.deepStrictEqual([editor.selection.active.line, word], [3, "b"], "the cursor stays on the same token");
    console.log("ok - format: Format Document on an unsaved buffer keeps the comments and the cursor");
  }

  // Format Selection: only the selected lines.
  {
    const { doc, editor } = await open("fmt-sel.sysml", "package S {\n   part  x : X;\n   part  y : Y;\n   part def X;\n   part def Y;\n}\n", folder);
    editor.selection = new vscode.Selection(1, 0, 1, "   part  x : X;".length);
    await until("Format Selection", async () => {
      await vscode.commands.executeCommand("editor.action.formatSelection");
      return doc.lineAt(1).text.trim() === "part x : X;";
    });
    assert.strictEqual(doc.lineAt(2).text, "   part  y : Y;", "the line outside the selection is untouched");
    console.log("ok - format: Format Selection changes only the selected lines");
  }

  // Format on Save, for .sysml and .kerml.
  {
    const cfg = vscode.workspace.getConfiguration("editor");
    await cfg.update("formatOnSave", true, vscode.ConfigurationTarget.Workspace);
    try {
      for (const [file, messy, tidy] of [["fmt-save.sysml", MESSY, TIDY], ["fmt-save.kerml", KERML, KERML_TIDY]] as const) {
        const { doc } = await open(file, "package P {\n}\n", folder);
        await replaceAll(doc, messy);
        await doc.save();
        await until(`${file} formatted on save`, () => lines(readFileSync(doc.uri.fsPath, "utf8")).join("|") === tidy.join("|"));
        assert.ok(!doc.isDirty, `${file} is saved`);
      }
    } finally {
      await cfg.update("formatOnSave", undefined, vscode.ConfigurationTarget.Workspace);
    }
    console.log("ok - format: Format on Save formats .sysml and .kerml");
  }

  // A file with a syntax error: a message, no edits.
  {
    const bad = "package B {\n  part def  A\n";
    const { doc } = await open("fmt-bad.sysml", bad, folder);
    const shown: string[] = [];
    const real = vscode.window.showWarningMessage;
    (vscode.window as { showWarningMessage: unknown }).showWarningMessage = (m: string) => (shown.push(m), Promise.resolve(undefined));
    try {
      await vscode.commands.executeCommand("editor.action.formatDocument");
      await until("the syntax error message", () => shown.some((m) => m.includes("fmt-bad.sysml was not formatted")));
    } finally {
      (vscode.window as { showWarningMessage: unknown }).showWarningMessage = real;
    }
    assert.strictEqual(doc.getText(), bad, "a file with a syntax error is not changed");
    assert.ok(!doc.isDirty, "and not dirty");
    console.log("ok - format: a syntax error gives a message and no edits");
  }

  // The two project commands. p1 is closed, p2 is open with unsaved edits, bad has a syntax error.
  {
    await flat("fmt-p1.sysml", MESSY);
    const { doc: p2 } = await open("fmt-p2.sysml", "package Q {\n}\n", folder);
    await replaceAll(p2, MESSY);
    const unsaved = p2.getText();
    const list = async () => (await vscode.commands.executeCommand("sysml.listUnformattedFiles", { pick: false })) as { checked: number; files: { file: string }[]; skipped: { file: string; error: string }[] } | undefined;
    await until("the project lists both files", async () => {
      const r = await list();
      return !!r && r.files.some((f) => f.file === "fmt-p1.sysml") && r.files.some((f) => f.file === "fmt-p2.sysml");
    });
    const listed = (await list())!;
    assert.ok(listed.skipped.some((s) => s.file === "fmt-bad.sysml"), "the file with a syntax error is listed as skipped");
    assert.ok(!listed.files.some((f) => f.file === "fmt-bad.sysml"), "and is not offered for formatting");
    assert.strictEqual(readFileSync(path.join(folder, "fmt-p1.sysml"), "utf8"), MESSY, "listing changed nothing");
    assert.strictEqual(p2.getText(), unsaved, "listing changed no buffer");
    console.log("ok - format: List Files to Format lists the files and the skipped ones and changes nothing");

    // A diagram of a formatted file is in front: the project is still found, and the diagram is not changed.
    const diagram = vscode.Uri.file(path.join(folder, "vehicle.sysmld"));
    const model = path.join(folder, "vehicle.sysml");
    await vscode.commands.executeCommand("vscode.openWith", diagram, "sysml.diagram");
    const tab = () => vscode.window.tabGroups.all.flatMap((g) => g.tabs).find((t) => t.input instanceof vscode.TabInputCustom && t.input.uri.toString() === diagram.toString());
    await until("the diagram tab", () => tab() !== undefined);
    const before = { dirty: tab()!.isDirty, diagram: readFileSync(diagram.fsPath, "utf8"), model: readFileSync(model, "utf8") };

    const s = (await vscode.commands.executeCommand("sysml.formatProject")) as { checked: number; changed: string[]; unsaved: string[]; skipped: { file: string }[] };
    assert.ok(s.changed.includes("fmt-p1.sysml") && s.changed.includes("fmt-p2.sysml"), `both files changed: ${JSON.stringify(s)}`);
    assert.ok(s.skipped.some((k) => k.file === "fmt-bad.sysml"), "the syntax error is reported as skipped");
    assert.ok(s.checked >= s.changed.length + s.skipped.length, "checked counts every file");
    assert.ok(s.unsaved.includes("fmt-p2.sysml") && !s.unsaved.includes("fmt-p1.sysml"), `only files with earlier unsaved edits stay unsaved: ${JSON.stringify(s.unsaved)}`);
    await until("p1 formatted on disk", () => lines(readFileSync(path.join(folder, "fmt-p1.sysml"), "utf8")).join("|") === TIDY.join("|"));
    assert.strictEqual(lines(p2.getText()).join("|"), TIDY.join("|"), "the open buffer is formatted");
    assert.ok(p2.isDirty, "and left unsaved");
    assert.ok(readFileSync(p2.uri.fsPath, "utf8").includes("package Q"), "its disk text is untouched");
    assert.strictEqual(readFileSync(path.join(folder, "fmt-bad.sysml"), "utf8"), "package B {\n  part def  A\n", "the syntax error file is untouched");

    const p1 = await vscode.workspace.openTextDocument(vscode.Uri.file(path.join(folder, "fmt-p1.sysml")));
    assert.ok(!p1.isDirty, "the closed file was saved");
    assert.notStrictEqual(readFileSync(model, "utf8"), before.model, "the diagram's model file was formatted");
    await sleep(1000); // the diagram follows the model
    assert.deepStrictEqual([tab()?.isDirty, readFileSync(diagram.fsPath, "utf8")], [before.dirty, before.diagram], "formatting does not change an open diagram");
    console.log("ok - format: Format Project formats the files, keeps unsaved files unsaved and skips the syntax error");
  }
}
