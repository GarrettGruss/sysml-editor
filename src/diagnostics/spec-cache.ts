/** The last specification-rule result of each file, valid only for the text and index revision it was computed for. `vscode`-free. */
import type { FileProblem } from "./problems.js";

interface Entry {
  text: string;
  revision: number;
  problems: FileProblem[];
}

export class SpecCache {
  private readonly entries = new Map<string, Entry>();

  /** The cached problems while the file's text is unchanged since they were computed; none otherwise. */
  current(uri: string, text: string): FileProblem[] {
    const e = this.entries.get(uri);
    return e && e.text === text ? e.problems : [];
  }

  /** Recompute only when the index revision or the text moved on since the last result. */
  refresh(uri: string, text: string, revision: number, compute: () => FileProblem[]): FileProblem[] {
    const e = this.entries.get(uri);
    if (e && e.text === text && e.revision === revision) return e.problems;
    const problems = compute();
    this.entries.set(uri, { text, revision, problems });
    return problems;
  }

  delete(uri: string): void {
    this.entries.delete(uri);
  }

  has(uri: string): boolean {
    return this.entries.has(uri);
  }
}
