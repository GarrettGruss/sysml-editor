/**
 * The palette and the properties panel of the diagram editor (HTML next to the SVG drawing), and
 * what they report to the test API. The panels only collect user input; the host runs the model edit.
 */
import { announcer } from "../shared/announce.js";
import { CONNECT_TOOLS, paletteFor, type PaletteItem } from "../../diagram/palette.js";
import type { ConnectRelation, ModelIntent, PropertyChanges, RelationRow, RelationsState } from "../../diagram/protocol.js";
import { renderRelations } from "./relations.js";
import type { ViewModel, VmEdge, VmNode } from "../../diagram/view-model.js";
import type { GroupCommand } from "../../ui-gestures.js";
import type { DiagramGroup } from "../../shared/diagram-groups.js";
import { ARRANGEMENTS, chainOf, commonGroup, defaultOrder, groupName, nodesOf, noStrategyReason, STRATEGY_CHOICES, type GroupLayoutPatch } from "../../diagram/groups.js";

type Relation = ConnectRelation;
const isConnect = (kind: string): boolean => CONNECT_TOOLS.has(kind);
export type Tool = { kind: "add"; item: PaletteItem } | { kind: "connect"; relation?: Relation };
export type Field = "name" | "shortName" | "type" | "multiplicity" | "documentation";
export type TransitionField = "trigger" | "guard" | "effect";
/** A part of the frame or banner the user can select on the canvas. */
export type FramePart = "frame" | "legend" | "banner";
export interface Suggestion { name: string; qualifiedName: string; library: boolean }

export interface ToolsHost {
  onModel(intent: ModelIntent): void;
  suggest(id: string, query: string): Promise<Suggestion[]>;
  chooseTool(tool: Tool | undefined): void;
  /** The per-diagram toggle for the descriptions on the nodes (diagram style, a layout edit). */
  toggleDescriptions(show: boolean): void;
  /** The per-diagram legend toggle (diagram style, a layout edit). */
  toggleLegend(show: boolean): void;
  /** The Requirements View containment edges toggle (D73). */
  toggleContainment(show: boolean): void;
  /** The per-diagram "Show quick handles" toggle (issue 680). */
  toggleQuickHandles(show: boolean): void;
  /** A Sequence View draws its owner as the context round the lifelines (issue 788). */
  toggleSequenceContext(show: boolean): void;
  /** An Action Flow view draws one lane per performer (add-action-swimlanes D226). */
  toggleSwimlanes(show: boolean): void;
  /** The frame title, kind or legend, or the banner, changed in Properties (empty text removes it). */
  onFrameText(part: "title" | "kind" | "legend" | "banner", text: string): void;
  /** A row of Connected to or Flows was activated (D188). */
  onRelation(row: RelationRow): void;
  /** Reset Route of a line drawn by hand, from its Properties (#1073): the line is routed automatically again. */
  onResetRoute(id: string): void;
  /** The title or arrangement of the group of the selected nodes changed in Properties; the group is laid out at once (add-layout-groups D217). */
  onStrategy(strategy: string): void;
  onGroup(command: GroupCommand, ids: readonly string[], arg: GroupLayoutPatch & { group: string; title?: string }): void;
}

export interface PropertiesState {
  visible: boolean;
  /** Id of the node shown; absent when the panel asks for a single selection. */
  id?: string;
  kind?: string;
  qualifiedName?: string;
  fields: Record<string, { value: string; disabled: boolean }>;
  note?: string;
  /** Inside, Connected to and Flows as listed now. */
  relations?: { title: string; rows: string[] }[];
}

const FIELDS: { field: Field; label: string; multiline?: boolean }[] = [
  { field: "name", label: "Name" },
  { field: "shortName", label: "Short name" },
  { field: "type", label: "Type" },
  { field: "multiplicity", label: "Multiplicity" },
  { field: "documentation", label: "Documentation", multiline: true },
];

function el<K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined) e.textContent = text;
  return e;
}

/** Why an element cannot be edited from this diagram. `definitionOf`: an inherited node, whose refusal offers "Go to Definition". */
export function refusal(n: VmNode | undefined, what: string, none: string): { text: string; definitionOf?: string } {
  if (!n?.resolved) return { text: `An unresolved item cannot be ${what}.` };
  const l = n.props?.locked;
  if (l === "inherited") return { text: `'${n.props?.name ?? n.label}' is inherited from ${n.inherited?.from ?? "its definition"} and cannot be ${what} here. Change it in the definition.`, definitionOf: n.id };
  if (l === "library") return { text: "Standard library content is read-only." };
  if (l === "readonly") return { text: n.props?.lockedReason ?? "This element's file cannot be edited." };
  return { text: none };
}

export class Tools {
  readonly palette = el("div", "palette");
  readonly props = el("div", "props");
  private kind?: string;
  private tool?: Tool;
  private shown?: VmNode;
  /** The edge the panel shows (a transition, succession or message), instead of a node. */
  private shownEdge?: VmEdge;
  private readonly inputs = new Map<string, HTMLInputElement | HTMLTextAreaElement>();
  private readonly list = el("datalist");
  private readonly body = el("div", "props-body");
  private readonly noticeLine = el("div", "props-notice");
  private suggestSeq = 0;
  /** What the host last said about the selection (D188); drawn only while it is about what the panel shows. */
  private relations?: RelationsState;
  /** The panel shows the diagram's own Properties (nothing selected). */
  private diagramShown = false;
  private buttons: HTMLButtonElement[] = [];
  /** The palette search (D111): filters the tools by name as the user types. */
  private readonly searchInput = el("input", "palette-search");
  private readonly searchClear = el("button", "palette-search-clear", "\u00d7");
  private readonly searchRow = el("div", "palette-search-row");
  private readonly noMatch = el("div", "palette-empty", "No tool matches.");
  /** "Show descriptions": the diagram style that shows or hides the first `doc` on the nodes. */
  readonly descriptionToggle = document.createElement("input");
  private readonly descriptionRow = el("label", "palette-toggle");
  readonly legendToggle = document.createElement("input");
  private readonly legendRow = el("label", "palette-toggle");
  readonly containmentToggle = document.createElement("input");
  private readonly containmentRow = el("label", "palette-toggle");
  readonly quickHandlesToggle = document.createElement("input");
  private readonly quickHandlesRow = el("label", "palette-toggle");
  readonly contextToggle = document.createElement("input");
  private readonly contextRow = el("label", "palette-toggle");

  constructor(host: HTMLElement, private readonly cb: ToolsHost) {
    this.descriptionToggle.type = "checkbox";
    this.descriptionToggle.checked = true;
    this.descriptionToggle.dataset.toggle = "descriptions";
    this.descriptionToggle.addEventListener("change", () => this.cb.toggleDescriptions(this.descriptionToggle.checked));
    this.descriptionRow.title = "Show or hide the descriptions (the first doc comment) on the elements of this diagram. Saved with the diagram layout; the model text does not change.";
    this.descriptionRow.append(this.descriptionToggle, document.createTextNode(" Descriptions"));
    this.legendToggle.type = "checkbox";
    this.legendToggle.dataset.toggle = "legend";
    this.legendToggle.addEventListener("change", () => this.cb.toggleLegend(this.legendToggle.checked));
    this.legendRow.title = "Show a legend of the element and line kinds drawn. Saved with the diagram layout; the model text does not change.";
    this.legendRow.append(this.legendToggle, document.createTextNode(" Legend"));
    this.containmentToggle.type = "checkbox";
    this.containmentToggle.dataset.toggle = "containment";
    this.containmentToggle.addEventListener("change", () => this.cb.toggleContainment(this.containmentToggle.checked));
    this.containmentRow.title = "Draw a containment line from a requirement to the requirements it owns. Saved with the diagram layout; the model text does not change.";
    this.containmentRow.append(this.containmentToggle, document.createTextNode(" Containment"));
    this.quickHandlesToggle.type = "checkbox";
    this.quickHandlesToggle.dataset.toggle = "quickHandles";
    this.quickHandlesToggle.addEventListener("change", () => this.cb.toggleQuickHandles(this.quickHandlesToggle.checked));
    this.quickHandlesRow.title = "Show the quick handles that start a line from an element. With them off, the right-click menu still offers every add and connect command. Saved with the diagram layout.";
    this.quickHandlesRow.append(this.quickHandlesToggle, document.createTextNode(" Show quick handles"));
    this.contextToggle.type = "checkbox";
    this.contextToggle.dataset.toggle = "sequenceContext";
    this.contextToggle.addEventListener("change", () => this.cb.toggleSequenceContext(this.contextToggle.checked));
    this.contextRow.title = "Draw the part, occurrence or interaction that owns the lifelines as the box they sit in. Saved with the diagram layout.";
    this.contextRow.append(this.contextToggle, document.createTextNode(" Context"));
    this.searchInput.type = "search";
    this.searchInput.placeholder = "Search tools";
    this.searchInput.setAttribute("aria-label", "Search palette tools");
    this.searchInput.dataset.testid = "palette-search";
    this.searchInput.addEventListener("input", () => this.applyFilter());
    this.searchInput.addEventListener("keydown", (e) => { if (e.key === "Escape") this.search(""); e.stopPropagation(); });
    this.searchClear.type = "button";
    this.searchClear.title = "Clear the search";
    this.searchClear.setAttribute("aria-label", "Clear the search");
    this.searchClear.hidden = true;
    this.searchClear.addEventListener("click", () => { this.search(""); this.searchInput.focus(); });
    this.searchRow.append(this.searchInput, this.searchClear);
    this.noMatch.hidden = true;
    this.noticeLine.hidden = true; // Shown only while it has text (#1027).
    this.palette.setAttribute("role", "toolbar");
    this.palette.setAttribute("aria-label", "Palette");
    this.props.setAttribute("role", "region");
    this.props.setAttribute("aria-label", "Properties");
    this.list.id = "type-suggestions";
    this.props.append(el("h2", "props-title", "Properties"), this.body, this.noticeLine, this.list);
    host.append(this.palette, this.props);
    this.showNothing("Select one element to edit its properties.");
  }

  // ---- palette ---------------------------------------------------------------------------

  setDiagram(vm: ViewModel): void {
    this.descriptionToggle.checked = vm.descriptions !== false;
    this.legendToggle.checked = vm.legend === true;
    this.containmentToggle.checked = vm.containment === true;
    this.containmentRow.hidden = vm.kind !== "requirements";
    this.quickHandlesToggle.checked = vm.quickHandles !== false;
    this.contextRow.hidden = vm.kind !== "sequence";
    this.contextToggle.checked = vm.context !== undefined;
    if (this.kind === vm.kind) return;
    this.kind = vm.kind;
    this.palette.replaceChildren(el("div", "panel-title", "Palette"), this.searchRow);
    this.buttons = [];
    for (const item of paletteFor(vm.kind)) {
      const b = el("button", "palette-item", item.label);
      b.type = "button";
      b.dataset.kind = item.kind;
      b.title = isConnect(item.kind) ? `${item.label}: click the source, then the target` : `${item.label}: click here, then click the container (or the canvas) to create it`;
      b.setAttribute("aria-pressed", "false");
      b.addEventListener("click", () => this.cb.chooseTool(this.tool && this.isActive(item) ? undefined : isConnect(item.kind) ? { kind: "connect", ...(item.kind !== "connection" ? { relation: item.kind as Relation } : {}) } : { kind: "add", item }));
      this.palette.append(b);
      this.buttons.push(b);
    }
    this.palette.append(this.noMatch, this.descriptionRow, this.legendRow, this.containmentRow, this.quickHandlesRow, this.contextRow);
    this.applyFilter();
  }

  /** Type into the palette search (the test gesture and Escape use it too). */
  search(text: string): void {
    this.searchInput.value = text;
    this.applyFilter();
  }

  /** Show the tools whose name contains the search text (case-insensitive); the active tool stays visible. */
  private applyFilter(): void {
    const q = this.searchInput.value.trim().toLowerCase();
    let shown = 0;
    for (const b of this.buttons) {
      const on = q === "" || (b.textContent ?? "").toLowerCase().includes(q);
      b.hidden = !on;
      if (on) shown++;
    }
    this.searchClear.hidden = this.searchInput.value === "";
    this.noMatch.hidden = shown > 0 || this.buttons.length === 0;
  }

  private isActive(item: PaletteItem): boolean {
    return isConnect(item.kind) ? this.tool?.kind === "connect" && (this.tool.relation ?? "connection") === item.kind : this.tool?.kind === "add" && this.tool.item.kind === item.kind;
  }

  setTool(t: Tool | undefined): void {
    this.tool = t;
    for (const b of this.buttons) {
      const on = !!t && (t.kind === "connect" ? b.dataset.kind === (t.relation ?? "connection") : b.dataset.kind === t.item.kind);
      b.setAttribute("aria-pressed", String(on));
      b.classList.toggle("active", on);
    }
  }

  // ---- properties ------------------------------------------------------------------------

  private showNothing(message: string): void {
    this.shown = undefined;
    this.shownEdge = undefined;
    this.diagramShown = false;
    this.inputs.clear();
    this.body.replaceChildren(el("p", "props-hint", message));
  }

  /** The host's answer for a selection: Inside, Connected to and Flows (D188). */
  setRelations(state: RelationsState): void {
    this.relations = state;
    this.showRelations();
  }

  /** The row the keyboard focus is on: a new drawing or answer for the same selection (the model changed) keeps it there. */
  private focusedRow(): string | undefined {
    return this.body.querySelector(".props-relations :focus")?.textContent ?? undefined;
  }

  /** Draws the groups under the rows when they are about what the panel shows now; a stale answer is not drawn. */
  private showRelations(focused = this.focusedRow()): void {
    this.body.querySelectorAll(".props-relations").forEach((n) => n.remove());
    const r = this.relations;
    if (!r) return;
    const current = this.shown ? this.shown.id : this.diagramShown && !this.shownEdge ? undefined : null;
    if (current === null || r.node !== current) return;
    const box = renderRelations(r, (row) => this.cb.onRelation(row));
    if (!box) return;
    this.body.append(box);
    if (focused !== undefined) [...box.querySelectorAll("button")].find((b) => b.textContent === focused)?.focus({ preventScroll: true });
  }

  /** Nothing selected: the diagram's own Properties, with its Editing section (issue 680 mockup). */
  showDiagram(vm: ViewModel): void {
    const focused = this.focusedRow();
    const setting = this.body.querySelector<HTMLElement>("[data-diagram-setting]:focus")?.dataset.diagramSetting;
    this.showNothing("Select one element to edit its properties.");
    this.diagramShown = true;
    this.body.append(...this.editingSection(vm), ...this.strategyRows(vm));
    // The control that caused the redraw keeps the keyboard focus.
    if (setting !== undefined) this.body.querySelector<HTMLElement>(`[data-diagram-setting="${setting}"]`)?.focus({ preventScroll: true });
    this.showRelations(focused);
  }

  /** The Editing section of the diagram's Properties: "Show quick handles" (per diagram, default on; issue 680). */
  private editingSection(vm: ViewModel): HTMLElement[] {
    const box = document.createElement("input");
    box.type = "checkbox";
    box.id = "prop-quickHandles";
    box.dataset.diagramSetting = "quickHandles";
    box.checked = vm.quickHandles !== false;
    box.addEventListener("change", () => this.cb.toggleQuickHandles(box.checked));
    const row = el("label", "props-row props-check");
    row.htmlFor = box.id;
    row.title = this.quickHandlesRow.title;
    row.append(box, document.createTextNode(" Show quick handles"));
    const out = [el("h3", "props-section", "Editing"), row];
    if (vm.kind === "actionFlow") {
      const lanes = document.createElement("input");
      lanes.type = "checkbox";
      lanes.id = "prop-swimlanes";
      lanes.dataset.diagramSetting = "swimlanes";
      lanes.checked = vm.swimlanes === true;
      lanes.addEventListener("change", () => this.cb.toggleSwimlanes(lanes.checked));
      const laneRow = el("label", "props-row props-check");
      laneRow.htmlFor = lanes.id;
      laneRow.title = "Draw one lane for each part that performs an action. The performer comes from the model; dragging an action to another lane does not change it. Saved with the diagram layout; turning it on or off lays the diagram out.";
      laneRow.append(lanes, document.createTextNode(" Show swimlanes"));
      out.push(laneRow);
    }
    return out;
  }

  /** Show an edge: a transition's trigger, guard and effect are text fields; other edges show what they are. */
  setEdgeSelection(edge: VmEdge | undefined): void {
    this.shown = undefined;
    this.diagramShown = false;
    this.inputs.clear();
    this.shownEdge = edge;
    if (!edge) return this.showNothing("Select one element to edit its properties.");
    const rows: HTMLElement[] = [];
    const ro = (label: string, value: string, cls: string) => {
      const row = el("div", "props-row");
      row.append(el("label", undefined, label), el("div", `props-ro ${cls}`, value));
      return row;
    };
    rows.push(ro("Kind", edge.elementKind ?? edge.style, "props-kind"));
    const reason = !edge.resolved ? "This item is unresolved, so it has no properties to edit." : edge.derived ? "This edge is derived from the model and has no statement of its own." : edge.implied ? "This succession is written as part of a node declaration (`then ...`) and has no statement of its own." : edge.locked;
    if (edge.transition) {
      for (const f of ["trigger", "guard", "effect"] as const) {
        const row = el("div", "props-row");
        const label = el("label", undefined, f.charAt(0).toUpperCase() + f.slice(1));
        const input = el("input");
        input.id = `prop-${f}`;
        input.type = "text";
        input.dataset.field = f;
        const value = edge.transition[f];
        input.value = value;
        input.disabled = reason !== undefined;
        input.placeholder = f === "trigger" ? "e.g. TurnOn" : f === "guard" ? "e.g. level > 3" : "e.g. action logEvent";
        label.htmlFor = input.id;
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); else if (e.key === "Escape") { input.value = value; input.blur(); } e.stopPropagation(); });
        input.addEventListener("change", () => { if (input.value !== value) this.cb.onModel({ kind: "setTransition", id: edge.id, changes: { [f]: input.value } }); });
        this.inputs.set(f, input);
        row.append(label, input);
        rows.push(row);
      }
    } else if (edge.label) rows.push(ro("Label", edge.label, "props-label"));
    if (edge.points?.length && !edge.fixed) {
      // Whether the route is the user's (#1073): Auto Layout keeps such a route where it still fits.
      const row = ro("Route", edge.byHand ? "By hand" : "Automatic", "props-route");
      if (edge.byHand) {
        const reset = el("button", "props-reset-route", "Reset Route");
        reset.type = "button";
        reset.addEventListener("click", () => this.cb.onResetRoute(edge.id));
        row.append(reset);
      }
      rows.push(row);
    }
    if (edge.order !== undefined) rows.push(ro("Time order", `${edge.order + 1}${edge.unordered ? " (the model leaves its order against another message open)" : ""}`, "props-order"));
    if (reason) {
      const note = el("p", "props-reason", reason);
      note.setAttribute("role", "note");
      rows.push(note);
    }
    this.body.replaceChildren(...rows);
  }

  /** Show the part usage a selected row of a parts compartment stands for (issue 681). */
  setRowSelection(nodeId: string, row: { qualifiedName: string; props: NonNullable<VmNode["props"]> }): void {
    const node: VmNode = { id: `row:${nodeId}:${row.qualifiedName}`, shape: "usage", label: row.props.name ?? row.qualifiedName, resolved: true, props: row.props };
    this.shownEdge = undefined;
    this.shown = node;
    this.groups = [];
    this.build(node);
  }

  /** Put the focus on the name of the shown element, to rename it. False when Properties is hidden or the name cannot be edited. */
  focusName(): boolean {
    const i = this.inputs.get("name");
    if (!i || i.disabled || this.props.hasAttribute("hidden")) return false;
    i.focus();
    i.select();
    return true;
  }

  /** Bring a field of the shown element into view, without taking the focus (#1034). */
  revealField(field: Field): void { this.inputs.get(field)?.scrollIntoView?.({ block: "nearest" }); }

  /** Show the fields of the selected frame, legend or banner. */
  setFrameSelection(vm: ViewModel, part: FramePart): void {
    this.shown = undefined;
    this.diagramShown = false;
    this.shownEdge = undefined;
    this.inputs.clear();
    const rows: HTMLElement[] = [];
    const ro = (label: string, value: string) => { const row = el("div", "props-row"); row.append(el("label", undefined, label), el("div", "props-ro props-kind", value)); return row; };
    const field = (key: "title" | "kind" | "legend" | "banner", label: string, value: string, multiline: boolean, placeholder: string) => {
      const row = el("div", "props-row");
      const l = el("label", undefined, label);
      const input = multiline ? el("textarea") : el("input");
      input.id = `prop-${key}`;
      input.dataset.field = key;
      input.value = value;
      input.placeholder = placeholder;
      l.htmlFor = input.id;
      if (input instanceof HTMLInputElement) input.type = "text"; else input.rows = 4;
      (input as HTMLElement).addEventListener("keydown", (ev) => { const e = ev as KeyboardEvent; { if (e.key === "Escape") { input.value = value; input.blur(); } else if (e.key === "Enter" && input instanceof HTMLInputElement) input.blur(); e.stopPropagation(); } });
      input.addEventListener("change", () => { if (input.value !== value) this.cb.onFrameText(key, input.value); });
      this.inputs.set(key, input);
      row.append(l, input);
      rows.push(row);
    };
    if (part === "banner") {
      rows.push(ro("Kind", "Banner"));
      field("banner", "Banner text", vm.banner ?? "", false, "Empty removes the banner");
    } else {
      rows.push(ro("Kind", part === "legend" ? "Frame legend" : "Frame"));
      field("title", "Title", vm.frame?.title ?? "", false, "Empty removes the frame");
      field("kind", "Frame kind", vm.frame?.kind ?? "", false, "e.g. bdd, ibd, act, stm");
      field("legend", "Legend", vm.frame?.legend ?? "", true, "Drawn once inside the frame");
    }
    rows.push(el("p", "props-hint", "Kept in memory until the diagram is saved."));
    if (part !== "banner") rows.push(...this.editingSection(vm));
    this.body.replaceChildren(...rows);
  }

  /** Show the node when exactly one is selected. */
  setSelection(vm: ViewModel | undefined, ids: readonly string[]): void {
    this.shownEdge = undefined;
    const keepFocus = this.props.contains(document.activeElement) && ids.length === 1 && this.shown?.id === ids[0];
    if (vm && ids.length === 0) return this.showDiagram(vm);
    if (vm && ids.length > 1) return this.showSeveral(vm, ids);
    if (!vm || ids.length !== 1) return this.showNothing(ids.length > 1 ? "Select a single element to edit its properties." : "Select one element to edit its properties.");
    // A Sequence View's context box is the root element, not a node (#833).
    const ctx = vm.context?.id === ids[0] ? vm.context : undefined;
    const node: VmNode | undefined = ctx ? { id: ctx.id, shape: "definition", label: ctx.label, resolved: true, ...(ctx.props ? { props: ctx.props } : {}) } : vm.nodes.find((n) => n.id === ids[0]);
    if (!node) return this.showNothing("Select one element to edit its properties.");
    const groups = vm.kind === "sequence" || vm.swimlanes ? [] : vm.groups ?? [];
    const sig = JSON.stringify(chainOf(groups, node.id));
    if (keepFocus && this.shown && JSON.stringify(this.shown.props) === JSON.stringify(node.props) && sig === this.groupSig) {
      this.shown = node;
      return;
    }
    this.shown = node;
    this.groups = groups;
    this.groupSig = sig;
    const focused = this.focusedGroupField();
    this.build(node);
    this.focusGroupField(focused);
  }

  private groups: readonly DiagramGroup[] = [];
  private groupSig = "";

  /** The arrangement of the whole diagram (D216), with the reason when something else arranges it. */
  private strategyRows(vm: ViewModel): HTMLElement[] {
    if (vm.kind === "sequence") return [];
    const s = el("select"), now = vm.layoutStrategy ?? "auto", row = el("div", "props-row"), l = el("label", undefined, "Layout strategy");
    s.id = l.htmlFor = "prop-layout-strategy";
    s.dataset.diagramSetting = "strategy";
    for (const c of [...STRATEGY_CHOICES, ...(STRATEGY_CHOICES.some((x) => x.value === now) ? [] : [{ value: now, label: now }])]) { const o = el("option", undefined, c.label); o.value = c.value; s.append(o); }
    s.value = now;
    s.addEventListener("change", () => this.cb.onStrategy(s.value));
    s.addEventListener("keydown", (e) => e.stopPropagation());
    row.append(l, s);
    const reason = noStrategyReason({ kind: vm.kind, groups: !!vm.groups?.length, swimlanes: vm.swimlanes === true, pinned: vm.nodes.some((n) => n.pinned) });
    if (!reason) return [el("h3", "props-section", "Layout"), row];
    s.disabled = true;
    const note = el("p", "props-hint", reason);
    note.id = "prop-layout-strategy-why";
    s.setAttribute("aria-describedby", note.id);
    return [el("h3", "props-section", "Layout"), row, note];
  }

  /** Several nodes selected: their layout group, when one holds them all (D217); right after Group for Layout this is where it is changed. */
  private showSeveral(vm: ViewModel, ids: readonly string[]): void {
    const focused = this.focusedGroupField();
    this.showNothing("Select a single element to edit its properties.");
    this.groups = vm.kind === "sequence" || vm.swimlanes ? [] : vm.groups ?? [];
    const group = commonGroup(this.groups, ids);
    if (!group) return;
    this.body.append(...this.groupRows(group, ids));
    this.focusGroupField(focused);
  }

  /** A layout group selected by its outline (#1029): its Layout group section, also for a group with one member and for a group in a group. */
  setGroupSelection(vm: ViewModel, gid: string): void {
    const focused = this.focusedGroupField();
    this.showNothing("A layout group is selected.");
    this.groups = vm.kind === "sequence" || vm.swimlanes ? [] : vm.groups ?? [];
    const group = this.groups.find((g) => g.id === gid);
    if (!group) return;
    this.body.append(...this.groupRows(group, nodesOf(this.groups, gid)));
    this.focusGroupField(focused);
  }

  /** The group field with the keyboard focus: a change draws the section again, and the focus stays on it. */
  private focusedGroupField(): string | undefined { return (this.body.querySelector(":focus") as HTMLElement | null)?.dataset?.groupField; }
  private focusGroupField(field: string | undefined): void { if (field !== undefined) this.body.querySelector<HTMLElement>(`[data-group-field="${field}"]`)?.focus({ preventScroll: true }); }

  /** The Layout group section (D217): the title of the group, its arrangement, order, direction and outline. */
  private groupRows(group: DiagramGroup | undefined, ids: readonly string[]): HTMLElement[] {
    const row = (label: string, control: HTMLElement) => { const r = el("div", "props-row"), l = el("label", undefined, label); if (control.id) l.htmlFor = control.id; r.append(l, control); return r; };
    const heading = el("h3", "props-section", "Layout group");
    if (!group) return [heading, row("Group", el("div", "props-ro props-group", "None"))];
    const leaf = nodesOf(this.groups, group.id)[0] ?? ids[0]!, whole = chainOf(this.groups, leaf);
    const outer = whole.slice(whole.findIndex((g) => g.id === group.id) + 1).map(groupName).reverse();
    const algorithm = group.layout?.algorithm, order = group.layout?.order ?? defaultOrder(algorithm);
    const send = (command: GroupCommand, arg: GroupLayoutPatch & { title?: string }) => this.cb.onGroup(command, ids, { group: group.id, ...arg });
    const title = el("input");
    title.type = "text";
    title.id = "prop-group-title";
    title.dataset.groupField = "title";
    title.value = group.title ?? "";
    title.placeholder = groupName({ ...group, title: undefined } as unknown as DiagramGroup);
    title.addEventListener("keydown", (e) => { if (e.key === "Escape") { title.value = group.title ?? ""; title.blur(); } else if (e.key === "Enter" && title.value !== (group.title ?? "")) title.dispatchEvent(new Event("change")); e.stopPropagation(); });
    let sent = group.title ?? "";
    title.addEventListener("change", () => { if (title.value !== sent) { sent = title.value; send("renameGroup", { title: title.value }); } });
    const select = (field: string, label: string, options: readonly { value: string; label: string }[], value: string, onChange: (v: string) => void) => {
      const s = el("select");
      s.id = `prop-group-${field}`;
      s.dataset.groupField = field;
      for (const o of options) { const op = el("option", undefined, o.label); op.value = o.value; s.append(op); }
      s.value = value;
      s.addEventListener("change", () => onChange(s.value));
      s.addEventListener("keydown", (e) => e.stopPropagation());
      return row(label, s);
    };
    const outline = el("input");
    outline.type = "checkbox";
    outline.id = "prop-group-outline";
    outline.dataset.groupField = "outline";
    outline.checked = group.hull === "dashed";
    outline.addEventListener("change", () => send("setGroupLayout", { hull: outline.checked ? "dashed" : "none" }));
    const outlineRow = el("label", "props-row props-check");
    outlineRow.htmlFor = outline.id;
    outlineRow.title = "Draw the outline of the group always, also in exports; otherwise it is drawn only while a member is selected.";
    outlineRow.append(outline, document.createTextNode(" Always draw the outline"));
    // A row only runs right or left, a column down or up.
    const ways = algorithm === "row" ? ["right", "left"] : algorithm === "column" ? ["down", "up"] : ["down", "right", "left", "up"];
    if (group.layout?.direction && !ways.includes(group.layout.direction)) ways.push(group.layout.direction);
    return [
      heading,
      row("Title", title),
      ...(outer.length ? [row("Inside", el("div", "props-ro props-group", outer.join(" \u203a ")))] : []),
      select("algorithm", "Arrangement", [...ARRANGEMENTS.map((a) => ({ value: a.algorithm as string, label: a.label })), ...(algorithm ? [] : [{ value: "", label: "Automatic" }])], algorithm ?? "", (v) => { if (v) send("setGroupLayout", { algorithm: v as NonNullable<GroupLayoutPatch["algorithm"]>, order: null }); }),
      select("order", "Order", [{ value: "given", label: "As selected" }, { value: "auto", label: "Automatic (fewer crossings)" }], order, (v) => send("setGroupLayout", { order: v as "given" | "auto" })),
      select("direction", "Direction", [{ value: "", label: algorithm === "row" || algorithm === "column" ? "Default" : "Same as the diagram" }, ...ways.map((x) => ({ value: x, label: x[0]!.toUpperCase() + x.slice(1) }))], group.layout?.direction ?? "", (v) => send("setGroupLayout", { direction: v === "" ? null : (v as "down") })),
      outlineRow,
    ];
  }

  private build(node: VmNode): void {
    this.inputs.clear();
    const p = node.props;
    const rows: HTMLElement[] = [];
    const ro = (label: string, value: string, cls: string) => {
      const row = el("div", "props-row");
      row.append(el("label", undefined, label), el("div", `props-ro ${cls}`, value));
      return row;
    };
    rows.push(ro("Kind", p?.kind ?? node.shape, "props-kind"));
    let reason: string | undefined;
    let goto = false;
    if (!node.resolved || !p) reason = node.unresolvedRef !== undefined && node.tooltip ? `This item is unresolved: ${node.tooltip} Or use Re-link… to point it at another element.` : `This item is unresolved (${node.unresolvedRef ?? "unknown"}), so it has no properties to edit. Use Re-link… to point it at an element.`;
    else if (p.locked === "library") reason = "This is standard library content and is read-only.";
    else if (p.locked === "readonly") reason = p.lockedReason ?? "This element's file cannot be edited.";
    else if (p.locked === "inherited") {
      reason = `Inherited from ${node.inherited?.from ?? "its definition"}: it cannot be changed from here. Change it in the definition, which changes every usage.`;
      goto = true;
    }
    for (const f of FIELDS) {
      const row = el("div", "props-row");
      const id = `prop-${f.field}`;
      const label = el("label", undefined, f.label);
      label.htmlFor = id;
      const input = f.multiline ? el("textarea") : el("input");
      input.id = id;
      input.dataset.field = f.field;
      let value = "";
      if (p) {
        value = f.field === "name" ? (p.name ?? "") : f.field === "shortName" ? (p.shortName ?? "") : f.field === "type" ? (p.type ?? "") : f.field === "multiplicity" ? (p.multiplicity ?? "") : (p.documentation ?? "");
      }
      input.value = value;
      let disabled = reason !== undefined;
      let why = reason;
      if (!disabled && p && !p.isUsage && (f.field === "type" || f.field === "multiplicity")) { disabled = true; why = "Only usages have a " + f.label.toLowerCase() + "."; }
      if (!disabled && p && p.name === undefined && f.field !== "documentation") { disabled = true; why = "This element has no name."; }
      input.disabled = disabled;
      if (why) input.title = why;
      if (input instanceof HTMLInputElement) {
        input.type = "text";
        if (f.field === "type") {
          input.setAttribute("list", this.list.id);
          input.addEventListener("input", () => void this.suggest(node.id, input.value));
          input.addEventListener("focus", () => void this.suggest(node.id, input.value));
        }
        input.addEventListener("keydown", (e) => { if (e.key === "Enter") input.blur(); else if (e.key === "Escape") { input.value = value; input.blur(); } e.stopPropagation(); });
      } else {
        input.rows = 3;
        input.addEventListener("keydown", (e) => { if (e.key === "Escape") { input.value = value; input.blur(); } e.stopPropagation(); });
      }
      input.addEventListener("change", () => this.commit(node, f.field, input.value, value));
      this.inputs.set(f.field, input);
      row.append(label, input);
      rows.push(row);
    }
    rows.push(ro("Qualified name", p?.qualifiedName ?? "", "props-qn"));
    if (node.resolved && this.groups.length) rows.push(...this.groupRows(chainOf(this.groups, node.id)[0], [node.id]));
    if (reason) {
      const note = el("p", "props-reason", reason);
      note.setAttribute("role", "note");
      rows.push(note);
      if (goto) {
        const b = el("button", "props-goto", "Go to Definition");
        b.type = "button";
        b.addEventListener("click", () => this.cb.onModel({ kind: "goToDefinition", id: node.id }));
        rows.push(b);
      }
    }
    this.body.replaceChildren(...rows);
    this.showRelations();
  }

  private commit(node: VmNode, field: Field, value: string, original: string): void {
    if (value === original) return;
    const changes: PropertyChanges = {};
    if (field === "name") {
      if (value.trim() === "") return;
      changes.name = value;
    } else changes[field] = value === "" ? null : value;
    this.cb.onModel({ kind: "setProperties", id: node.id, changes });
  }

  private async suggest(id: string, query: string): Promise<void> {
    const seq = ++this.suggestSeq;
    const items = await this.cb.suggest(id, query);
    if (seq !== this.suggestSeq) return;
    this.list.replaceChildren(...items.map((i) => { const o = el("option"); o.value = i.qualifiedName; o.label = i.name + (i.library ? " (library)" : ""); return o; }));
  }

  notice(message: string, quiet = false): void {
    this.noticeLine.textContent = message;
    this.noticeLine.hidden = message === "";
    // One path for the visible and the spoken notice (D195); quiet in a second view of the diagram, or it is heard twice.
    if (message !== "" && !quiet) announcer().say(message);
  }

  /**
   * With Properties hidden the notice is shown over the canvas instead (D199): the same element moves, so its button and its text stay one thing.
   * It sits in the page, not in the hidden panel.
   */
  dockNotice(): void {
    const over = this.props.hasAttribute("hidden");
    this.noticeLine.classList.toggle("canvas-notice", over);
    if (over) document.body.append(this.noticeLine);
    else this.props.insertBefore(this.noticeLine, this.list);
  }

  /** A refused edit, with "Go to Definition" for an inherited element, as a refused delete offers it. */
  refuse(r: { text: string; definitionOf?: string }): void {
    this.notice(r.text);
    const id = r.definitionOf;
    if (id === undefined) return;
    const b = el("button", "props-goto", "Go to Definition");
    b.type = "button";
    b.addEventListener("click", () => this.cb.onModel({ kind: "goToDefinition", id }));
    this.noticeLine.append(" ", b);
  }

  // ---- test API ----------------------------------------------------------------------------

  setField(field: Field | TransitionField | "title" | "kind" | "legend" | "banner", value: string): void {
    const input = this.inputs.get(field);
    if (!input) throw new Error(`the properties panel has no ${field} field (select a single element first)`);
    if (input.disabled) throw new Error(`the ${field} field is disabled`);
    input.value = value;
    input.dispatchEvent(new Event("change", { bubbles: true }));
  }

  state(): { palette: string[]; paletteSearch: string; tool: string | undefined; properties: PropertiesState } {
    const fields: PropertiesState["fields"] = {};
    for (const [k, i] of this.inputs) fields[k] = { value: i.value, disabled: i.disabled };
    const note = this.body.querySelector(".props-reason")?.textContent ?? undefined;
    const p = this.shown?.props;
    const relations = [...this.body.querySelectorAll(".props-relations h3")].map((h) => {
      const next = h.nextElementSibling;
      return { title: h.textContent ?? "", rows: next?.tagName === "UL" ? [...next.querySelectorAll("button")].map((b) => b.textContent ?? "") : [next?.textContent ?? ""] };
    });
    return {
      palette: this.buttons.filter((b) => !b.hidden).map((b) => b.textContent ?? ""),
      paletteSearch: this.searchInput.value,
      tool: this.tool?.kind === "add" ? this.tool.item.kind : this.tool?.kind,
      properties: { visible: !!this.shown || !!this.shownEdge, ...(this.shown ? { id: this.shown.id } : this.shownEdge ? { id: this.shownEdge.id, kind: this.shownEdge.elementKind ?? this.shownEdge.style } : {}), ...(p ? { kind: p.kind } : {}), ...(p?.qualifiedName !== undefined ? { qualifiedName: p.qualifiedName } : {}), fields, ...(note ? { note } : {}), ...(relations.length ? { relations } : {}) },
    };
  }
}
