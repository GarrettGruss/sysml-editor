/** The command "SysML: Build Diagrams" (add-layout-groups D218): the tool `sysml_build_diagrams` for the whole list, with progress and a summary. */
import * as vscode from "vscode";
import { registerCommand } from "../command-events.js";
import { showInfo, showWarning } from "../ui-messages.js";
import type { AgentIntegration } from "../agent-integration.js";

export function registerBuildCommand(agent: AgentIntegration): vscode.Disposable {
  let channel: vscode.OutputChannel | undefined;
  return registerCommand("sysml.diagrams.build", async () => {
    const r = await agent.call("sysml_build_diagrams", {});
    if (r.isError) {
      void showWarning(r.text);
      return { ok: false, text: r.text };
    }
    const a = (r.structured ?? {}) as { ok?: boolean; summary?: string; lines?: string[] };
    const lines = a.lines ?? [];
    if (a.ok) void showInfo(a.summary ?? "Diagrams built.");
    else {
      channel ??= vscode.window.createOutputChannel("SysML Build Diagrams");
      channel.clear();
      for (const l of lines) channel.appendLine(l);
      void vscode.window.showWarningMessage(a.summary ?? "Some diagrams need attention.", "Show Details").then((pick) => {
        if (pick === "Show Details") channel?.show(true);
      });
    }
    return a;
  });
}
