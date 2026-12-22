/** The DoDAF generator tool. Transport-free; files and diagrams are reached through the context. */
import { isLibraryUri } from "../shared/model/library-uri.js";
import { projectName, projectNameOf, projectOf, readerFor, readerOfProject, type ModelReader } from "../shared/model/reader.js";
import { DEFAULT_FOLDER, generateDocument, validateFolder } from "./generate.js";
import { rootCandidates } from "./command-flow.js";
import { VIEW_IDS } from "./mapping.js";
import { ToolError, type ToolContext, type ToolDefinition } from "../agent-tools/types.js";

const GAP_CAP = 200;

/** The workspace-relative folder of the project a file belongs to; undefined with one project, or for a project that is the workspace folder. */
function projectFolder(ctx: ToolContext, uri: string): string | undefined {
  const root = projectOf(ctx.index, uri)?.replace(/\\/g, "/").replace(/\/+$/, "");
  const path = ctx.uriToPath(uri);
  if (root === undefined || path === undefined) return undefined;
  const inside = decodeURIComponent(uri.replace(/^file:\/\//, "")).split(`${root}/`)[1];
  return inside !== undefined && path.endsWith(`/${inside}`) ? path.slice(0, -inside.length - 1) : undefined;
}

const generate: ToolDefinition = {
  name: "sysml_dodaf_generate",
  description:
    "Generate a DoDAF 2.02 architecture description document from the model under `root` (a package or element, by qualified name). The returned views have unique ids; the SV-1 structure diagrams are entries with id SV-1-Structure (note names the diagram). views: [SV-1] selects both. Views are selected from DoDAF metadata annotations (see the DoDAF library: command sysml.dodaf.addLibrary, \"SysML: Add DoDAF Library\", or call this tool with `addLibrary: true`). " +
    "Table views (AV-1, AV-2, CV-1, OV-4, OV-5a, SV-5a, StdV-1, DIV-2) are written as Markdown tables; diagram views (CV-2, OV-1, OV-2, OV-5b, OV-6c, SV-1, SV-2, SV-4, SV-10c) get a diagram beside the root's source file, named <Name>-<VIEW>.sysmld, created if missing and reused if present (an existing .sysmld is never rewritten), " +
    "and an image rendered by the diagram view into <folder>/images/. OV-1 uses the picture named by @OV1Graphic { path } (workspace-relative) instead of a drawing when present. If the diagram view cannot draw, the tables are still written and the diagram sections say so. " +
    "The document is <folder>/<RootName>.md (default folder docs/dodaf; a document this tool wrote, and its images, are replaced; any other existing file there is refused unless `overwrite: true`; diagrams are never overwritten). With `plan: true` nothing is created or written: the result lists what would be produced. " +
    "Returns JSON: document path, per-view status (written, empty, skipped, planned) with diagram and image paths (on a refresh, `reloaded: true` when an open diagram was recreated and reloaded, `kept: true` when one with unsaved changes was kept), `gaps` (model problems found in the tables) and `missing` (annotation definitions no element uses, per view): fix these and run again. With `addLibrary: true` (and no `root`) the tool only copies DoDAF.sysml into the workspace root, never overwriting an existing file, and returns {library: \"copied\"|\"exists\", path}. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      root: { type: "string", minLength: 1, maxLength: 4096, description: "Qualified name of the architecture root, e.g. Mission. Default: the workspace's only top-level package." },
      folder: { type: "string", minLength: 1, maxLength: 1000, description: `Workspace-relative output folder. Default ${DEFAULT_FOLDER}.` },
      views: { type: "array", items: { type: "string", enum: [...VIEW_IDS] }, description: "View ids to produce. Default: all 17. A run with views updates only those sections of an existing document written by this tool and keeps the others; a document this tool did not write is refused unless overwrite is given." },
      format: { type: "string", enum: ["svg", "png"], description: "Image format for diagram views. Default svg." },
      overwrite: { type: "boolean", description: "Replace <folder>/<RootName>.md and images that were not written by this tool. Default false: such files make the call fail." },
      refresh: { type: "boolean", description: "Recreate the diagram files this call plans (<Root>-<VIEW>.sysmld) from the current model even when they exist, so model changes show; hand-made layout in those files is lost. A diagram open in an editor is recreated and its editor reloaded when it has no unsaved changes, and kept (with a gap) when it has. Default false: existing diagrams are never rewritten." },
      addLibrary: { type: "boolean", description: "Copy DoDAF.sysml into the workspace root (never overwrites) instead of generating; `root` is not needed." },
      title: { type: "string", minLength: 1, maxLength: 200, description: "Document title (the top heading). Default: the root package name followed by \"DoDAF Architecture Description\"." },
      diagramLinks: { type: "string", enum: ["sysmld", "svg", "both"], description: "How the document links each diagram view: `sysmld` (the live diagram file, drawn read-only by VS Code's Markdown preview), `svg` (the static image only) or `both` (the diagram, with the static image as a plain link under it). Default both." },
      plan: { type: "boolean", description: "Only report what would be produced and the gaps; write nothing." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const files = ctx.dodaf;
    if (!files) throw new ToolError("DoDAF generation is not available in this session.");
    const given = typeof input.project === "string" ? input.project : undefined;
    const own = ctx.index.uris().find((u) => !isLibraryUri(u) && projectOf(ctx.index, u) !== undefined);
    if (given !== undefined && own !== undefined && projectNameOf(ctx.index, given) === undefined) throw new ToolError(`"${given}" does not name exactly one open project.`);
    if (input.addLibrary === true) {
      if (!files.isTrusted()) throw new ToolError("This workspace is not trusted, so the DoDAF library cannot be added. Ask the user to trust the workspace.");
      if (!files.libraryText) throw new ToolError("The DoDAF library is not available in this session.");
      // With several projects names do not reach the others, so the library goes into the one that needs it.
      if (own !== undefined && given === undefined) throw new ToolError("The workspace has several projects: pass `project`, the one to add the DoDAF library to.");
      const member = given === undefined || own === undefined ? undefined : readerOfProject(ctx.index, given).uris().find((u) => !isLibraryUri(u) && readerFor(ctx.index, u) === readerOfProject(ctx.index, given));
      const folder = member === undefined ? undefined : projectFolder(ctx, member);
      const path = folder !== undefined ? `${folder}/DoDAF.sysml` : "DoDAF.sysml";
      if (await files.exists(path)) return { text: JSON.stringify({ library: "exists", path }) };
      await files.writeText(path, await files.libraryText());
      return { text: JSON.stringify({ library: "copied", path }) };
    }
    const rootGiven = typeof input.root === "string" && input.root !== "";
    const plan = input.plan === true;
    if (!plan && !files.isTrusted())
      throw new ToolError("This workspace is not trusted, so the DoDAF generator is disabled. Ask the user to trust the workspace (Workspace Trust) to allow it. `plan: true` still works.");
    let folder = typeof input.folder === "string" ? input.folder.replace(/\/+$/, "") : DEFAULT_FOLDER;
    const bad = validateFolder(folder);
    if (bad) throw new ToolError(`Invalid folder "${folder.slice(0, 100)}": ${bad}.`);
    await ctx.readerReady?.();
    // A plan reports the gaps of the files as they are now: wait for the server to hold what is on disk and in the editors.
    await ctx.index.settled(undefined, true);
    // With several projects the document is made from one: the `project` argument, else the one that has the root (D244).
    let index: ModelReader = readerOfProject(ctx.index, given);
    // Without `root` the workspace's single top-level package is the root (#709).
    let qn = rootGiven ? (input.root as string) : "";
    if (!rootGiven) {
      const roots = rootCandidates(index);
      if (roots.length !== 1)
        throw new ToolError(`\`root\` is required unless \`addLibrary\` is true${roots.length ? `: the workspace has ${roots.length} top-level packages (${roots.slice(0, 8).join(", ")}), name one` : " (the workspace has no top-level package)"}.`);
      qn = roots[0]!;
    }
    const found = index.findByQualifiedName(qn);
    const root = found[0];
    if (found.length > 1 && given === undefined && new Set(found.map((e) => projectOf(index, e))).size > 1)
      throw new ToolError(`"${qn}" exists in more than one project (${[...new Set(found.map((e) => projectOf(index, e)))].join(", ")}): pass \`project\`.`);
    if (root) index = readerFor(index, root);
    if (!root) throw new ToolError(`No element with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
    if (isLibraryUri(root.uri)) throw new ToolError(`"${qn}" is standard library content and cannot be the architecture root.`);
    // The diagrams it writes resolve in the project that holds them (D243), so the document goes into the project of the root.
    const inside = projectFolder(ctx, root.uri);
    if (inside !== undefined) {
      if (typeof input.folder !== "string") folder = `${inside}/${folder}`;
      else if (folder !== inside && !folder.startsWith(`${inside}/`)) throw new ToolError(`"${folder}" is outside project ${projectName(ctx.index, root)}, which "${qn}" belongs to: its diagrams would not resolve there. Give a folder under ${inside}/.`);
    }
    const views = input.views as string[] | undefined;
    const report = await generateDocument({
      index,
      root,
      folder,
      ...(views ? { views } : {}),
      imageFormat: input.format === "png" ? "png" : "svg",
      plan,
      ...(input.overwrite === true ? { overwrite: true } : {}),
      ...(typeof input.title === "string" && input.title.trim() ? { title: input.title.trim() } : {}),
      ...(input.refresh === true ? { refresh: true } : {}),
      ...(input.diagramLinks === "sysmld" || input.diagramLinks === "svg" ? { diagramLinks: input.diagramLinks } : {}),
      uriToPath: ctx.uriToPath,
      files,
      ...(ctx.diagrams ? { diagrams: ctx.diagrams } : {}),
    });
    const gaps = report.gaps.slice(0, GAP_CAP);
    return { text: JSON.stringify({ ...report, gaps, ...(report.gaps.length > gaps.length ? { gapsTruncated: report.gaps.length } : {}) }, null, 2) };
  },
};

export const dodafToolDefinitions: readonly ToolDefinition[] = [generate];
