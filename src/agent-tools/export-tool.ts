/** The package export tool (D118, #65). Transport-free; it calls the same `ModelService.exportPackage` as the tree command. */
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type ToolDefinition } from "./types.js";

const exportPackage: ToolDefinition = {
  name: "sysml_export_package",
  description:
    "Export a package to its own new .sysml file. `mode: \"move\"` (default) removes the declaration from its file; `mode: \"copy\"` leaves it (only for a nested package: a copy of a top-level package would declare it twice). " +
    "A nested package becomes a top-level package of the new file; references elsewhere that were written through its old owner (`Top::Sub::Car`) are rewritten to `Sub::Car`, and `private import <old owner>::*;` is added to the new file when the package uses names of its old owner. " +
    "Refused, with nothing changed, when a reference could not be kept valid, for library or read-only content, a package that is not a package, a new file that exists or does not end in .sysml, a nested package whose name is already a top-level package, files with syntax errors and an untrusted workspace. " +
    "`file` is the workspace-relative path of the new file (a bare name goes beside the package's file). Saved at once; one undo step removes the new file again. Returns JSON with `filesChanged` (the new file included).",
  inputSchema: {
    type: "object",
    properties: {
      package: { type: "string", minLength: 1, description: "Qualified name of the package to export." },
      file: { type: "string", minLength: 1, description: "Path of the new .sysml file, workspace-relative; a bare name is created beside the package's file." },
      mode: { type: "string", enum: ["move", "copy"], description: "move (default) or copy." },
    },
    required: ["package", "file"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    if (typeof input.package !== "string" || typeof input.file !== "string") throw new ToolError("Give `package` (qualified name) and `file` (path of the new .sysml file).");
    const t = locate(ctx, ed, input.package, "package");
    const refusal = ed.service.refuseIfInherited(t, "exported");
    if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    if (/^([/\\]|[A-Za-z]:)/.test(input.file) || input.file.includes("\\") || input.file.split("/").some((seg) => seg === "..")) throw new ToolError("`file` must be a path inside the workspace: no `..` segments and not absolute. No files were changed.");
    const mode = input.mode === "copy" ? "copy" : "move";
    const uri = t.element.uri;
    const encode = (p: string) => p.split("/").map(encodeURIComponent).join("/");
    let target: string;
    if (!input.file.includes("/")) {
      target = uri.slice(0, uri.lastIndexOf("/") + 1) + encodeURIComponent(input.file);
    } else {
      const rel = ctx.uriToPath(uri);
      const enc = rel === undefined ? undefined : encode(rel);
      if (enc === undefined || !uri.endsWith(enc)) throw new ToolError("The package's file is not inside the workspace, so a workspace-relative path cannot be used; give a bare file name.");
      target = uri.slice(0, uri.length - enc.length) + encode(input.file.replace(/^\/+/, ""));
    }
    const r = ok(await ed.service.exportPackage(t.element, { targetUri: target, mode }));
    return summary(ctx, r, { exported: input.package, mode, file: input.file });
  },
};

export const exportToolDefinitions: readonly ToolDefinition[] = [exportPackage];
