import { describe, expect, it } from "vitest";
import { diagramPath, sysmldPlugin, type LinkedDiagram, type MarkdownItLike } from "./plugin.js";

type Tok = { type: string; content: string; children: Tok[] | null; attrGet(n: string): string | null };
const tok = (type: string, content = "", href?: string): Tok => ({ type, content, children: null, attrGet: (n) => (n === "href" ? href ?? null : null) });

function run(children: Tok[], resolve: (href: string) => LinkedDiagram) {
  let rule: ((s: never) => void) | undefined;
  const rules: Record<string, (t: Tok[], i: number, o: unknown, env: unknown) => string> = {};
  const md = { renderer: { rules }, core: { ruler: { push: (_n: string, fn: never) => { rule = fn; } } } } as unknown as MarkdownItLike;
  sysmldPlugin(md, resolve);
  const inline = { ...tok("inline"), children };
  rule!({ tokens: [tok("paragraph_open"), inline], env: {}, Token: class { type: string; content = ""; children = null; meta: unknown; constructor(t: string) { this.type = t; } attrGet() { return null; } } } as never);
  // The renderer rule turns the marker into HTML, as markdown-it does when rendering.
  return inline.children!.map((t) => (t.type === "sysml_diagram" ? { ...t, type: "html_inline", content: rules.sysml_diagram!([t], 0, {}, {}) } : t));
}

describe("markdown-it plugin", () => {
  it("recognises links to diagram files only", () => {
    expect(diagramPath("diagrams/a.sysmld")).toBe("diagrams/a.sysmld");
    expect(diagramPath("a.sysmld#x")).toBe("a.sysmld");
    expect(diagramPath("a.sysml")).toBeUndefined();
    expect(diagramPath("https://x.org/a.sysmld")).toBeUndefined();
    expect(diagramPath(null)).toBeUndefined();
  });

  it("keeps the link and adds a placeholder after it, only for diagram links", () => {
    const out = run([tok("link_open", "", "a.sysmld"), tok("text", "A"), tok("link_close"), tok("link_open", "", "b.md"), tok("text", "B"), tok("link_close")],
      () => ({ ok: true, viewModel: { nodes: [] } as never }));
    expect(out.map((t) => t.type)).toEqual(["link_open", "text", "link_close", "html_inline", "link_open", "text", "link_close"]);
    expect(out[3]!.content).toContain('class="sysml-diagram"');
    expect(out[3]!.content).toContain('data-sysml-vm="');
    expect(out[3]!.content).not.toContain('"nodes"');
  });

  it("shows an escaped message for a diagram that cannot be shown", () => {
    const out = run([tok("link_open", "", "a.sysmld"), tok("text", "A"), tok("link_close")], () => ({ ok: false, message: "a <b> was not found" }));
    expect(out[3]!.content).toContain('class="sysml-diagram-error"');
    expect(out[3]!.content).toContain("a &lt;b&gt; was not found");
  });
});
