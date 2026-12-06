import * as assert from "node:assert";
import { readFileSync } from "node:fs";
import * as vscode from "vscode";

/** What a settled text file must look like: every `present` entry in it, no `absent` entry, and, when `equals` is given, exactly that text. */
export interface SettledWant {
  present?: readonly (string | RegExp)[];
  absent?: readonly (string | RegExp)[];
  equals?: string;
  /** Any other condition on the text. */
  where?: (text: string) => boolean;
}

const has = (text: string, p: string | RegExp) => (typeof p === "string" ? text.includes(p) : new RegExp(p.source, p.flags.replace("g", "")).test(text));

/**
 * Wait until a text file is in settled state: the expected text is present, the unwanted text is absent, the open text document (if any) is not dirty,
 * and the file on disk equals the document's buffer. Waiting for a substring on disk alone races with a pending save (a late write overwrites the
 * state the next step reads), so every wait for disk text goes through here. Diagram custom editors have no text document: the disk text alone decides.
 */
export async function waitSettled(uri: vscode.Uri, want: SettledWant, ms: number, what: string, detail?: () => string): Promise<void> {
  const t0 = performance.now();
  let why = "";
  const check = (): boolean => {
    let disk: string;
    try { disk = readFileSync(uri.fsPath, "utf8"); } catch { why = "the file does not exist"; return false; }
    const doc = vscode.workspace.textDocuments.find((d) => d.uri.fsPath === uri.fsPath);
    if (doc) {
      if (doc.isDirty) { why = "the document is dirty"; return false; }
      if (doc.getText() !== disk) { why = "the disk text differs from the buffer"; return false; }
    }
    if (want.equals !== undefined && disk !== want.equals) { why = "the text is not the expected text"; return false; }
    const missing = (want.present ?? []).find((p) => !has(disk, p));
    if (missing !== undefined) { why = `missing ${String(missing)}`; return false; }
    const unwanted = (want.absent ?? []).find((p) => has(disk, p));
    if (unwanted !== undefined) { why = `still has ${String(unwanted)}`; return false; }
    if (want.where && !want.where(disk)) { why = "the text does not satisfy the condition"; return false; }
    return true;
  };
  // Settled means stable: the same state on two reads 100 ms apart, so a save that is still in flight is caught.
  const stable = async (): Promise<boolean> => {
    if (!check()) return false;
    const first = readFileSync(uri.fsPath, "utf8");
    await new Promise((r) => setTimeout(r, 100));
    if (!check()) return false;
    if (readFileSync(uri.fsPath, "utf8") !== first) { why = "the file changed again"; return false; }
    return true;
  };
  while (!(await stable())) {
    if (performance.now() - t0 > ms) assert.fail(`timed out waiting for: ${what} (settled state: ${why}; after ${Math.round(performance.now() - t0)} ms, limit ${ms} ms)${detail ? `\n${detail()}` : ""}`);
    await new Promise((r) => setTimeout(r, 25));
  }
}

/** The same wait with a predicate on the settled text. */
export const waitSettledText = (uri: vscode.Uri, where: (text: string) => boolean, ms: number, what: string, detail?: () => string): Promise<void> => waitSettled(uri, { where }, ms, what, detail);

/** Save a text document through its API. The `workbench.action.files.save` command saves whatever editor is active, which is not always the document. */
export async function saveDoc(doc: vscode.TextDocument): Promise<void> {
  assert.ok(await doc.save() || !doc.isDirty, `${doc.uri.fsPath} was saved`);
}

/**
 * The item a scripted picker answers with: the one whose detail (the qualified name) is `want`, else the one whose label is `want`.
 * A label that several items share is refused: picking the first match would choose by list order, which changes with the model.
 */
export function pickItem<T extends { label: string; detail?: string }>(items: readonly T[], want: string | undefined): T | undefined {
  if (want === undefined) return undefined;
  const byDetail = items.filter((i) => i.detail === want);
  if (byDetail.length > 0) return byDetail[0];
  const byLabel = items.filter((i) => i.label === want);
  assert.ok(byLabel.length <= 1, `the picker offers ${byLabel.length} items labelled "${want}": pick by qualified name (${byLabel.map((i) => i.detail ?? "?").join(", ")})`);
  return byLabel[0];
}

/**
 * Bound an await that has no limit of its own (a command that may wait on a prompt, a tool call that may wait in the model service queue).
 * On timeout the failure names what was awaited and whatever `pending` reports, instead of the test hanging until the whole run is killed.
 */
export async function bounded<T>(work: Promise<T>, ms: number, what: string, pending?: () => string): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const t0 = performance.now();
  const limit = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new assert.AssertionError({ message: `timed out waiting for: ${what} (still pending after ${Math.round(performance.now() - t0)} ms, limit ${ms} ms${pending ? `; ${pending()}` : ""})` })), ms);
  });
  try {
    return await Promise.race([work, limit]);
  } finally {
    clearTimeout(timer);
  }
}
