/**
 * What the user selected outside the diagram editor (design D122, #403): the Model tree, the requirements editor and a `.sysml`
 * text editor, and which of these four surfaces (with the diagram) they used last. Pure: the VS Code listeners feed the tracker.
 */
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";

export type Surface = "diagram" | "tree" | "requirements" | "text";

export interface TextSelectionState {
  uri: string;
  /** Qualified name of the element at the cursor (the nearest named one). */
  cursor?: string;
  /** Qualified names of the elements of the selected range; empty without a selection. */
  selection: string[];
}

export interface SurfaceSnapshot {
  tree: string[];
  requirements: string[];
  text?: TextSelectionState;
  lastSurface?: Surface;
}

export class SurfaceTracker {
  /** `exists` tells whether a qualified name still resolves; names that do not are left out of a snapshot. */
  constructor(private readonly exists: (qualifiedName: string) => boolean = () => true) {}

  private tree: string[] = [];
  private requirements: string[] = [];
  private text: TextSelectionState | undefined;
  private last: Surface | undefined;
  private outside = 0;
  /** Counts user selections outside the Model tree (diagram, requirements editor, text editor); a held tree reveal stops when it changes. */
  get outsideTreeSelections(): number {
    return this.outside;
  }

  /** `user` is false for a selection the extension made itself (cursor sync, selection following): it updates the state, not `lastSurface`. */
  setTree(qualifiedNames: readonly string[], user = true): void {
    this.tree = [...qualifiedNames];
    if (user && qualifiedNames.length > 0) this.last = "tree";
  }

  setRequirements(qualifiedName: string | undefined): void {
    this.requirements = qualifiedName === undefined ? [] : [qualifiedName];
    if (qualifiedName !== undefined) { this.last = "requirements"; this.outside++; }
  }

  setText(state: TextSelectionState | undefined): void {
    this.text = state;
    if (state) { this.last = "text"; this.outside++; }
  }

  /** The text editor of `uri` closed or the file was deleted. */
  clearText(uri: string): void {
    if (this.text?.uri === uri) this.text = undefined;
  }

  noteDiagram(): void {
    this.last = "diagram";
    this.outside++;
  }

  snapshot(): SurfaceSnapshot {
    const live = (qns: readonly string[]) => qns.filter((q) => this.exists(q));
    const t = this.text;
    const cursor = t?.cursor !== undefined && this.exists(t.cursor) ? t.cursor : undefined;
    return {
      tree: live(this.tree),
      requirements: live(this.requirements),
      ...(t ? { text: { uri: t.uri, ...(cursor !== undefined ? { cursor } : {}), selection: live(t.selection) } } : {}),
      ...(this.last ? { lastSurface: this.last } : {}),
    };
  }
}

const contains = (e: Element, off: number) => e.range.start.offset <= off && off <= e.range.end.offset;

/** The nearest element with a qualified name that contains `offset` (the deepest one, else its named owner). */
function namedAt(roots: readonly Element[], offset: number): Element | undefined {
  let best: Element | undefined;
  let siblings: readonly Element[] = roots;
  for (;;) {
    const hit = siblings.find((e) => contains(e, offset) && e.kind !== "import" && e.kind !== "comment" && e.kind !== "doc");
    if (!hit) return best;
    if (hit.qualifiedName !== undefined) best = hit;
    siblings = hit.members;
  }
}

/** The elements a text cursor (`active`) and a selected range (`start` to `end`, offsets) refer to. */
export function textSelectionOf(index: ModelReader, uri: string, active: number, start: number, end: number): TextSelectionState | undefined {
  const doc = index.getDocument(uri);
  if (!doc) return undefined;
  const roots = doc.model.roots;
  const cursor = namedAt(roots, active)?.qualifiedName;
  const selection: string[] = [];
  if (end > start) {
    const walk = (e: Element) => {
      if (e.range.end.offset <= start || e.range.start.offset >= end) return;
      if (e.range.start.offset >= start && e.range.end.offset <= end && e.qualifiedName !== undefined && e.kind !== "import") {
        selection.push(e.qualifiedName);
        return;
      }
      for (const m of e.members) walk(m);
    };
    for (const r of roots) walk(r);
    if (selection.length === 0) {
      const inner = namedAt(roots, start);
      if (inner?.qualifiedName !== undefined) selection.push(inner.qualifiedName);
    }
  }
  return { uri, ...(cursor !== undefined ? { cursor } : {}), selection };
}
