/** The Properties panel webview: renders the host's state and posts edits and clicks. It never reads the model itself. */
import type { FieldName, PropertiesState, PropertiesToHost } from "../../model-service/properties.js";
import { renderProperties } from "./render.js";
import { announcer } from "../shared/announce.js";

interface VsCodeApi {
  postMessage(message: unknown): void;
}
declare function acquireVsCodeApi(): VsCodeApi;

const vscode = acquireVsCodeApi();
const root = document.getElementById("root") as HTMLElement;
let state: PropertiesState = { kind: "none" };
const post = (m: PropertiesToHost): void => vscode.postMessage(m);
// The one live region of the page (D195). The view says which element it shows only when the user is working in it: a selection that the
// host makes elsewhere is already said by the tree or the diagram.
const live = announcer();

function draw(next: PropertiesState): void {
  // Keep what the user is typing: a refresh (the text changed elsewhere) must not eat a draft.
  const active = document.activeElement as HTMLInputElement | HTMLTextAreaElement | null;
  const field = active?.dataset?.field ?? (active?.dataset?.expression !== undefined ? "@expression" : undefined);
  const draft = field && root.contains(active) ? { field, value: active!.value, start: active!.selectionStart, end: active!.selectionEnd } : undefined;
  const worked = root.contains(active);
  const sameElement = state.kind === "element" && next.kind === "element" && state.ref.id === next.ref.id;
  state = next;
  root.innerHTML = renderProperties(next);
  if (next.kind === "element" && !sameElement && worked) live.say(`Properties of ${next.fields.name.value}`);
  if (draft && sameElement) {
    const el = root.querySelector<HTMLInputElement | HTMLTextAreaElement>(draft.field === "@expression" ? "[data-expression]" : `[data-field="${draft.field}"]`);
    if (el && !el.disabled) {
      el.value = draft.value;
      el.focus();
      if (draft.start !== null && draft.end !== null) el.setSelectionRange(draft.start, draft.end);
    }
  }
}

function commit(el: HTMLInputElement | HTMLTextAreaElement): void {
  if (state.kind !== "element") return;
  const f = el.dataset.field as FieldName | undefined;
  if (!f || el.disabled || el.value === state.fields[f].value) return;
  if (f === "name" && el.value.trim() === "") {
    el.value = state.fields.name.value;
    return;
  }
  post({ type: "setProperties", ref: state.ref, changes: { [f]: el.value === "" && f !== "name" ? null : el.value } });
}

function applyExpression(): void {
  if (state.kind !== "element" || !state.expression) return;
  const el = root.querySelector<HTMLTextAreaElement>("[data-expression]");
  if (!el || el.disabled || el.value === state.expression.value) return;
  post({ type: "setProperties", ref: state.ref, changes: { expression: el.value } });
}

root.addEventListener("change", (e) => {
  const t = e.target as HTMLElement;
  if (t.dataset?.field) commit(t as HTMLInputElement);
});
root.addEventListener("keydown", (e) => {
  const t = e.target as HTMLInputElement | HTMLTextAreaElement;
  if (t.dataset?.expression !== undefined) {
    if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) {
      e.preventDefault();
      applyExpression();
    } else if (e.key === "Escape" && state.kind === "element" && state.expression) t.value = state.expression.value;
    return;
  }
  if (!t.dataset?.field) return;
  if (e.key === "Enter" && t.tagName === "INPUT") commit(t);
  else if (e.key === "Escape" && state.kind === "element") t.value = state.fields[t.dataset.field as FieldName].value;
});
root.addEventListener("click", (e) => {
  if (state.kind !== "element") return;
  const t = e.target as HTMLElement;
  const nav = t.closest<HTMLElement>("[data-nav]");
  if (nav) {
    e.preventDefault();
    const r = state.relationships[Number(nav.dataset.nav)];
    if (r?.place !== undefined) post({ type: "openShown", ref: state.ref, place: r.place });
    else if (r?.target) post({ type: "navigate", ref: r.target });
    return;
  }
  if (t.closest("[data-update-expression]")) return applyExpression();
  const btn = t.closest<HTMLButtonElement>("[data-redefine]");
  if (btn && !btn.disabled) {
    const m = state.inherited[Number(btn.dataset.redefine)]?.member;
    if (m) post({ type: "redefine", ref: state.ref, member: m });
  }
});
window.addEventListener("message", (e: MessageEvent) => {
  const m = e.data as { type?: string; state?: PropertiesState };
  if (m && m.type === "state" && m.state) draw(m.state);
});
draw(state);
post({ type: "ready" });
