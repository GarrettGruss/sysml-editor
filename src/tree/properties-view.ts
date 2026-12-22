/** The Properties view in the SysML sidebar: a webview that shows the selected element. It talks to the host only through postMessage. */
import { randomBytes } from "node:crypto";
import * as vscode from "vscode";
import { logEvent, noopLogger, type Logger } from "../logger.js";
import type { Element } from "../shared/model/types.js";
import type { ModelReader } from "../shared/model/reader.js";
import { nodeAtOffset, nodeForElement, resolveNode, type ModelNode } from "./tree-model.js";
import { uriKey } from "../uri-key.js";
import { PropertiesModel, handlePropertiesMessage, parsePropertiesMessage, type PropertiesEdits, type PropertiesState, type ShownPlaces } from "../model-service/properties.js";

export const PROPERTIES_VIEW_ID = "sysmlProperties";

export class PropertiesViewProvider implements vscode.WebviewViewProvider {
  private view: vscode.WebviewView | undefined;
  model: PropertiesModel | undefined;

  constructor(
    private readonly extensionUri: vscode.Uri,
    private readonly edits: () => PropertiesEdits,
    private readonly logger?: Logger,
  ) {}

  resolveWebviewView(view: vscode.WebviewView): void {
    this.view = view;
    const root = vscode.Uri.joinPath(this.extensionUri, "dist", "webview");
    const webview = view.webview;
    webview.options = { enableScripts: true, localResourceRoots: [root] };
    webview.onDidReceiveMessage((m: unknown) => void this.handle(m));
    this.model?.setVisible(view.visible);
    view.onDidChangeVisibility(() => this.model?.setVisible(view.visible));
    view.onDidDispose(() => {
      if (this.view === view) this.view = undefined;
    });
    const nonce = randomBytes(16).toString("base64");
    const csp = ["default-src 'none'", `style-src ${webview.cspSource}`, `script-src 'nonce-${nonce}'`].join("; ");
    const css = webview.asWebviewUri(vscode.Uri.joinPath(root, "properties.css"));
    const js = webview.asWebviewUri(vscode.Uri.joinPath(root, "properties.js"));
    webview.html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><meta http-equiv="Content-Security-Policy" content="${csp}"><meta name="viewport" content="width=device-width, initial-scale=1"><link rel="stylesheet" href="${css}"><title>Properties</title></head><body><div id="root"></div><script nonce="${nonce}" src="${js}"></script></body></html>`;
  }

  get visible(): boolean {
    return this.view?.visible ?? false;
  }

  /** The last state sent (tests read it). */
  lastState: PropertiesState | undefined;

  post(state: PropertiesState): void {
    this.lastState = state;
    void this.view?.webview.postMessage({ type: "state", state });
  }

  /** A message from the webview (also the entry point for tests); anything malformed is ignored. */
  async handle(message: unknown): Promise<void> {
    const m = parsePropertiesMessage(message);
    if (!m) return;
    if (m.type === "ready") return this.model?.resend();
    logEvent(this.logger ?? noopLogger, "debug", "properties.edit", () => ({ type: m.type, id: m.ref.id }));
    try {
      await handlePropertiesMessage(this.edits(), m);
    } catch (e) {
      this.logger?.error(`properties: ${m.type} failed: ${e instanceof Error ? e.message : String(e)}`);
    }
  }
}

export interface PropertiesWiring {
  index: ModelReader;
  provider: PropertiesViewProvider;
  treeView: vscode.TreeView<ModelNode>;
  blocker: (uri: string) => string | undefined;
  shown: ShownPlaces;
  logger: Logger;
}

/**
 * Connect the view to its three selection sources (tree, diagram, text cursor) and to the index revision (D98).
 * Returns the model, the diagram hook and the disposables.
 */
export function wirePropertiesView(w: PropertiesWiring): { model: PropertiesModel; selectElement: (el: Element) => void; disposable: vscode.Disposable } {
  const model = new PropertiesModel(w.index, (s) => w.provider.post(s), {
    blocker: w.blocker,
    shown: w.shown,
    log: (source, state) => logEvent(w.logger, "debug", "properties.refresh", () => ({ source, state: state.kind })),
  });
  w.provider.model = model;
  const selectElement = (el: Element) => {
    const n = nodeForElement(w.index, el);
    if (n) model.select(n, "diagram");
  };
  let cursorTimer: ReturnType<typeof setTimeout> | undefined;
  const followCursor = (editor: vscode.TextEditor | undefined) => {
    if (!editor || !model.visible) return;
    if (cursorTimer) clearTimeout(cursorTimer);
    cursorTimer = setTimeout(() => {
      const doc = editor.document;
      if (doc.isClosed) return;
      const key = uriKey(doc.uri);
      if (w.index.getDocument(key)?.text !== doc.getText()) return;
      const node = nodeAtOffset(w.index, key, doc.offsetAt(editor.selections[0]!.active));
      if (node) model.select(node, "cursor");
    }, 120);
  };
  const disposable = vscode.Disposable.from(
    w.treeView.onDidChangeSelection((e) => {
      const n = e.selection.find((x) => resolveNode(w.index, x));
      if (n) model.select(n, "tree");
      else if (e.selection.length === 0 && !model.selected) model.select(undefined, "tree");
    }),
    vscode.window.onDidChangeTextEditorSelection((e) => followCursor(e.textEditor)),
    w.index.onDidChange(() => model.revisionChanged()),
    { dispose: () => { if (cursorTimer) clearTimeout(cursorTimer); model.dispose(); } },
  );
  return { model, selectElement, disposable };
}
