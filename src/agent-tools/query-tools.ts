/** Query tools (D118): related elements and where an element is shown. Read-only, transport-free. */
import { relatedElements } from "../edit/related.js";
import { shownIn, type DiagramEntry } from "../diagram/shown-in.js";
import { makeSourceMapper } from "../diagram/resolve.js";
import { ToolError, type ToolDefinition } from "./types.js";

const json = (v: unknown) => ({ text: JSON.stringify(v, null, 2) });
const elementInput: ToolDefinition["inputSchema"] = { type: "object", properties: { element: { type: "string", minLength: 1, maxLength: 4096, description: "Qualified name of the element." } }, required: ["element"], additionalProperties: false };

const relatedElementsTool: ToolDefinition = {
  name: "sysml_related_elements",
  description:
    "List the elements related to an element, the same lists as the tree's Related elements: `references` (what its declaration refers to: type, supertypes, subsetted, redefined and referenced features, connector ends, alias and import targets) and `referencedBy` (the elements whose declarations refer to it). " +
    "Each entry has qualifiedName, kind and `via` (type, specializes, subsets, redefines, references, end, alias, import). Files with syntax errors and library files are not searched for `referencedBy`. Read-only.",
  inputSchema: elementInput,
  readOnly: true,
  handler(input, ctx) {
    const qn = input.element as string;
    const el = ctx.index.findByQualifiedName(qn)[0];
    if (!el) throw new ToolError(`No element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
    return json({ element: qn, ...relatedElements(ctx.index, el) });
  },
};

const shownInTool: ToolDefinition = {
  name: "sysml_shown_in",
  description:
    "List the diagrams and tables that show an element, the same list as the tree's Shown In...: `diagrams` (workspace-relative .sysmld path and the node id that shows it; the content of a diagram open in the editor is used) and `tables` (for a requirement, the requirements table of its package: `scope` is the package to pass to the requirements tools). Read-only.",
  inputSchema: elementInput,
  readOnly: true,
  async handler(input, ctx) {
    const qn = input.element as string;
    const el = ctx.index.findByQualifiedName(qn)[0];
    if (!el) throw new ToolError(`No element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
    const entries: DiagramEntry[] = [];
    // The workspace root, from any indexed file whose workspace-relative path is known: the diagrams' source mapper is built from it.
    let root: string | undefined;
    for (const u of ctx.index.uris()) {
      const rel = ctx.uriToPath(u);
      if (rel !== undefined && u.endsWith(rel)) { root = u.slice(0, u.length - rel.length); break; }
    }
    if (ctx.diagrams) for (const d of await ctx.diagrams.list()) {
      if (!d.doc) continue;
      try {
        const sourceOf = root !== undefined ? makeSourceMapper(root, root.replace(/\/+$/, "") + "/" + d.path) : (await ctx.diagrams.read(d.path)).sourceOf;
        entries.push({ key: d.path, doc: d.doc, sourceOf });
      } catch {
        // A diagram that cannot be read shows nothing; the others are still listed.
      }
    }
    const hits = shownIn(ctx.index, el, entries);
    return json({
      element: qn,
      diagrams: hits.flatMap((h) => (h.kind === "diagram" ? [{ path: h.key, itemId: h.itemId }] : [])),
      tables: hits.flatMap((h) => (h.kind === "table" ? [{ kind: "requirements", scope: h.scope }] : [])),
    });
  },
};

export const queryToolDefinitions: readonly ToolDefinition[] = [relatedElementsTool, shownInTool];
