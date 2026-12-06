/** The use case member tool (D121). Transport-free; it calls the same `ModelService.addElement` as the tree and the diagram palette. */
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const addCaseMember: ToolDefinition = {
  name: "sysml_add_case_member",
  description:
    "Add an actor or the subject to a use case: `use case def U { subject s : S; actor a : A; }`. `owner` is the qualified name of a `use case` or `use case def`, `kind` is `actor` or `subject`, `name` the new member's name and `type` optionally the qualified name or name of the definition that types it (an import is added when needed). " +
    "A use case has at most one subject. Include another use case with sysml_create_relationship `kind: \"include\"`; create the use case itself with sysml_create_element kinds `use case def` and `use case`. " +
    "Saved at once, one undo step. Refused, with nothing changed, for an owner that is not a use case, a second subject, a name that exists, a type that is not a definition, library or read-only files, a feature a usage only inherits, files with syntax errors and an untrusted workspace. " +
    "Returns JSON with the created qualifiedName and the usual edit result.",
  inputSchema: {
    type: "object",
    properties: {
      owner: { type: "string", minLength: 1, description: "Qualified name of the use case or use case definition." },
      kind: { type: "string", enum: ["actor", "subject"], description: "What to add." },
      name: { type: "string", minLength: 1, description: "Name of the actor or subject." },
      type: { type: "string", minLength: 1, description: "Definition that types it, e.g. Driver or Model::Vehicle." },
    },
    required: ["owner", "kind", "name"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const owner = locate(ctx, ed, input.owner as string, "use case");
    if (owner.element.kind !== "use case" && owner.element.kind !== "use case def") throw new ToolError(`${String(input.owner)} is a ${owner.element.kind}; an actor or subject goes into a use case or use case definition. No files were changed.`);
    const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
    if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    const kind = input.kind as string;
    if (kind !== "actor" && kind !== "subject") throw new ToolError("`kind` must be actor or subject.");
    if (typeof input.type === "string") {
      const t = ctx.index.findByQualifiedName(input.type)[0] ?? ctx.index.resolve(input.type, owner.element);
      if (t && !t.isDefinition) throw new ToolError(`'${input.type}' is a ${t.kind}; the type of an ${kind} must be a definition. No files were changed.`);
    }
    const r = ok(await ed.service.addElement(owner.element, { kind, name: input.name as string, ...(typeof input.type === "string" ? { type: input.type } : {}) }));
    return summary(ctx, r, { created: { qualifiedName: r.element?.qualifiedName, kind, name: input.name } });
  },
};

export const useCaseToolDefinitions: readonly ToolDefinition[] = [addCaseMember];
