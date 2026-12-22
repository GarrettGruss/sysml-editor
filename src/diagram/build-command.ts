/**
 * The command "SysML: Build Diagrams" (add-layout-groups D218): the tool `sysml_build_diagrams` for the whole list, with progress, a summary,
 * the details in the output channel "SysML Build Diagrams", and a list of the diagrams that failed to open them from.
 */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { reportMessage, showInfo, showWarning } from "../ui-messages.js";
import type { AgentIntegration } from "../agent-integration.js";
import { failedDiagrams, NO_FURTHER_CHECK } from "./build-diagrams.js";
import { VIEW_TYPE } from "./diagram-editor.js";

const SHOW = "Show Failed", DETAILS = "Show Details", CREATE = "Create List";

export function registerBuildCommand(agent: AgentIntegration, diagramUri: (path: string) => Promise<string>, cli: (project?: string) => { command: string; folder: string } | undefined, choose: () => Promise<{ project: string | undefined } | undefined>): vscode.Disposable {
  let channel: vscode.OutputChannel | undefined;
  const command = registerCommand("sysml.diagrams.build", async () => {
    // With several projects: that of the editor in use, else the one the user picks.
    const at = await choose();
    if (!at) return { ok: false, text: "cancelled" };
    const r = await agent.call("sysml_build_diagrams", at.project === undefined ? {} : { project: at.project });
    if (r.isError) {
      const init = r.text.includes("diagrams.toml not found") ? cli(at.project) : undefined;
      if (init) void offerList(init);
      else void showWarning(r.text);
      return { ok: false, text: r.text };
    }
    const a = (r.structured ?? {}) as { ok?: boolean; summary?: string; lines?: string[] };
    const lines = a.lines ?? [];
    channel ??= vscode.window.createOutputChannel("SysML Build Diagrams");
    channel.clear();
    for (const l of lines) channel.appendLine(l);
    const text = a.summary ?? "The diagrams were built.";
    const failed = failedDiagrams(lines);
    if (failed.length) {
      reportMessage("warning", text);
      void vscode.window.showWarningMessage(text, SHOW, DETAILS).then((pick) => {
        if (pick === DETAILS) channel?.show(true);
        if (pick === SHOW) void openFailed(failed, diagramUri);
      });
    } else if (lines.some((l) => l !== text && l !== NO_FURTHER_CHECK)) {
      reportMessage("information", text);
      void vscode.window.showInformationMessage(text, DETAILS).then((pick) => {
        if (pick === DETAILS) channel?.show(true);
      });
    } else void showInfo(text);
    return a;
  });
  return vscode.Disposable.from(command, { dispose: () => channel?.dispose() });
}

async function openFailed(failed: { path: string; problem: string }[], diagramUri: (path: string) => Promise<string>): Promise<void> {
  const pick = await vscode.window.showQuickPick(failed.map((f) => ({ label: f.path, detail: f.problem })), { title: "Diagrams that need attention", placeHolder: "Choose one to open it", matchOnDetail: true });
  if (!pick) return;
  try {
    await vscode.commands.executeCommand("vscode.openWith", vscode.Uri.parse(await diagramUri(pick.label)), VIEW_TYPE);
  } catch (e) {
    void showWarning(e instanceof Error ? e.message : String(e));
  }
}

/** A project without a list: `sysml diagrams init` of the bundled binary writes it from the diagrams there are. */
async function offerList(at: { command: string; folder: string }): Promise<void> {
  const text = "This project has no diagrams.toml, the list of the diagrams to build. Create it from the existing diagrams?";
  reportMessage("information", text);
  if ((await vscode.window.showInformationMessage(text, CREATE)) !== CREATE) return;
  const err = await runInit(at);
  if (err) void showWarning(err);
  else await vscode.window.showTextDocument(vscode.Uri.joinPath(vscode.Uri.file(at.folder), "diagrams.toml"));
}

async function runInit(at: { command: string; folder: string }): Promise<string | undefined> {
  const { execFile } = await import("node:child_process");
  return new Promise((resolve) => {
    execFile(at.command, ["diagrams", "init", "--project", at.folder], (e, out, stderr) => resolve(e ? (stderr || out || e.message).trim() : undefined));
  });
}
