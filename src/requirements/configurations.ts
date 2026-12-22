/**
 * The configurations table (D116): one row per feature path of a root usage or definition, with the variation points, their variants
 * and the variant the root chooses. Derived from the model on every render; only the choice of a variant is edited (`planSetVariant`).
 * No `vscode`, no DOM.
 */
import { findVariationPoint, variantName, variantsOf } from "../shared/model/variability.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { type Element } from "../shared/model/types.js";
import { type ModelReader } from "../shared/model/reader.js";
import { choiceMember, chosenVariant, headOf, valueSpan } from "../shared/edit/variability.js";
import type { ConfigRowVM, ConfigurationsVM } from "./configurations-shape.js";

export * from "./configurations-shape.js";

const MAX_DEPTH = 4;
export const MAX_ROWS = 400;

/** Kinds that are features of a root (parts, attributes, ports, ...); statements, comments and variants are not. */
const FEATURE_KINDS = new Set(["part", "attribute", "item", "port", "action", "state", "ref", "occurrence", "timeslice", "snapshot", "calc", "constraint", "requirement", "verification", "connection", "interface"]);
const isFeature = (index: ModelReader, m: Element): boolean => m.isUsage && m.name !== undefined && FEATURE_KINDS.has(m.kind) && !isVariantMember(index, m);

function isVariantMember(index: ModelReader, m: Element): boolean {
  const o = m.owner;
  return o !== undefined && variantsOf(index, o).includes(m);
}

/** The features of `owner`: its own, and the inherited ones its own do not redefine or hide. */
function featuresOf(index: ModelReader, owner: Element): Element[] {
  const own = owner.members.filter((m) => isFeature(index, m));
  const taken = new Set(own.map((m) => m.name));
  const inherited = inheritedMembers(index, owner)
    .map((i) => i.member)
    .filter((m) => isFeature(index, m) && !taken.has(m.name) && !taken.has(m.shortName));
  return [...own, ...inherited];
}

const typeText = (f: Element): string => f.types.join(", ") + (f.multiplicity ? ` ${f.multiplicity}` : "");

export function buildConfigurations(index: ModelReader, root: Element, editable: (uri: string) => boolean): ConfigurationsVM {
  const rows: ConfigRowVM[] = [];
  let truncated = false;
  const rootEditable = root.isUsage && editable(root.uri);
  const walk = (owner: Element, prefix: string, depth: number, seen: Set<Element>) => {
    for (const f of featuresOf(index, owner)) {
      if (rows.length >= MAX_ROWS) {
        truncated = true;
        return;
      }
      const name = f.name!;
      const path = prefix ? `${prefix}.${name}` : name;
      // A feature the root redefines is read through the declaration it redefines: the variants sit there.
      const direct = depth === 0;
      const point = direct ? (findVariationPoint(index, root, name) ?? f) : f;
      const variants = variantsOf(index, point).map((v) => variantName(v)!).filter(Boolean);
      const own = direct ? choiceMember(root, name) : undefined;
      const choice = direct && variants.length ? (() => { const v = chosenVariant(index, own, point); return v ? variantName(v) : undefined; })() : undefined;
      let value: string | undefined;
      if (f.kind === "attribute") {
        const head = headOf(index, f);
        const v = valueSpan(head);
        if (v) value = head.slice(v.valueFrom, v.to);
      }
      const canChoose = direct && variants.length > 0 && rootEditable;
      const reason = variants.length === 0 ? undefined : !root.isUsage ? "Choose a variant in a usage; a definition only declares the variation point." : !editable(root.uri) ? "The file is read-only." : !direct ? "A variant is chosen on a feature the root itself inherits." : undefined;
      rows.push({
        path,
        depth,
        kind: f.kind,
        type: typeText(f) || (point !== f ? typeText(point) : ""),
        ...(value !== undefined ? { value } : {}),
        variation: variants.length > 0,
        variants,
        ...(choice !== undefined ? { choice } : {}),
        canChoose,
        ...(reason ? { reason } : {}),
      });
      if (depth + 1 < MAX_DEPTH && !seen.has(f)) {
        seen.add(f);
        walk(f, path, depth + 1, seen);
        seen.delete(f);
      }
    }
  };
  walk(root, "", 0, new Set([root]));
  return {
    rootQn: root.qualifiedName ?? root.name ?? "",
    rootName: root.name ?? root.kind,
    rootKind: root.kind,
    isUsage: root.isUsage,
    rows,
    variations: rows.filter((r) => r.variation).length,
    truncated,
    editable: editable(root.uri),
  };
}

/** A usage or definition the configurations table can be opened on. */
export const hasConfigurations = (el: Element): boolean => (el.isUsage || el.isDefinition) && el.qualifiedName !== undefined && el.kind !== "import";
