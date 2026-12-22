/**
 * "SysML: Format Project" and "SysML: List Files to Format" (D238). Vscode-free: the caller passes the editor facts in.
 * The server request `sysml/format` returns the edits of every own file of a project, computed from the open buffers.
 */
export interface FormatTextEdit {
  range: { start: { line: number; character: number }; end: { line: number; character: number } };
  newText: string;
}

export interface FormatReply {
  /** The N of "M of N": every own file the server looked at. */
  checked: number;
  files: { uri: string; file: string; dirty: boolean; version: number | null; edits: FormatTextEdit[] }[];
  skipped: { uri: string; file: string; error: string }[];
}

export interface FormatHost {
  request(root: string): Promise<FormatReply>;
  /** The version of the open document of `uri`, undefined when it is closed. */
  versionOf(uri: string): number | undefined;
  isDirty(uri: string): boolean;
  /** Applies the edits to one file as one undo step; false when the editor refused them. */
  apply(uri: string, edits: FormatTextEdit[]): Promise<boolean>;
  save(uri: string): Promise<void>;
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

/** Formats every file of the project and saves the ones that were clean before. */
export async function formatProject(root: string, host: FormatHost): Promise<FormatSummary> {
  const reply = await host.request(root);
  const out: FormatSummary = { checked: reply.checked, changed: [], unchanged: 0, skipped: reply.skipped.map((s) => ({ file: s.file, reason: s.error })), unsaved: [] };
  for (const f of reply.files) {
    // The text moved on since the server made the edits (or a closed file was opened): they no longer fit.
    if ((host.versionOf(f.uri) ?? null) !== f.version) {
      out.skipped.push({ file: f.file, reason: "the file changed while formatting" });
      continue;
    }
    const wasDirty = f.dirty || host.isDirty(f.uri);
    if (!(await host.apply(f.uri, f.edits))) {
      out.skipped.push({ file: f.file, reason: "the editor did not accept the edits" });
      continue;
    }
    out.changed.push(f.file);
    if (wasDirty) out.unsaved.push(f.file);
    else await host.save(f.uri);
  }
  out.unchanged = Math.max(0, reply.checked - out.changed.length - out.skipped.length);
  return out;
}

/** The files that would change, and the skipped ones. Changes nothing. */
export async function listUnformatted(root: string, host: Pick<FormatHost, "request">): Promise<{ checked: number; files: { uri: string; file: string }[]; skipped: { uri: string; file: string; error: string }[] }> {
  const r = await host.request(root);
  return { checked: r.checked, files: r.files.map(({ uri, file }) => ({ uri, file })), skipped: r.skipped };
}

const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? "" : "s"}`;

/** The message after Format Project. */
export function summaryMessage(s: FormatSummary): string {
  const parts = [`Formatted ${s.changed.length} of ${plural(s.checked, "file")}`];
  if (s.unchanged) parts.push(`${s.unchanged} already formatted`);
  if (s.unsaved.length) parts.push(`${s.unsaved.length} left unsaved because of earlier unsaved edits`);
  if (s.skipped.length) parts.push(`${s.skipped.length} skipped (${s.skipped.map((k) => `${k.file}: ${k.reason}`).join("; ")})`);
  return `${parts.join(", ")}.`;
}
