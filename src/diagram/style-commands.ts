/**
 * The frame, banner and node style commands (D112) that ask the user for a value. Each is a layout edit of the diagram file kept in
 * memory until the diagram is saved, never a model edit. No `vscode` import.
 */
import type { StyleCommand } from "../ui-gestures.js";
import type { DiagramDocument } from "../shared/diagram-format.js";
import { applyBanner, applyFrame, applyFramePart, applyNodeStyle, bannerOf, frameOf, isColor, nodeStyleOf, type NodeStylePatch } from "./style.js";

export const STYLE_COMMANDS: readonly StyleCommand[] = ["nodeStyle", "frame", "legend", "banner"];

interface Item { label: string; description?: string }
export interface StyleHost {
  ui: {
    notify(message: string): void;
    pick<T extends Item>(items: readonly T[], options: { title?: string; placeHolder?: string }): Promise<T | undefined>;
    input(options: { title?: string; prompt?: string; value?: string }): Promise<string | undefined>;
  };
  doc: DiagramDocument;
  selected: string[];
  now(): DiagramDocument | undefined;
  edit(doc: DiagramDocument, label: string): void;
}

/** Colours the picker offers besides a typed one. */
export const COLOR_CHOICES: readonly { label: string; value: string | null }[] = [
  { label: "Default", value: null }, { label: "White", value: "#ffffff" }, { label: "Light gray", value: "#e0e0e0" }, { label: "Red", value: "#e57373" },
  { label: "Orange", value: "#ffb74d" }, { label: "Yellow", value: "#fff176" }, { label: "Green", value: "#81c784" }, { label: "Blue", value: "#64b5f6" },
  { label: "Purple", value: "#ba68c8" }, { label: "Black", value: "#000000" },
];

async function askColor(h: StyleHost, title: string): Promise<string | null | undefined> {
  const items = [...COLOR_CHOICES.map((c) => ({ label: c.label, value: c.value as string | null | undefined })), { label: "Custom...", value: undefined as string | null | undefined }];
  const pick = await h.ui.pick(items, { title, placeHolder: "Choose a colour" });
  if (!pick) return undefined;
  if (pick.label !== "Custom...") return pick.value as string | null;
  const typed = await h.ui.input({ title, prompt: "A colour as #rrggbb or a CSS colour name" });
  if (typed === undefined) return undefined;
  if (!isColor(typed.trim())) { h.ui.notify(`"${typed.trim()}" is not a colour: use #rrggbb or a CSS colour name.`); return undefined; }
  return typed.trim();
}

export async function styleCommand(h: StyleHost, command: StyleCommand): Promise<void> {
  const cur = h.now() ?? h.doc;
  if (command === "banner") {
    const text = await h.ui.input({ title: "Diagram Banner", prompt: "Text drawn above and below the diagram, such as a classification marking (empty removes it)", value: bannerOf(cur) ?? "" });
    if (text === undefined) return;
    const next = applyBanner(h.now() ?? cur, text);
    if (next) h.edit(next, text.trim() ? "Set Banner" : "Remove Banner");
    return;
  }
  if (command === "legend") {
    const text = await h.ui.input({ title: "Diagram Legend", prompt: "Legend drawn once inside the frame, below the diagram (empty removes it; no length limit)", value: frameOf(cur)?.legend ?? "" });
    if (text === undefined) return;
    const next = applyFramePart(h.now() ?? cur, "legend", text);
    if (next) h.edit(next, text.trim() ? "Set Legend" : "Remove Legend");
    return;
  }
  if (command === "frame") {
    const f = frameOf(cur);
    const title = await h.ui.input({ title: "Diagram Frame", prompt: "Title of the frame (empty removes the frame)", value: f?.title ?? "" });
    if (title === undefined) return;
    let kind: string | undefined;
    if (title.trim()) {
      kind = await h.ui.input({ title: "Diagram Frame", prompt: "Kind of diagram shown in the frame, such as bdd, ibd, act or stm (optional)", value: f?.kind ?? "" });
      if (kind === undefined) return;
    }
    const next = applyFrame(h.now() ?? cur, title.trim() ? { title, ...(kind?.trim() ? { kind } : {}), ...(f?.legend ? { legend: f.legend } : {}) } : null);
    if (next) h.edit(next, title.trim() ? "Set Frame" : "Remove Frame");
    return;
  }
  if (!h.selected.length) { h.ui.notify("Select one or more nodes to style."); return; }
  const prop = await h.ui.pick([
    { label: "Fill", description: "the background colour" }, { label: "Line", description: "the outline colour" },
    { label: "Font colour" }, { label: "Bold", description: "toggle bold text" }, { label: "Reset style", description: "back to the default look" },
  ], { title: "Node Style", placeHolder: "Choose what to change" });
  if (!prop) return;
  let patch: NodeStylePatch;
  if (prop.label === "Reset style") patch = { fill: null, line: null, fontColor: null, bold: null };
  else if (prop.label === "Bold") {
    // Read the state the edit is applied to (the document now, after the picker closed), not the one before it.
    const live = h.now() ?? cur;
    const bold = h.selected.every((id) => { const n = live.nodes.find((x) => x.id === id); return n && nodeStyleOf(n).bold === true; });
    patch = { bold: !bold };
  } else {
    const c = await askColor(h, `Node Style: ${prop.label}`);
    if (c === undefined) return;
    patch = prop.label === "Fill" ? { fill: c } : prop.label === "Line" ? { line: c } : { fontColor: c };
  }
  const next = applyNodeStyle(h.now() ?? cur, h.selected, patch);
  if (next) h.edit(next, "Node Style");
  else h.ui.notify("Nothing changes.");
}
