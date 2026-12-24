/** Messages between the extension host and the requirements editor webview, and the view models. No `vscode`, no DOM. */
import type { TocEntry } from "./document-model.js";
import type { MatrixVM } from "./matrix-shape.js";
import type { ConfigurationsVM } from "./configurations-shape.js";
import type { RequirementsGesture } from "../ui-gestures.js";

/** `project` is the root of the project the document shows, set only with several projects (D249): names repeat between projects. */
export type RequirementsScope = ({ kind: "package"; qualifiedName: string } | { kind: "file"; uri: string } | { kind: "configurations"; qualifiedName: string }) & { project?: string };
/** "matrix" is the verification matrix, the tabular view; "table" is the older editing table, no longer offered as a tab; "configurations" is the table of a usage or definition's feature paths and variants (D116). */
export type ViewMode = "table" | "matrix" | "document" | "configurations";

export interface RelationVM {
  /** Opaque key of the statement (`uri#offset`), used to remove it. */
  key: string;
  label: string;
  /** For derivations: the key of the connection and the qualified name of the derived requirement to remove. */
  connectionKey?: string;
  derivedQn?: string;
  /** Why removing this relation is not offered (a hand-written derivation that cannot be edited safely). */
  removeBlocked?: string;
}

export interface RequirementRowVM {
  qn: string;
  kind: "requirement" | "requirement def";
  id: string;
  name: string;
  text: string;
  owner: string;
  satisfy: number;
  verify: number;
  satisfiedBy: RelationVM[];
  /** `not satisfy R by x;` statements: shown as "not satisfied by x", not counted. */
  notSatisfiedBy: RelationVM[];
  verifiedBy: RelationVM[];
  derivedFrom: RelationVM[];
  derives: RelationVM[];
  /** False for library content and files the host will not edit. */
  editable: boolean;
}

export interface TableVM {
  rows: RequirementRowVM[];
}

/** A require or assume constraint, stakeholder or framed concern of a requirement. */
export interface RequirementPartVM {
  qn: string;
  part: "require" | "assume" | "stakeholder" | "frame";
  label: string;
}

/** A verification case inside a requirement (D274). Its text is edited as other documentation. */
export interface ScenarioVM {
  qn: string;
  id: string;
  name: string;
  text: string;
  /** `inspect`, `analyze`, `demo` or `test`; empty when the case names none. */
  methods: string[];
  /** The test its `@CodeRef` names. */
  test?: { path: string; symbol?: string };
  /** Its status when it differs from its requirement's, and its `Rationale` and `Issue` texts (D260). Left out when there are none. */
  planning?: PlanningVM;
  editable: boolean;
}

/** What a requirement or scenario says about how the work on it stands (D260, D267). */
export interface PlanningVM {
  /** In words for people ("open", "waits for approval"); left out for the normal case. */
  status?: string;
  rationale?: string[];
  issue?: string[];
}

/** A file that a `dependency` links to a requirement (D273). It is opened by the host, which reads the path from the model again. */
export interface ArtifactVM {
  qn: string;
  name: string;
  role: string;
  status?: string;
  path: string;
}

export interface ItemVM {
  kind: "item";
  qn: string;
  defKind: "requirement" | "requirement def";
  id: string;
  name: string;
  text: string;
  summary: { satisfiedBy: string[]; verifiedBy: string[]; derivedFrom: string[]; derives: string[] };
  /** The word of its status (its own, else the nearest owner's), its rationale and issue. Left out when it has none. */
  planning?: PlanningVM;
  /** Values that it gives itself to attributes its types declare. Left out when there are none. */
  attributes?: [string, string][];
  /** Files linked to it by a `dependency`. Left out when there are none. */
  artifacts?: ArtifactVM[];
  /** The verification cases inside this requirement, shown below its text. Left out when there are none. */
  scenarios?: ScenarioVM[];
  /** "Satisfied by: ... · Verified by: ..." with plain words for gaps (see `traceLine`). */
  trace?: string;
  /** The status of the matrix row of this requirement (inheritance-aware, from the same model as the matrix). */
  status?: import("./matrix-shape.js").MatrixStatus;
  editable: boolean;
  /** Its constraints, stakeholders and framed concerns (D117). */
  parts?: RequirementPartVM[];
  /** Computed numbering (`2`, `2.1`). */
  number: string;
  /** The package, section or requirement that owns it. */
  ownerQn: string;
  children: ItemVM[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** The requirement has a subject, its own or inherited from its definition. */
  hasSubject?: boolean;
}
export interface ParagraphVM {
  kind: "paragraph";
  key: string;
  source: "doc" | "comment";
  /** The text as shown (`*\/` already unescaped). */
  text: string;
  editable: boolean;
}
export interface ElementsVM {
  kind: "elements";
  items: { kind: string; name: string }[];
}
export type BlockVM = ItemVM | ParagraphVM | ElementsVM;

export interface SectionVM {
  qn: string;
  heading: string;
  level: number;
  number: string;
  appendix: boolean;
  blocks: BlockVM[];
  children: SectionVM[];
  canMoveUp: boolean;
  canMoveDown: boolean;
  /** What deleting it removes, for the confirmation and for tests. */
  contains: { paragraphs: number; requirements: number; sections: number; elements: number };
  editable: boolean;
}

export interface DocumentVM {
  rootQn: string;
  /** A package, or a requirement (definition) opened as the document. */
  rootKind: "package" | "requirement";
  title: string;
  version?: string;
  annotated: boolean;
  blocks: BlockVM[];
  sections: SectionVM[];
  appendices: SectionVM[];
  toc: TocEntry[];
  editable: boolean;
}

export interface RequirementsState {
  scopeName: string;
  /** The package that new requirements and sections go into. */
  scopeQn?: string;
  table: TableVM;
  matrix?: MatrixVM;
  document?: DocumentVM;
  /** The configurations table of a `configurations` scope. */
  configurations?: ConfigurationsVM;
  /** Why the scope cannot be shown (no such package, file without a package), when it cannot. */
  problem?: string;
  /** The host can write the document as Markdown (the server is available and the scope is a package); the button is hidden otherwise (#817). */
  canExportDocument?: boolean;
}

/** What the webview asks the host to do. */
export type Intent =
  /** `expected` is the text the field was opened with; the host applies the edit only when the element still has it. */
  | { type: "setCell"; qn: string; field: "id" | "name" | "text"; value: string; expected: string }
  /** `beforeQn`: insert just above that member of the owner (default: at the end). The owner may be a requirement (a child). */
  | { type: "addRequirement"; kind: "requirement" | "requirement def"; id: string; name: string; ownerQn?: string; afterQn?: string; beforeQn?: string }
  /** Move a requirement up or down among its siblings, or to a gap (`ownerQn`, above `beforeQn` or at the end); onto a requirement is a gap at the end of it. */
  | { type: "moveRequirement"; qn: string; how: "up" | "down" | { ownerQn: string; beforeQn?: string } }
  | { type: "deleteRequirement"; qn: string }
  | { type: "addSatisfy"; qn: string }
  | { type: "addVerify"; qn: string }
  | { type: "addDerivedFrom"; qn: string }
  | { type: "addDerives"; qn: string }
  | { type: "removeSatisfy"; key: string }
  | { type: "removeVerify"; key: string }
  | { type: "removeDerivation"; connectionKey: string; derivedQn?: string }
  | { type: "navigate"; qn: string; to: "tree" | "text" | "diagram" }
  /** Opens a file of a requirement (`qn`): `artifact` is the qualified name of its artifact (the path is read from the model, not sent). */
  | { type: "openArtifact"; qn: string; artifact: string }
  | { type: "setHeading"; qn: string; value: string; expected: string }
  | { type: "setParagraph"; key: string; value: string; expected: string }
  | { type: "addSection"; parentQn: string; name: string; appendix?: boolean; afterQn?: string; beforeQn?: string }
  | { type: "addParagraph"; pkgQn: string; text: string }
  | { type: "moveSection"; qn: string; how: "up" | "down" | { beforeQn: string } | { afterQn: string } }
  | { type: "deleteSection"; qn: string }
  /** Add a part to a requirement (D117): a require or assume constraint (`expression` or asked), a stakeholder (`partUsage` or picked) or a framed concern. */
  | { type: "addRequirementPart"; qn: string; part: RequirementPartVM["part"]; expression?: string; partUsage?: string }
  /** Add a subject or an attribute to a requirement (D168); the name is asked when absent. */
  | { type: "addRequirementMember"; qn: string; member: "subject" | "attribute"; name?: string }
  /** Remove a part of a requirement (the member itself is deleted). */
  | { type: "removeRequirementPart"; qn: string }
  /** Choose the variant of a variation point of the configurations table's root (a usage); without `variant` the choice is cleared. */
  | { type: "setVariant"; rootQn: string; point: string; variant?: string }
  /** Write the matrix as CSV or Markdown to a file the user chooses. */
  | { type: "exportMatrix"; format: "csv" | "markdown"; attributes?: string[] }
  /** Write the document as Markdown (never truncated, with a header line) to a file the user chooses. */
  | { type: "exportDocument"; format: "markdown" };

export type Gesture = RequirementsGesture;

export type HostToWebview =
  | { type: "render"; state: RequirementsState; scope: RequirementsScope; view?: ViewMode; generation: number }
  | { type: "notice"; level: "info" | "error"; message: string }
  /** The edit the user made in this editor is done: `text` says it for a screen reader (D195). */
  | { type: "editDone"; text: string }
  /** Select this requirement, bring it into view and move the focus to it (it was opened from another view). */
  | { type: "reveal"; qn: string }
  | { type: "getMetrics"; requestId: number }
  | { type: "exportPng"; requestId: number }
  | { type: "testGesture"; requestId: number; gesture: Gesture }
  /** The tutor: spotlight the element a selector finds with a callout; answered with a `gestureResult`. `text` is plain text. */
  | { type: "highlight"; requestId: number; selector: string; text: string }
  | { type: "clearHighlights" }
  | { type: "setView"; view: ViewMode }
  /** Test only: force the width of the page (px; null restores the window width), re-run the layout; answered with a gestureResult. */
  | { type: "testWidth"; requestId: number; width: number | null }
  /** An edit was not applied because the element changed since the field was opened: show `current` beside the draft. */
  | { type: "conflict"; fieldKey: string; current: string };

export interface RequirementsMetrics {
  view: ViewMode;
  theme: "light" | "dark";
  generation: number;
  scopeName: string;
  /** The tutor callout text while a highlight is shown. */
  highlight?: string;
  /** The last text the live region said (D195). */
  announcement?: string;
  table: {
    rows: { qn: string; cells: { id: string; name: string; text: string; owner: string; satisfy: string; verify: string }; selected: boolean; unsatisfied: boolean; unverified: boolean }[];
    selected?: string;
    counts: { total: number; unsatisfied: number; unverified: number };
    detail?: { qn: string; satisfiedBy: string[]; verifiedBy: string[]; derivedFrom: string[]; derives: string[] };
  };
  document: {
    title: string;
    version?: string;
    outline: { number: string; heading: string; level: number; appendix: boolean; paragraphs: number; items: number; elements: number }[];
    toc: { number: string; heading: string; level: number; kind: string; qn: string }[];
    appendixLetters: string[];
    paragraphs: { section: string; text: string; lists: number; links: number }[];
    items: { qn?: string; selected?: boolean; section: string; id: string; name: string; text: string; number: string; owner: string; collapsed: boolean; visible: boolean; trace: string; status: string; parts: string[] }[];
    rootBlocks: number;
    /** Heading of the document (the owner) and whether it is editable. */
    heading: string;
    /** What the ghost and the gaps are doing now. */
    authoring: { mode: "none" | "palette" | "add" | "drag" | "naming"; what?: string; ghost: boolean; activeGap?: { owner: string; before?: string; level: number; target: "requirement" | "section" }; visibleGaps: number; inputs: boolean; nestTarget?: string; refusal?: string };
    gapCount: number;
  };
  matrix: {
    /** The drawn rows: the requirement cell's id and name, and the texts of the other cells. */
    rows: { qn: string; kind: "section" | "requirement"; number: string; depth: number; id: string; text?: string; satisfiedBy: string[]; usages: string; method: string; verifiedBy: string[]; status: string; links: string[]; selected: boolean }[];
    filter: string;
    /** Rows nest by ownership (default) or the table is flat. */
    hierarchy: boolean;
    /** Rows removed from the table (table state only), as listed for adding back. */
    removed: string[];
    summary: string;
    columns: string[];
  };
  configurations: { root: string; variations: number; rows: { path: string; kind: string; type: string; variation: boolean; variants: string[]; choice: string; canChoose: boolean }[] };
  /** Controls being edited and not yet committed. */
  pendingEdits: string[];
  /** Fields whose edit conflicts with a newer model text (shown with Overwrite and Discard). */
  conflicts: string[];
  /** Elements whose content is wider than their box (text clipped), and whether the page scrolls sideways. */
  overflow: { count: number; horizontalScroll: boolean; samples: string[] };
  notice?: { level: "info" | "error"; message: string };
  errors: string[];
  size: { width: number; height: number };
  /** The layout in use: the panel width it was chosen for, the table or card mode, where the detail pane sits, and the widths of the Text cells. */
  layout: { width: number; mode: "table" | "card"; detail: "beside" | "below"; textWidths: number[]; rowWidths: number[] };
}

export type WebviewToHost =
  | { type: "ready" }
  /** The live region said this (D195); the host keeps the last one for `sysml_ui_state`. */
  | { type: "announced"; text: string }
  | { type: "selected"; qn?: string }
  | { type: "intent"; intent: Intent }
  | { type: "viewChanged"; view: ViewMode }
  | { type: "error"; message: string }
  | { type: "metricsResult"; requestId: number; metrics: RequirementsMetrics }
  | { type: "pngResult"; requestId: number; base64?: string; error?: string }
  | { type: "gestureResult"; requestId: number; error?: string };

/** The key of a field in the webview: a requirement cell (`qn|id`, `qn|name`, `qn|text`) or a heading (`qn|heading`). */
export const cellFieldKey = (qn: string, field: "id" | "name" | "text" | "heading"): string => `${qn}|${field}`;
