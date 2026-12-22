import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import type { DiagramDocument, DiagramProblem } from "../shared/diagram-format.js";
import type { CrossingMeasure } from "../diagram/crossing-store.js";
import type { IdResolver } from "../diagram/allocation-lines.js";
import type { SourceMapper } from "../diagram/resolve.js";
import type { ModelService } from "../model-service/service.js";
import type { UiDriver } from "./ui-driver.js";
import type { SurfaceSnapshot } from "./editor-surfaces.js";

/** What a tool handler can use. Transport-free: adapters build one of these. */
export interface ToolContext {
  index: ModelReader;
  /** Resolves when `reader` has loaded; the tool then also awaits `reader.settled()` so it holds the editor's current text. */
  readerReady?(): Promise<void>;
  /** Document URI to workspace-relative path (forward slashes); undefined if it is outside the workspace. */
  uriToPath(uri: string): string | undefined;
  /** Workspace-relative path to document URI; undefined if no such document is known. */
  pathToUri(path: string): string | undefined;
  /** The diagram files of the workspace; implemented by the VS Code layer. Absent when diagrams are not available. */
  diagrams?: DiagramService;
  /** The model-changing operations; implemented by the VS Code layer. Absent when editing is not available. */
  edits?: EditContext;
  /** The UI-control driver; implemented by the VS Code layer. Absent when UI control is not available. */
  ui?: UiDriver;
  /** Value of `sysml.diagram.maxElements`; absent: the linter default. */
  diagramMaxElements?(): number;
  /** `sysml.diagram.lint.crossings` and `crossingsMin`; absent: warning and 1. */
  diagramCrossingLint?(): { severity: "off" | "info" | "warning"; min: number };
  /** The workspace files the DoDAF generator writes; implemented by the VS Code layer. Absent when not available. */
  dodaf?: DodafFiles;
}

/** Workspace file access for the DoDAF generator. Paths are workspace-relative with forward slashes; implementations refuse any path that resolves outside the workspace. */
export interface DodafFiles {
  /** False in an untrusted workspace: the generator refuses. */
  isTrusted(): boolean;
  exists(path: string): Promise<boolean>;
  writeText(path: string, text: string): Promise<void>;
  writeBytes(path: string, bytes: Uint8Array): Promise<void>;
  readBytes(path: string): Promise<Uint8Array>;
  /** The text of the shipped DoDAF.sysml library; absent when not available. */
  libraryText?(): Promise<string>;
  /** Deletes a file this generator wrote earlier. */
  remove?(path: string): Promise<void>;
}

/** What the edit tools need: the shared `ModelService`, the trust state and the mapping of diagram paths. */
export interface EditContext {
  service: ModelService;
  /** False in an untrusted workspace: the write tools refuse. */
  isTrusted(): boolean;
  /** URI of the diagram file for a workspace-relative path; throws `ToolError` for an invalid or unknown path. */
  diagramUri(path: string): Promise<string>;
}

/** A diagram file as listed: parsed when it parses. */
export interface DiagramFileInfo {
  /** Workspace-relative path. */
  path: string;
  /** The diagram is open in an editor (its in-memory content is shown). */
  open: boolean;
  /** Open with changes not saved yet. */
  unsaved?: boolean;
  doc?: DiagramDocument;
  problems?: DiagramProblem[];
}

/** A diagram read for a tool: the open document when there is one, else the file. */
export interface DiagramContent {
  path: string;
  open: boolean;
  /** Open with changes that are not saved. */
  unsaved: boolean;
  doc: DiagramDocument;
  sourceOf: SourceMapper;
  /** The line crossings the diagram webview last measured (D148); `open` says they are current. Absent when it never measured. */
  crossings?: CrossingMeasure & { open: boolean };
  /** Resolves an `e_` ID of the workspace's `.sysml/ids.json` to its element, so `@Allocation` record lines are derived as the editor draws them (#755). */
  elementOfId?: IdResolver;
}

export type DiagramImage = { ok: true; png: Uint8Array; svg?: undefined } | { ok: true; svg: string; png?: undefined } | { ok: false; reason: string };

/** How a write reached the diagram: as an undoable, unsaved edit of the open editor, or on disk. */
export type DiagramWrite = "editor" | "file" | "none";

export interface DiagramWriteResult {
  applied: DiagramWrite;
  doc: DiagramDocument;
  sourceOf: SourceMapper;
  path: string;
  /** A layout: the line crossings before and after, and `kept: true` when the previous layout was kept (the new one was worse, #769). */
  layout?: {
    crossingsBefore?: number; crossingsAfter?: number; kept: boolean; note: string;
    /** The bar of the drawing (D217): present when the layout was drawn. `problems` are `{ code, count, items, message }`, at most 10 items each. */
    meetsBar?: boolean; problems?: { code: string; count: number; items: string[]; message: string }[]; line?: string;
    /** The elements against the limit, and the containers that could become a detail diagram (D219). */
    size?: { elements: number; max: number; over: boolean; split: string[] };
    /** Nodes kept where the user placed them by hand (D217). */
    placedKept?: number;
  };
}

/** What the user is looking at, as the diagram editors report it. Ids are diagram node and edge ids. */
export interface EditorState {
  active?: { path: string; /** The diagram is in the active tab; false when it is only the last active, still visible, diagram (the user is elsewhere, e.g. in the chat). */ focused: boolean; hover?: string; selection: string[] };
  /** Workspace-relative paths of the other open diagrams. */
  open: string[];
}

/**
 * What the diagram tools need from the editor. All paths are workspace-relative with forward slashes.
 * Methods throw `ToolError` for expected failures (missing file, invalid path, unparsed file).
 */
export interface DiagramService {
  /** False in an untrusted workspace: the write tools refuse. */
  isTrusted(): boolean;
  list(): Promise<DiagramFileInfo[]>;
  read(path: string): Promise<DiagramContent>;
  /** A PNG (default) or the SVG text in the fixed light theme, rendered by the diagram webview; never throws for a rendering failure. */
  renderImage(path: string, format?: "png" | "svg"): Promise<DiagramImage>;
  /** Write a new diagram file, never overwriting; `path` undefined means beside the root's source file. */
  create(request: { path?: string; root: Element; make(sourceOf: SourceMapper): DiagramDocument }): Promise<DiagramWriteResult>;
  /** One edit: `change` returns the new document, or undefined for no change. Open diagram: undoable and unsaved; otherwise the file. */
  edit(path: string, label: string, change: (doc: DiagramDocument, sourceOf: SourceMapper) => DiagramDocument | undefined): Promise<DiagramWriteResult>;
  /** The active diagram editor with the id under the pointer and the selected ids (diagram node and edge ids), and the paths of the other open diagrams. */
  editorState(): EditorState;
  /** The selections made in the Model tree, the requirements editor and a text editor, and the surface used last (#403). */
  surfaces?(): SurfaceSnapshot;
  /** Open diagram: the Auto-layout command (undoable, unsaved); the previous layout is kept when it is the better one, unless `force`. Closed: laid out in a temporary panel by the same rules, and the file is written. */
  layout(path: string, direction?: "down" | "right" | "left" | "up", force?: boolean, replacePlaced?: boolean, maxElements?: number): Promise<DiagramWriteResult>;
  /** Open diagram without unsaved changes: reloads its editor from the file on disk (used after the file was recreated). False when not open, dirty or not reloaded. */
  reload?(path: string): Promise<boolean>;
}

/** `text` is JSON. `image` is set by `sysml_read_diagram` when an image was asked for and could be rendered. */
export interface ToolResult {
  text: string;
  isError?: boolean;
  image?: { data: Uint8Array; mimeType: string };
  /** The result as an object matching the tool's `outputSchema`: the parsed JSON text, or `{ text }` for a text result. Set by `invokeTool` on success only. */
  structured?: Record<string, unknown>;
}

export type JsonSchemaType = "object" | "string" | "integer" | "number" | "boolean" | "array" | "null";

/** The subset of JSON Schema the validator understands. */
export interface JsonSchema {
  type?: JsonSchemaType | JsonSchemaType[];
  description?: string;
  properties?: Record<string, JsonSchema>;
  required?: string[];
  additionalProperties?: boolean;
  enum?: unknown[];
  minimum?: number;
  maximum?: number;
  default?: unknown;
  items?: JsonSchema;
  minItems?: number;
  minLength?: number;
  maxLength?: number;
  /** Exactly one of the alternatives must match. */
  oneOf?: JsonSchema[];
  /** Local reference of the form `#/definitions/<name>`. */
  $ref?: string;
  definitions?: Record<string, JsonSchema>;
}

export interface ToolDefinition {
  /** snake_case. */
  name: string;
  /** Written for an AI agent: what it returns, when to use it, what the inputs mean. */
  description: string;
  inputSchema: JsonSchema & { type: "object" };
  /** Shape of `ToolResult.structured` on success (MCP `outputSchema`). Attached to every tool in `toolDefinitions`. */
  outputSchema?: JsonSchema & { type: "object" };
  readOnly: boolean;
  handler(input: Record<string, unknown>, ctx: ToolContext): ToolResult | Promise<ToolResult>;
}

/** Thrown by handlers for expected failures; turned into an `isError` result. */
export class ToolError extends Error {}

/** A tool as published: with its output schema. */
export type PublishedTool = ToolDefinition & { outputSchema: JsonSchema & { type: "object" } };
