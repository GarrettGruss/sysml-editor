import { describe, expect, test } from "vitest";
import { ModelIndex, defaultDocumentParser } from "../model/index.js";
import { relationshipKinds } from "./relationship-kinds.js";
import { planInclude } from "./use-case.js";
import { planInsertMember } from "./insert.js";
import { applyEdits, groupByUri } from "./text.js";
import type { PlanResult } from "./types.js";

const URI = "file:///w/m.sysml";
const TEXT = `package P {
    part def Driver;
    part def Car;
    use case def Park;
    use case def Drive { subject car : Car; actor driver : Driver; }
    use case go : Drive;
}
`;
const setup = () => {
  const ix = new ModelIndex();
  ix.setDocument(URI, TEXT);
  return { ix, q: (qn: string) => ix.findByQualifiedName(qn)[0]! };
};
function after(plan: PlanResult): string {
  expect(plan.ok, JSON.stringify(plan)).toBe(true);
  if (!plan.ok) return "";
  const out = applyEdits(TEXT, groupByUri(plan.edits).get(URI) ?? []);
  expect(defaultDocumentParser(URI, out).errors).toEqual([]);
  return out;
}

describe("use case members", () => {
  test("a use case def with subject, actor and an include parses as the expected kinds", () => {
    const { ix, q } = setup();
    expect(q("P::Drive").kind).toBe("use case def");
    expect(q("P::go").kind).toBe("use case");
    expect(q("P::Drive::driver").kind).toBe("actor");
    expect(planInsertMember(ix, q("P::Park"), { kind: "actor", name: "owner", type: q("P::Driver") }).ok).toBe(true);
    expect(after(planInsertMember(ix, q("P::Park"), { kind: "subject", name: "s", type: q("P::Car") }))).toContain("subject s : Car;");
  });
});

describe("planInclude", () => {
  test("writes include use case in the including use case, named after the target", () => {
    const { ix, q } = setup();
    expect(after(planInclude(ix, q("P::Drive"), q("P::Park")))).toContain("include use case park : Park;");
    expect(after(planInclude(ix, q("P::go"), q("P::Park"), "parking"))).toContain("include use case parking : Park;");
  });
  test("refuses a non use case source, a non definition target, itself and a name clash", () => {
    const { ix, q } = setup();
    expect(planInclude(ix, q("P::Car"), q("P::Park")).ok).toBe(false);
    expect(planInclude(ix, q("P::Drive"), q("P::go")).ok).toBe(false);
    expect(planInclude(ix, q("P::Drive"), q("P::Drive")).ok).toBe(false);
    expect(planInclude(ix, q("P::Drive"), q("P::Park"), "driver").ok).toBe(false);
  });
  test("the second include of the same use case gets a free name", () => {
    const { ix, q } = setup();
    const text = after(planInclude(ix, q("P::Drive"), q("P::Park")));
    const ix2 = new ModelIndex();
    ix2.setDocument(URI, text);
    const p = planInclude(ix2, ix2.findByQualifiedName("P::Drive")[0]!, ix2.findByQualifiedName("P::Park")[0]!);
    expect(p.ok && applyEdits(text, groupByUri(p.edits).get(URI) ?? [])).toContain("park2 : Park;");
  });
});

describe("relationship kinds: include", () => {
  test("is valid between use cases and reported with a reason elsewhere", () => {
    const { ix, q } = setup();
    expect(relationshipKinds(ix, q("P::Drive"), q("P::Park")).find((k) => k.kind === "include")!.valid).toBe(true);
    const bad = relationshipKinds(ix, q("P::Car"), q("P::Park")).find((k) => k.kind === "include")!;
    expect(bad.valid).toBe(false);
    expect(bad.reason).toMatch(/only a use case/);
  });
});
