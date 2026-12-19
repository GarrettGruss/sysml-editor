import { type Element } from "../model/types.js";

/** The written forms of a connector between two features (D113): `connect a to b;`, `interface a to b;` and `bind a = b;` (`connect a = b` is not valid). */
export type ConnectorForm = "connect" | "interface" | "bind";

export interface FlowSpec {
  name?: string;
  /** The item type: an element (written through the reference writer) or text. */
  itemType?: Element | string;
  documentation?: string;
}

