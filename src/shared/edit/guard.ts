import type { Element } from "../model/types.js";

export function describeElement(el: Element): string {
  return el.qualifiedName ?? (el.name !== undefined ? el.name : `unnamed ${el.kind}`);
}

