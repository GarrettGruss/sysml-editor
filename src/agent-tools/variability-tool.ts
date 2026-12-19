/** The variability tools (D116). Transport-free; they call the same `ModelService` methods as the diagram and the configurations table. */
import { findVariationPoint, variantName, variantsOf } from "../shared/model/variability.js";
import { ok, editing, locate, summary } from "./edit-tools.js";
import { ToolError, type JsonSchema, type ToolDefinition } from "./types.js";

const KINDS = ["part", "item", "attribute", "port", "action", "state", "occurrence"];

const variantItem: JsonSchema = {
  oneOf: [
    { type: "string", minLength: 1 },
    { type: "object", properties: { name: { type: "string", minLength: 1 }, type: { type: "string", minLength: 1 } }, required: ["name"], additionalProperties: false },
  ],
};

function variantsInput(v: unknown): { name: string; type?: string }[] {
  if (v === undefined) return [];
  if (!Array.isArray(v)) throw new ToolError("`variants` must be a list of names or { name, type } objects.");
  return v.map((x) => {
    if (typeof x === "string" && x !== "") return { name: x };
    const o = x as { name?: unknown; type?: unknown };
    if (typeof o?.name !== "string" || o.name === "") throw new ToolError("Each variant needs a `name`.");
    return { name: o.name, ...(typeof o.type === "string" && o.type !== "" ? { type: o.type } : {}) };
  });
}

const createVariation: ToolDefinition = {
  name: "sysml_create_variation",
  description:
    "Variability: create a variation, add variants to one, or change what is a variation. A variation is `variation part def V { variant part a; variant part b; }` or a usage `variation part x { variant part a; }`; a variant is one of its choices. " +
    "Three modes. (1) Create: give `owner`, `name` and optionally `kind` (part, item, attribute, port, action, state or occurrence; default part), `definition: true` for a `variation <kind> def`, `type` (a variation usage's definition) and `variants` (names, or { name, type }). " +
    "(2) Add variants: give `variation` (the qualified name of an existing variation) and `variants`. " +
    "(3) Change: give `element` with `asVariation: true|false` (adds or removes the `variation` keyword; removing is refused while it has variants) or `asVariant: true` (marks a member of a variation `variant`). " +
    "Saved at once, one undo step. Refused, with nothing changed, for a name that exists, an element that is not a variation, a library or read-only file, files with syntax errors and an untrusted workspace. " +
    "Choosing a variant of a variation point is sysml_set_variant. Returns JSON with the qualifiedName of what was created or changed and the usual edit result.",
  inputSchema: {
    type: "object",
    properties: {
      owner: { type: "string", minLength: 1, description: "Create: qualified name of the package, definition or usage that gets the variation." },
      name: { type: "string", minLength: 1, description: "Create: name of the variation." },
      kind: { type: "string", enum: KINDS, description: "Create: the kind of the variation. Default part." },
      definition: { type: "boolean", description: "Create: a `variation <kind> def` instead of a usage." },
      type: { type: "string", minLength: 1, description: "Create: definition that types a variation usage." },
      variants: { type: "array", items: variantItem, description: "Create or add: the variants, each a name or { name, type }." },
      variation: { type: "string", minLength: 1, description: "Add variants: qualified name of the variation." },
      element: { type: "string", minLength: 1, description: "Change: qualified name of the element to turn into a variation or variant." },
      asVariation: { type: "boolean", description: "Change: true makes `element` a variation, false makes it an ordinary element again." },
      asVariant: { type: "boolean", description: "Change: true marks `element`, a member of a variation, as a variant." },
    },
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const variants = variantsInput(input.variants);
    if (typeof input.element === "string") {
      const t = locate(ctx, ed, input.element, "element");
      if (typeof input.asVariation === "boolean") return summary(ctx, ok(await ed.service.setVariation(t.element, input.asVariation)), { qualifiedName: input.element, variation: input.asVariation });
      if (input.asVariant === true) return summary(ctx, ok(await ed.service.markVariant(t.element)), { qualifiedName: input.element, variant: true });
      throw new ToolError("With `element`, give `asVariation` (true or false) or `asVariant: true`.");
    }
    if (typeof input.variation === "string") {
      if (!variants.length) throw new ToolError("Give `variants` to add to the variation.");
      const t = locate(ctx, ed, input.variation, "variation");
      let last;
      const added: string[] = [];
      for (const v of variants) {
        last = ok(await ed.service.addVariant(t.element, v));
        added.push(v.name);
      }
      return summary(ctx, last!, { qualifiedName: input.variation, added });
    }
    if (typeof input.owner !== "string" || typeof input.name !== "string") throw new ToolError("Give `owner` and `name` to create a variation, `variation` and `variants` to add variants, or `element` with `asVariation` or `asVariant`.");
    const owner = locate(ctx, ed, input.owner, "owner element");
    const refusal = owner.context ? ed.service.refuseIfInherited(owner, "extended") : undefined;
    if (refusal) throw new ToolError(refusal.reason + " No files were changed.");
    const r = ok(
      await ed.service.createVariation(owner.element, {
        kind: typeof input.kind === "string" ? input.kind : "part",
        ...(input.definition === true ? { definition: true } : {}),
        name: input.name,
        ...(typeof input.type === "string" ? { type: input.type } : {}),
        variants,
      }),
    );
    const qn = owner.element.qualifiedName !== undefined ? `${owner.element.qualifiedName}::${input.name}` : input.name;
    return summary(ctx, r, { created: { qualifiedName: qn, kind: `variation ${input.kind ?? "part"}${input.definition === true ? " def" : ""}`, name: input.name, variants: variants.map((v) => v.name) } });
  },
};

const setVariant: ToolDefinition = {
  name: "sysml_set_variant",
  description:
    "Choose the variant of a variation point in a usage (a configuration): `part :>> engine = engine::four;` is written in `usage`, or the value of the redefinition already there is replaced. " +
    "`point` is the name of the variation point the usage inherits (or a qualified name), `variant` the name of one of its variants; without `variant` the choice is cleared. " +
    "The definition that declares the variation point is never edited. Saved at once, one undo step. Refused for a definition (choose in a usage), a variant that is not one of the point's, library or read-only files, files with syntax errors and an untrusted workspace.",
  inputSchema: {
    type: "object",
    properties: {
      usage: { type: "string", minLength: 1, description: "Qualified name of the usage that makes the choice." },
      point: { type: "string", minLength: 1, description: "Name of the variation point (a feature the usage inherits)." },
      variant: { type: "string", minLength: 1, description: "Name of the variant to choose; omit to clear the choice." },
    },
    required: ["usage", "point"],
    additionalProperties: false,
  },
  readOnly: false,
  async handler(input, ctx) {
    const ed = editing(ctx);
    const usage = locate(ctx, ed, input.usage as string, "usage");
    const pointName = input.point as string;
    const point = findVariationPoint(ctx.index, usage.element, pointName.split("::").pop()!);
    if (!point) throw new ToolError(`${input.usage} does not inherit a variation point '${pointName}'. No files were changed.`);
    const choices = variantsOf(ctx.index, point);
    let variant;
    if (typeof input.variant === "string") {
      variant = choices.find((v) => variantName(v) === input.variant);
      if (!variant) throw new ToolError(`'${input.variant}' is not a variant of ${pointName}. Its variants: ${choices.map((v) => variantName(v)).join(", ") || "none"}. No files were changed.`);
    }
    const r = ok(await ed.service.setVariant(usage.element, point, variant));
    return summary(ctx, r, { qualifiedName: input.usage, point: pointName, ...(variant ? { variant: variantName(variant) } : { cleared: true }) });
  },
};

export const variabilityToolDefinitions: readonly ToolDefinition[] = [createVariation, setVariant];
