/**
 * The physical-model tools (add-logical-physical-model, D179). They are implemented in Rust (crate
 * `sysml-physical`, served by the SysML server and `sysml mcp`); there is no TypeScript implementation,
 * so these definitions only publish the schema. The routing layer sends them to the server.
 */
import { ToolError, type ToolDefinition } from "./types.js";

const rustOnly = (name: string) => (): never => {
  throw new ToolError(`${name} runs in the SysML server (Rust core). It is not available with sysml.core = typescript.`);
};

const project = { type: "string", minLength: 1, maxLength: 1000, description: "Workspace-relative folder that holds sysml.toml (for example architecture). Default: the workspace folder." } as const;

const extractTool: ToolDefinition = {
  name: "sysml_physical_extract",
  description:
    "Generate the physical SysML model from source code (Python, TypeScript, Rust): a `part` per module and an `action` per public entry point, each with @CodeRef { path; symbol; language; }, plus import and best-effort call dependencies. " +
    "Same as `sysml physical extract`. Settings come from the [physical] table of the project's sysml.toml. The output (default physical/model.sysml, with the Physical.sysml metadata library beside it) is generated: never edit it, regenerate. " +
    "Elements keep their e_ IDs (and so their allocations) when a symbol only moved or was renamed; symbols that disappeared are reported in `removed`. `check: true` writes nothing and reports whether the files would change. " +
    "Returns JSON: out, library, elements, changed, written, reused (moved or renamed symbols that kept their ID), removed, diagnostics. Not available in an untrusted workspace unless `check` is true.",
  inputSchema: {
    type: "object",
    properties: {
      project,
      source: { type: "string", minLength: 1, maxLength: 1000, description: "Workspace-relative source folder; @CodeRef paths are relative to it. Default: the project folder, using `roots` of [physical]." },
      languages: { type: "array", items: { type: "string", enum: ["python", "typescript", "rust"] }, description: "Languages to read. Default: `languages` of [physical]." },
      out: { type: "string", minLength: 1, maxLength: 1000, description: "Output file relative to the project folder. Default physical/model.sysml." },
      package: { type: "string", minLength: 1, maxLength: 200, description: "Name of the generated package. Default PhysicalModel." },
      check: { type: "boolean", description: "Write nothing; report whether the generated files would change." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  handler: rustOnly("sysml_physical_extract"),
};

const checkTool: ToolDefinition = {
  name: "sysml_physical_check",
  description:
    "Report drift between the hand-written logical model, the allocation file and the generated physical model (same findings as `sysml physical check` and `sysml validate`). " +
    "Codes: physical-unallocated-function (error: a logical action has no allocation), physical-untraced-element (warning, error with `untraced = \"error\"`: a physical part or action traces to no logical element and is not infrastructure), " +
    "physical-allocation-removed (error: an allocation targets a symbol that is gone; names the symbol and path), physical-allocation-source-missing, physical-allocation-format, and with `architecture-check = true` in [physical] physical-interface-unrealized and physical-architecture-violation (warnings). " +
    "Allocations are `@Allocation { source = \"e_..\"; target = \"e_..\"; }` elements in a .sysml file, keyed by the e_ IDs of .sysml/ids.json (run `sysml index` first so hand-written elements have IDs). " +
    "Returns JSON: files, summary { errors, warnings } and diagnostics [{ file, range, severity, code, message }]. Read-only.",
  inputSchema: {
    type: "object",
    properties: { project },
    additionalProperties: false,
  },
  readOnly: true,
  handler: rustOnly("sysml_physical_check"),
};

const allocateTool: ToolDefinition = {
  name: "sysml_physical_allocate",
  description:
    "Allocate a logical function or component to physical elements, or remove the allocation (same as `sysml physical allocate`). Writes the D176 format into the project's allocation file (default allocations.sysml), sorted and idempotent: an allocation that already exists is reported in `unchanged`. " +
    "`logical` is a qualified name or e_ ID. Each `physical` entry is `path[::symbol]` (a module, or an entry point of it, as in @CodeRef), a qualified name of the generated model, an e_ ID, or a glob over paths such as `src/dodaf/**` that allocates to every module and entry point under it (one entry instead of one per module; a glob that matches nothing is a physical-allocation-glob-empty warning in check). " +
    "A short symbol (`src/parser/parse.ts::parse`) works when it is unambiguous; a glob may use `{a,b}` lists, `!GLOB` entries exclude paths from the globs of the same call, `globs` or a `glob:` prefix force a glob even without wildcards, and `batch` allocates many logical elements in one call (one read and write of the file). " +
    "Run `sysml index` and `sysml physical extract` first so the elements have IDs in .sysml/ids.json. Returns JSON: file, changed, added, removed, unchanged, total, written. Not available in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      project,
      logical: { type: "string", minLength: 1, maxLength: 1000, description: "Logical element: qualified name or e_ ID." },
      physical: { type: "array", items: { type: "string", minLength: 1, maxLength: 1000 }, description: "Physical elements: path[::symbol], qualified name, e_ ID or a glob such as src/dodaf/**." },
      globs: { type: "array", items: { type: "string", minLength: 1, maxLength: 1000 }, description: "Globs that are always globs, even without wildcards (for example esbuild.mjs)." },
      batch: {
        type: "array",
        items: {
          type: "object",
          properties: {
            logical: { type: "string", minLength: 1, maxLength: 1000 },
            physical: { type: "array", items: { type: "string", minLength: 1, maxLength: 1000 } },
            globs: { type: "array", items: { type: "string", minLength: 1, maxLength: 1000 } },
          },
          required: ["logical"],
          additionalProperties: false,
        },
        description: "More requests, each { logical, physical, globs }, applied together with the ones above.",
      },
      remove: { type: "boolean", description: "Remove the allocations instead of adding them." },
      file: { type: "string", minLength: 1, maxLength: 1000, description: "Allocation file relative to the project folder. Default allocations.sysml." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  handler: rustOnly("sysml_physical_allocate"),
};

export const physicalToolDefinitions: readonly ToolDefinition[] = [extractTool, allocateTool, checkTool];
