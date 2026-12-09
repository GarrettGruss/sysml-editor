/**
 * The model requests of the Rust server (`model/tree`, `model/element`, `model/validate`, notification `model/changed`)
 * and the adapter the Model view uses when `sysml.core` is `rust`. Pure: no `vscode` import, so it runs under Vitest.
 */

export interface LspPosition {
  line: number;
  character: number;
}
export interface LspRange {
  start: LspPosition;
  end: LspPosition;
}

/** One entry of a `model/tree` answer. */
export interface TreeNodeDto {
  /** Stable element ID (`e_` plus 12 characters). */
  id: string;
  kind: string;
  /** Icon key, as the TypeScript tree names them (`part-def`, `package`, ...). */
  icon: string;
  label: string;
  description: string | null;
  qualifiedName: string | null;
  uri: string;
  isRoot: boolean;
  hasChildren: boolean;
  range: LspRange;
  selectionRange: LspRange;
}

export interface TreeResult {
  revision: number;
  nodes: TreeNodeDto[];
}

/** The answer of `model/element`: the information of the TypeScript `Element`, with members and owner as IDs. */
export interface ElementDto {
  id: string;
  uri: string;
  kind: string;
  isDefinition: boolean;
  isUsage: boolean;
  isReference: boolean;
  name: string | null;
  shortName: string | null;
  nameImplicit: boolean;
  qualifiedName: string | null;
  owner: string | null;
  members: string[];
  types: string[];
  typeNames: string[];
  typeConjugated: boolean[];
  specializes: string[];
  subsets: string[];
  redefines: string[];
  references: string[];
  ends: string[];
  multiplicity: string | null;
  direction: "in" | "out" | "inout" | null;
  visibility: "public" | "private" | "protected" | null;
  aliasFor: string | null;
  importInfo: { target: string; wildcard: boolean; recursive: boolean; all: boolean } | null;
  range: LspRange;
  nameRange: LspRange | null;
  bodyRange: LspRange | null;
  description: string | null;
  icon: string;
  /** Processed text of the element's `doc` comment (the TypeScript `documentation`). */
  documentation: string | null;
}

export interface ValidateResult {
  revision: number;
  errors: number;
  warnings: number;
  files: { uri: string; diagnostics: { range: LspRange; severity: "error" | "warning"; code: string; message: string; element: string | null }[] }[];
}

export interface ModelChanged {
  revision: number;
  changed: string[];
  affected: string[];
}

/** What the adapter needs from the language client. */
export interface ModelRequestSource {
  request<T>(method: string, params: unknown): Promise<T>;
  /** Subscribe to `model/changed`; returns the unsubscribe function. */
  onChanged(listener: (e: ModelChanged) => void): () => void;
}

/** Typed wrappers of the three requests. */
export class ModelRequests {
  constructor(private readonly source: ModelRequestSource) {}

  /** Any request of the server (the planner and the diagram request use it). */
  raw<T>(method: string, params: unknown): Promise<T> {
    return this.source.request<T>(method, params);
  }

  tree(parent?: string): Promise<TreeResult> {
    return this.source.request<TreeResult>("model/tree", parent ? { parent } : {});
  }

  element(id: string): Promise<ElementDto> {
    return this.source.request<ElementDto>("model/element", { id });
  }

  validate(uri?: string): Promise<ValidateResult> {
    return this.source.request<ValidateResult>("model/validate", uri ? { uri } : {});
  }

  onChanged(listener: (e: ModelChanged) => void): () => void {
    return this.source.onChanged(listener);
  }
}

/** Codicon of an icon key (the table of the TypeScript tree). */
const CODICONS: Record<string, string> = {
  package: "package",
  "part-def": "symbol-class",
  "part-usage": "symbol-field",
  "port-def": "plug",
  "port-usage": "symbol-event",
  "attribute-def": "symbol-struct",
  "attribute-usage": "symbol-property",
  "item-def": "symbol-interface",
  "item-usage": "symbol-variable",
  "action-def": "symbol-method",
  "action-usage": "play",
  "state-def": "circle-large-filled",
  "state-usage": "circle-large-outline",
  "requirement-def": "checklist",
  "requirement-usage": "check",
  "connection-def": "git-merge",
  "connection-usage": "link",
  element: "symbol-misc",
};

export function codicon(icon: string): string {
  return CODICONS[icon] ?? "symbol-misc";
}

/** What a tree item shows for a node; the VS Code adapter turns it into a `TreeItem`. */
export interface ItemData {
  id: string;
  label: string;
  description: string | undefined;
  codicon: string;
  expandable: boolean;
  uri: string;
  /** 0-based start of the name, for revealing. */
  selection: LspRange;
  tooltip: string;
}

export function itemData(n: TreeNodeDto): ItemData {
  return {
    id: n.id,
    label: n.label,
    description: n.description ?? undefined,
    codicon: codicon(n.icon),
    expandable: n.hasChildren,
    uri: n.uri,
    selection: n.selectionRange,
    tooltip: n.qualifiedName ? `${n.qualifiedName} (${n.kind})` : n.kind,
  };
}

/**
 * The model view backed by the server. Children are fetched lazily by ID; `model/changed` refreshes the view
 * (the whole tree, as the IDs of an edit's affected elements are not part of the notification yet).
 */
export class RustModelTree {
  private readonly nodes = new Map<string, TreeNodeDto>();
  private readonly parents = new Map<string, string | undefined>();
  private readonly listeners = new Set<(refresh: undefined) => void>();
  private readonly unsubscribe: () => void;

  constructor(private readonly requests: ModelRequests) {
    this.unsubscribe = requests.onChanged(() => {
      for (const l of this.listeners) l(undefined);
    });
  }

  /** Called with `undefined` when everything may have changed. */
  onDidChange(listener: (refresh: undefined) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  /** The children of a node (its ID) or the roots (no ID). An element that is gone has no children. */
  async children(parent?: string): Promise<TreeNodeDto[]> {
    let result: TreeResult;
    try {
      result = await this.requests.tree(parent);
    } catch {
      return [];
    }
    for (const n of result.nodes) {
      this.nodes.set(n.id, n);
      this.parents.set(n.id, parent);
    }
    return result.nodes;
  }

  node(id: string): TreeNodeDto | undefined {
    return this.nodes.get(id);
  }

  parent(id: string): string | undefined {
    return this.parents.get(id);
  }

  dispose(): void {
    this.unsubscribe();
    this.listeners.clear();
  }
}
