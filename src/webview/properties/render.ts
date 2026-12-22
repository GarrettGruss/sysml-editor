/** The Properties panel as an HTML string from the host's state: pure, so it is testable without a DOM. */
import type { FieldName, PropertiesState } from "../../model-service/properties.js";

const esc = (s: string): string => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

const LABELS: Record<FieldName, string> = { name: "Name", shortName: "Short name", type: "Type", multiplicity: "Multiplicity", direction: "Direction", visibility: "Visibility", documentation: "Documentation" };
const ORDER: FieldName[] = ["name", "shortName", "type", "multiplicity", "direction", "visibility", "documentation"];

export function renderProperties(state: PropertiesState): string {
  if (state.kind === "none") return `<p class="empty" data-testid="props-empty">Select an element in the model tree, a diagram or the text.</p>`;
  if (state.kind === "removed") return `<p class="empty" data-testid="props-removed">The selected element was removed.</p>`;
  const out: string[] = [];
  out.push(`<div class="head"><span class="kind" data-testid="props-kind">${esc(state.elementKind)}</span>${state.qualifiedName ? `<span class="qn">${esc(state.qualifiedName)}</span>` : ""}</div>`);
  for (const f of ORDER) {
    const field = state.fields[f];
    const dis = field.disabled ? ` disabled title="${esc(field.disabled)}"` : "";
    const id = `f-${f}`;
    const input = f === "direction"
      ? `<select id="${id}" data-field="${f}"${dis}>${["", "in", "out", "inout"].map((o) => `<option value="${o}"${o === field.value ? " selected" : ""}>${o === "" ? "(none)" : o}</option>`).join("")}</select>`
      : f === "visibility"
      ? `<select id="${id}" data-field="${f}"${dis}>${["", "public", "private", "protected"].map((o) => `<option value="${o}"${o === field.value ? " selected" : ""}>${o === "" ? "(none)" : o}</option>`).join("")}</select>`
      : f === "documentation"
      ? `<textarea id="${id}" data-field="${f}" rows="4"${dis}>${esc(field.value)}</textarea>`
      : `<input id="${id}" data-field="${f}" type="text" value="${esc(field.value)}" spellcheck="false" autocomplete="off"${dis}>`;
    out.push(`<label for="${id}">${LABELS[f]}</label>${input}${field.disabled ? `<div class="why">${esc(field.disabled)}</div>` : ""}`);
  }
  if (state.expression) {
    const x = state.expression;
    const dis = x.disabled ? ` disabled title="${esc(x.disabled)}"` : "";
    out.push(`<label for="f-expression">${esc(x.label)}</label><textarea id="f-expression" data-expression="1" rows="3" spellcheck="false"${dis}>${esc(x.value)}</textarea>`);
    out.push(`<div class="why" data-testid="props-expression-hint">${x.disabled ? esc(x.disabled) : "Ctrl+Enter applies the text."}</div><button type="button" data-update-expression="1"${dis}>Update</button>`);
  }
  out.push(`<h3>Relationships</h3>`);
  if (!state.relationships.length) out.push(`<p class="none">None.</p>`);
  else {
    out.push(`<ul class="rels" data-testid="props-relationships">`);
    state.relationships.forEach((r, i) => {
      const body = `<span class="rk">${esc(r.kind)}</span> <span class="rl">${esc(r.label)}</span>`;
      out.push(r.target || r.place !== undefined ? `<li><a href="#" data-nav="${i}">${body}</a></li>` : `<li>${body}</li>`);
    });
    out.push(`</ul>`);
  }
  if (state.inherited.length) {
    out.push(`<h3>Inherited (read-only)</h3><ul class="inh" data-testid="props-inherited">`);
    state.inherited.forEach((m, i) => {
      const btn = `<button type="button" data-redefine="${i}"${m.canRedefine ? "" : ` disabled title="${esc(m.redefineReason ?? "Cannot be redefined.")}"`}>Redefine</button>`;
      out.push(`<li><span class="rk">${esc(m.kind)}</span> <span class="rl">${esc(m.name)}${m.type ? ` : ${esc(m.type)}` : ""}</span> <span class="from">from ${esc(m.declaredIn)}</span> ${btn}</li>`);
    });
    out.push(`</ul>`);
  }
  return out.join("");
}
