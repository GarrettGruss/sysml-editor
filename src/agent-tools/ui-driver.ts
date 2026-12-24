/**
 * What the UI-control tools need from the editor (design D55). Implemented by the VS Code layer; unit tests use a fake.
 * No `vscode` import.
 */
import type { DiagramGesture, RequirementsGesture } from "../ui-gestures.js";

export type { DiagramGesture, RequirementsGesture };

/** The conditions that must both hold before any UI action runs (D53). */
export interface UiGate {
  /** `sysml.agent.uiControl`, read from the user's settings only. */
  enabled: boolean;
  /** `sysml.agent.tutor`, read from the user's settings only (D62): allows the tutor tools without control. */
  tutor: boolean;
  /** The workspace is trusted. */
  trusted: boolean;
}

export type PromptKind = "pick" | "multiPick" | "input" | "confirm" | "choice" | "save";

/** A question open in the window, waiting for `sysml_ui_answer` (D57). */
export interface UiPrompt {
  id: number;
  kind: PromptKind;
  title?: string;
  message?: string;
  /** Labels of the choices (pick, multiPick, choice). */
  items?: string[];
  /** Labels ticked at first (multiPick). */
  picked?: string[];
  /** Current or suggested value (input, save). */
  value?: string;
  /** The validation message for the value last entered (input). */
  validation?: string;
}

/** An answer to a prompt; `cancel` is valid for every kind. */
export type UiAnswer =
  | { kind: "pick"; label: string }
  | { kind: "picks"; labels: string[] }
  | { kind: "text"; text: string }
  | { kind: "confirm" }
  | { kind: "path"; path: string }
  | { kind: "cancel" };

export type AnswerOutcome =
  | { ok: true; remaining: UiPrompt[] }
  /** The answer was not accepted and the prompt stays open (`validation` for an input box). */
  | { ok: false; reason: string; validation?: string; remaining: UiPrompt[] };

export type MessageLevel = "information" | "warning" | "error";
export interface UiMessage { level: MessageLevel; text: string }

/** One level of the path above a diagram: `button` levels open their diagram, the `current` one is the open diagram. */
export interface BreadcrumbLevel { label: string; button: boolean; current: boolean }

/** What an open diagram says about where it is in the model (D189). */
export interface DiagramDrill {
  path: string;
  breadcrumb: BreadcrumbLevel[];
  canGoUp: boolean;
  unsaved: boolean;
}

export interface UiState {
  /** The active editor tab, when there is one. */
  activeEditor?: { kind: string; path?: string; dirty: boolean };
  /** Selected diagram node and line ids, per open diagram. */
  selection: { path: string; ids: string[] }[];
  /** Context menus open in webviews, with their item labels. */
  menus: { owner: string; items: string[] }[];
  /** Per diagram, the label of the edit Undo and Redo would act on. */
  undo: { path: string; undo?: string; redo?: string }[];
  /** Messages shown to the user since the last read; reading drains them (D58). */
  messages: UiMessage[];
  prompts: UiPrompt[];
  /** Navigation history of the requirements editor. */
  navigation: string[];
  /** Per open diagram where it is in the model: path, whether Go Up has a parent, whether it is unsaved (D189). */
  diagrams: DiagramDrill[];
  /** What the clipboard holds, never its content. */
  clipboard: "none" | "text" | "image" | "elements";
  /** The last text the live region of each open diagram and requirements editor said (D195): what a screen reader user last heard. */
  announcements?: { editor: "diagram" | "requirements"; name: string; text: string }[];
}

export type CommandOutcome =
  /** `completed` is false when the command was still running after it opened a prompt or after the wait limit. */
  | { ok: true; completed: boolean; result?: unknown; prompts: UiPrompt[]; note?: string }
  | { ok: false; reason: string; prompts: UiPrompt[] };

/** What a diagram shows after a gesture settled: the metrics the integration tests read, bounded for an agent. */
export interface DiagramObservation {
  path: string;
  /** The diagram that is open afterwards: after Open Inside, Go Up or a path level it is not `path` (D189). */
  opened: string;
  /** The open diagram has never been saved. */
  unsaved: boolean;
  /** The path above the canvas of the open diagram, when its page has reported it. */
  breadcrumb?: BreadcrumbLevel[];
  /** Ids of the nodes that have a marker (a diagram inside). */
  markers?: string[];
  /** Questions that are open (a chooser of Open Inside), answered with sysml_ui_answer. */
  prompts: UiPrompt[];
  selected: string[];
  /** Labels of the context menu that is open (empty when none). */
  menu: string[];
  nodes: { id: string; x: number; y: number; w: number; h: number }[];
  /** After a drag: the requested and applied delta, and whether grid snapping or the parent clamp changed it. */
  drag?: { requested: { dx: number; dy: number }; applied: { dx: number; dy: number }; snapped: boolean; clamped: boolean };
  edgeCount: number;
  /** Labels in the legend when it is shown. */
  legend?: string[];
  descriptions: boolean;
  /** The palette tools listed (those matching the search text), the search text, and the toolbar's snap and helper-line toggles with the helper lines drawn now. */
  palette: string[];
  paletteSearch: string;
  snap: boolean;
  helperLines: boolean;
  guides: number;
  /** While a node is dragged with `dragHold`: the containers that could take it, the faded ones that cannot, and what the pointer is over. */
  dropFeedback?: { valid: string[]; invalid: string[]; hover?: "valid" | "invalid" };
  inlineEditor: boolean;
  inline?: { value: string; error?: string; purpose: string };
  quickBar: string[];
  tool?: string;
  zoom: number;
  clipboard: UiState["clipboard"];
}

export type RequirementsScopeArg = { kind: "package"; qualifiedName: string; project?: string } | { kind: "file"; path: string };
export type RequirementsView = "table" | "matrix" | "document" | "configurations";

/** What the requirements editor shows, as the integration tests read it. */
export interface RequirementsObservation {
  view: RequirementsView;
  scopeName: string;
  outline: { number: string; heading: string; level: number; items: number }[];
  /** The requirements of the view shown: the Document view's items, or the Matrix view's requirement rows (name and text empty there). */
  items: { qn?: string; id: string; name: string; text: string; number: string; selected?: boolean }[];
  matrixRows: { qn: string; kind: string; number: string; id: string; satisfiedBy: string[]; verifiedBy: string[]; status: string }[];
  pendingEdits: string[];
  notice?: { level: string; message: string };
  errors: string[];
}

export type RequirementsAction =
  | { kind: "open"; view?: RequirementsView }
  | { kind: "view"; view: RequirementsView }
  | { kind: "gesture"; gesture: RequirementsGesture }
  | { kind: "exportMatrix"; format: "csv" | "markdown"; path: string }
  | { kind: "observe" };

/** A node of the model tree as listed for an agent. */
export interface TreeNodeInfo {
  id: string;
  label: string;
  description?: string;
  /** The context value that decides which commands the node offers. */
  contextValue: string;
  depth: number;
  hasChildren: boolean;
  selected: boolean;
}

export type TreeOutcome = { ok: true } | { ok: false; reason: string };

export type ScreenshotTarget = { kind: "diagram"; path: string } | { kind: "requirements"; scope: RequirementsScopeArg };

/** VS Code chrome the tutor can only describe, never draw over (D64). */
export type ChromeTargetName = "modelTree" | "treeNewFile" | "treeNewFolder" | "commandPalette";

/** Where a highlight goes. Webview targets resolve inside the webview (D63). */
export type HighlightTarget =
  | { kind: "diagram"; path: string; node?: string; selector?: string }
  | { kind: "requirements"; scope: RequirementsScopeArg; selector: string }
  | { kind: "chrome"; name: ChromeTargetName; command?: string };

export type HighlightOutcome = { ok: true; drawn: boolean } | { ok: false; reason: string };

/** What the user did; kinds and ids only, never text values (D67). */
export interface UserEvent {
  kind: "command" | "selection" | "editor" | "gesture";
  id?: string;
}

export interface UiDriver {
  gate(): UiGate;
  /** Absolute paths of the workspace folders. */
  workspaceRoots(): string[];
  /** Whether a file is there, or open and not saved yet; absent when the driver cannot tell. A diagram that is not there is refused at once. */
  fileExists?(absolutePath: string): boolean;
  /** The projects that declare a package of this qualified name (several: the name does not say which one). Absent when the driver cannot tell. */
  packageProjects?(qualifiedName: string): { name?: string; root: string }[];
  /** Command ids this extension contributes (`contributes.commands`). */
  ownCommands(): string[];
  /** Write one line to the "SysML Agent UI" output channel. */
  audit(line: string): void;
  /** Run an editor command; returns when it settles, opens a prompt, or the wait limit passes. Arguments were validated. */
  runCommand(id: string, args: unknown[]): Promise<CommandOutcome>;
  prompts(): UiPrompt[];
  answer(promptId: number | undefined, answer: UiAnswer): Promise<AnswerOutcome>;
  state(): Promise<UiState>;
  /** Replay a gesture on the open diagram at the absolute `path` (opening it when it is not open); resolves after it settled. Throws with the webview's reason. */
  diagramGesture(path: string, gesture: DiagramGesture): Promise<DiagramObservation>;
  /** Act in the requirements editor of a scope (a file scope has an absolute path) and observe it. Throws with the reason. */
  requirements(scope: RequirementsScopeArg, action: RequirementsAction): Promise<RequirementsObservation>;
  /** Visible nodes below `parent` (the roots when absent), to `depth` levels, at most `limit`. Throws when `parent` is unknown. */
  treeList(parent: string | undefined, depth: number, limit: number): Promise<TreeNodeInfo[]>;
  /** The node last listed with this id. */
  treeNode(id: string): Promise<TreeNodeInfo | undefined>;
  treeSelect(ids: string[]): Promise<TreeOutcome>;
  treeCollapseAll(): Promise<void>;
  /** Run a tree command, with the node as its argument when `nodeId` is given (the node is selected first). */
  treeCommand(command: string, nodeId: string | undefined): Promise<CommandOutcome>;
  /** A PNG of what the webview of the diagram or requirements editor shows, as base64. Throws when it is not open. */
  screenshot(target: ScreenshotTarget): Promise<string>;
  /** Spotlight a target with a callout (text already truncated). A webview that is not in front is brought to the front first. */
  highlight(target: HighlightTarget, text: string): Promise<HighlightOutcome>;
  /** Resolves with the first user action (never an agent action) or undefined at the timeout. */
  waitForUser(timeoutMs: number): Promise<UserEvent | undefined>;
}
