import { describe, expect, it } from "vitest";
import { withStructured } from "./index.js";
import { validateSchema } from "./schema.js";
import { toolDefinitions } from "./tools.js";

// The Rust results are validated against each outputSchema by crates/sysml-core/tests/tools_parity.rs;
// this file checks the schemas themselves and the validator extensions.
describe("tool output schemas", () => {
  it("every tool declares an object outputSchema", () => {
    for (const t of toolDefinitions) expect(t.outputSchema.type, t.name).toBe("object");
  });
  it("structured content is the parsed JSON, or { text } for a text result; errors have none", () => {
    expect(withStructured({ text: '{"a":1}' }).structured).toEqual({ a: 1 });
    expect(withStructured({ text: "# Doc" }).structured).toEqual({ text: "# Doc" });
    expect(withStructured({ text: "[1]" }).structured).toEqual({ text: "[1]" });
    expect(withStructured({ text: "boom", isError: true }).structured).toBeUndefined();
  });
  it("the schemas reject a result of the wrong shape", () => {
    const validate = toolDefinitions.find((t) => t.name === "sysml_validate")!;
    expect(validateSchema({ problems: [] }, validate.outputSchema)).toEqual([]);
    expect(validateSchema({ problems: "none" }, validate.outputSchema)).not.toEqual([]);
    // The lists have no required field: with several projects the answer is `projects` instead.
    expect(validateSchema({ projects: [{ result: {} }] }, validate.outputSchema)).not.toEqual([]);
    expect(validateSchema({}, toolDefinitions.find((t) => t.name === "sysml_get_element")!.outputSchema)).not.toEqual([]);
  });
  it("the validator handles type unions and null", () => {
    const s = { type: ["object", "null"] as ("object" | "null")[] };
    expect(validateSchema(null, s)).toEqual([]);
    expect(validateSchema({}, s)).toEqual([]);
    expect(validateSchema("x", s)).not.toEqual([]);
  });
});
