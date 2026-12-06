import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { ModelIndex } from "../model/index.js";
import { loadLibrary } from "../model/library.js";
import { checkSpecRules } from "./spec-rules.js";
import { computeFileProblems } from "./problems.js";

const U = "file:///w/a.sysml";
const run = (text: string) => {
  const i = new ModelIndex();
  i.setDocument(U, text);
  return checkSpecRules(i, U);
};
const rules = (text: string) => run(text).map((d) => d.rule);

describe("spec rules", () => {
  it("is clean for a well-formed model", () => {
    expect(
      run(`package P { part def A { attribute x : ScalarValues::Integer [1..3]; port p : PD; } port def PD { in item i; } part def B :> A { :>> x [2]; } part a : A { port q : ~PD; } }`),
    ).toEqual([]);
  });
  it("validateMultiplicityBounds", () => {
    const d = run(`package P { part def A; part a : A [3..1]; }`);
    expect(d.map((x) => x.rule)).toEqual(["validateMultiplicityBounds"]);
    expect(d[0]).toMatchObject({ element: "P::a", severity: "error" });
    expect(d[0]!.message).toContain("[validateMultiplicityBounds]");
  });
  it("validateFeatureTypingType", () => {
    expect(rules(`package P { part def A; part a : A; part b : a; }`)).toEqual(["validateFeatureTypingType"]);
  });
  it("one incomplete redefinition error, and the dependent rules wait", () => {
    const text = `package P { part def A { attribute x [1]; } part def B :> A { attribute y :>> nothere [5..1]; } }`;
    expect(rules(text)).toEqual(["validateMultiplicityBounds", "validateRedefinitionComplete"]);
    const d = run(text);
    expect(d.filter((x) => x.rule === "validateRedefinitionComplete")).toHaveLength(1);
    expect(d.filter((x) => x.rule.startsWith("validateRedefinition") && x.rule !== "validateRedefinitionComplete")).toEqual([]);
  });
  it("redefinition direction and multiplicity conformance", () => {
    const d = rules(`package P { part def A { in part x [0..1]; } part def B :> A { out part :>> x [2]; } }`);
    expect(d).toContain("validateRedefinitionDirectionConformance");
    expect(d).toContain("validateRedefinitionMultiplicityConformance");
  });
  it("subsetting multiplicity conformance", () => {
    expect(rules(`package P { part def A { part xs [0..2]; } part def B :> A { part ys :> xs [0..5]; } }`)).toEqual(["validateSubsettingMultiplicityConformance"]);
  });
  it("features nested in a port are valid (referential by default)", () => {
    expect(rules(`package P { item def Fuel; port def FP { item fuel : Fuel; } part def Q { port p : FP { item more : Fuel; } } }`)).toEqual([]);
  });
  it("does not compare a subsetting with an unrelated feature of the same name or a sibling", () => {
    expect(rules(`package P { part def A { part xs [0..2]; part ys :> xs [0..5]; } }`)).toEqual([]);
    expect(rules(`package P { part def A { part xs [0..2]; } part def B { part xs [0..9]; part ys :> xs [0..5]; } }`)).toEqual([]);
  });
  it("validateFeatureDirectionConjugation", () => {
    expect(rules(`package P { port def PD; part def Q; part a : Q { part c : ~Q; } }`)).toEqual(["validateFeatureDirectionConjugation"]);
  });
  it("validateConnectorEnds", () => {
    expect(rules(`package P { part def A { part x; part y; connect x to y; } }`)).toEqual([]);
  });
  it("flows into the Problems report with the rule and element", () => {
    const i = new ModelIndex();
    i.setDocument(U, `package P { part def A; part a : A [3..1]; }`);
    const p = computeFileProblems(i, U).problems;
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ rule: "validateMultiplicityBounds", element: "P::a" });
    expect(computeFileProblems(i, U, { spec: false }).problems).toEqual([]);
  });
});

const release = resolve(__dirname, "../../fixtures/sysml-v2-release");
const libDir = join(release, "sysml.library");
function sysmlFiles(dir: string, out: string[] = []): string[] {
  for (const n of readdirSync(dir)) {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) sysmlFiles(p, out);
    else if (n.endsWith(".sysml")) out.push(p);
  }
  return out;
}
describe.skipIf(!existsSync(libDir))("spec rules on the release fixtures", () => {
  it("report nothing for the library or the examples (no false positives)", () => {
    const index = new ModelIndex();
    const lib = loadLibrary(index, libDir);
    const bad: string[] = [];
    for (const uri of lib.uris) if (uri.endsWith(".sysml")) for (const d of checkSpecRules(index, uri)) bad.push(`${uri}:${d.line + 1}: ${d.message}`);
    const examples = sysmlFiles(release).filter((f) => !f.startsWith(libDir));
    expect(examples.length).toBeGreaterThan(0);
    index.setDocuments(examples.map((f) => [`file://${f}`, readFileSync(f, "utf8")] as [string, string]));
    for (const f of examples) for (const d of checkSpecRules(index, `file://${f}`)) bad.push(`${f}:${d.line + 1}: ${d.message}`);
    expect(bad.slice(0, 40)).toEqual([]);
  }, 300_000);
});
