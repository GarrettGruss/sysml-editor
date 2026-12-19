/** The expression tool (D110). Transport-free; it calls the same `ModelService.setProperties` as the Properties panel. */
import { resolveReference } from "../diagram/resolve.js";
import type { Element } from "../shared/model/types.js";
import { ok, editing, locate, staleCheck, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const setExpression: ToolDefinition = {
  name: "sysml_set_expression",
  description:
    "Set (or create) the expression text of an element: the value of an attribute (`attribute mass = 1000;`), the body of a constraint (`constraint c { speed < 100 }`), the guard of a succession (`first a if g then b;`) or of a transition. Only that slice of the text is replaced; the rest of the declaration is kept. " +
    "Identify the element by `element` (qualified name) or, for an unnamed succession, transition or constraint, by `statement` (the locator sysml_read_diagram lists: { owner, kind, ends, index?, fingerprint? }). `sysml_get_element` returns the current text as `expression`. " +
    "An empty `text` removes a guard; a value or a constraint body is not removed this way. The edited file is parsed again: text that does not parse, or names that do not resolve, is refused with the reason and nothing is saved. " +
    "Applied directly, saved at once, one undo step. Refused in an untrusted workspace, for read-only content, a feature a usage only inherits, and files with syntax errors.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of the element." },
      statement: {
        type: "object",
        description: "Locator of an unnamed succession, transition or constraint.",
        properties: { owner: { type: "string", minLength: 1 }, kind: { type: "string", minLength: 1 }, ends: { type: "array", items: { type: "string" } }, index: { type: "integer", minimum: 0 }, fingerprint: { type: "string", description: "The `fingerprint` listed with the locator; the call is refused when the statement is no longer the one that was read." } },
        required: ["owner", "kind", "ends"],
        additionalProperties: false,
      },
      text: { type: "string", description: "The expression text, for example `mass > 10` (no `;` and no braces)." },
    },
    required: ["text"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    if (typeof input.text !== "string") throw new ToolError("Give `text`.");
    let target = typeof input.element === "string" && input.element !== "" ? locate(ctx, ed, input.element, "element") : undefined;
    if (!target && input.statement && typeof input.statement === "object") {
      const { fingerprint, ...loc } = input.statement as { index?: number; fingerprint?: string };
      const el: Element | undefined = resolveReference({ locator: loc as never }, { sources: [] }, ctx.index);
      if (el) staleCheck(ctx, el, loc.index, fingerprint);
      target = el ? { element: el } : undefined;
    }
    if (!target) throw new ToolError("Give `element` (qualified name) or `statement` (locator) of an existing element.");
    const refusal = ed.service.refuseIfInherited(target, "changed");
    if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    const r = ok(await ed.service.setProperties(target, { expression: input.text }));
    return summary(ctx, r, { expression: input.text.trim() });
  },
};

export const expressionToolDefinitions: readonly ToolDefinition[] = [setExpression];
