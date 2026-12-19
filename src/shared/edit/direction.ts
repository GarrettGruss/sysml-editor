import type { Element } from "../model/types.js";

const DIRECTED = new Set(["port", "item", "attribute"]);

/** Whether a usage can have a direction: a port, item or attribute usage. */
export function canHaveDirection(el: Element, text?: string): boolean {
  if (!el.isUsage || !DIRECTED.has(el.kind.split(/\s+/).pop() ?? "")) return false;
  // An `end` feature (`end port e : Pw;`) takes no direction keyword.
  return text === undefined || !/\bend\s*(?:(?:in|out|inout|public|private|protected)\s+)*$/.test(text.slice(Math.max(0, el.range.start.offset - 60), el.range.start.offset));
}

