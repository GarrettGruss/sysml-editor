/** Pure helpers for "Delete File": the references from other files that stop resolving, and the confirmation text. `vscode`-free. */

export interface FileReferences {
  /** References in other user files to elements declared in the file. */
  count: number;
  /** The files holding them (uri to count), in index order. */
  files: { uri: string; count: number }[];
}

const nameOf = (uri: string) => {
  const base = uri.split(/[?#]/, 1)[0]!.split("/").pop() ?? uri;
  try {
    return decodeURIComponent(base);
  } catch {
    return base;
  }
};

/** The references in other workspace files (not the file itself, not library files) to elements the file declares: the server's resolutions. */
export function referencesToFile(index: object, uri: string): FileReferences {
  const files = (index as { referencesInto?(uri: string): { uri: string; count: number }[] }).referencesInto?.(uri) ?? [];
  return { count: files.reduce((n, f) => n + f.count, 0), files };
}

export function deleteFileConfirmation(uri: string, refs: FileReferences, dirty: boolean): { message: string; detail: string } {
  const name = nameOf(uri);
  const bits: string[] = [];
  if (dirty) bits.push("It has unsaved changes, which will be lost.");
  if (refs.count) {
    const where = refs.files.map((f) => nameOf(f.uri)).join(", ");
    bits.push(`${refs.count} reference${refs.count === 1 ? "" : "s"} in ${where} will no longer resolve.`);
  }
  bits.push("The file is moved to the trash when possible.");
  return { message: `Delete ${name}?`, detail: bits.join(" ") };
}
