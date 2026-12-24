/** The document view as Markdown for agents: generated numbers, a table of contents, and qualified-name markers. No `vscode`. */
import { shownStatus } from "./planning.js";
import { sectionLabel, type DocumentModel, type RequirementItem, type Section, type SectionBlock } from "./document-model.js";

/** Characters kept in one result; the note says how to read the rest. */
export const DOCUMENT_CHAR_CAP = 60000;

/** Model text is untrusted: it must not be able to forge a marker. */
const safe = (s: string) => s.replace(/<!--/g, "&lt;!--").replace(/-->/g, "--&gt;");
const marker = (qn: string) => (qn === "" ? "" : `<!-- qn: ${safe(qn)} -->`);
const oneLine = (s: string) => safe(s.replace(/\s+/g, " ").trim());

/** A requirement, then the requirements it owns, depth first; the number carries the nesting (1, 1.1, 1.1.1). */
function itemLines(b: RequirementItem): string[] {
  const out = itemHead(b);
  for (const c of b.children) out.push(...itemLines(c));
  return out;
}

function blockLines(b: SectionBlock): string[] {
  if (b.kind === "paragraph") return [safe(b.text), ""];
  if (b.kind === "elements") return [`Model elements: ${b.items.map((i) => `${i.kind} ${oneLine(i.name)}`).join(", ")}`, ""];
  return itemLines(b);
}

function itemHead(b: RequirementItem): string[] {
  const i = b.info;
  const head = `${b.number ? b.number + " " : ""}**${oneLine([i.shortName, i.name].filter((x) => x !== undefined).join(" ") || "(unnamed requirement)")}** (${i.kind}${b.status !== undefined ? `, ${oneLine(b.status)}` : ""}) ${marker(i.qualifiedName)}`;
  const out = [head, ""];
  if (i.text) out.push(safe(i.text), "");
  const rel = [
    ["Satisfied by", b.summary.satisfiedBy],
    ["Verified by", b.summary.verifiedBy],
    ["Derived from", b.summary.derivedFrom],
    ["Derives", b.summary.derives],
  ] as const;
  const reasons = [...b.planned.rationale.map((t) => `- Rationale: ${oneLine(t)}`), ...b.planned.issue.map((t) => `- Issue: ${oneLine(t)}`), ...b.attributes.map(([k, v]) => `- ${oneLine(k)}: ${oneLine(v)}`)];
  out.push(...reasons);
  for (const [label, names] of rel) if (names.length) out.push(`- ${label}: ${names.map(oneLine).join(", ")}`);
  if (reasons.length || rel.some(([, n]) => n.length)) out.push("");
  if (b.artifacts.length) {
    out.push("Artifacts:", "");
    for (const a of b.artifacts) {
      const status = shownStatus(a.status, undefined, true);
      out.push(`- **${oneLine(a.name)}** (${oneLine(a.role)}${status !== undefined ? `, ${oneLine(status)}` : ""}) ${oneLine(a.path)} ${marker(a.qualifiedName)}`);
    }
    out.push("");
  }
  if (b.scenarios.length) {
    out.push("Scenarios:", "");
    for (const sc of b.scenarios) {
      out.push(`- **${oneLine([sc.shortName, sc.name].filter((x) => x !== undefined).join(" ") || "(unnamed scenario)")}**${sc.status !== undefined ? ` (${oneLine(sc.status)})` : ""} ${marker(sc.qualifiedName)}`);
      for (const l of safe(sc.text).split("\n").filter((x) => x.trim() !== "")) out.push(`  ${l.trim()}`);
      for (const t of sc.planned.rationale) out.push(`  Rationale: ${oneLine(t)}`);
      for (const t of sc.planned.issue) out.push(`  Issue: ${oneLine(t)}`);
      out.push(`  Method: ${sc.methods.length ? sc.methods.join(", ") : "none"}${sc.test ? `; test: ${oneLine(sc.test.path)}${sc.test.symbol !== undefined ? ` ${oneLine(sc.test.symbol)}` : ""}` : ""}`);
    }
    out.push("");
  }
  return out;
}

function sectionLines(s: Section, out: string[]): void {
  out.push(`${"#".repeat(Math.min(6, s.level + 1))} ${oneLine(sectionLabel(s))} ${marker(s.qualifiedName)}`, "");
  for (const b of s.blocks) out.push(...blockLines(b));
  for (const c of s.children) sectionLines(c, out);
}

export function documentToMarkdown(doc: DocumentModel, cap = DOCUMENT_CHAR_CAP): { text: string; truncated: boolean } {
  const out: string[] = [`# ${oneLine(doc.title)} ${marker(doc.qualifiedName)}`, ""];
  if (doc.version) out.push(`Version ${oneLine(doc.version)}`, "");
  const sections = doc.toc.filter((t) => t.kind === "section");
  if (sections.length) {
    out.push("## Table of contents", "");
    for (const t of sections) out.push(`${"  ".repeat(t.level - 1)}- ${oneLine(sectionLabel(t))}`);
    out.push("");
  }
  for (const b of doc.blocks) out.push(...blockLines(b));
  for (const s of [...doc.sections, ...doc.appendices]) sectionLines(s, out);
  let text = out.join("\n").replace(/\n{3,}/g, "\n\n").trimEnd() + "\n";
  if (text.length <= cap) return { text, truncated: false };
  text = text.slice(0, cap);
  text = text.slice(0, text.lastIndexOf("\n") + 1);
  return { text: text + `\n[Truncated at ${cap} characters. Request a nested package (its qualified name is in the <!-- qn: --> marker of its heading) to read the rest.]\n`, truncated: true };
}
