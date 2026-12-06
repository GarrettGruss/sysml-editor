/** The deletion-impact and visibility tools (D109). Transport-free; they call the same code as the tree command and Properties panel. */
import { formatDeleteImpact, planDeleteImpact } from "../edit/index.js";
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const json = (v: unknown) => ({ text: JSON.stringify(v, null, 2) });

const deleteImpact: ToolDefinition = {
  name: "sysml_delete_impact",
  description:
    "Preview what deleting an element would change, without changing anything: the direct effects (the elements it owns that go with it, the references elsewhere that would no longer resolve) and the indirect ones " +
    "(diagram nodes of saved diagram files that show it or what it owns, relationship statements that connect it, requirements that stop being satisfied). Call it before sysml_delete_element. " +
    "Returns JSON with `target`, `direct` (`ownedMembers`, `danglingReferences`, `locations`, `unjudged`), `indirect` (`diagramNodes`, `relationships`, `satisfied`) and a readable `text`.",
  inputSchema: {
    type: "object",
    properties: { element: { type: "string", minLength: 1, description: "Qualified name of the element." } },
    required: ["element"],
    additionalProperties: false,
  },
  readOnly: true,
  async handler(input, ctx) {
    const qn = input.element as string;
    const el = ctx.index.findByQualifiedName(qn)[0];
    if (!el) throw new ToolError(`No element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
    const report = ctx.edits ? await ctx.edits.service.deleteImpact(el) : planDeleteImpact(ctx.index, el);
    return json({
      ...report,
      direct: { ...report.direct, locations: report.direct.locations.map((l) => ({ path: ctx.uriToPath(l.uri) ?? l.uri, line: l.line + 1, column: l.column + 1 })) },
      indirect: { ...report.indirect, diagramNodes: report.indirect.diagramNodes.map((d) => ({ path: ctx.uriToPath(d.uri) ?? d.uri, count: d.count })) },
      text: formatDeleteImpact(report),
    });
  },
};

const setVisibility: ToolDefinition = {
  name: "sysml_set_visibility",
  description:
    "Set the visibility of a member: `public`, `private` or `protected` is written in front of its declaration (`private part engine : Engine;`); `none` removes the keyword. " +
    "Saved at once, one undo step. Refused, with nothing changed, for a top-level element, a feature a usage only inherits, library or read-only content, files with syntax errors and an untrusted workspace. Returns JSON with the files changed and the qualifiedName.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of the member." },
      visibility: { type: "string", enum: ["public", "private", "protected", "none"], description: "The visibility keyword; `none` removes it." },
    },
    required: ["element", "visibility"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const t = locate(ctx, ed, input.element as string, "element");
    const v = input.visibility;
    if (v !== "public" && v !== "private" && v !== "protected" && v !== "none") throw new ToolError("`visibility` must be public, private, protected or none.");
    const r = ok(await ed.service.setProperties(t, { visibility: v === "none" ? null : v }));
    return summary(ctx, r, { qualifiedName: r.element?.qualifiedName });
  },
};

export const impactToolDefinitions: readonly ToolDefinition[] = [deleteImpact, setVisibility];
