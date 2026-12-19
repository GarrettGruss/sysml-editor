/** Writes the DoDAF document from rendered sections (D80). Pure; no `vscode` import. */
import { escapeMd } from "./render.js";
import { VIEWS, VIEW_IDS, type ViewId } from "./mapping.js";

export interface DocumentSection {
  id: ViewId;
  /** Rendered table or tree Markdown, when the view has one. */
  markdown?: string;
  /** Path of the view's image relative to the document, e.g. `images/OV-1.svg`. */
  image?: string;
  /** Why the view was left out (e.g. diagram view unavailable). */
  skipped?: string;
  /** Why an empty view is empty (the required tags no element carries); shown instead of the generic empty text. */
  emptyReason?: string;
  /** Narrative text (e.g. package documentation). */
  narrative?: string;
}

/** A relative link target: each segment percent-encoded, so parentheses, spaces and quotes cannot end the link. */
export const encodeLink = (p: string): string => p.split("/").map((x) => encodeURIComponent(x).replace(/[()!'*]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)).join("/");

export const EMPTY_VIEW_TEXT = "_No model elements for this view._";

/** Markdown for `sections` in DoDAF order, titled `title`. Views without a section are omitted. */
export function writeDocument(title: string, sections: readonly DocumentSection[]): string {
  const parts = [`# ${escapeMd(title).replace(/^#/, "\\#")}`];
  for (const id of VIEW_IDS) {
    const s = sections.find((x) => x.id === id);
    if (!s) continue;
    const view = VIEWS.find((v) => v.id === id)!;
    parts.push(`## ${id} ${view.title}`);
    if (s.skipped) {
      parts.push(`_Skipped: ${escapeMd(s.skipped)}_`);
      continue;
    }
    const body: string[] = [];
    if (s.narrative?.trim()) body.push(s.narrative.trim());
    if (s.image) body.push(`![${id} ${view.title}](${encodeLink(s.image)})`);
    if (s.markdown?.trim()) body.push(s.markdown.trim());
    parts.push(body.length ? body.join("\n\n") : s.emptyReason ? `_${escapeMd(s.emptyReason)}_` : EMPTY_VIEW_TEXT);
  }
  return parts.join("\n\n") + "\n";
}

const SECTION_START = /^(?=## (?:[A-Za-z]+-\d+[a-z]?) )/m;

/** The `## ID Title` sections of a document written by `writeDocument`, by view id. */
function sectionsOf(md: string): Map<string, string> {
  const out = new Map<string, string>();
  for (const chunk of md.split(SECTION_START).slice(1)) {
    const id = /^## (\S+) /.exec(chunk)?.[1];
    if (id) out.set(id, chunk.trimEnd());
  }
  return out;
}

/** `writeDocument(title, sections)`, but views the new run did not produce keep their section from `previous` (a partial run). */
export function mergeDocument(previous: string, title: string, sections: readonly DocumentSection[]): string {
  const old = sectionsOf(previous);
  const fresh = sectionsOf(writeDocument(title, sections));
  const parts = [`# ${escapeMd(title).replace(/^#/, "\\#")}`];
  for (const id of VIEW_IDS) {
    const text = fresh.get(id) ?? old.get(id);
    if (text) parts.push(text);
  }
  return parts.join("\n\n") + "\n";
}

/** Replaces each image link whose file `exists` rejects by a note, so the document never links a missing image. Returns the new text and the missing targets (decoded). */
export async function dropDanglingImages(md: string, exists: (target: string) => Promise<boolean>): Promise<{ text: string; missing: string[] }> {
  const missing: string[] = [];
  const cache = new Map<string, boolean>();
  const links = [...md.matchAll(/(?:!\[[^\]]*\]|\[static image\])\(([^)\s]+)\)/g)];
  for (const m of links) {
    const raw = m[1]!;
    if (/^[a-z][a-z0-9+.-]*:/i.test(raw) || cache.has(raw)) continue;
    let target = raw;
    try { target = decodeURIComponent(raw); } catch { /* keep raw */ }
    cache.set(raw, await exists(target).catch(() => false));
    if (!cache.get(raw)) missing.push(target);
  }
  const text = md.replace(/(?:!\[[^\]]*\]|\[static image\])\(([^)\s]+)\)/g, (all, raw: string) => (cache.get(raw) === false ? `_Image not exported: ${escapeMd(decodeURIComponentSafe(raw))} was not written_` : all));
  return { text, missing };
}

function decodeURIComponentSafe(s: string): string {
  try { return decodeURIComponent(s); } catch { return s; }
}
