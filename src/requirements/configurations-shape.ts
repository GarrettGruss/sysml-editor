/** The shape of the configurations table (D116): shared with the webview, so no model imports. */
export interface ConfigRowVM {
  /** The feature path from the root: `engine.cylinder`. */
  path: string;
  depth: number;
  kind: string;
  /** Declared types, comma separated, with the multiplicity. */
  type: string;
  /** The value of an attribute, as written. */
  value?: string;
  /** The feature is a variation point: it has variants. */
  variation: boolean;
  variants: string[];
  /** The name of the variant the root chooses, when it chooses one. */
  choice?: string;
  /** The choice can be changed here: a direct variation point of a usage root. */
  canChoose: boolean;
  /** Why the choice cannot be changed. */
  reason?: string;
}

export interface ConfigurationsVM {
  rootQn: string;
  rootName: string;
  rootKind: string;
  /** The root is a usage: the only place a choice can be written. */
  isUsage: boolean;
  rows: ConfigRowVM[];
  /** How many rows are variation points. */
  variations: number;
  /** The table stops at a fixed number of rows. */
  truncated: boolean;
  editable: boolean;
}
