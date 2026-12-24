/** The model browser (design D109): a quick-pick tree over the model index. `vscode`-free; the quick pick itself is injected. */
import { readerFor, type ModelReader } from "../shared/model/reader.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { type Element } from "../shared/model/types.js";

export interface BrowserItem {
  label: string;
  description?: string;
  detail?: string;
  /** What choosing the row does. */
  action: "select" | "open" | "up";
  element?: Element;
}

export interface BrowseOptions {
  title: string;
  placeHolder?: string;
  /** Which elements can be chosen. Containers that hold a choosable element are shown for opening. */
  accept: (e: Element) => boolean;
  /** Include the standard library (default: the workspace only). */
  library?: boolean;
}

export type BrowsePick = (items: readonly BrowserItem[], o: { title: string; placeHolder?: string; matchOnDescription?: boolean; matchOnDetail?: boolean }) => Promise<BrowserItem | undefined>;

const named = (e: Element): boolean => e.name !== undefined && e.kind !== "import";

/** The elements shown at the top: roots of every non-library document (and library ones on request), packages of the same name merged. */
function rootsOf(index: ModelReader, library: boolean): Element[] {
  const out: Element[] = [];
  const seen = new Set<string>();
  for (const uri of index.uris()) {
    if (!library && isLibraryUri(uri)) continue;
    for (const r of index.getDocument(uri)?.model.roots ?? []) {
      if (!named(r) || (r.qualifiedName !== undefined && seen.has(r.qualifiedName))) continue;
      if (r.qualifiedName !== undefined) seen.add(r.qualifiedName);
      out.push(r);
    }
  }
  return out.sort((a, b) => a.name!.localeCompare(b.name!));
}

/** Members shown under `parent` (those of every declaration of a package split over files). */
function childrenOf(all: ModelReader, parent: Element): Element[] {
  const index = readerFor(all, parent); // the declarations of the parent's project only (D249)
  const same = parent.qualifiedName !== undefined ? index.findByQualifiedName(parent.qualifiedName).filter((e) => e.kind === parent.kind) : [parent];
  const list = same.length ? same : [parent];
  return list.flatMap((p) => p.members).filter(named).sort((a, b) => a.name!.localeCompare(b.name!));
}

/** Whether `e`, or something below it, can be chosen (bounded by the depth). */
function holds(index: ModelReader, e: Element, accept: (x: Element) => boolean, depth = 0): boolean {
  if (accept(e)) return true;
  if (depth > 6) return false;
  return childrenOf(index, e).some((c) => holds(index, c, accept, depth + 1));
}

/** The rows of one level: `parent` undefined is the top. A container offers `Select` for itself first when it can be chosen. */
export function browserLevel(index: ModelReader, parent: Element | undefined, o: Pick<BrowseOptions, "accept" | "library">): BrowserItem[] {
  const rows: BrowserItem[] = [];
  if (parent) {
    rows.push({ label: "$(arrow-up) Up", description: parent.owner ? (parent.owner.qualifiedName ?? parent.owner.name ?? "") : "top of the model", action: "up" });
    if (o.accept(parent)) rows.push({ label: `$(check) Select ${parent.name}`, description: parent.kind, detail: parent.qualifiedName ?? "", action: "select", element: parent });
  }
  const kids = parent ? childrenOf(index, parent) : rootsOf(index, o.library === true);
  for (const k of kids) {
    const inner = childrenOf(index, k).some((c) => holds(index, c, o.accept));
    if (inner) rows.push({ label: `$(chevron-right) ${k.name}`, description: k.kind, detail: k.qualifiedName ?? "", action: "open", element: k });
    else if (o.accept(k)) rows.push({ label: k.name!, description: k.kind, detail: k.qualifiedName ?? "", action: "select", element: k });
  }
  return rows;
}

/** Browse the model level by level until the user selects an element or cancels. */
export async function browseModel(index: ModelReader, pick: BrowsePick, o: BrowseOptions): Promise<Element | undefined> {
  let at: Element | undefined;
  for (let guard = 0; guard < 200; guard++) {
    const rows = browserLevel(index, at, o);
    if (!rows.some((r) => r.action !== "up")) return undefined;
    const chosen = await pick(rows, { title: at ? `${o.title}: ${at.qualifiedName ?? at.name}` : o.title, ...(o.placeHolder ? { placeHolder: o.placeHolder } : {}), matchOnDescription: true, matchOnDetail: true });
    if (!chosen) return undefined;
    if (chosen.action === "select") return chosen.element;
    if (chosen.action === "up") at = at?.owner;
    else at = chosen.element;
  }
  return undefined;
}
