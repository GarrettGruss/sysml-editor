/** The duplicate tool (D108). Transport-free; it calls the same `ModelService.duplicate` as the tree command. */
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const duplicateElement: ToolDefinition = {
  name: "sysml_duplicate_element",
  description:
    "Duplicate one or more model elements: the declaration text is copied under a unique name (`<name>_copy`, `<name>_copy2`, ...) into the same owner, or into `owner`. " +
    "By default the owned members are copied too (`withContents: false` copies the declaration alone) and the copy keeps its own outgoing references, such as its type, specializations, subsettings and redefinitions (`withReferences: false` drops them from the copy's header). " +
    "Connections and relationships between the copied element and elements outside the copy are not duplicated. Several `elements` are copied as one edit and one undo step; an element inside another selected element is copied with it. " +
    "Refused, with nothing changed, for a forbidden owner (for example a part definition into a port definition, or an element into itself), an unnamed or top-level element without `owner`, library or read-only content, a feature a usage only inherits, an explicit `name` that clashes, files with syntax errors and an untrusted workspace. " +
    "Returns JSON with `created` (the qualified names of the copies; an element given together with its owner is copied inside it and has no copy of its own) and the usual edit result.",
  inputSchema: {
    type: "object",
    properties: {
      elements: { type: "array", minItems: 1, items: { type: "string", minLength: 1 }, description: "Qualified names of the elements to duplicate." },
      element: { type: "string", minLength: 1, description: "Qualified name of one element (alias for `elements` with one entry)." },
      owner: { type: "string", minLength: 1, description: "Qualified name of the owner of the copies. Default: the owner of each original." },
      withContents: { type: "boolean", description: "Copy owned members. Default true." },
      withReferences: { type: "boolean", description: "Keep the copy's own outgoing references (type, specializations, ...). Default true." },
      name: { type: "string", minLength: 1, description: "Name of the copy, for a single element. Default `<name>_copy`." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const names = [...(Array.isArray(input.elements) ? (input.elements as string[]) : []), ...(typeof input.element === "string" ? [input.element] : [])];
    if (!names.length) throw new ToolError("Give `elements` (qualified names) or `element`.");
    const targets = names.map((n) => locate(ctx, ed, n, "element"));
    for (const t of targets) {
      const refusal = ed.service.refuseIfInherited(t, "duplicated");
      if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    }
    const owner = typeof input.owner === "string" ? locate(ctx, ed, input.owner, "owner").element : undefined;
    const r = ok(
      await ed.service.duplicate(targets.map((t) => t.element), {
        ...(owner ? { owner } : {}),
        withContents: input.withContents !== false,
        withReferences: input.withReferences !== false,
        ...(typeof input.name === "string" ? { name: input.name } : {}),
      }),
    );
    return summary(ctx, r, { duplicated: names, ...(r.created ? { created: r.created } : {}) });
  },
};

export const duplicateToolDefinitions: readonly ToolDefinition[] = [duplicateElement];
