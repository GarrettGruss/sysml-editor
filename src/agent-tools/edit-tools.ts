/**
 * The model-editing tools: create, delete, rename and change elements, create connections and
 * satisfy relationships. Transport-free. They call the same `ModelService` operations as the tree
 * and the diagram editor, so an agent and a person making the same edit produce the same text.
 */
import { SYSML_KEYWORDS } from "../shared/model/keywords.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import { unquoteName } from "../shared/model/names.js";
import { virtualNode } from "../shared/model/behavior.js";
import { type Element } from "../shared/model/types.js";
import { isCode, tokenize } from "../edit/text.js";
import { selectByMetadata } from "../dodaf/library.js";
import { resolveReference, statementFingerprint } from "../diagram/resolve.js";
import type { OpFailure, OpOk, OpResult, Properties, Target } from "../model-service/service.js";
import { relationshipKinds, type MetadataSpec, type MetadataValue } from "../edit/index.js";
import { CREATABLE_KINDS, USAGE_KINDS } from "../model-service/kinds.js";
import { ToolError, type EditContext, type JsonSchema, type ToolContext, type ToolDefinition } from "./types.js";

export function staleCheck(ctx: ToolContext, el: Element, index: number | undefined, fingerprint: string | undefined): void {
  if (fingerprint !== undefined && fingerprint !== statementFingerprint(ctx.index, el, index ?? 0))
    throw new ToolError("That statement is no longer the one that was read (the model changed since the locator was listed). Read the diagram again with sysml_read_diagram and use the new locator and fingerprint. Nothing was changed.");
}

/** The names of a dotted path (`operating.'high speed'`), read with the lexer so a quoted name may contain dots; empty when it is not a plain path. */
export function dottedPath(text: string): string[] {
  const toks = tokenize(text).filter(isCode);
  const names: string[] = [];
  for (const [i, t] of toks.entries()) {
    if (i % 2 === 1) {
      if (t.text !== ".") return [];
    } else names.push(unquoteName(t.text));
  }
  return toks.length % 2 === 1 ? names : [];
}

const json = (v: unknown) => ({ text: JSON.stringify(v, null, 2) });

/** The kinds `sysml_create_relationship` accepts (also the palette kinds that are not creatable elements). */
export const RELATIONSHIP_KINDS = ["connection", "interface", "binding", "subsetting", "specialization", "dependency", "satisfy", "verify", "derivation", "succession", "transition", "message", "allocate", "flow", "include"] as readonly string[];

export function editing(ctx: ToolContext): EditContext {
  if (!ctx.edits) throw new ToolError("Model editing is not available in this session.");
  if (!ctx.edits.isTrusted())
    throw new ToolError("This workspace is not trusted, so model edits are disabled. Ask the user to trust the workspace (Workspace Trust) to allow them. Reading with sysml_get_element and sysml_get_element_tree still works.");
  return ctx.edits;
}

function pathOf(ctx: ToolContext, uri: string): string {
  return ctx.uriToPath(uri) ?? uri;
}

export function locate(ctx: ToolContext, ed: EditContext, qn: string, what: string): Target {
  const t = ed.service.find(qn);
  if (!t) throw new ToolError(`No ${what} with qualified name "${qn}". Use sysml_get_element_tree to find qualified names.`);
  if (isLibraryUri(t.element.uri)) throw new ToolError(`"${qn}" is standard library content, which is read-only.`);
  return t;
}

/** An actionable error for a refused or failed operation. */
function refused(r: OpFailure): ToolError {
  return new ToolError(r.reason + (r.goToDefinition ? ` (The declaring element is ${r.goToDefinition.name}.)` : "") + " No files were changed.");
}

export function ok(r: OpResult): OpOk {
  if (!r.ok) throw refused(r);
  return r;
}

async function diagramTarget(ctx: ToolContext, ed: EditContext, input: Record<string, unknown>): Promise<{ uri: string; path: string } | undefined> {
  if (typeof input.diagram !== "string") return undefined;
  return { uri: await ed.diagramUri(input.diagram), path: input.diagram };
}

/** DoDAF allocates a function to an activity (or to a system), never an activity to a function (#216). */
function allocateDirectionWarning(ctx: ToolContext, source: Element, target: Element): string | undefined {
  const activities = selectByMetadata(ctx.index, "OperationalActivity");
  const functions = selectByMetadata(ctx.index, "SystemFunction");
  if (!activities.includes(source) || !functions.includes(target)) return undefined;
  return "The source is an @OperationalActivity and the target an @SystemFunction. DoDAF (SV-5a) expects `allocate <system function> to <operational activity>` (or to the system that performs it); this allocation was written as asked, but the direction is probably reversed. Delete it and create it again with source and target swapped.";
}

export function summary(ctx: ToolContext, r: OpOk, extra: Record<string, unknown> = {}) {
  const unsaved = r.saveError?.unsaved ?? [];
  const saved = r.files.filter((u) => !unsaved.includes(u));
  const problems = r.diagramProblems;
  const notUpdated = [...(problems?.failed ?? []), ...(problems?.skipped ?? []), ...(r.diagramsChangedMeanwhile ?? [])];
  const paths = (us: readonly string[]) => us.map((u) => pathOf(ctx, u));
  return json({
    description: r.description,
    filesChanged: paths(r.files),
    ...(unsaved.length ? { filesSaved: paths(saved), filesNotSaved: paths(unsaved) } : {}),
    ...(r.diagramFiles.length ? { diagramFilesChanged: paths(r.diagramFiles) } : {}),
    ...(notUpdated.length ? { diagramFilesNotUpdated: paths(notUpdated) } : {}),
    ...extra,
    note: unsaved.length
      ? `The edit WAS applied to ${paths(r.files).join(", ")}, but ${paths(unsaved).join(", ")} could not be saved and still ${unsaved.length === 1 ? "has" : "have"} the change as unsaved edits in VS Code${saved.length ? `; ${paths(saved).join(", ")} ${saved.length === 1 ? "was" : "were"} saved` : ""}. The file${unsaved.length === 1 ? "" : "s"} on disk ${unsaved.length === 1 ? "does" : "do"} not contain the change yet. The user was told and can save with Save All; do not repeat the edit. The user can undo it with Ctrl+Z.`
      : "The .sysml files were changed and saved. The user can undo the edit in one step with Ctrl+Z.",
  });
}

function placementNote(ctx: ToolContext, r: OpOk, target: { path: string } | undefined) {
  return target ? { diagram: { path: target.path, placed: r.diagramFiles.some((u) => pathOf(ctx, u) === target.path) || r.diagramChange !== undefined } } : {};
}

/** Every kind that can be added somewhere; the service checks the kind against the owner (`allowedChildKinds`). */
const KINDS = [...CREATABLE_KINDS];

const diagramProp = { type: "string" as const, description: "Optional workspace-relative path of a .sysmld diagram to place the new element on (as a node, or an edge for a relationship). The diagram file is updated on top of its last saved state; pending layout in an open diagram stays unsaved." };

/** The `metadata` input: usages of metadata definitions written as `#Tag` or `@Annotation { attr = value; }`. */
const metadataProp: JsonSchema = {
  type: "array",
  description: "Metadata usages to add: each { name: metadata definition (qualified name or name), hash?: true for a #Tag prefix (no values) instead of an @Annotation body member, values?: { attribute: value } }. A value is a string (written quoted), number, boolean, or { raw: \"source text\" } for an enum literal, reference or expression.",
  items: {
    type: "object",
    properties: {
      name: { type: "string", minLength: 1 },
      hash: { type: "boolean" },
      values: { type: "object", additionalProperties: true },
    },
    required: ["name"],
    additionalProperties: false,
  },
};

function metadataInput(v: unknown): MetadataSpec[] | undefined {
  if (v === undefined) return undefined;
  if (!Array.isArray(v)) throw new ToolError("`metadata` must be a list of { name, hash?, values? }.");
  return v.map((m) => {
    const o = m as { name?: unknown; hash?: unknown; values?: unknown };
    if (typeof o?.name !== "string" || o.name === "") throw new ToolError("Each metadata entry needs a `name`.");
    return { name: o.name, ...(o.hash === true ? { hash: true } : {}), ...(o.values && typeof o.values === "object" ? { values: o.values as NonNullable<MetadataSpec["values"]> } : {}) };
  });
}

const valueProp: JsonSchema = { description: "Value of an attribute usage (`attribute id = \"x\";`): a string (quoted by the tool: do not add quotes), number, boolean, or { raw: \"source text\" } for an enum literal, reference or expression." };

function valueInput(v: unknown): MetadataValue | undefined {
  if (v === undefined || v === null) return undefined;
  if (typeof v === "string" || typeof v === "number" || typeof v === "boolean") return v;
  if (typeof v === "object" && typeof (v as { raw?: unknown }).raw === "string") return { raw: (v as { raw: string }).raw };
  throw new ToolError("`value` must be a string, number, boolean or { raw: \"source text\" }.");
}

// ------------------------------------------------------------------ sysml_create_element

const createElement: ToolDefinition = {
  name: "sysml_create_element",
  description:
    "Create a new element in the model by inserting its declaration into the owner's .sysml source, exactly as the diagram palette and the tree's Add Child do (minimal text edit, indentation copied, a body created when the owner ends in `;`). " +
    "`owner` is the qualified name of the package, definition or usage to add it to (a feature a usage only inherits cannot be the owner; add to the usage itself). `kind` is one of: " + KINDS.join(", ") + ". " +
    "`state` and `state def` add states (inside a state or state definition they are nested states); `fork`, `join`, `decide` and `merge` add control nodes and are only allowed inside an action or action definition: give them a name, because successions refer to nodes by name. `start` and `done` add the action's start node (`first start;`, first in the body) and done node (`then done;`, last; it needs a node to follow), once each, only inside an action or action definition, and take no `name`; inside a state or state definition, `start` writes `entry; then <target>;` (`target` is the state it leads into, default the only or first state) and `done` writes `then done;` after the last state. `exhibit state` adds `exhibit state <name>;` to a part or part definition (a State Transition View can be made from it); entry, do and exit actions of a state are changed with sysml_state_action. " +
    "Optional `value` for an attribute (`attribute id = \"NENA-i3\";`), `type` (qualified name or name of a definition of the matching kind; an import is added when needed; a bare scalar name such as `String`, `Integer`, `Real` or `Boolean` resolves to `ScalarValues::String` etc. when nothing else has that name, with the import added), `multiplicity` (e.g. 0..1 or *), `shortName` and `documentation`. " +
    "`ref: true` adds a reference usage (`ref item standard : Standards::IetfSip;`) that cites an element instead of owning one: give `type` as the cited element's definition. `metadata` adds metadata usages in the same edit (`#Capability` prefixes and `@Vision { text = \"...\"; }` annotations). " +
    "With `diagram`, a node for the new element is also placed on that diagram. The edit is applied directly, the file is saved, and the user can undo it in one step. " +
    "Returns JSON with the new element's qualifiedName, the files changed and (with `diagram`) the placement. Refused for files with syntax errors, in an untrusted workspace and for names that already exist in the owner. Not for deleting (sysml_delete_element) or changing (sysml_set_element_properties).",
  inputSchema: {
    type: "object",
    properties: {
      owner: { type: "string", minLength: 1, description: "Qualified name of the element to add to, e.g. VehicleModel::Vehicle." },
      kind: { type: "string", enum: KINDS, description: "What to create." },
      name: { type: "string", minLength: 1, description: "Name of the new element (quoted automatically when it needs quotes)." },
      type: { type: "string", description: "Type of a usage: qualified name or name of a definition, e.g. Engine or Powertrain::Engine." },
      multiplicity: { type: "string", description: "Multiplicity of a usage, e.g. 4, 0..1 or *." },
      direction: { type: "string", enum: ["in", "out", "inout"], description: "Direction of a port, item or attribute usage, written before the kind (`in item parcel : Parcel;`)." },
      target: { type: "string", description: "start of a state: the name of the state it leads into." },
      shortName: { type: "string", description: "Short name, written as <shortName>." },
      documentation: { type: "string", description: "Documentation text, written as a doc comment." },
      ref: { type: "boolean", description: "Add a ref usage (`ref part x : T;`); usage kinds only." },
      metadata: metadataProp,
      value: valueProp,
      diagram: diagramProp,
    },
    required: ["owner", "kind"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const pseudo = input.kind === "start" || input.kind === "done";
    if (!pseudo && (typeof input.name !== "string" || input.name === "")) throw new ToolError("`name` is required for every kind except start and done.");
    const owner = locate(ctx, ed, input.owner as string, "owner element");
    const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
    if (refusal) throw refused(refusal);
    const target = await diagramTarget(ctx, ed, input);
    const spec = {
      kind: input.kind as string,
      ...(pseudo ? {} : { name: input.name as string }),
      ...(typeof input.type === "string" && input.type !== "" ? { type: input.type } : {}),
      ...(typeof input.multiplicity === "string" && input.multiplicity !== "" ? { multiplicity: input.multiplicity } : {}),
      ...(typeof input.shortName === "string" && input.shortName !== "" ? { shortName: input.shortName } : {}),
      ...(input.direction === "in" || input.direction === "out" || input.direction === "inout" ? { direction: input.direction as "in" | "out" | "inout" } : {}),
      ...(typeof input.target === "string" && input.target !== "" ? { target: input.target } : {}),
      ...(typeof input.documentation === "string" && input.documentation !== "" ? { documentation: input.documentation } : {}),
      ...(input.ref === true ? { ref: true } : {}),
      ...(metadataInput(input.metadata)?.length ? { metadata: metadataInput(input.metadata)! } : {}),
      ...(valueInput(input.value) !== undefined ? { value: valueInput(input.value)! } : {}),
    };
    if (spec.value !== undefined && spec.kind !== "attribute") throw new ToolError("`value` applies to attribute usages (kind attribute), not to " + spec.kind + ". To set a standard's id, create `attribute id = \"...\"` inside it: kind \"attribute\", name \"id\", owner the standard's item def (qualified name), value the text without quotes.");
    if (spec.ref && !USAGE_KINDS.includes(spec.kind)) throw new ToolError("`ref` applies to usage kinds only (part, port, attribute, item, ...).");
    const r = ok(await ed.service.addElement(owner.element, spec, { ...(owner.context ? { context: owner.context } : {}), ...(target ? { diagram: target.uri, placement: { diagram: target.uri } } : {}) }));
    return summary(ctx, r, { created: { qualifiedName: r.element?.qualifiedName, kind: spec.kind, ...(spec.name !== undefined ? { name: spec.name } : {}) }, ...(spec.name !== undefined && keywordNameWarning(spec.name) ? { warning: keywordNameWarning(spec.name) } : {}), ...placementNote(ctx, r, target) });
  },
};

/** A warning when a name is a SysML keyword and so is written quoted. */
export function keywordNameWarning(name: string): string | undefined {
  return SYSML_KEYWORDS.has(name) ? `"${name}" is a SysML keyword, so it is written quoted as '${name}' in the .sysml source; consider a different name.` : undefined;
}

// ------------------------------------------------------------------ sysml_delete_element

const deleteElement: ToolDefinition = {
  name: "sysml_delete_element",
  description:
    "Delete an element from the MODEL: its whole declaration (and the imports that point at it; with its body, owned members and attached documentation) is removed from the .sysml source and saved, and nodes for it are removed from every diagram file. " +
    "This is different from sysml_remove_from_diagram, which only removes a node from a diagram and leaves the model untouched. References to the deleted element elsewhere are not rewritten and will no longer resolve (check with sysml_validate); the result reports how many remain (`remainingReferences`) and where. " +
    "`element` is the qualified name; an unnamed relationship (succession, transition, message, dependency, satisfy, derivation, connection or allocation; it has no qualified name) is given as `statement` (an `import` statement too: ends [target], e.g. [\"Lib::*\"]), the `locator` that sysml_read_diagram or sysml_read_requirements_document lists for it ({ owner, kind, ends, index? }); an allocate statement has kind \"allocation\" (\"allocate\" is accepted) and its ends as written (`A::x` and `A.x` both match). " +
    "Deleting an action, state, control node or message also deletes the successions, transitions and flows that connect it, in the same edit (listed in `alsoDeleted`). A succession written as `then x;` inside a node declaration cannot be deleted on its own. " +
    "A feature that a usage only inherits from its definition (for example Model::vehicle1::engine, declared in Vehicle) cannot be deleted from the usage: the error names the declaring definition. " +
    "Applied directly; the user can undo it in one step. Refused for files with syntax errors and in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of the element to delete." },
      statement: {
        type: "object",
        description: "An unnamed relationship (succession, transition, message, dependency, satisfy, derivation, connection, allocation): its locator. For an allocate statement `kind` is \"allocation\" (\"allocate\" is accepted) and `ends` are as written, e.g. [\"A::x\", \"B.y\"].",
        properties: { owner: { type: "string", minLength: 1 }, kind: { type: "string", minLength: 1 }, ends: { type: "array", items: { type: "string" } }, index: { type: "integer", minimum: 0 }, fingerprint: { type: "string", description: "The `fingerprint` that sysml_read_diagram lists with the locator; the call is refused when the statement is no longer the one that was read." } },
        required: ["owner", "kind", "ends"],
        additionalProperties: false,
      },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    let t: Target;
    let label: string;
    if (input.statement !== undefined && input.element !== undefined) throw new ToolError("Give either `element` or `statement`, not both.");
    if (input.statement !== undefined && typeof input.statement === "object") {
      const { fingerprint, ...loc } = input.statement as { owner: string; kind: string; ends: string[]; index?: number; fingerprint?: string };
      const el = resolveReference({ locator: loc }, { sources: [] }, ctx.index);
      if (el) staleCheck(ctx, el, loc.index, fingerprint);
      if (!el) throw new ToolError(`No ${loc.kind} with ends [${(loc.ends ?? []).join(", ")}] in "${loc.owner}". Use the locator from sysml_read_diagram exactly as listed (an allocate statement has kind \"allocation\", or \"allocate\", and ends such as [\"A::x\", \"B.y\"] as written) (add \`index\` when several are alike).`);
      if (isLibraryUri(el.uri)) throw new ToolError("That statement is standard library content, which is read-only.");
      t = { element: el };
      label = `${loc.kind} ${loc.ends.join(" to ")} in ${loc.owner}`;
    } else if (typeof input.element === "string" && input.element !== "") {
      t = locate(ctx, ed, input.element, "element");
      label = input.element;
    } else throw new ToolError("Give `element` (a qualified name) or `statement` (the locator of an unnamed relationship).");
    const r = ok(await ed.service.deleteElement(t));
    return summary(ctx, r, {
      deleted: label,
      ...(r.description.includes(" and ") && /statement/.test(r.description) ? { alsoDeleted: r.description } : {}),
      ...(r.remainingReferences && (r.remainingReferences.unjudged ?? 0) > 0 ? { remainingMentionsNotChecked: r.remainingReferences.unjudged } : {}),
      ...(r.remainingReferences && r.remainingReferences.count > 0
        ? {
            remainingReferences: r.remainingReferences.count,
            remainingReferenceLocations: (r.remainingReferences.locations ?? []).map((l) => `${pathOf(ctx, l.uri)}:${l.line + 1}:${l.column + 1}`),
            warning: "References to the deleted element (or to elements it owned) remain and no longer resolve; fix or remove them (see sysml_validate).",
          }
        : {}),
    });
  },
};

// ------------------------------------------------------------------ sysml_rename_element

const renameElement: ToolDefinition = {
  name: "sysml_rename_element",
  description:
    "Rename an element: its declaration and every reference to it that resolves in the workspace (qualified references change only the matching segment; names are quoted when needed), and every diagram file that refers to it. " +
    "`element` is the qualified name, `newName` the new name (`name` is accepted as an alias; if both are given they must be equal). Returns JSON with the new qualifiedName, `referencesUpdated`, and `couldNotJudge` (mentions of the old name that the tool could not decide about, with a few locations: check them). " +
    "Refused when the new name clashes with another member, for inherited features (rename them in their definition), for files with syntax errors and in an untrusted workspace. Applied directly; one undo step for the user.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of the element to rename." },
      newName: { type: "string", minLength: 1, description: "The new name." },
      name: { type: "string", minLength: 1, description: "Alias for newName; if both are given they must be equal." },
    },
    required: ["element"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const t = locate(ctx, ed, input.element as string, "element");
    const newName = (input.newName ?? input.name) as string | undefined;
    if (newName === undefined) throw new ToolError("Give `newName` (or its alias `name`).");
    if (input.newName !== undefined && input.name !== undefined && input.newName !== input.name) {
      throw new ToolError("`newName` and `name` differ; give only one (they are aliases).");
    }
    const r = ok(await ed.service.rename(t, newName));
    return summary(ctx, r, {
      oldQualifiedName: input.element,
      qualifiedName: r.element?.qualifiedName,
      referencesUpdated: r.referencesUpdated ?? 0,
      couldNotJudge: r.unjudged?.count ?? 0,
      ...(keywordNameWarning(newName) ? { warning: keywordNameWarning(newName) } : {}),
      ...(r.skippedDiagrams?.length ? { diagramFilesNotUpdated: r.skippedDiagrams.map((u) => pathOf(ctx, u)) } : {}),
      ...(r.unjudged && (r.unjudged.count > 0 || r.unjudged.skippedDocuments.length > 0)
        ? { couldNotJudgeLocations: r.unjudged.locations.map((l) => `${pathOf(ctx, l.uri)}:${l.line + 1}:${l.column + 1}`), filesNotExamined: r.unjudged.skippedDocuments.map((u) => pathOf(ctx, u)) }
        : {}),
    });
  },
};

// ------------------------------------------------------------------ sysml_set_element_properties

const setProperties: ToolDefinition = {
  name: "sysml_set_element_properties",
  description:
    "Change properties of an element in its .sysml source: `name`, `shortName`, `type` (of a usage: qualified name or name of a definition or a usage; an import is added when needed), `multiplicity`, `documentation`, the `value` of an attribute (`attribute id = \"x\";`; a string value is quoted by the tool, so do not add quotes), and add (`addMetadata`) or remove (`removeMetadata`) metadata usages: `#Tag` prefixes (the metadata name may be unqualified when exactly one metadata def has it; an ambiguous name lists the candidates; one `private import Pkg::*;` is added per package, and the short name is written) and `@Annotation { attribute = value; }` members, for example `addMetadata: [{ name: \"Vision\", values: { text: \"...\" } }, { name: \"Capability\", hash: true }]`, `removeMetadata: [\"Vision\"]`. " +
    "Give only the properties to change; an empty string removes shortName, type, multiplicity or documentation. All changes are one edit. " +
    "A feature that a usage only inherits cannot be changed from the usage (the error names the declaring definition). Refused for files with syntax errors and in an untrusted workspace. Returns JSON with the files changed and the qualifiedName after the edit.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of the element." },
      name: { type: "string", minLength: 1, description: "New name (same as sysml_rename_element)." },
      shortName: { type: "string", description: "Short name; empty removes it." },
      type: { type: "string", description: "Type of a usage; empty removes it." },
      multiplicity: { type: "string", description: "Multiplicity, e.g. 4, 0..1 or *; empty removes it." },
      direction: { type: "string", enum: ["in", "out", "inout", ""], description: "Direction of a port, item or attribute usage; empty removes it." },
      documentation: { type: "string", description: "Documentation text; empty removes it." },
      value: { ...valueProp, description: "Value of an attribute usage (string, number, boolean or { raw: \"source text\" }); a string is quoted by the tool, do not add quotes; an empty string removes it." },
      addMetadata: metadataProp,
      removeMetadata: { type: "array", items: { type: "string", minLength: 1 }, description: "Names of metadata usages to remove (#Tag or @Annotation, written with or without the symbol)." },
    },
    required: ["element"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const t = locate(ctx, ed, input.element as string, "element");
    const props: Properties = {};
    if (typeof input.name === "string") props.name = input.name;
    for (const k of ["shortName", "type", "multiplicity", "documentation"] as const) if (typeof input[k] === "string") props[k] = input[k] === "" ? null : (input[k] as string);
    if (input.direction === "in" || input.direction === "out" || input.direction === "inout") props.direction = input.direction;
    else if (input.direction === "") props.direction = null;
    if (input.value !== undefined) props.value = input.value === "" ? null : valueInput(input.value)!;
    const add = metadataInput(input.addMetadata);
    if (add?.length) props.addMetadata = add;
    if (Array.isArray(input.removeMetadata) && input.removeMetadata.length) props.removeMetadata = input.removeMetadata.map(String);
    if (Object.keys(props).length === 0) throw new ToolError("Give at least one property to change: name, shortName, type, multiplicity, direction, documentation, value, addMetadata or removeMetadata.");
    const res = await ed.service.setProperties(t, props);
    // A no-op is not an error: the element already has these values.
    if (!res.ok && res.reason.startsWith("Nothing to change")) {
      return json({ description: "No change.", filesChanged: [], qualifiedName: t.element.qualifiedName, note: "Info: the element already has these values, so nothing was changed." });
    }
    const r = ok(res);
    return summary(ctx, r, {
      qualifiedName: r.element?.qualifiedName,
      ...(props.name !== undefined ? { referencesUpdated: r.referencesUpdated ?? 0, couldNotJudge: r.unjudged?.count ?? 0 } : {}),
    });
  },
};

// ------------------------------------------------------------------ sysml_repair_element

const repairElement: ToolDefinition = {
  name: "sysml_repair_element",
  description:
    "Repair an element or relationship in place, as one text edit. `op: \"convert\"` changes the kind keyword of `element` to `kind` (part def to item def, part to item, action to state; other conversions are refused with the reason, as are ones that would make a type or supertype disagree). " +
    "`op: \"replace\"` makes the declaration of `element` (a usage, a definition or a statement) refer to `with` instead of `from` (both qualified names; the same kind); an import is added when needed. " +
    "`op: \"reverse\"` swaps the two ends of a connection, binding, flow, dependency or succession (`element`, or `statement`, the locator that sysml_read_diagram lists). " +
    "Applied directly, saved, one undo step. Refused for files with syntax errors, inherited features and in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      op: { type: "string", enum: ["convert", "replace", "reverse"] },
      element: { type: "string", minLength: 1, description: "Qualified name of the element or relationship." },
      statement: {
        type: "object",
        description: "An unnamed statement: its locator. For an allocate statement `kind` is \"allocation\" (\"allocate\" is accepted) and `ends` are as written.",
        properties: { owner: { type: "string", minLength: 1 }, kind: { type: "string", minLength: 1 }, ends: { type: "array", items: { type: "string" } }, index: { type: "integer", minimum: 0 }, fingerprint: { type: "string" } },
        required: ["owner", "kind", "ends"],
        additionalProperties: false,
      },
      kind: { type: "string", description: "convert: the new kind, such as item def or item." },
      from: { type: "string", description: "replace: qualified name of the element now referenced." },
      with: { type: "string", description: "replace: qualified name of the element to reference instead." },
    },
    required: ["op"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    let t: Target;
    if (input.statement !== undefined && typeof input.statement === "object") {
      const { fingerprint, ...loc } = input.statement as { owner: string; kind: string; ends: string[]; index?: number; fingerprint?: string };
      const el = resolveReference({ locator: loc }, { sources: [] }, ctx.index);
      if (!el) throw new ToolError(`No ${loc.kind} with ends [${(loc.ends ?? []).join(", ")}] in "${loc.owner}". Use the locator from sysml_read_diagram exactly as listed (an allocate statement has kind \"allocation\", or \"allocate\", and ends such as [\"A::x\", \"B.y\"] as written).`);
      staleCheck(ctx, el, loc.index, fingerprint);
      if (isLibraryUri(el.uri)) throw new ToolError("That statement is standard library content, which is read-only.");
      t = { element: el };
    } else if (typeof input.element === "string" && input.element !== "") t = locate(ctx, ed, input.element, "element");
    else throw new ToolError("Give `element` (a qualified name) or `statement` (a locator).");
    const refusal = t.context ? ed.service.refuseIfInherited(t, "changed") : undefined;
    if (refusal) throw refused(refusal);
    const need = (k: string) => {
      if (typeof input[k] !== "string" || input[k] === "") throw new ToolError(`The ${String(input.op)} operation needs \`${k}\`.`);
      return input[k] as string;
    };
    let r: OpOk;
    if (input.op === "convert") r = ok(await ed.service.convert(t.element, need("kind")));
    else if (input.op === "replace") r = ok(await ed.service.replaceReference(t.element, locate(ctx, ed, need("from"), "from element").element, locate(ctx, ed, need("with"), "with element").element));
    else if (input.op === "reverse") r = ok(await ed.service.reverse(t.element));
    else throw new ToolError("`op` must be convert, replace or reverse.");
    return summary(ctx, r, { op: input.op, description: r.description });
  },
};

// ------------------------------------------------------------------ sysml_create_relationship

function relationshipEnd(ctx: ToolContext, ed: EditContext, qn: string, what: string, owner?: Element): Target {
  // Names relative to the owner work like the ends of a message: try the owner's own scope first, then the name as given.
  const ownerQn = owner?.qualifiedName;
  if (ownerQn) {
    const rel = ed.service.find(`${ownerQn}::${qn.replace(/\./g, "::")}`);
    if (rel && !ctx.index.findByQualifiedName(qn)[0]) return rel;
  }
  return locate(ctx, ed, qn, what);
}

/**
 * A connector end given as a feature chain (`console.radio`) is written as given when it resolves from the owner;
 * the resolved element sits in the definition of `console`, so writing its qualified name would garble the chain (#448).
 */
function chainEnd(ctx: ToolContext, owner: Element, text: string, found: Target): Target | string {
  const t = text.trim();
  if (/[;{}\s]/.test(t) || t === "") return found;
  let chain: string;
  if (!t.includes("::")) {
    // Already written as a chain.
    if (!t.includes(".")) return found;
    chain = t;
  } else {
    // A qualified name becomes a chain only when it runs through the owner's own features.
    const ownerQn = owner.qualifiedName;
    if (!ownerQn || !t.startsWith(ownerQn + "::")) return found;
    chain = t.slice(ownerQn.length + 2).split("::").join(".");
    if (!chain.includes(".")) return found;
  }
  const segs = chain.split(".");
  for (let i = 1; i <= segs.length; i++) {
    const e = ctx.index.resolve(segs.slice(0, i).join("."), owner);
    if (!e || !e.isUsage) return found;
  }
  return ctx.index.resolve(chain, owner) === found.element ? chain : found;
}

const createRelationship: ToolDefinition = {
  name: "sysml_create_relationship",
  description:
    "Create a relationship statement in the model. `kind: \"connection\"` adds `connect <source> to <target>;` to `owner` (the element that contains both ends, e.g. the part def or usage that owns the two parts); `source` and `target` are qualified names of the connected parts or ports, written as feature chains relative to the owner. " +
    "`kind: \"interface\"` adds `interface <source> to <target>;` and `kind: \"binding\"` adds `bind <source> = <target>;` to `owner` (`connect a = b` is not valid); an interface joins two port usages and a binding two part, port, item or attribute usages, other pairs are refused with the reason. `kind: \"subsetting\"` writes `:> <target>` on the usage `source` (both usages of the same kind, qualified names). " +
    "`kind: \"specialization\"` writes `:> <target>` on the declaration of the definition `source` (`part def Frigate :> Ship`); `source` and `target` are qualified names of two definitions of the same kind; a different kind, itself, an existing specialization, a cycle and an inherited or library source are refused with the reason. " +
    "`kind: \"dependency\"` adds `dependency from <source> to <target>;` to `owner` (default: the package that holds `source`); `source` is the client and `target` the supplier, both qualified names. " +
    "`kind: \"satisfy\"` adds `satisfy <requirement> by <by>;` to `owner` (default: the package that holds `by`); `requirement` and `by` are qualified names. Names are written so they resolve from the owner; an import is added when needed. " +
    "`kind: \"include\"` adds `include use case <name> : <target>;` to the use case `source` (a `use case` or `use case def`); `target` is a use case definition; the name defaults to the target's name in lower camel case; anything else is refused with the reason. " +
    "`kind: \"verify\"` adds `verify <requirement>;` to the objective of a verification case (SysML v2 allows verify only there): give `verificationCase` (qualified name of an existing verification case; its objective is created when missing) or `newVerificationCase` (a name; a new `verification` containing the objective is created in `owner`, default the package of the requirement). " +
    "`kind: \"derivation\"` adds `#derivation connection { end #original ::> <original>; end #derive ::> <derived>; ... }` (derivation is not a keyword) to `owner` (default: the package of the first derived requirement) and `private import RequirementDerivation::*;` when missing; `original` and `derived` (a list) are qualified names of requirements. " +
    "`kind: \"succession\"` adds `first <source> then <target>;` (with `guard`: `first <source> if <guard> then <target>;`) to `owner`, an action or action definition, after the two nodes; `source` and `target` are member names or qualified names of its actions or control nodes, or `start` and `done`; a succession that already exists is refused. " +
    "`kind: \"transition\"` adds `transition first <source> [accept <trigger>] [if <guard>] [do <effect>] then <target>;` to `owner`, a state or state definition; `source` and `target` are its states (`trigger`, `guard` and `effect` are source text, parsed before anything is changed and refused with the syntax error when invalid). " +
    "`kind: \"message\"` adds `message [name] [of <itemType>] from <from> to <to>;` to `owner`, an occurrence, part or interaction, written as `then message ...;` right after its last message so it comes last in time order; `from` and `to` are names of the parts taking part. " +
    "`kind: \"allocate\"` adds `allocate <source> to <target>;` to `owner` (default: the package that holds `source`, which for a package-level action is that package itself, and for a nested element the package enclosing it); `source` and `target` are qualified names of the allocated and the allocated-to elements. Direction for DoDAF: the source is the system function and the target the operational activity or the system that performs it (function to activity, function to system), never activity to function; the result carries a `warning` when an @OperationalActivity is allocated to an @SystemFunction. " +
    "`kind: \"flow\"` adds `flow [name] [of <itemType>] from <from> to <to> [{ doc }];` to `owner`, a part, action or package-level usage (`owner` is required for a flow, there is no default; for a flow between two package-level actions pass their package, and write `from` and `to` as paths from it, e.g. `answer.out`); `from` and `to` are written into the statement as given (only syntax-checked when created: not empty, no `;`, braces or newline) and resolved by SysML name scoping from owner: a feature path (`dispatcher.orders`, `answer.out`) or the name or qualified name of an element in scope, such as an action def or action (`ReceiveCall`, `Pkg::RecordIncident`); SV-4 draws both forms, `itemType` the item definition carried, `name` and `documentation` optional. " +
    "With `diagram`, the new edge is also placed on that diagram when both ends are shown; a specialization is a derived edge, drawn automatically when both definitions are on the diagram (the result reports `placed: true, derivedEdge: true`). Applied directly, saved, one undo step. Refused for files with syntax errors and in an untrusted workspace. Returns JSON with the files changed.",
  inputSchema: {
    type: "object",
    properties: {
      kind: { type: "string", enum: [...RELATIONSHIP_KINDS, "connect"], description: "connection (`connect` is accepted as an alias), specialization, dependency, satisfy, verify, derivation, succession, transition, message, allocate, flow or include." },
      owner: { type: "string", description: "Qualified name of the element that receives the statement. Required for a connection." },
      source: { type: "string", description: "connection or dependency: qualified name of the first end; specialization: the specializing definition." },
      target: { type: "string", description: "connection or dependency: qualified name of the second end; specialization: the definition specialized." },
      requirement: { type: "string", description: "satisfy: qualified name of the requirement." },
      by: { type: "string", description: "satisfy: qualified name of the satisfying element." },
      verificationCase: { type: "string", description: "verify: qualified name of an existing verification case (def or usage)." },
      newVerificationCase: { type: "string", description: "verify: name of a new verification case to create." },
      original: { type: "string", description: "derivation: qualified name of the original requirement." },
      derived: { type: "array", items: { type: "string", minLength: 1 }, minItems: 1, description: "derivation: qualified names of the derived requirements." },
      guard: { type: "string", description: "succession or transition: the guard as source text, e.g. level > 3." },
      trigger: { type: "string", description: "transition: the trigger as source text, e.g. TurnOn (written after accept)." },
      effect: { type: "string", description: "transition: the effect as source text, e.g. action logEvent (written after do)." },
      from: { type: "string", description: "message or flow: name (flow: feature path) of the sending end." },
      to: { type: "string", description: "message or flow: name (flow: feature path) of the receiving end." },
      name: { type: "string", description: "message or flow: optional name." },
      itemType: { type: "string", description: "message or flow: optional item type (qualified name or name of a definition)." },
      documentation: { type: "string", description: "flow, connection, interface or binding: optional doc text written in the statement's body." },
      metadata: { ...metadataProp, description: "flow, allocate or connection: metadata usages written on the new statement (same shape as sysml_create_element), e.g. [{ name: \"OperationalExchange\", hash: true }]." },
      diagram: diagramProp,
    },
    required: ["kind"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(rawInput, ctx) {
    const input = rawInput.kind === "connect" ? { ...rawInput, kind: "connection" } : rawInput;
    const ed = editing(ctx);
    const need = (k: string) => {
      if (typeof input[k] !== "string" || input[k] === "") throw new ToolError(`A ${String(input.kind)} relationship needs \`${k}\`.`);
      return input[k] as string;
    };
    const target = await diagramTarget(ctx, ed, input);
    const origin = target ? { diagram: target.uri, placement: { diagram: target.uri } } : {};
    const relMeta = metadataInput(input.metadata)?.length ? metadataInput(input.metadata) : undefined;
    if (relMeta && input.kind !== "flow" && input.kind !== "allocate" && input.kind !== "connection") throw new ToolError("`metadata` on a relationship applies to flow, allocate and connection.");
    if (input.kind === "succession" || input.kind === "transition") {
      const owner = locate(ctx, ed, need("owner"), "owner element");
      const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
      if (refusal) throw refused(refusal);
      const endOf = (key: string): Element => {
        const text = need(key);
        if (text === "start" || text === "done") return virtualNode(owner.element, text);
        // A name of a member of the owner, or a dotted path to a node nested below it (`operating.high`).
        let own: Element | undefined = owner.element;
        for (const seg of text.includes("::") ? [] : dottedPath(text)) own = own?.members.find((m) => m.name === seg);
        if (own === owner.element) own = undefined;
        return own ?? locate(ctx, ed, text, key).element;
      };
      const a = endOf("source"), b = endOf("target");
      const sel = { ...(typeof input.guard === "string" && input.guard !== "" ? { guard: input.guard } : {}) };
      const r = input.kind === "succession"
        ? ok(await ed.service.addSuccession(owner.element, a, b, { ...sel, ...origin }))
        : ok(await ed.service.addTransition(owner.element, a, b, { ...sel, ...(typeof input.trigger === "string" ? { trigger: input.trigger } : {}), ...(typeof input.effect === "string" ? { effect: input.effect } : {}) }, origin));
      return summary(ctx, r, { created: { kind: input.kind, owner: input.owner, source: input.source, target: input.target, ...sel }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "message") {
      const owner = locate(ctx, ed, need("owner"), "owner element");
      const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
      if (refusal) throw refused(refusal);
      const spec = { ...(typeof input.name === "string" && input.name !== "" ? { name: input.name } : {}), ...(typeof input.itemType === "string" && input.itemType !== "" ? { itemType: input.itemType } : {}) };
      const r = ok(await ed.service.addMessage(owner.element, need("from"), need("to"), spec, origin));
      return summary(ctx, r, { created: { kind: "message", owner: input.owner, from: input.from, to: input.to, ...spec }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "flow") {
      const owner = locate(ctx, ed, need("owner"), "owner element");
      const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
      if (refusal) throw refused(refusal);
      const spec = {
        ...(typeof input.name === "string" && input.name !== "" ? { name: input.name } : {}),
        ...(typeof input.itemType === "string" && input.itemType !== "" ? { itemType: input.itemType } : {}),
        ...(typeof input.documentation === "string" && input.documentation !== "" ? { documentation: input.documentation } : {}),
      };
      const r = ok(await ed.service.addFlow(owner.element, need("from"), need("to"), { ...spec, ...(relMeta ? { metadata: relMeta } : {}), ...origin }));
      return summary(ctx, r, { created: { kind: "flow", owner: input.owner, from: input.from, to: input.to, ...spec }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "allocate") {
      const a = relationshipEnd(ctx, ed, need("source"), "source");
      const b = relationshipEnd(ctx, ed, need("target"), "target");
      const ownerT = typeof input.owner === "string" && input.owner !== "" ? locate(ctx, ed, input.owner, "owner element") : undefined;
      const refusal = ownerT?.context ? ed.service.refuseIfInherited(ownerT, "extended") : undefined;
      if (refusal) throw refused(refusal);
      const warning = allocateDirectionWarning(ctx, a.element, b.element);
      const r = ok(await ed.service.allocate(a.element, b.element, ownerT?.element, origin, relMeta));
      return summary(ctx, r, { created: { kind: "allocate", source: input.source, target: input.target }, ...(warning ? { warning } : {}), ...placementNote(ctx, r, target) });
    }
    if (input.kind === "specialization" || input.kind === "dependency") {
      const a = relationshipEnd(ctx, ed, need("source"), "source");
      const b = relationshipEnd(ctx, ed, need("target"), "target");
      if (input.kind === "specialization") {
        const refusal = ed.service.refuseIfInherited(a, "specialized");
        if (refusal) throw refused(refusal);
        const r = ok(await ed.service.specialize(a.element, b.element, origin));
        // A specialization is drawn as a derived edge whenever both definitions are on the diagram; nothing is stored in the layout.
        const derived = target ? { diagram: { path: target.path, placed: true, derivedEdge: true, note: "The specialization is drawn automatically as a derived edge when both definitions are on this diagram; nothing is stored in the diagram file." } } : {};
        return summary(ctx, r, { created: { kind: "specialization", source: input.source, target: input.target }, ...derived });
      }
      const ownerEl = typeof input.owner === "string" && input.owner !== "" ? locate(ctx, ed, input.owner, "owner element").element : undefined;
      const r = ok(await ed.service.dependency(a.element, b.element, ownerEl, origin));
      return summary(ctx, r, { created: { kind: "dependency", source: input.source, target: input.target }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "include") {
      const a = relationshipEnd(ctx, ed, need("source"), "source");
      const b = relationshipEnd(ctx, ed, need("target"), "target");
      const refusal = ed.service.refuseIfInherited(a, "extended");
      if (refusal) throw refused(refusal);
      const r = ok(await ed.service.relate(a.element, b.element, "include", origin));
      return summary(ctx, r, { created: { kind: "include", source: input.source, target: input.target }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "connection" || input.kind === "interface" || input.kind === "binding") {
      const owner = locate(ctx, ed, need("owner"), "owner element");
      const a = relationshipEnd(ctx, ed, need("source"), "source", owner.element);
      const b = relationshipEnd(ctx, ed, need("target"), "target", owner.element);
      const form = input.kind === "interface" ? "interface" : input.kind === "binding" ? "bind" : "connect";
      const connDoc = typeof input.documentation === "string" && input.documentation !== "" ? { documentation: input.documentation } : {};
      // The same pair rules as the diagram's Create Relationship (D114): an interface joins two ports, a binding two features.
      if (form !== "connect") {
        const entry = relationshipKinds(ctx.index, a.element, b.element).find((k) => (input.kind === "binding" ? "binding" : "interface") === k.kind);
        if (entry && !entry.valid) throw new ToolError(entry.reason ?? `A ${String(input.kind)} is not valid for this pair.`);
      }
      const r = ok(await ed.service.connect(owner.element, chainEnd(ctx, owner.element, need("source"), a), chainEnd(ctx, owner.element, need("target"), b), { ...origin, form, ...(relMeta ? { metadata: relMeta } : {}), ...connDoc }));
      return summary(ctx, r, { created: { kind: input.kind, owner: input.owner, source: input.source, target: input.target, ...connDoc }, ...placementNote(ctx, r, target) });
    }
    if (input.kind === "subsetting") {
      const a = relationshipEnd(ctx, ed, need("source"), "source");
      const b = relationshipEnd(ctx, ed, need("target"), "target");
      const refusal = ed.service.refuseIfInherited(a, "made to subset another feature");
      if (refusal) throw refused(refusal);
      const r = ok(await ed.service.subset(a.element, b.element, origin));
      const derived = target ? { diagram: { path: target.path, placed: true, derivedEdge: true, note: "The subsetting is drawn automatically as a derived line when both usages are on this diagram; nothing is stored in the diagram file." } } : {};
      return summary(ctx, r, { created: { kind: "subsetting", source: input.source, target: input.target }, ...derived });
    }
    if (input.kind === "verify") {
      const req = relationshipEnd(ctx, ed, need("requirement"), "requirement");
      const hasCase = typeof input.verificationCase === "string" && input.verificationCase !== "";
      const hasNew = typeof input.newVerificationCase === "string" && input.newVerificationCase !== "";
      if (hasCase === hasNew) throw new ToolError("A verify relationship needs exactly one of `verificationCase` (an existing case) or `newVerificationCase` (a name for a new one).");
      const ownerEl = typeof input.owner === "string" && input.owner !== "" ? locate(ctx, ed, input.owner, "owner element").element : undefined;
      const to = hasCase ? locate(ctx, ed, input.verificationCase as string, "verification case").element : { create: input.newVerificationCase as string, ...(ownerEl ? { owner: ownerEl } : {}) };
      const r = ok(await ed.service.verify(req.element, to));
      return summary(ctx, r, { created: { kind: "verify", requirement: input.requirement, verificationCase: hasCase ? input.verificationCase : input.newVerificationCase } });
    }
    if (input.kind === "derivation") {
      const orig = relationshipEnd(ctx, ed, need("original"), "original requirement");
      const list = Array.isArray(input.derived) ? (input.derived as unknown[]).filter((x): x is string => typeof x === "string" && x !== "") : [];
      if (list.length === 0) throw new ToolError("A derivation needs `derived` with at least one requirement.");
      const derived = list.map((qn) => relationshipEnd(ctx, ed, qn, "derived requirement").element);
      const ownerEl = typeof input.owner === "string" && input.owner !== "" ? locate(ctx, ed, input.owner, "owner element").element : undefined;
      const r = ok(await ed.service.derive(orig.element, derived, ownerEl));
      return summary(ctx, r, { created: { kind: "derivation", original: input.original, derived: list } });
    }
    const req = relationshipEnd(ctx, ed, need("requirement"), "requirement");
    const by = relationshipEnd(ctx, ed, need("by"), "satisfying element");
    const owner = typeof input.owner === "string" && input.owner !== "" ? locate(ctx, ed, input.owner, "owner element").element : undefined;
    const r = ok(await ed.service.satisfy(req.element, by.element, owner, target ? { diagram: target.uri } : undefined));
    return summary(ctx, r, { created: { kind: "satisfy", requirement: input.requirement, by: input.by } });
  },
};

// ------------------------------------------------------------------ sysml_set_transition

const setTransition: ToolDefinition = {
  name: "sysml_set_transition",
  description:
    "Change the trigger, guard and effect of an existing transition. The whole transition statement is written again from its parts as `transition [name] first <source> [accept <trigger>] [if <guard>] [do <effect>] then <target>;`, exactly as the State Transition View's properties panel does (a shorthand transition inside a state is rewritten in this explicit form). " +
    "Identify the transition by `element` (qualified name, when it is named) or by `statement` (the locator sysml_read_diagram lists: { owner, kind: \"transition\", ends, index? }). Give only the parts to change; an empty string removes a part. " +
    "The text is parsed before anything is applied; invalid text is refused with the syntax error and nothing changes. Applied directly, saved, one undo step. Refused in an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      element: { type: "string", minLength: 1, description: "Qualified name of a named transition." },
      statement: {
        type: "object",
        description: "Locator of an unnamed transition.",
        properties: { owner: { type: "string", minLength: 1 }, kind: { type: "string", enum: ["transition"] }, ends: { type: "array", items: { type: "string" } }, index: { type: "integer", minimum: 0 }, fingerprint: { type: "string", description: "The `fingerprint` that sysml_read_diagram lists with the locator; the call is refused when the statement is no longer the one that was read." } },
        required: ["owner", "kind", "ends"],
        additionalProperties: false,
      },
      trigger: { type: "string", description: "Trigger text (after accept); empty removes it." },
      guard: { type: "string", description: "Guard text (after if); empty removes it." },
      effect: { type: "string", description: "Effect text (after do); empty removes it." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    let el: Element | undefined;
    if (typeof input.element === "string" && input.element !== "") el = locate(ctx, ed, input.element, "transition").element;
    else if (input.statement && typeof input.statement === "object") {
      const { fingerprint, ...loc } = input.statement as { index?: number; fingerprint?: string };
      el = resolveReference({ locator: loc as never }, { sources: [] }, ctx.index);
      if (el) staleCheck(ctx, el, loc.index, fingerprint);
    }
    if (!el || el.kind !== "transition") throw new ToolError("Give `element` (qualified name) or `statement` (locator) of an existing transition.");
    const parts: { trigger?: string; guard?: string; effect?: string } = {};
    for (const k of ["trigger", "guard", "effect"] as const) if (typeof input[k] === "string") parts[k] = input[k] as string;
    if (Object.keys(parts).length === 0) throw new ToolError("Give at least one of trigger, guard or effect.");
    const r = ok(await ed.service.setTransition(el, parts));
    return summary(ctx, r, { changed: parts });
  },
};

// ------------------------------------------------------------------ sysml_redefine_feature

const redefineFeature: ToolDefinition = {
  name: "sysml_redefine_feature",
  description:
    "Redefine a feature a usage inherits from its definition: inserts `attribute :>> mass;` (the kind keyword and direction are copied from the inherited feature) into the usage's body, creating the body when the usage ends with `;`. The definition that declares the feature is never changed. " +
    "`usage` is the qualified name of the usage (for example Model::vehicle1), `feature` the inherited feature's name (`mass`) or qualified name (`Model::Vehicle::mass`). Optional `type` (qualified name of an element, or text), `multiplicity` (0..1, *) and `value` (expression text, written after `=`). " +
    "Offered for usages only, not for a definition's inherited features. Refused, with a reason, for a feature that is already redefined, not inherited, a library or read-only member or one that cannot be redefined, and for files with syntax errors or in an untrusted workspace. Applied directly; one undo step. Afterwards sysml_get_element no longer lists the feature as inherited.",
  inputSchema: {
    type: "object",
    properties: {
      usage: { type: "string", minLength: 1, description: "Qualified name of the usage that inherits the feature." },
      feature: { type: "string", minLength: 1, description: "Name or qualified name of the inherited feature." },
      type: { type: "string", description: "Optional type of the redefining feature." },
      multiplicity: { type: "string", description: "Optional multiplicity, e.g. 0..1 or *." },
      value: { type: "string", description: "Optional value expression." },
    },
    required: ["usage", "feature"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const usage = locate(ctx, ed, input.usage as string, "usage");
    const refusal = usage.context ? ed.service.refuseIfInherited(usage, "changed") : undefined;
    if (refusal) throw refused(refusal);
    const name = input.feature as string;
    const inherited = inheritedMembers(ctx.index, usage.element);
    const member = inherited.find((i) => i.member.qualifiedName === name)?.member ?? inherited.find((i) => i.member.name === name || i.member.shortName === name)?.member ?? ed.service.find(name)?.element;
    if (!member) throw new ToolError(`No feature "${name}" found. Inherited by ${input.usage}: ${inherited.map((i) => i.member.name).filter((n) => n !== undefined).join(", ") || "nothing"}.`);
    const spec: { type?: Element | string; multiplicity?: string; value?: string } = {};
    if (typeof input.type === "string" && input.type !== "") spec.type = ed.service.find(input.type)?.element ?? input.type;
    if (typeof input.multiplicity === "string" && input.multiplicity !== "") spec.multiplicity = input.multiplicity;
    if (typeof input.value === "string" && input.value !== "") spec.value = input.value;
    const r = ok(await ed.service.redefine(usage.element, member, spec));
    return summary(ctx, r, { redefined: { usage: input.usage, feature: member.qualifiedName ?? name, ...(input.type ? { type: input.type } : {}), ...(input.multiplicity ? { multiplicity: input.multiplicity } : {}), ...(input.value ? { value: input.value } : {}) } });
  },
};

export const editToolDefinitions: readonly ToolDefinition[] = [createElement, deleteElement, renameElement, setProperties, createRelationship, setTransition, repairElement, redefineFeature];

export type { Element };
