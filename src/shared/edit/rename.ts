import { type DiagramDocument, } from "../diagram-format.js";

/** A diagram file whose references a rename keeps in step. */
export interface LoadedDiagram {
  uri: string;
  /** The parsed document; undefined when the file could not be parsed (it is reported as skipped). */
  doc?: DiagramDocument;
  /** The file text `doc` was read from (recorded in the plan's sources so a changed file makes it stale). */
  text?: string;
}

