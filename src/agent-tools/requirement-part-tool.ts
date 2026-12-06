/** The requirement part tool (D117). Transport-free; it calls the same `ModelService` operations as the requirements editor. */
import { ok, editing, locate, summary } from "./edit-tools.js";
import { requirementPartKind } from "../edit/requirement-parts.js";
import { ToolError, type ToolDefinition } from "./types.js";

const requirementPart: ToolDefinition = {
  name: "sysml_requirement_part",
  description:
    "Add or remove a part of a requirement: a `require constraint` or `assume constraint` (`require constraint required { x > 1 }`), a `stakeholder` that refers to an existing part usage (`stakeholder ownerRole ::> owner;`) or a framed concern (`frame concern framed;`). " +
    "`op: \"add\"` needs `requirement` (a requirement or requirement definition; a stakeholder also goes into a concern) and `part`: `require`, `assume` (optional `expression`, written inside the braces), `stakeholder` (`partUsage`: the qualified name of a part usage; anything else is refused) or `concern` (optional `concernDefinition`). `name` is optional; the default is unique in the requirement. " +
    "`op: \"remove\"` needs `element`, the qualified name of the part (returned by add, listed by sysml_get_element), and deletes that member. " +
    "Saved at once, one undo step. Refused, with nothing changed, for an owner that is not a requirement, a stakeholder that is not a part usage, a name that exists, library or read-only files, files with syntax errors and an untrusted workspace. Returns JSON with the created qualifiedName.",
  inputSchema: {
    type: "object",
    properties: {
      op: { type: "string", enum: ["add", "remove"] },
      requirement: { type: "string", minLength: 1, description: "add: qualified name of the requirement (or concern, for a stakeholder)." },
      part: { type: "string", enum: ["require", "assume", "stakeholder", "concern"], description: "add: what to add." },
      name: { type: "string", minLength: 1, description: "add: name of the part." },
      expression: { type: "string", description: "add require or assume: the constraint expression as source text, on one line." },
      partUsage: { type: "string", minLength: 1, description: "add stakeholder: qualified name of an existing part usage." },
      concernDefinition: { type: "string", minLength: 1, description: "add concern: qualified name of a concern definition that types the framed concern." },
      element: { type: "string", minLength: 1, description: "remove: qualified name of the part." },
    },
    required: ["op"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    if (input.op === "remove") {
      if (typeof input.element !== "string") throw new ToolError("`remove` needs `element`.");
      const t = locate(ctx, ed, input.element, "requirement part");
      if (requirementPartKind(t.element) === undefined) throw new ToolError(`${input.element} is a ${t.element.kind}, not a require or assume constraint, stakeholder or framed concern. Use sysml_delete_element for other elements. No files were changed.`);
      const refusal = ed.service.refuseIfInherited(t, "deleted");
      if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
      return summary(ctx, ok(await ed.service.deleteElement(t)), { removed: input.element });
    }
    if (input.op !== "add") throw new ToolError("`op` must be add or remove.");
    if (typeof input.requirement !== "string" || typeof input.part !== "string") throw new ToolError("`add` needs `requirement` and `part`.");
    const owner = locate(ctx, ed, input.requirement, "requirement");
    const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
    if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    const name = typeof input.name === "string" ? input.name : undefined;
    const before = new Set(owner.element.members.map((m) => m.name));
    let r;
    if (input.part === "require" || input.part === "assume") {
      r = ok(await ed.service.addRequirementPart(owner.element, { part: input.part, ...(name ? { name } : {}), ...(typeof input.expression === "string" ? { expression: input.expression } : {}) }));
    } else if (input.part === "stakeholder") {
      if (typeof input.partUsage !== "string") throw new ToolError("A stakeholder needs `partUsage`, the qualified name of an existing part usage.");
      const usage = locate(ctx, ed, input.partUsage, "part usage");
      r = ok(await ed.service.addRequirementPart(owner.element, { part: "stakeholder", partUsage: usage.element, ...(name ? { name } : {}) }));
    } else if (input.part === "concern") {
      const def = typeof input.concernDefinition === "string" ? locate(ctx, ed, input.concernDefinition, "concern definition").element : undefined;
      r = ok(await ed.service.addRequirementPart(owner.element, { part: "frame", ...(name ? { name } : {}), ...(def ? { concern: def } : {}) }));
    } else throw new ToolError("`part` must be require, assume, stakeholder or concern.");
    const now = ctx.index.findByQualifiedName(input.requirement).find((e) => e.kind === owner.element.kind);
    const made = now?.members.find((m) => m.name !== undefined && !before.has(m.name) && requirementPartKind(m) !== undefined);
    return summary(ctx, r, { created: { qualifiedName: made?.qualifiedName, part: input.part, ...(made?.name ? { name: made.name } : {}) } });
  },
};

export const requirementPartToolDefinitions: readonly ToolDefinition[] = [requirementPart];
