/**
 * Export a package to its own file (design D118, #65): move it (the declaration leaves its file) or copy it (it stays).
 * References that go through the old qualified name are rewritten and imports are added so every name still resolves,
 * or the plan is refused. Nothing here imports `vscode`.
 */
import { type LoadedDiagram } from "./rename.js";

export interface ExportPackageOptions {
  /** URI key of the new file; must end in `.sysml` and not exist yet. */
  targetUri: string;
  /** `move` removes the declaration from its file (default); `copy` leaves it. */
  mode?: "move" | "copy";
  /** Diagram files to keep in step: a moved nested package changes the qualified names they refer to (as a rename does). */
  diagrams?: readonly LoadedDiagram[];
}

