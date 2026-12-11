/** `sysml_relationship_kinds` (D103): which relationship kinds are valid between two elements. Read-only; shares the edit layer's table (D96) with the diagram and the tree. */
import { relationshipKinds } from "../edit/index.js";
import { ToolError, type ToolContext, type ToolDefinition } from "./types.js";

function end(ctx: ToolContext, qn: unknown, what: string) {
  if (typeof qn !== "string" || qn === "") throw new ToolError(`\`${what}\` must be the qualified name of an element.`);
  const hit = ctx.index.findByQualifiedName(qn)[0];
  if (!hit) throw new ToolError(`No ${what} element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
  return hit;
}

const relationshipKindsTool: ToolDefinition = {
  name: "sysml_relationship_kinds",
  description:
    "List which relationship kinds can go from `source` to `target` (qualified names): specialization, satisfy, verify, derivation, allocate, dependency, connection, flow, succession, transition, include. " +
    "Each kind is reported valid or refused, with the reason for a refused one (\"A satisfy cannot go from A to B: ...\"). Read-only; it is the same table the diagram's and the tree's Create Relationship use. " +
    "Create the relationship with sysml_create_relationship. Returns JSON: { source, target, valid: [kind], kinds: [{ kind, valid, reason? }] }.",
  inputSchema: {
    type: "object",
    properties: {
      source: { type: "string", minLength: 1, description: "Qualified name of the element the relationship starts at." },
      target: { type: "string", minLength: 1, description: "Qualified name of the element it ends at." },
    },
    required: ["source", "target"],
    additionalProperties: false,
  },
  readOnly: true,
  handler(input, ctx) {
    const a = end(ctx, input.source, "source");
    const b = end(ctx, input.target, "target");
    const kinds = relationshipKinds(ctx.index, a, b, { deep: true }).map((k) => ({ kind: k.kind, valid: k.valid, ...(k.reason ? { reason: k.reason } : {}) }));
    return { text: JSON.stringify({ source: a.qualifiedName, target: b.qualifiedName, valid: kinds.filter((k) => k.valid).map((k) => k.kind), kinds }, null, 2) };
  },
};

export const relationshipToolDefinitions: readonly ToolDefinition[] = [relationshipKindsTool];
