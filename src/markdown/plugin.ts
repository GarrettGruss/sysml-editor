/**
 * The markdown-it plugin of the Markdown preview (D120, #402): a link to a `.sysmld` file keeps its link and gets a placeholder after it.
 * The placeholder carries the resolved view model (or the reason there is none); the preview script draws it. No `vscode` import and no DOM.
 */
import type { ViewModel } from "../diagram/view-model.js";

export type LinkedDiagram = { ok: true; viewModel: ViewModel } | { ok: false; message: string };

/** The few markdown-it members used here (the package ships no types we depend on). */
interface Token { type: string; content: string; meta?: unknown; children: Token[] | null; attrGet(name: string): string | null }
interface CoreState { tokens: Token[]; env: unknown; Token: new (type: string, tag: string, nesting: number) => Token }
export interface MarkdownItLike { renderer: { rules: Record<string, (tokens: Token[], idx: number, options: unknown, env: unknown) => string> }; core: { ruler: { push(name: string, fn: (state: CoreState) => void): void } } }

export const DIAGRAM_CLASS = "sysml-diagram";
export const ERROR_CLASS = "sysml-diagram-error";

/** The path of a link to a diagram file (without query or fragment), or undefined for any other link. */
export function diagramPath(href: string | null): string | undefined {
  if (!href || /^[a-z][a-z0-9+.-]*:/i.test(href) && !/^file:/i.test(href)) return undefined;
  const p = href.replace(/[?#].*$/, "");
  return /\.sysmld$/i.test(p) ? p : undefined;
}

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** The HTML after a diagram link. A block-level span, so it is valid inside the link's paragraph. */
export function placeholderHtml(href: string, linked: LinkedDiagram, report: boolean): string {
  if (!linked.ok) return `<span class="${ERROR_CLASS}" style="display:block" data-sysml-href="${esc(href)}"${report ? ' data-sysml-report="1"' : ""}>${esc(linked.message)}</span>`;
  return `<span class="${DIAGRAM_CLASS}" style="display:block" data-sysml-href="${esc(href)}"${report ? ' data-sysml-report="1"' : ""} data-sysml-vm="${esc(JSON.stringify(linked.viewModel))}"></span>`;
}

/**
 * Register the plugin. `resolve` gets the link target and the markdown-it environment. The diagram is resolved when the page is
 * rendered, not when it is parsed: only the render environment carries the file being rendered (`currentDocument`).
 */
export function sysmldPlugin(md: MarkdownItLike, resolve: (href: string, env: unknown) => LinkedDiagram, report: () => boolean = () => false): void {
  md.renderer.rules.sysml_diagram = (tokens, idx, _options, env) => {
    const href = tokens[idx]!.meta as string;
    return placeholderHtml(href, resolve(href, env), report());
  };
  md.core.ruler.push("sysml_diagram_links", (state) => {
    for (const block of state.tokens) {
      if (block.type !== "inline" || !block.children) continue;
      const out: Token[] = [];
      let href: string | undefined;
      for (const t of block.children) {
        out.push(t);
        if (t.type === "link_open") href = diagramPath(t.attrGet("href")) !== undefined ? (t.attrGet("href") ?? undefined) : undefined;
        else if (t.type === "link_close" && href !== undefined) {
          const marker = new state.Token("sysml_diagram", "", 0);
          marker.meta = href;
          out.push(marker);
          href = undefined;
        }
      }
      block.children = out;
    }
  });
}
