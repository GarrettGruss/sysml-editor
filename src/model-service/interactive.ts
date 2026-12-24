/** The questions and messages around model edits, shared by the tree commands and the diagram editor. */
import * as vscode from "vscode";
import type { Element } from "../shared/model/types.js";
import { projectNames } from "../tree/project-roots.js";
import { projectOf, readerFor, type ModelReader } from "../shared/model/reader.js";
import type { DiagramUi } from "../diagram/diagram-editor.js";
import { ADD_KINDS, confirmationText, definitionKindFor, dependentsMessage, impactFromReport, kindLabel, nameProblem, needsConfirmation, spot } from "./support.js";
import { allowedChildKinds, kindProblem } from "./kinds.js";
import { convertTargets } from "../shared/edit/repair.js";
import { duplicateOwnerProblem } from "../shared/edit/duplicate.js";
import { expressionProblem, expressionSpan } from "../shared/edit/expression.js";
import { formatDeleteImpact } from "../shared/edit/delete-impact.js";
import { redefinePathProblem, resolveRedefinePath, redefineProblem } from "../shared/edit/redefine.js";
import { type FindReplaceItem, type FindReplaceOptions } from "../shared/edit/find-replace.js";
import { inheritedMembers } from "../shared/model/inherited.js";
import { quoteName } from "../shared/model/names.js";
import { browseModel } from "./browser.js";
import { type AddSpec, type ModelService, type Origin, type OpResult, type Target } from "./service.js";
import type { Placement } from "./diagram-changes.js";
import { createRelationshipFromTree, serverKinds, type Pick } from "../tree/create-relationship.js";
import { showInfo, showWarning } from "../ui-messages.js";
import { FILE_TEMPLATES, freePackageName, packageNameFor, templateText } from "../tree/templates.js";

export class ModelActions {
  constructor(
    readonly service: ModelService,
    private readonly index: ModelReader,
    private readonly ui: () => DiagramUi,
    /** The server's `model/preview`: relationship kinds. */
    private readonly preview: (params: object) => Promise<unknown>,
  ) {}

  /** Show a refusal (with its actions) or the warnings of a success. Returns the result. */
  async report(r: OpResult, what: string): Promise<OpResult> {
    if (!r.ok) {
      // Not waited for: a message with buttons stays open until the user closes it, and the view that asked must show and say the reason now.
      void Promise.resolve(this.ui().fail(r)).catch((e) => void showWarning(e instanceof Error ? e.message : String(e)));
      return r;
    }
    // What the edit did in other projects (D247). Only something left to look at is a warning.
    const others = dependentsMessage(r.followed ?? [], r.notUpdated ?? []);
    if (others) void (others.warn ? showWarning : showInfo)(`${what}. ${others.text}`);
    if (r.skippedDiagrams?.length) {
      const n = r.skippedDiagrams.length;
      void showWarning(`${what}. ${n} diagram file${n === 1 ? "" : "s"} could not be read and ${n === 1 ? "was" : "were"} not updated; ${n === 1 ? "it" : "they"} may refer to the old name.`);
    }
    if (r.diagramListNotes?.length) void showWarning(`${what}. ${r.diagramListNotes.join(" ")}`);
    if (r.remainingReferences && (r.remainingReferences.count > 0 || (r.remainingReferences.unjudged ?? 0) > 0)) {
      const n = r.remainingReferences.count;
      const u = r.remainingReferences.unjudged ?? 0;
      const parts: string[] = [];
      // The server sends the locations only when there are any.
      const where = (r.remainingReferences.locations ?? []).slice(0, 3).map(spot).join(", ");
      if (n) parts.push(`${n} reference${n === 1 ? "" : "s"} to it remain elsewhere${where ? ` (${where})` : ""} and will no longer resolve`);
      if (u) parts.push(`${u} other mention${u === 1 ? "" : "s"} could not be checked`);
      void showWarning(`${what}. ${parts.join("; ")}.`);
    }
    if (r.unjudged && (r.unjudged.count > 0 || r.unjudged.skippedDocuments.length > 0)) {
      const n = r.unjudged.count;
      const skipped = r.unjudged.skippedDocuments.length;
      void showWarning(`${what}. ${n ? `${n} reference${n === 1 ? "" : "s"} could not be checked` : ""}${n && skipped ? " and " : ""}${skipped ? `${skipped} file${skipped === 1 ? "" : "s"} with syntax errors ${skipped === 1 ? "was" : "were"} not examined` : ""}; they may need a manual look.`);
    }
    return r;
  }

  /** "Add Child": choose a kind, then a name; undefined when cancelled. */
  async addChild(owner: Element, opts: { origin?: Origin; placement?: Omit<Placement, "diagram"> & { diagram?: string }; kind?: string; type?: string; /** `in`, `out` or `inout` for a port, item or attribute. */ direction?: "in" | "out" | "inout"; /** The name, already chosen by the caller (the diagram's inline input): nothing is asked. */ name?: string } = {}): Promise<OpResult | undefined> {
    let kind = opts.kind;
    if (!kind) {
      const allowed = new Set(allowedChildKinds(owner));
      if (!allowed.size) {
        void showInfo(`A ${owner.kind} cannot have members.`);
        return undefined;
      }
      const pick = await this.ui().pick(ADD_KINDS.filter((k) => allowed.has(k.kind)).map((k) => ({ label: k.label, description: k.kind, declKind: k.kind })), { title: `Add Child to ${owner.name ?? owner.kind}`, placeHolder: "Choose the kind of element" });
      if (!pick) return undefined;
      kind = pick.declKind;
    }
    // The kind is checked here (before asking for a name) and again by the service; a kind from a webview is never trusted.
    const wrong = kindProblem(owner, kind);
    if (wrong) {
      void showWarning(wrong);
      return { ok: false, reason: wrong };
    }
    // The start and done nodes of an action have no name: `first start;` and `then done;`.
    if (kind === "start" || kind === "done") {
      const r = await this.service.addElement(owner, { kind }, { ...(opts.origin ?? {}), ...(opts.placement ? { placement: opts.placement } : {}) });
      return this.report(r, `Added ${kind} node`);
    }
    const name =
      opts.name ??
      (await this.ui().input({
        title: `New ${kindLabel(kind)}`,
        prompt: `Name of the new ${kind} in ${owner.name ?? owner.kind}`,
        validateInput: (v) => nameProblem(v, owner, undefined, this.index),
      }));
    if (name === undefined) return undefined;
    const problem = nameProblem(name, owner, undefined, this.index);
    if (problem) {
      void showWarning(problem);
      return undefined;
    }
    const spec: AddSpec = { kind, name, ...(opts.type ? { type: opts.type } : {}), ...(opts.direction ? { direction: opts.direction } : {}) };
    const r = await this.service.addElement(owner, spec, { ...(opts.origin ?? {}), ...(opts.placement ? { placement: opts.placement } : {}) });
    return this.report(r, `Added ${kind} ${name}`);
  }

  async rename(target: Target, opts: { origin?: Origin; name?: string } = {}): Promise<OpResult | undefined> {
    const el = target.element;
    const refusal = this.service.refuseIfInherited(target, "renamed");
    if (refusal) return this.report(refusal, "");
    const name =
      opts.name ??
      (await this.ui().input({ title: `Rename ${el.name ?? el.kind}`, prompt: "New name", value: el.name ?? "", valueSelection: [0, (el.name ?? "").length], validateInput: (v) => (v === el.name ? undefined : nameProblem(v, el.owner, el, this.index)) }));
    if (name === undefined || name === el.name) return undefined;
    const r = await this.service.rename(target, name, opts.origin);
    return this.report(r, `Renamed ${el.name ?? el.kind} to ${name}`);
  }

  /** Redefine…: choose among the features the usage inherits that can be redefined (or use `member`), then insert `:>>` in the usage. */
  async redefine(usage: Element, opts: { member?: Element; origin?: Origin } = {}): Promise<OpResult | undefined> {
    let member = opts.member;
    if (!member) {
      // The index may still show the text from before an undo or a save: settle it, and take the usage as it is now (a diagram
      // hands over the element it resolved earlier), or the offer lists features that are already redefined.
      await this.service.ready();
      if (usage.qualifiedName !== undefined) usage = this.index.findByQualifiedName(usage.qualifiedName).find((x) => x.kind === usage.kind && x.uri === usage.uri) ?? usage;
      if (!usage.isUsage) {
        void showInfo(`${usage.name ?? usage.kind} is a ${usage.kind}; features are redefined in a usage.`);
        return undefined;
      }
      const items: { label: string; description: string; element?: Element; path?: string }[] = inheritedMembers(this.index, usage)
        .filter((i) => redefineProblem(this.index, usage, i.member) === undefined)
        .map((i) => ({ label: i.member.name ?? i.member.kind, description: `${i.member.kind}, from ${i.declaredIn.name ?? i.declaredIn.kind}`, element: i.member }));
      // Nested features (`engine.power`, D109): the features of an inherited feature that the usage can redefine through it.
      for (const i of inheritedMembers(this.index, usage)) {
        if (i.member.name === undefined || items.length >= 200) continue;
        for (const inner of [...i.member.members, ...inheritedMembers(this.index, i.member).map((x) => x.member)]) {
          const path = `${quoteName(i.member.name)}.${inner.name === undefined ? "" : quoteName(inner.name)}`;
          if (inner.name === undefined || resolveRedefinePath(this.index, usage, path) !== inner || redefinePathProblem(this.index, usage, inner, path)) continue;
          items.push({ label: path, description: `${inner.kind}, nested in ${i.member.name}`, path });
        }
      }
      if (!items.length) {
        void showInfo(`${usage.name ?? usage.kind} has no inherited feature that can be redefined.`);
        return undefined;
      }
      const chosen = await this.ui().pick(items, { title: `Redefine in ${usage.name ?? usage.kind}`, placeHolder: "Choose the inherited feature (a nested one is written engine.power)" });
      if (!chosen) return undefined;
      if (chosen.path !== undefined) return this.report(await this.service.redefinePath(usage, chosen.path, {}, opts.origin), `Redefined ${chosen.path} in ${usage.name ?? usage.kind}`);
      member = chosen.element;
      if (!member) return undefined;
    }
    return this.report(await this.service.redefine(usage, member, {}, opts.origin), `Redefined ${member.name ?? member.kind} in ${usage.name ?? usage.kind}`);
  }

  /**
   * Duplicate…: with `ask`, choose the owner (default: the same one) and whether to copy the owned contents and the copy's own
   * outgoing references (both on by default); without it the copies go next to the originals with the defaults. One edit, one undo.
   */
  async duplicate(elements: readonly Element[], opts: { origin?: Origin; ask?: boolean; at?: ReadonlyMap<Element, { x?: number; y?: number; parentNode?: string }> } = {}): Promise<OpResult | undefined> {
    if (!elements.length) return undefined;
    let owner: Element | undefined;
    let withContents = true;
    let withReferences = true;
    if (opts.ask) {
      const same = elements[0]!.owner;
      const candidates: Element[] = [];
      const walk = (e: Element) => {
        if (candidates.length >= 200) return;
        if (e.qualifiedName !== undefined && e !== same && elements.every((x) => duplicateOwnerProblem(x, e) === undefined)) candidates.push(e);
        for (const m of e.members) walk(m);
      };
      const home = projectOf(this.index, elements[0]!);
      for (const uri of this.index.uris()) if (!this.index.isReadOnly(uri) && projectOf(this.index, uri) === home) for (const r of this.index.getDocument(uri)?.model.roots ?? []) walk(r);
      const items = [
        ...(same ? [{ label: `Same owner (${same.qualifiedName ?? same.name ?? same.kind})`, description: "default", target: same as Element | undefined }] : []),
        ...candidates.map((c) => ({ label: c.qualifiedName!, description: c.kind, target: c as Element | undefined })),
      ];
      if (!items.length) {
        void showInfo("There is no owner to copy into.");
        return undefined;
      }
      const pick = await this.ui().pick(items, { title: `Duplicate ${elements.length === 1 ? elements[0]!.name ?? elements[0]!.kind : `${elements.length} elements`}`, placeHolder: "Choose the owner of the copy" });
      if (!pick) return undefined;
      owner = pick.target === same ? undefined : pick.target;
      const options = [
        { label: "Owned contents", description: "copy the members too", picked: true, key: "contents" },
        { label: "Outgoing references", description: "keep the copy's own types and specializations", picked: true, key: "references" },
      ];
      const chosen = await this.ui().pickMany(options, { title: "Duplicate: options", placeHolder: "Untick what the copy should leave out" });
      if (!chosen) return undefined;
      withContents = chosen.some((c) => c.key === "contents");
      withReferences = chosen.some((c) => c.key === "references");
    }
    const r = await this.service.duplicate(elements, { ...(owner ? { owner } : {}), withContents, withReferences }, opts.origin, opts.at);
    return this.report(r, `Duplicated ${elements.length === 1 ? elements[0]!.name ?? elements[0]!.kind : `${elements.length} elements`}`);
  }

  /**
   * Export Package…: type the name of the new `.sysml` file (beside the package's file by default) and choose to move the
   * package or copy it. References are kept valid or the export is refused with the reason.
   */
  async exportPackage(pkg: Element): Promise<OpResult | undefined> {
    const name = pkg.name ?? "Package";
    const dir = pkg.uri.slice(0, pkg.uri.lastIndexOf("/") + 1);
    const file = await this.ui().input({
      title: `Export ${name} to a new file`,
      prompt: "File name",
      value: `${name}.sysml`,
      valueSelection: [0, name.length],
      validateInput: (v) => (!/^[^/\\:*?"<>|]+\.sysml$/i.test(v.trim()) ? "Give a file name ending in .sysml." : this.index.getDocument(dir + encodeURIComponent(v.trim())) ? "A file with this name exists." : undefined),
    });
    if (!file) return undefined;
    const items = [
      { label: "Move", description: "the package leaves its file", mode: "move" as const },
      ...(pkg.owner ? [{ label: "Copy", description: "the package stays where it is", mode: "copy" as const }] : []),
    ];
    const pick = items.length === 1 ? items[0] : await this.ui().pick(items, { title: `Export ${name}`, placeHolder: "Move or copy the package" });
    if (!pick) return undefined;
    const r = await this.service.exportPackage(pkg, { targetUri: dir + encodeURIComponent(file.trim()), mode: pick.mode });
    return this.report(r, `${pick.label === "Move" ? "Moved" : "Copied"} ${name} to ${file.trim()}`);
  }

  /** Import Package…: choose a package from another file; `private import <it>::*;` is added to `owner`. */
  async importPackage(owner: Element): Promise<OpResult | undefined> {
    const items: { label: string; description: string; target: Element }[] = [];
    // What the owner's project can refer to: its own packages and those of its dependencies.
    const ix = readerFor(this.index, owner);
    for (const uri of ix.uris()) {
      if (uri === owner.uri || ix.isReadOnly(uri)) continue;
      for (const r of ix.getDocument(uri)?.model.roots ?? []) {
        if (r.kind === "package" && r.qualifiedName !== undefined) items.push({ label: r.qualifiedName, description: decodeURIComponent(uri.split("/").pop() ?? ""), target: r });
      }
    }
    if (!items.length) {
      void showInfo("There is no package in another file to import.");
      return undefined;
    }
    const pick = await this.ui().pick(items, { title: `Import a package into ${owner.name ?? owner.kind}`, placeHolder: "Choose the package to import" });
    if (!pick) return undefined;
    return this.report(await this.service.importPackage(owner, pick.target), `Imported ${pick.label} into ${owner.name ?? owner.kind}`);
  }

  /** New from Template…: choose a template and a file name; the caller writes the file. `at`: a file in its folder, which tells its project. */
  async chooseTemplate(at?: string): Promise<{ name: string; text: string } | undefined> {
    const t = await this.ui().pick(FILE_TEMPLATES.map((x) => ({ label: x.label, description: x.description, template: x })), { title: "New file from template", placeHolder: "Choose a template" });
    if (!t) return undefined;
    const name = await this.ui().input({ title: `New ${t.label} file`, prompt: "File name", value: "model.sysml", valueSelection: [0, 5], validateInput: (v) => (/^[^/\\:*?"<>|]+\.sysml$/i.test(v.trim()) ? undefined : "Give a file name ending in .sysml.") });
    if (!name) return undefined;
    const index = at === undefined ? this.index : readerFor(this.index, at);
    const taken = (n: string) => index.findByQualifiedName(n).length > 0;
    const pkg = await this.ui().input({ title: `Package name of ${name.trim()}`, prompt: "Name of the package in the new file", value: freePackageName(packageNameFor(name.trim()), taken), validateInput: (v) => (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v.trim()) ? "Use letters, digits and underscores, not starting with a digit." : taken(v.trim()) ? "A package with this name already exists." : undefined) });
    if (!pkg) return undefined;
    return { name: name.trim(), text: templateText(t.template, pkg.trim()) };
  }

  /** Edit Expression…: type the expression of an attribute value, constraint, succession or transition (creates it when there is none). Invalid text is refused with the reason and nothing is saved. */
  async editExpression(target: Target, opts: { text?: string } = {}): Promise<OpResult | undefined> {
    const el = target.element;
    const refusal = this.service.refuseIfInherited(target, "changed");
    if (refusal) return this.report(refusal, "");
    const span = expressionSpan(this.index, el);
    if (typeof span === "string") {
      void showWarning(span);
      return undefined;
    }
    const text =
      opts.text ??
      (await this.ui().input({ title: `${span.exists ? "Edit" : "Create"} expression of ${el.name ?? el.kind}`, prompt: span.kind === "guard" ? "Guard (empty removes it)" : "Expression", value: span.text.replace(/\s*\r?\n\s*/g, " "), validateInput: (v) => (span.kind === "guard" && v.trim() === "" ? undefined : v.trim() === "" ? "Give an expression." : expressionProblem(span.kind, v)) }));
    if (text === undefined) return undefined;
    return this.report(await this.service.setProperties(target, { expression: text }), `Set the expression of ${el.name ?? el.kind}`);
  }

  /** Convert Kind…: choose the new keyword, then apply (refusals are shown by `report`). */
  async convert(target: Target): Promise<OpResult | undefined> {
    const el = target.element;
    const refusal = this.service.refuseIfInherited(target, "converted");
    if (refusal) return this.report(refusal, "");
    const kinds = convertTargets(el);
    if (!kinds.length) {
      void showWarning(`A ${el.kind} cannot be converted to another kind.`);
      return undefined;
    }
    const pick = await this.ui().pick(kinds.map((k) => ({ label: el.isDefinition ? `${k} def` : k, newKind: el.isDefinition ? `${k} def` : k })), { title: `Convert ${el.name ?? el.kind}`, placeHolder: "Choose the new kind" });
    if (!pick) return undefined;
    return this.report(await this.service.convert(el, pick.newKind), `Converted ${el.name ?? el.kind} to ${pick.newKind}`);
  }

  /** Replace Reference…: choose which referenced element to swap (when several), then its replacement among elements of the same kind. */
  async replaceReference(target: Target): Promise<OpResult | undefined> {
    const holder = target.element;
    const refusal = this.service.refuseIfInherited(target, "changed");
    if (refusal) return this.report(refusal, "");
    const refs = new Map<Element, string>();
    for (const t of [...holder.typeNames, ...holder.specializes, ...holder.subsets, ...holder.redefines, ...holder.references, ...holder.ends]) {
      const r = this.index.resolve(t, holder) ?? (holder.owner ? this.index.resolve(t, holder.owner) : undefined);
      if (r && !refs.has(r)) refs.set(r, t);
    }
    if (!refs.size) {
      void showWarning(`${holder.name ?? holder.kind} has no reference that can be replaced.`);
      return undefined;
    }
    const from = refs.size === 1 ? [...refs.keys()][0]! : (await this.ui().pick([...refs].map(([e, t]) => ({ label: t, description: e.kind, element: e })), { title: "Replace Reference", placeHolder: "Which reference?" }))?.element;
    if (!from) return undefined;
    // The model browser (D109): a quick-pick tree over the model, offering the elements of the same kind.
    const to = await browseModel(this.index, (items, o) => this.ui().pick(items, o), {
      title: `Replace ${from.name ?? from.kind}`,
      placeHolder: `Choose the ${from.kind} to refer to instead`,
      accept: (e) => e.kind === from.kind && e !== from && e.qualifiedName !== undefined && !this.index.isReadOnly(e.uri),
    });
    if (!to) return undefined;
    return this.report(await this.service.replaceReference(holder, from, to), `Replaced ${from.name ?? from.kind} with ${to.name ?? to.kind}`);
  }

  /** Set Type…: browse the model for a definition that can type the usage (D109), then set it. */
  async setType(target: Target): Promise<OpResult | undefined> {
    const el = target.element;
    const refusal = this.service.refuseIfInherited(target, "retyped");
    if (refusal) return this.report(refusal, "");
    const want = definitionKindFor(el.kind);
    if (!el.isUsage || !want) {
      void showInfo(`${el.name ?? el.kind} is a ${el.kind}; only a usage has a type.`);
      return undefined;
    }
    const to = await browseModel(this.index, (items, o) => this.ui().pick(items, o), {
      title: `Type of ${el.name ?? el.kind}`,
      placeHolder: `Choose the ${want}`,
      library: true,
      accept: (e) => e.kind === want && e.qualifiedName !== undefined,
    });
    if (!to) return undefined;
    return this.report(await this.service.setProperties(target, { type: to.qualifiedName! }), `Set the type of ${el.name ?? el.kind} to ${to.name}`);
  }

  /** Create Relationship... on a tree element (D97): pick the other end among the valid ones, then the kind. */
  async createRelationship(target: Target): Promise<OpResult | undefined> {
    const refusal = this.service.refuseIfInherited(target, "related");
    if (refusal) return this.report(refusal, "");
    await this.service.ready();
    const pick: Pick = (items, o) => this.ui().pick(items as never, o as never) as never;
    const r = await createRelationshipFromTree({ service: this.service, kinds: serverKinds(this.index, this.preview), pick }, target.element);
    return r ? this.report(r, "Created the relationship") : undefined;
  }

  async reverse(target: Target): Promise<OpResult | undefined> {
    const refusal = this.service.refuseIfInherited(target, "reversed");
    if (refusal) return this.report(refusal, "");
    return this.report(await this.service.reverse(target.element), "Reversed the relationship");
  }

  async delete(target: Target, opts: { origin?: Origin; alwaysConfirm?: boolean } = {}): Promise<OpResult | undefined> {
    const el = target.element;
    const refusal = this.service.refuseIfInherited(target, "deleted");
    if (refusal) return this.report(refusal, "");
    await this.service.ready();
    const report = await this.service.deleteImpact(el);
    const impact = impactFromReport(report, el, this.index);
    if (opts.alwaysConfirm || needsConfirmation(impact)) {
      const { message, detail: base } = confirmationText(el, impact);
      let detail = base;
      detail += `\n\n${formatDeleteImpact(report)}`;
      if (!(await this.ui().confirm(message, detail, "Delete"))) return undefined;
    }
    const r = await this.service.deleteElement(target, opts.origin);
    return this.report(r, `Deleted ${el.name ?? el.kind}`);
  }

  /**
   * Find and Replace in Model…: ask for the text and the options, show the checkable preview (count in the title) and
   * apply the checked items as one edit. If the model changed while the list was open, the list is rebuilt and the user told.
   */
  async findReplace(): Promise<OpResult | undefined> {
    const find = await this.ui().input({ title: "Find and Replace in Model (1/2)", prompt: "Text to find in names (and optionally documentation)" });
    if (!find) return undefined;
    const replace = await this.ui().input({ title: "Find and Replace in Model (2/2)", prompt: `Replace '${find}' with` });
    if (replace === undefined) return undefined;
    const optionItems = [
      { label: "Match case", key: "matchCase" },
      { label: "Whole word", key: "wholeWord" },
      { label: "Also replace in documentation text", key: "documentation", description: "names are always replaced" },
    ];
    const picked = await this.ui().pickMany(optionItems, { title: "Find and Replace: options", placeHolder: "Tick the options you want (none is fine)" });
    if (!picked) return undefined;
    const has = (k: string) => picked.some((p) => p.key === k);
    const o: FindReplaceOptions = { find, replace, scope: has("documentation") ? "both" : "names", matchCase: has("matchCase"), wholeWord: has("wholeWord") };
    // With several projects the replacement runs in one of them: the one named here (D244).
    let project: string | undefined;
    const list = (this.index as { projects?(): { name: string | null; root: string | null }[] }).projects?.() ?? [];
    if (list.length > 1) {
      const names = projectNames(list);
      const pick = await this.ui().pick(list.map((p, i) => ({ label: names[i]!, description: p.root ?? "", root: p.root ?? undefined })), { title: "Find and Replace: project", placeHolder: "Choose the project to change" });
      if (!pick) return undefined;
      project = pick.root;
    }
    let shown: FindReplaceItem[] | undefined;
    for (;;) {
      const pre = await this.service.previewFindReplace(o, project);
      if (!pre.ok) return this.report({ ok: false, reason: pre.clashes?.length ? `${pre.reason} ${pre.clashes.slice(0, 5).join(" ")}` : pre.reason }, "");
      if (pre.items.length === 0) {
        void showInfo(`Nothing to replace: '${find}' was not found${pre.skippedReadOnly ? ` outside library files (${pre.skippedReadOnly} match${pre.skippedReadOnly === 1 ? "" : "es"} in read-only library files are never changed)` : ""}.`);
        return undefined;
      }
      const key = (items: readonly FindReplaceItem[]) => items.map((i) => `${i.id}\0${i.newText}`).join("\n");
      if (shown && key(shown) !== key(pre.items)) void showInfo("The model changed while the list was open; the list was rebuilt.");
      shown = pre.items;
      const rows = shown.map((i) => ({
        label: `${i.oldText}  →  ${i.newText}`,
        description: `${i.kind === "name" ? "name" : "documentation"} in ${i.element}`,
        detail: `${i.uri.split("/").pop()}:${i.line + 1}`,
        picked: true,
        item: i,
      }));
      const skipped = pre.skippedReadOnly ? `; ${pre.skippedReadOnly} in read-only files skipped` : "";
      const others = findReplaceOthers(pre);
      const chosen = await this.ui().pickMany(rows, { title: `Find and Replace: ${rows.length} change${rows.length === 1 ? "" : "s"}${skipped}${others}`, placeHolder: "Untick what to keep, Enter to apply the rest", matchOnDescription: true, matchOnDetail: true });
      if (!chosen || chosen.length === 0) return undefined;
      const now = await this.service.previewFindReplace(o, project);
      if (!now.ok || key(now.items) !== key(shown)) continue;
      const r = await this.service.findReplace(o, new Set(chosen.map((c) => c.item.id)), undefined, project);
      const out = await this.report(r, r.ok ? r.description : "");
      // With changes in other projects `report` has said it all, and that one undo restores everything.
      if (out.ok && !dependentsMessage(out.followed ?? [], out.notUpdated ?? [])) void showInfo(`${out.description}. Undo with Ctrl+Z.`);
      return out;
    }
  }
}

/** What the preview says about the projects that depend on the changed one: references that follow, per project. */
function findReplaceOthers(pre: { dependents?: readonly { name: string; references: number }[]; dependentsRefused?: string; notUpdated?: readonly string[] }): string {
  const bits = (pre.dependents ?? []).filter((d) => d.references > 0).map((d) => `${d.references} reference${d.references === 1 ? "" : "s"} in ${d.name}`);
  const out = bits.length ? `; also ${bits.join(", ")}` : "";
  const refused = pre.dependentsRefused ? `; blocked: ${pre.dependentsRefused}` : "";
  const unopen = pre.notUpdated?.length ? `; not updated (not open): ${pre.notUpdated.join(", ")}` : "";
  return out + refused + unopen;
}
