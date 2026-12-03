/** The find-and-replace tool (D101 to D103). Transport-free; it calls the same `ModelService` operation as the command. */
import { previewFindReplace, type FindReplaceOptions } from "../edit/index.js";
import { ok, editing, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

/** Items listed in a preview; the count is always complete. */
export const FIND_REPLACE_ITEM_CAP = 200;

const findReplace: ToolDefinition = {
  name: "sysml_find_replace",
  description:
    "Find and replace text in the model. By default (`scope: names`) only element NAMES are replaced, each through the rename logic (every reference to a renamed element and every diagram file that refers to it is updated, names are quoted when needed). " +
    "`scope: documentation` replaces only the text inside `doc` comments (never names, keywords or comment delimiters; the comment terminator in the replacement is escaped). `scope: both` does both; documentation is opt-in. " +
    "Matching is case-insensitive unless `matchCase`; `wholeWord` matches whole words only. Read-only library files and files with syntax errors are skipped. " +
    "Without `apply: true` it only returns a PREVIEW: `items` (kind, element, file, line, old, new; at most 200, `count` is complete) and changes nothing. With `apply: true` it applies ALL changes as one edit, saved at once and undone in one step, and returns the usual edit result with `replaced` (the number of changes). " +
    "Refused, with the clashes listed and nothing changed, when a new name would collide with a sibling or with another replaced name, when it would change what another reference resolves to, and in an untrusted workspace (apply only). Preview first, then apply.",
  inputSchema: {
    type: "object",
    properties: {
      find: { type: "string", minLength: 1, maxLength: 1000, description: "Text to find (plain text, not a pattern)." },
      replace: { type: "string", maxLength: 1000, description: "Replacement text; may be empty. Names must stay a single line." },
      scope: { type: "string", enum: ["names", "documentation", "both"], description: "What to replace. Default names." },
      matchCase: { type: "boolean", description: "Case-sensitive match. Default false." },
      wholeWord: { type: "boolean", description: "Match whole words only. Default false." },
      apply: { type: "boolean", description: "Apply the replace. Default false: return the preview only." },
    },
    required: ["find", "replace"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const o: FindReplaceOptions = {
      find: input.find as string,
      replace: input.replace as string,
      scope: (input.scope as FindReplaceOptions["scope"] | undefined) ?? "names",
      matchCase: input.matchCase === true,
      wholeWord: input.wholeWord === true,
    };
    const path = (uri: string) => ctx.uriToPath(uri) ?? uri;
    if (input.apply === true) {
      const ed = editing(ctx);
      const pre = await ed.service.previewFindReplace(o);
      if (!pre.ok) throw new ToolError(`${pre.reason}${pre.clashes?.length ? ` Clashes: ${pre.clashes.slice(0, 10).join(" ")}` : ""} No files were changed.`);
      if (pre.items.length === 0) throw new ToolError(`Nothing to replace: no match for "${o.find}" in the files that can be edited. No files were changed.`);
      const r = ok(await ed.service.findReplace(o));
      return summary(ctx, r, { replaced: pre.items.length, applied: true });
    }
    const pre = ctx.edits ? await ctx.edits.service.previewFindReplace(o) : previewFindReplace(ctx.index, o);
    if (!pre.ok) throw new ToolError(`${pre.reason}${pre.clashes?.length ? ` Clashes: ${pre.clashes.slice(0, 10).join(" ")}` : ""} Nothing would be changed.`);
    const items = pre.items.slice(0, FIND_REPLACE_ITEM_CAP).map((i) => ({ kind: i.kind, element: i.element, file: path(i.uri), line: i.line + 1, old: i.oldText, new: i.newText }));
    return {
      text: JSON.stringify(
        {
          applied: false,
          count: pre.items.length,
          items,
          ...(pre.items.length > items.length ? { truncated: true } : {}),
          skippedReadOnly: pre.skippedReadOnly,
          note: pre.items.length ? "Nothing was changed. Call again with apply: true to apply all of these as one edit." : "Nothing matches.",
        },
        null,
        2,
      ),
    };
  },
};

export const findReplaceToolDefinitions: readonly ToolDefinition[] = [findReplace];
