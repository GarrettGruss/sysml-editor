/**
 * The name and the text summary of a drawn diagram (D202): the `<title>` and `<desc>` of an exported SVG and the summary under a diagram
 * in the Markdown preview. Built from the view model alone, in the order the nodes are listed, with nesting shown by indentation.
 * No DOM and no `vscode`.
 */
import { lastNames } from "../../shared/model/names.js";
import type { ViewModel } from "../../diagram/view-model.js";

const SHOWN = 60;

/** "Name, kind diagram": the frame title or the root's last name, and the kind of the diagram. */
export function diagramName(vm: ViewModel): string {
  const name = vm.frame?.title || lastNames(vm.root ?? "");
  return `${name} (${vm.frame?.kind || vm.kind})`.trim();
}

const nodeText = (n: ViewModel["nodes"][number]): string => `${n.keyword ? `${n.keyword.replace(/[«»]/g, "")} ` : ""}${n.label}`.trim();

/** One entry per node (nested ones after their owner, with their depth) and one per line (`A to B`, with its label), at most `SHOWN` of each. */
export function diagramSummary(vm: ViewModel): { nodes: { depth: number; text: string }[]; lines: string[]; moreNodes: number; moreLines: number } {
  const byId = new Map(vm.nodes.map((n) => [n.id, n] as const));
  const children = new Map<string | undefined, ViewModel["nodes"]>();
  for (const n of vm.nodes) {
    const owner = n.parent ?? n.attachedTo;
    const key = owner !== undefined && byId.has(owner) ? owner : undefined;
    children.set(key, [...(children.get(key) ?? []), n]);
  }
  const nodes: { depth: number; text: string }[] = [];
  const walk = (key: string | undefined, depth: number): void => {
    for (const n of children.get(key) ?? []) {
      nodes.push({ depth, text: nodeText(n) });
      walk(n.id, depth + 1);
    }
  };
  walk(undefined, 0);
  const end = (id: string): string => (byId.has(id) ? byId.get(id)!.label : id);
  const lines = vm.edges.map((e) => `${end(e.source)} to ${end(e.target)}${e.label ? `: ${e.label}` : ""}`);
  return { nodes: nodes.slice(0, SHOWN), lines: lines.slice(0, SHOWN), moreNodes: Math.max(0, nodes.length - SHOWN), moreLines: Math.max(0, lines.length - SHOWN) };
}

/** The sentence for `<desc>`: the counts and the first connections. */
export function diagramDescription(vm: ViewModel): string {
  const s = diagramSummary(vm);
  const count = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
  const head = `${count(vm.nodes.length, "element", "elements")} and ${count(vm.edges.length, "line", "lines")}.`;
  const names = s.nodes.length ? ` Elements: ${s.nodes.map((n) => n.text).join(", ")}${s.moreNodes ? ` and ${s.moreNodes} more` : ""}.` : "";
  const lines = s.lines.length ? ` Lines: ${s.lines.join("; ")}${s.moreLines ? ` and ${s.moreLines} more` : ""}.` : "";
  return head + names + lines;
}
