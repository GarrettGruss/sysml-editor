// Reference dump (dev only, Node): accept/reject and the element tree of SysML files as the vendored ANTLR
// grammar and the TypeScript model produce them. The Rust parity gate (tools/parser-reference/gate.ts) imports
// `referenceOf`; the CLI form prints the dump for the files given, in the shape of the Rust golden JSON:
//   npx tsx tools/parser-reference/reference.ts <file>...   ->  { "<file>": { accepted, errors, tree } }
// Run `npm run generate:parser-reference` first.
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { documentFromParse } from "./builder.js";
import { parse } from "./parse.js";
import type { Element } from "../../src/shared/model/types.js";

export interface RefNode {
  kind: string;
  name?: string;
  shortName?: string;
  qualifiedName?: string;
  /** `startLine:startColumn-endLine:endColumn`, 0-based, as in the Rust golden files. */
  range: string;
  children: RefNode[];
}

export interface Reference {
  accepted: boolean;
  errors: number;
  tree: RefNode[];
}

function node(e: Element): RefNode {
  const n: RefNode = { kind: e.kind, range: `${e.range.start.line}:${e.range.start.column}-${e.range.end.line}:${e.range.end.column}`, children: e.members.map(node) };
  if (e.name !== undefined) n.name = e.name;
  if (e.shortName !== undefined) n.shortName = e.shortName;
  if (e.qualifiedName !== undefined) n.qualifiedName = e.qualifiedName;
  return n;
}

/** The reference verdict and element tree of `text` (full parse, exact errors). */
export function referenceOf(text: string): Reference {
  const doc = documentFromParse("file:///reference.sysml", text, parse(text));
  return { accepted: doc.errors.length === 0, errors: doc.errors.length, tree: doc.model.roots.map(node) };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const out: Record<string, Reference> = {};
  for (const f of process.argv.slice(2)) out[f] = referenceOf(readFileSync(f, "utf8"));
  process.stdout.write(JSON.stringify(out) + "\n");
}
