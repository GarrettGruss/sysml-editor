import { describe, expect, it } from "vitest";
import { ModelIndex } from "./index.js";
import type { Element } from "../shared/model/types.js";

const U = (n: string) => `file:///w/${n}.sysml`;

/** Every reference of every document, resolved to qualified names (or "?"), as a comparable snapshot. */
function snapshot(index: ModelIndex): string[] {
  const out: string[] = [];
  const walk = (e: Element) => {
    for (const t of [...e.typeNames, ...e.specializes, ...e.subsets, ...e.redefines, ...e.references, ...(e.importInfo ? [e.importInfo.target] : []), ...(e.aliasFor ? [e.aliasFor] : [])]) {
      out.push(`${e.uri}|${e.qualifiedName ?? e.name}|${t}=${index.resolveAll(t, e).map((r) => `${r.uri}:${r.qualifiedName}`).join(",") || "?"}`);
    }
    e.members.forEach(walk);
  };
  for (const u of index.uris().sort()) index.getDocument(u)!.model.roots.forEach(walk);
  return out;
}

function fresh(files: Map<string, string>): ModelIndex {
  const f = new ModelIndex();
  f.setDocuments(files);
  return f;
}

const base: [string, string][] = [
  ["a", "package A { part def P; part def Q; }"],
  ["b", "package B { public import A::*; }"],
  ["c", "package C { private import B::*; part x : P; part y : Q; part z : R; alias PP for B::P; }"],
  ["d", "package D { part def R; }"],
];

describe("resolver memo invalidation", () => {
  it("matches a fresh resolve after every edit in a sequence", () => {
    const files = new Map(base.map(([n, t]) => [U(n), t]));
    const index = fresh(files);
    snapshot(index); // fill the memo
    const edits: [string, string | null][] = [
      ["a", "package A { part def P; }"],
      ["d", "package A { part def Q; }"],
      ["d", "package D { part def R; } package B2 { }"],
      ["b", "package B { public import D::*; }"],
      ["c", "package C { private import B::*; private import A::*; part x : P; part y : Q; part z : R; alias PP for B::P; }"],
      ["a", null],
      ["a", "package A { part def P; part def Q; }"],
      ["b", "package B { private import A::*; }"],
      ["d", "package B { part def P; }"],
    ];
    for (const [n, text] of edits) {
      if (text === null) {
        index.removeDocument(U(n));
        files.delete(U(n));
      } else {
        index.setDocument(U(n), text);
        files.set(U(n), text);
      }
      expect(snapshot(index), `after editing ${n}`).toEqual(snapshot(fresh(files)));
    }
  });

  it("an edit in one file changes resolution in another", () => {
    const index = fresh(new Map(base.map(([n, t]) => [U(n), t])));
    const z = () => index.getDocument(U("c"))!.model.roots[0]!.members.find((m) => m.name === "z")!;
    const y = () => index.getDocument(U("c"))!.model.roots[0]!.members.find((m) => m.name === "y")!;
    expect(index.resolve("Q", y())?.uri).toBe(U("a"));
    expect(index.resolve("R", z())?.uri).toBeUndefined(); // D is not imported
    index.setDocument(U("a"), "package A { part def P; }");
    expect(index.resolve("Q", y())).toBeUndefined();
    index.setDocument(U("d"), "package A { part def Q; }");
    expect(index.resolve("Q", y())?.uri).toBe(U("d"));
  });
});
