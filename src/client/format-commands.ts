/**
 * "SysML: Format Project" and "SysML: List Files to Format" (D238). Vscode-free: the caller passes the editor facts in.
 * The server request `sysml/format` returns the edits of every own file of a project, computed from the open buffers.
 */
import { hashText } from "../shared/edit/hash.js";

export interface FormatTextEdit {
  range: { start: { line: number; character: number }; end: { line: number; character: number } };
  newText: string;
}

export interface FormatReply {
  /** The N of "M of N": every own file the server looked at. */
  checked: number;
  /** `hash`: `hashText` of the text the edits belong to, with LF line endings. */
  files: { uri: string; file: string; hash: string; edits: FormatTextEdit[] }[];
  skipped: { uri: string; file: string; error: string }[];
}

export interface FormatHost {
  request(root: string): Promise<FormatReply>;
  /** Opens the document when it is closed and returns its text; undefined when it cannot be opened. */
  text(uri: string): Promise<string | undefined>;
  /** False for a file the user may not write. */
  writable(uri: string): Promise<boolean>;
  isDirty(uri: string): boolean;
  /** Applies the edits of all files as one undo step; false when the editor refused them (nothing is changed then). */
  apply(files: { uri: string; edits: FormatTextEdit[] }[]): Promise<boolean>;
  /** False when the file could not be saved. */
  save(uri: string): Promise<boolean>;
}

export interface FormatSummary {
  checked: number;
  /** Files rewritten. */
  changed: string[];
  /** Files that were already in the layout. */
  unchanged: number;
  skipped: { file: string; reason: string }[];
  /** Changed files left unsaved because they had unsaved edits before. */
  unsaved: string[];
  /** Changed files the editor could not save. */
  saveFailed: string[];
}

/** The project root for the command: the one of the active file (the deepest), else the only one, else undefined (the user picks). */
export function chooseRoot(roots: string[], activeFile: string | undefined): string | undefined {
  const norm = (p: string) => p.replace(/\\/g, "/").replace(/\/+$/, "");
  const all = [...new Set(roots.map(norm))];
  if (activeFile) {
    const f = norm(activeFile);
    const inside = all.filter((r) => f === r || f.startsWith(`${r}/`)).sort((a, b) => b.length - a.length);
    if (inside[0] !== undefined) return roots.find((r) => norm(r) === inside[0]);
  }
  return all.length === 1 ? roots.find((r) => norm(r) === all[0]) : undefined;
}

/** Formats every file of the project as one edit and saves the ones that were clean before. */
export async function formatProject(root: string, host: FormatHost): Promise<FormatSummary> {
  const reply = await host.request(root);
  const out: FormatSummary = { checked: reply.checked, changed: [], unchanged: 0, skipped: reply.skipped.map((s) => ({ file: s.file, reason: s.error })), unsaved: [], saveFailed: [] };
  out.unchanged = Math.max(0, reply.checked - reply.files.length - reply.skipped.length);
  const skip = (file: string, reason: string) => void out.skipped.push({ file, reason });
  const ready: FormatReply["files"] = [];
  for (const f of reply.files) {
    if (!(await host.writable(f.uri))) {
      skip(f.file, "the file is read-only");
      continue;
    }
    if ((await host.text(f.uri)) === undefined) skip(f.file, "the file could not be opened");
    else ready.push(f);
  }
  // Compared after every file is open: the edits fit only the text the server made them from.
  const fit: FormatReply["files"] = [];
  for (const f of ready) {
    const text = await host.text(f.uri);
    if (text !== undefined && hashText(text.replace(/\r\n/g, "\n")) === f.hash) fit.push(f);
    else skip(f.file, "the file changed while formatting");
  }
  if (fit.length === 0) return out;
  const dirty = new Set(fit.filter((f) => host.isDirty(f.uri)).map((f) => f.uri));
  if (!(await host.apply(fit.map(({ uri, edits }) => ({ uri, edits }))))) throw new Error("VS Code did not accept the edit, so no file was changed. Run the command again.");
  for (const f of fit) {
    out.changed.push(f.file);
    if (dirty.has(f.uri)) out.unsaved.push(f.file);
    else if (!(await host.save(f.uri))) out.saveFailed.push(f.file);
  }
  return out;
}

/** The files that would change, and the skipped ones. Changes nothing. */
export async function listUnformatted(root: string, host: Pick<FormatHost, "request">): Promise<{ checked: number; files: { uri: string; file: string }[]; skipped: { uri: string; file: string; error: string }[] }> {
  const r = await host.request(root);
  return { checked: r.checked, files: r.files.map(({ uri, file }) => ({ uri, file })), skipped: r.skipped };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** Files named in a message; the rest is counted. */
const NAMED = 3;
const some = (names: string[]): string => names.slice(0, NAMED).join("; ") + (names.length > NAMED ? `; and ${names.length - NAMED} more` : "");

/** What to say when the project has no file to format. */
export const NO_FILES = "This project has no .sysml or .kerml files to format.";

/** The message after Format Project. */
export function summaryMessage(s: FormatSummary): string {
  if (s.checked === 0) return NO_FILES;
  if (s.unchanged === s.checked) return s.checked === 1 ? "The one file of this project is already formatted." : `All ${s.checked} files are already formatted.`;
  const parts = [`Formatted ${s.changed.length} of ${plural(s.checked, "file")}${s.unchanged ? `; ${s.unchanged} already formatted` : ""}.`];
  if (s.unsaved.length) parts.push(`Not saved, because of earlier unsaved edits: ${some(s.unsaved)}.`);
  if (s.saveFailed.length) parts.push(`Could not be saved: ${some(s.saveFailed)}.`);
  if (s.skipped.length) parts.push(`Skipped ${plural(s.skipped.length, "file")}: ${some(s.skipped.map((k) => `${k.file} (${k.reason})`))}.`);
  return parts.join(" ");
}
