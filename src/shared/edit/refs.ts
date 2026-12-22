import type { Element } from "../model/types.js";

const PACKAGE_KINDS = new Set(["package", "library package"]);

/** The nearest package at or above `from`. */
export function enclosingPackage(from: Element): Element | undefined {
  for (let e: Element | undefined = from; e; e = e.owner) if (PACKAGE_KINDS.has(e.kind)) return e;
  return undefined;
}

