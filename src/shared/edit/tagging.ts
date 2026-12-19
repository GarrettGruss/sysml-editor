
/** An attribute value: a string (written quoted), a number, a boolean, or `{ raw }` source text (an enum literal, a reference, an expression). */
export type MetadataValue = string | number | boolean | { raw: string };

/** A metadata usage to add: `@Name { a = v; }` (annotation) or `#Name` (written in front of the declaration keyword, no values). */
export interface MetadataSpec {
  /** Name or qualified name of a metadata definition. */
  name: string;
  /** Write `#Name` in the declaration prefix instead of an `@Name` annotation in the body. */
  hash?: boolean;
  values?: Record<string, MetadataValue>;
}

