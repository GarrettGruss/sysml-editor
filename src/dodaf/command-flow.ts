/** The picker flow of `SysML: Generate DoDAF Document`, without `vscode`, so it runs under test. */
import { isLibraryUri } from "../shared/model/library-uri.js";
import { projectName, projectOf, type ModelReader } from "../shared/model/reader.js";
import type { ToolResult } from "../agent-tools/types.js";
import { DEFAULT_FOLDER, MISSING_LIBRARY_MESSAGE } from "./generate.js";

/** A package to describe; `project` (its root) is set with several projects, `description` then names it. */
export interface RootChoice {
  label: string;
  description?: string;
  project?: string;
}

/** What the flow needs from the editor. */
export interface GenerateUi {
  pickRoot(items: RootChoice[]): Promise<RootChoice | undefined>;
  /** With several projects the folder of the document is in the project of its root: `project` is that project's root. */
  folderIn?(project: string): string;
  inputFolder(initial: string): Promise<string | undefined>;
  /** Runs `sysml_dodaf_generate`. */
  run(input: Record<string, unknown>): Promise<ToolResult>;
  info(message: string): void;
  warn(message: string): void;
  /** Shows the missing-library error with an "Add DoDAF Library" button; true when the library was added and the user wants to generate again. */
  offerAddLibrary(message: string, project?: string): Promise<boolean>;
}

/** Non-library top-level packages, as qualified names. */
export function rootCandidates(index: ModelReader): string[] {
  return rootChoices(index).map((c) => c.label);
}

function rootChoices(index: ModelReader): RootChoice[] {
  const out: RootChoice[] = [];
  for (const uri of index.uris()) {
    if (isLibraryUri(uri) || index.isReadOnly(uri)) continue;
    for (const e of index.getDocument(uri)?.model.roots ?? []) if (e.kind === "package" && e.qualifiedName && e.qualifiedName !== "DoDAF") {
      const project = projectOf(index, uri);
      out.push({ label: e.qualifiedName, ...(project !== undefined ? { project, description: projectName(index, uri)! } : {}) });
    }
  }
  return out.sort((a, b) => (a.label < b.label ? -1 : a.label > b.label ? 1 : (a.description ?? "") < (b.description ?? "") ? -1 : 1));
}

export async function runGenerateCommand(index: ModelReader, ui: GenerateUi): Promise<void> {
  const roots = rootChoices(index);
  if (roots.length === 0) {
    ui.warn("No package found in the workspace to generate a DoDAF document from.");
    return;
  }
  const chosen = await ui.pickRoot(roots);
  if (chosen === undefined) return;
  const { label: root, project } = chosen;
  const initial = (project !== undefined ? ui.folderIn?.(project) : undefined) ?? DEFAULT_FOLDER;
  const folder = await ui.inputFolder(initial);
  if (folder === undefined) return;
  const input = { root, folder: folder.trim() || initial, ...(project !== undefined ? { project } : {}) };
  let r = await ui.run(input);
  if (r.isError && r.text.includes(MISSING_LIBRARY_MESSAGE)) {
    if (!(await ui.offerAddLibrary(r.text, project))) return;
    r = await ui.run(input);
  }
  if (r.isError) {
    ui.warn(r.text);
    return;
  }
  const rep = JSON.parse(r.text) as { document: string; gaps: unknown[]; views: { status: string }[] };
  const skipped = rep.views.filter((v) => v.status === "skipped").length;
  ui.info(`Wrote ${rep.document}. ${rep.gaps.length} gap(s)${skipped ? `, ${skipped} diagram view(s) skipped` : ""}.`);
}
