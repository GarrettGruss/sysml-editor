import { existsSync } from "node:fs";
import { cp, mkdir, readdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, sep } from "node:path";

/** Shared by gallery-add.ts and gallery-build.ts. No vscode, Node built-ins only. */

export const GALLERY_ROOT = "docs/gallery";

export async function walk(dir: string): Promise<string[]> {
  const out: string[] = [];
  if (!existsSync(dir)) return out;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) {
      if (e.name === ".vscode" || e.name === "node_modules" || e.name === ".git") continue;
      out.push(...(await walk(p)));
    } else out.push(p);
  }
  return out;
}

const IMAGE_LINK = /!\[[^\]]*\]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;

export function imageLinks(markdown: string): string[] {
  return [...markdown.matchAll(IMAGE_LINK)].map((m) => m[1]!).filter((l) => !/^[a-z]+:/i.test(l));
}

/** Every local link target of the document, image or plain (decoded, without anchors). */
export function linkTargets(markdown: string): string[] {
  return [...markdown.matchAll(/!?\[[^\]]*\]\(([^)\s]+)\)/g)]
    .map((m) => { try { return decodeURIComponent(m[1]!.split("#")[0]!); } catch { return m[1]!; } })
    .filter((l) => l && !/^[a-z]+:/i.test(l));
}

async function copyTo(from: string, to: string): Promise<void> {
  await mkdir(dirname(to), { recursive: true });
  await cp(from, to);
}

/** Copies a curated run into docs/gallery/<version>/<case>/. Throws when the run is not publishable. */
export async function galleryAdd(version: string, caseName: string, runDir: string, reportPath: string, root = GALLERY_ROOT): Promise<string> {
  if (!/^v?\d+\.\d+\.\d+$/.test(version)) throw new Error(`version must look like 0.9.0 or v0.9.0, got ${version}`);
  if (!/^[A-Za-z0-9][A-Za-z0-9._-]*$/.test(caseName)) throw new Error(`invalid case name ${caseName}`);
  if (caseName === "viewer") throw new Error("a case cannot be called viewer: <version>/viewer/ holds the diagram viewer");
  if (!existsSync(reportPath)) throw new Error(`report not found: ${reportPath}`);
  const docDir = join(runDir, "docs", "dodaf");
  const docName = existsSync(docDir) ? (await readdir(docDir)).filter((n) => n.endsWith(".md")).sort()[0] : undefined;
  if (!docName) throw new Error(`no generated document (*.md) in ${docDir}`);
  const docText = await readFile(join(docDir, docName), "utf8");
  const svgs = (await walk(join(docDir, "images"))).filter((f) => f.endsWith(".svg"));
  if (svgs.length === 0) throw new Error(`the document has no SVG images in ${join(docDir, "images")}; run it in VS Code (the headless CLI cannot draw images)`);
  const missing = imageLinks(docText).filter((l) => !existsSync(join(docDir, l.split("#")[0]!)));
  if (missing.length > 0) throw new Error(`the document links images that are missing: ${missing.join(", ")}`);

  const out = join(root, version.replace(/^v/, ""), caseName);
  await copyTo(reportPath, join(out, "report.md"));
  const docPrefix = join("docs", "dodaf") + sep;
  for (const f of await walk(runDir)) {
    const rel = relative(runDir, f);
    if (rel.startsWith(docPrefix)) continue;
    if (f.endsWith(".sysml") || f.endsWith(".sysmld")) await copyTo(f, join(out, "model", rel));
  }
  // The document is written with its diagram links pointing at the copies beside it.
  let published = docText;
  for (const l of linkTargets(docText).filter((x) => x.endsWith(".sysmld"))) {
    const name = l.split("/").pop()!;
    published = published.split(l).join(`diagrams/${name}`).split(encodeURI(l)).join(`diagrams/${name}`);
  }
  await mkdir(join(out, "document"), { recursive: true });
  await writeFile(join(out, "document", docName), published);
  // The live diagrams the document links (#686) go beside it, so a viewer can draw them; links stay valid relative to the document.
  for (const l of linkTargets(docText).filter((x) => x.endsWith(".sysmld"))) {
    const from = join(docDir, l);
    if (existsSync(from)) await copyTo(from, join(out, "document", "diagrams", l.split("/").pop()!));
  }
  for (const s of svgs) await copyTo(s, join(out, "document", "images", relative(join(docDir, "images"), s)));
  return out;
}

export interface Scores {
  [metric: string]: number;
}

/**
 * Parses the scores table of report.md: the first Markdown table whose header's first cell is `Metric`.
 * Each following row is `| name | ... | median |`; the value is the column headed `Median` when present,
 * else the last numeric cell. Rows without a number are skipped.
 */
export function parseScores(report: string): Scores {
  const lines = report.split(/\r?\n/);
  const cells = (l: string) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
  const scores: Scores = {};
  for (let i = 0; i < lines.length; i++) {
    if (!lines[i]!.trim().startsWith("|")) continue;
    const head = cells(lines[i]!);
    if (head[0]!.toLowerCase() !== "metric") continue;
    const med = head.findIndex((h) => h.toLowerCase() === "median");
    for (let j = i + 1; j < lines.length && lines[j]!.trim().startsWith("|"); j++) {
      const row = cells(lines[j]!);
      if (/^:?-+:?$/.test(row[0]!)) continue;
      const pick = med > 0 ? row[med] : [...row.slice(1)].reverse().find((c) => /^-?\d+(\.\d+)?$/.test(c));
      const n = Number(pick);
      if (pick !== undefined && pick !== "" && Number.isFinite(n)) scores[row[0]!] = n;
    }
    break;
  }
  return scores;
}

export function esc(s: string): string {
  return s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function inline(s: string): string {
  const codes: string[] = [];
  let t = s.replace(/`([^`]+)`/g, (_, c: string) => `\u0000${codes.push(`<code>${esc(c)}</code>`) - 1}\u0000`);
  t = esc(t);
  t = t.replace(/!\[([^\]]*)\]\(([^)\s]+)\)/g, (_, a: string, u: string) => (/^\s*(javascript|data|vbscript):/i.test(u) ? "" : `<img alt="${a}" src="${u}">`));
  t = t.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, a: string, u: string) => (/^\s*(javascript|data|vbscript):/i.test(u) ? a : `<a href="${u}">${a}</a>`));
  t = t.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>").replace(/(^|[^*])\*([^*]+)\*/g, "$1<em>$2</em>");
  return t.replace(/\u0000(\d+)\u0000/g, (_, i: string) => codes[Number(i)]!);
}

/** A minimal Markdown renderer: headings, paragraphs, lists, tables, fenced code, images, links, emphasis. */
export function renderMarkdown(md: string): string {
  const lines = md.replace(/<!--[\s\S]*?-->/g, "").split(/\r?\n/);
  const out: string[] = [];
  const listRe = /^\s*([-*]|\d+\.)\s+/;
  let i = 0;
  while (i < lines.length) {
    const l = lines[i]!;
    let m: RegExpMatchArray | null;
    if (/^```/.test(l)) {
      const buf: string[] = [];
      for (i++; i < lines.length && !/^```/.test(lines[i]!); i++) buf.push(lines[i]!);
      i++;
      out.push(`<pre><code>${esc(buf.join("\n"))}</code></pre>`);
    } else if ((m = l.match(/^(#{1,6})\s+(.*)$/))) {
      out.push(`<h${m[1]!.length}>${inline(m[2]!)}</h${m[1]!.length}>`);
      i++;
    } else if (l.trim().startsWith("|") && i + 1 < lines.length && /^\s*\|?\s*:?-+/.test(lines[i + 1]!)) {
      const row = (r: string) => r.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim());
      const head = row(l);
      i += 2;
      const body: string[][] = [];
      for (; i < lines.length && lines[i]!.trim().startsWith("|"); i++) body.push(row(lines[i]!));
      out.push(`<table><thead><tr>${head.map((c) => `<th>${inline(c)}</th>`).join("")}</tr></thead><tbody>${body.map((r) => `<tr>${r.map((c) => `<td>${inline(c)}</td>`).join("")}</tr>`).join("")}</tbody></table>`);
    } else if (listRe.test(l)) {
      const tag = /^\s*\d+\./.test(l) ? "ol" : "ul";
      const items: string[] = [];
      for (; i < lines.length && listRe.test(lines[i]!); i++) items.push(lines[i]!.replace(listRe, ""));
      out.push(`<${tag}>${items.map((x) => `<li>${inline(x)}</li>`).join("")}</${tag}>`);
    } else if (l.trim() === "") {
      i++;
    } else {
      const buf: string[] = [l];
      for (i++; i < lines.length && lines[i]!.trim() !== "" && !/^(#{1,6}\s|```|\s*\|)/.test(lines[i]!) && !listRe.test(lines[i]!); i++) buf.push(lines[i]!);
      out.push(`<p>${inline(buf.join(" "))}</p>`);
    }
  }
  return out.join("\n");
}

export async function writeText(path: string, text: string): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, text);
}
