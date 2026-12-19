// Dump the TypeScript element tree of a SysML/KerML file in the compact golden shape the Rust
// core uses (crates/sysml-core/tests/golden). Usage: tsx scripts/dump-element-tree.ts <file>
import { readFileSync } from "node:fs";
import { antlrDocumentParser } from "../src/model/antlr-parser.js";
import type { Element } from "../src/shared/model/types.js";

function dump(e: Element, depth: number): string {
  const ind = " ".repeat(depth);
  let s = `${ind}{"kind":${JSON.stringify(e.kind)}`;
  if (e.name !== undefined) s += `,"name":${JSON.stringify(e.name)}`;
  if (e.shortName !== undefined) s += `,"shortName":${JSON.stringify(e.shortName)}`;
  if (e.qualifiedName !== undefined) s += `,"qualifiedName":${JSON.stringify(e.qualifiedName)}`;
  s += `,"range":"${e.range.start.line}:${e.range.start.column}-${e.range.end.line}:${e.range.end.column}"`;
  for (const k of ["types", "specializes", "subsets", "redefines"] as const) {
    if (e[k].length > 0) s += `,"${k}":${JSON.stringify(e[k])}`;
  }
  if (e.members.length > 0) {
    s += `,"children":[\n${e.members.map((m) => dump(m, depth + 1)).join(",\n")}\n${ind}]`;
  }
  return s + "}";
}

const file = process.argv[2]!;
const doc = antlrDocumentParser("file:///" + file, readFileSync(file, "utf8"));
process.stdout.write(`[\n${doc.model.roots.map((r) => dump(r, 1)).join(",\n")}\n]\n`);
