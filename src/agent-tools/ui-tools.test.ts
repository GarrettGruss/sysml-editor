import { afterEach, describe, expect, it, vi } from "vitest";
import { pathToFileURL } from "node:url";
import * as path from "node:path";
import { callTool, toolDefinitions, type CommandOutcome, type DiagramGesture, type HighlightOutcome, type HighlightTarget, type DiagramObservation, type RequirementsAction, type RequirementsObservation, type RequirementsScopeArg, type ScreenshotTarget, type TreeNodeInfo, type ToolContext, type UiAnswer, type UiDriver, type UiGate, type UiState } from "./index.js";
import { TREE_NODE_COMMANDS, TREE_TITLE_COMMANDS } from "./ui-support.js";
import { gateFor, truncateCallout, waitMs } from "./ui-support.js";
import { MessageLog, PromptBroker, UserEventQueue, formatAuditLine, isAllowedCommand, runUntilPromptOrDone } from "./ui-support.js";

const ROOT = "/work/space";

class FakeDriver implements UiDriver {
  gateState: UiGate = { enabled: true, tutor: false, trusted: true };
  lines: string[] = [];
  ran: { id: string; args: unknown[] }[] = [];
  broker = new PromptBroker(1000);
  messages = new MessageLog(3);
  gate() { return this.gateState; }
  workspaceRoots() { return [ROOT]; }
  ownCommands() { return ["sysml.createDiagram", "sysml.deleteElement", ...TREE_TITLE_COMMANDS, ...TREE_NODE_COMMANDS.map((c) => c.command)]; }
  audit(line: string) { this.lines.push(line); }
  async runCommand(id: string, args: unknown[]): Promise<CommandOutcome> {
    this.ran.push({ id, args });
    if (id === "sysml.createDiagram") void this.broker.ask({ kind: "input", title: "Name", validate: (v) => (/^\w+$/.test(v) ? undefined : "Use letters and digits.") });
    return { ok: true, completed: id !== "sysml.createDiagram", prompts: this.broker.list() };
  }
  prompts() { return this.broker.list(); }
  async answer(id: number | undefined, a: UiAnswer) {
    return this.broker.answer(id, a, (p) => (p.startsWith(ROOT) ? p : undefined));
  }
  async state(): Promise<UiState> {
    return { selection: [], menus: [], undo: [], messages: this.messages.drain(), prompts: this.broker.list(), navigation: [], diagrams: [{ path: "a.sysmld", breadcrumb: [{ label: "Fleet", button: true, current: false }, { label: "Ship", button: false, current: true }], canGoUp: true, unsaved: false }], clipboard: "none" };
  }
  packageProjects?: UiDriver["packageProjects"];
  fileExists?: UiDriver["fileExists"];
  gestures: { path: string; gesture: DiagramGesture }[] = [];
  async diagramGesture(path: string, gesture: DiagramGesture): Promise<DiagramObservation> {
    this.gestures.push({ path, gesture });
    const drag = gesture.kind === "drag" ? { requested: { dx: gesture.dx, dy: gesture.dy }, applied: { dx: 0, dy: 8 }, snapped: true, clamped: true } : undefined;
    return { path, opened: path, unsaved: false, prompts: [], selected: [], menu: ["Align Left"], ...(drag ? { drag } : {}), nodes: [], edgeCount: 0, descriptions: true, palette: [], paletteSearch: "", snap: true, helperLines: false, guides: 0, inlineEditor: false, quickBar: [], zoom: 1, clipboard: "none" };
  }
  reqCalls: { scope: RequirementsScopeArg; action: RequirementsAction }[] = [];
  async requirements(scope: RequirementsScopeArg, action: RequirementsAction): Promise<RequirementsObservation> {
    this.reqCalls.push({ scope, action });
    return { view: "document", scopeName: "P", outline: [], items: [], matrixRows: [], pendingEdits: [], errors: [] };
  }
  treeInfos: TreeNodeInfo[] = [
    { id: "pkg", label: "P", contextValue: "sysmlElement", depth: 1, hasChildren: true, selected: false },
    { id: "dir", label: "src", contextValue: "sysmlFolder", depth: 1, hasChildren: true, selected: false },
  ];
  treeRan: { command: string; node: string | undefined }[] = [];
  async treeList() { return this.treeInfos; }
  async treeNode(id: string) { return this.treeInfos.find((n) => n.id === id); }
  async treeSelect(): Promise<{ ok: true }> { return { ok: true }; }
  async treeCollapseAll() {}
  async treeCommand(command: string, node: string | undefined): Promise<CommandOutcome> {
    this.treeRan.push({ command, node });
    return { ok: true, completed: true, prompts: [] };
  }
  shot = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]).toString("base64");
  shots: ScreenshotTarget[] = [];
  async screenshot(t: ScreenshotTarget) { this.shots.push(t); return this.shot; }
  highlights: { target: HighlightTarget; text: string }[] = [];
  highlightResult: HighlightOutcome = { ok: true, drawn: true };
  async highlight(target: HighlightTarget, text: string) { this.highlights.push({ target, text }); return this.highlightResult; }
  events = new UserEventQueue();
  waits: number[] = [];
  async waitForUser(ms: number) { this.waits.push(ms); return this.events.wait(5); }
}

const ctxOf = (ui?: UiDriver): ToolContext => ({ index: undefined as never, uriToPath: () => undefined, pathToUri: () => undefined, ...(ui ? { ui } : {}) });
const call = async (d: FakeDriver, name: string, input: unknown) => {
  const r = await callTool(name, input, ctxOf(d));
  return { ...r, json: JSON.parse(r.text.startsWith("{") ? r.text : "{}") as Record<string, any> };
};

afterEach(() => vi.useRealTimers());

describe("UI-control gate", () => {
  it("is registered with the shared definitions", () => {
    for (const n of ["sysml_ui_command", "sysml_ui_answer", "sysml_ui_state"]) expect(toolDefinitions.some((t) => t.name === n)).toBe(true);
  });

  it("refuses with the setting off, naming it, and runs nothing", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: false, tutor: false, trusted: true };
    const r = await call(d, "sysml_ui_command", { command: "sysml.createDiagram" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("sysml.agent.uiControl");
    expect(d.ran).toEqual([]);
    expect((await call(d, "sysml_ui_answer", { cancel: true })).isError).toBe(true);
  });

  it("refuses everything in an untrusted workspace but the state tool answers enabled false", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: true, tutor: false, trusted: false };
    const r = await call(d, "sysml_ui_command", { command: "undo" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("untrusted");
    expect(d.ran).toEqual([]);
    const s = await call(d, "sysml_ui_state", {});
    expect(s.isError).toBeUndefined();
    expect(s.json.enabled).toBe(false);
  });

  it("answers enabled false for the state tool with the setting off and when no driver exists", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: false, tutor: false, trusted: true };
    expect((await call(d, "sysml_ui_state", {})).json.enabled).toBe(false);
    expect(JSON.parse((await callTool("sysml_ui_state", {}, ctxOf())).text).enabled).toBe(false);
    expect((await callTool("sysml_ui_command", { command: "undo" }, ctxOf())).isError).toBe(true);
  });

  it("writes one audit line per call, refused or not, before running", async () => {
    const d = new FakeDriver();
    await call(d, "sysml_ui_command", { command: "undo" });
    await call(d, "sysml_ui_command", { command: "workbench.action.terminal.new" });
    d.gateState = { enabled: false, tutor: false, trusted: true };
    await call(d, "sysml_ui_state", {});
    expect(d.lines).toHaveLength(3);
    expect(d.lines[0]).toMatch(/^sysml_ui_command target=undo args=/);
  });
});

describe("audit line", () => {
  it("truncates long text and stays on one line", () => {
    const line = formatAuditLine("sysml_ui_answer", "prompt 1", { text: "x".repeat(500) + "\nsecond" });
    expect(line).not.toMatch(/[\r\n]/);
    expect(line).toContain("(507 chars)");
    expect(line.length).toBeLessThan(300);
    expect(formatAuditLine("t", undefined, undefined)).toBe("t target=- args={}");
  });
});

describe("sysml_ui_command", () => {
  it("allows sysml.* and the core commands only", () => {
    for (const id of ["sysml.createDiagram", "sysml.deleteElement", "undo", "redo", "workbench.action.files.save", "workbench.action.files.saveAll", "workbench.action.navigateBack", "workbench.action.navigateForward", "workbench.action.closeActiveEditor", "workbench.action.closeAllEditors"]) expect(isAllowedCommand(id, ["sysml.createDiagram", "sysml.deleteElement"])).toBe(true);
    for (const id of ["workbench.action.terminal.new", "sysml", "sysml.", "xsysml.a", "sysml.a b", "vscode.open", "workbench.action.files.saveAs", "sysml.x;rm"]) expect(isAllowedCommand(id, ["sysml.createDiagram", "sysml.deleteElement"])).toBe(false);
    expect(isAllowedCommand("sysml.otherExtension", ["sysml.createDiagram"])).toBe(false);
  });

  it("refuses an unlisted command and runs nothing", async () => {
    const d = new FakeDriver();
    const r = await call(d, "sysml_ui_command", { command: "workbench.action.terminal.new" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("allowlist");
    expect(d.ran).toEqual([]);
  });

  it("runs an allowed command and lists the prompt it opened", async () => {
    const d = new FakeDriver();
    const r = await call(d, "sysml_ui_command", { command: "sysml.createDiagram", args: ["Pkg::A", 3, true, { k: "v" }] });
    expect(r.isError).toBeUndefined();
    expect(r.json.completed).toBe(false);
    expect(r.json.prompts[0]).toMatchObject({ id: 1, kind: "input" });
    expect(d.ran[0]).toEqual({ id: "sysml.createDiagram", args: ["Pkg::A", 3, true, { k: "v" }] });
  });

  it("refuses paths outside the workspace and turns inside ones into file URIs", async () => {
    const d = new FakeDriver();
    for (const bad of ["/etc/passwd", "../outside.sysml", `${ROOT}/../x`, "file:///etc/passwd", "~/x", "C:\\Windows\\x", "http://evil/x", `${ROOT}-other/f.sysml`]) {
      const r = await call(d, "sysml_ui_command", { command: "sysml.createDiagram", args: [bad] });
      expect(r.isError, bad).toBe(true);
    }
    expect((await call(d, "sysml_ui_command", { command: "sysml.createDiagram", args: [{ nested: { p: "/etc/hosts" } }] })).isError).toBe(true);
    expect(d.ran).toEqual([]);
    await call(d, "sysml_ui_command", { command: "undo", args: ["models/a.sysml", `${ROOT}/b.sysml`] });
    expect(d.ran[0]!.args).toEqual([pathToFileURL(`${ROOT}/models/a.sysml`).toString(), pathToFileURL(`${ROOT}/b.sysml`).toString()]);
  });

  it("refuses hostile argument shapes", async () => {
    const d = new FakeDriver();
    const deep = { a: { b: { c: { d: 1 } } } };
    for (const args of [new Array(9).fill(1), [deep], [JSON.parse('{"__proto__":{"x":1}}')], ["a\0b"], ["x".repeat(5000)], [null, [[[[1]]]]]]) {
      expect((await call(d, "sysml_ui_command", { command: "undo", args })).isError, JSON.stringify(args).slice(0, 40)).toBe(true);
    }
    expect((await call(d, "sysml_ui_command", { command: "undo", args: "nope" })).isError).toBe(true);
    expect((await call(d, "sysml_ui_command", { command: "undo", extra: 1 })).isError).toBe(true);
    expect(d.ran).toEqual([]);
  });
});

describe("sysml_ui_answer", () => {
  const open = async (d: FakeDriver) => {
    await call(d, "sysml_ui_command", { command: "sysml.createDiagram" });
  };

  it("needs exactly one answer field", async () => {
    const d = new FakeDriver();
    await open(d);
    expect((await call(d, "sysml_ui_answer", {})).isError).toBe(true);
    expect((await call(d, "sysml_ui_answer", { text: "a", cancel: true })).isError).toBe(true);
    expect((await call(d, "sysml_ui_answer", { confirm: false })).isError).toBe(true);
    expect(d.broker.list()).toHaveLength(1);
  });

  it("returns the validation message and keeps the input box open", async () => {
    const d = new FakeDriver();
    await open(d);
    const bad = await call(d, "sysml_ui_answer", { text: "not valid!" });
    expect(bad.isError).toBe(true);
    expect(bad.json.validation).toBe("Use letters and digits.");
    expect(bad.json.prompts[0].validation).toBe("Use letters and digits.");
    const good = await call(d, "sysml_ui_answer", { prompt: 1, text: "Fine1" });
    expect(good.json.answered).toBe(true);
    expect(good.json.prompts).toEqual([]);
  });

  it("picks by label (case-insensitive), rejects unknown labels and wrong answer kinds", async () => {
    const d = new FakeDriver();
    const p = d.broker.ask({ kind: "pick", items: ["Alpha", "Beta"] });
    expect((await call(d, "sysml_ui_answer", { pick: "Gamma" })).isError).toBe(true);
    expect((await call(d, "sysml_ui_answer", { text: "Alpha" })).isError).toBe(true);
    expect((await call(d, "sysml_ui_answer", { pick: "beta" })).json.answered).toBe(true);
    expect(await p).toEqual({ picked: "Beta" });
  });

  it("answers multi-picks, confirmations, choices and cancels", async () => {
    const d = new FakeDriver();
    const m = d.broker.ask({ kind: "multiPick", items: ["A", "B", "C"] });
    expect((await call(d, "sysml_ui_answer", { picks: ["A", "Z"] })).isError).toBe(true);
    await call(d, "sysml_ui_answer", { picks: ["C", "A", "C"] });
    expect(await m).toEqual({ pickedMany: ["C", "A"] });
    const c = d.broker.ask({ kind: "confirm", message: "Delete?" });
    await call(d, "sysml_ui_answer", { confirm: true });
    expect(await c).toEqual({ confirmed: true });
    const x = d.broker.ask({ kind: "choice", message: "m", items: ["Go"] });
    await call(d, "sysml_ui_answer", { cancel: true });
    expect(await x).toEqual({ cancelled: true });
  });

  it("resolves a save path inside the workspace only", async () => {
    const d = new FakeDriver();
    const s = d.broker.ask({ kind: "save", value: "a.png" });
    expect((await call(d, "sysml_ui_answer", { path: "/tmp/out.png" })).isError).toBe(true);
    expect((await call(d, "sysml_ui_answer", { path: "../out.png" })).isError).toBe(true);
    expect(d.broker.list()).toHaveLength(1);
    await call(d, "sysml_ui_answer", { path: "images/out.png" });
    expect(await s).toEqual({ path: `${ROOT}/images/out.png` });
  });

  it("refuses when no prompt is open or the id is unknown", async () => {
    const d = new FakeDriver();
    expect((await call(d, "sysml_ui_answer", { cancel: true })).isError).toBe(true);
    d.broker.ask({ kind: "confirm", message: "m" });
    expect((await call(d, "sysml_ui_answer", { prompt: 99, confirm: true })).isError).toBe(true);
  });
});

describe("prompt broker", () => {
  it("cancels a prompt left open after the timeout", async () => {
    vi.useFakeTimers();
    const timedOut: number[] = [];
    const b = new PromptBroker(500, (p) => timedOut.push(p.id));
    const p = b.ask({ kind: "confirm", message: "m" });
    vi.advanceTimersByTime(499);
    expect(b.list()).toHaveLength(1);
    vi.advanceTimersByTime(2);
    expect(await p).toEqual({ cancelled: true });
    expect(b.list()).toEqual([]);
    expect(timedOut).toEqual([1]);
  });

  it("lets a command return as soon as a prompt opens", async () => {
    const b = new PromptBroker(1000);
    let finish: () => void = () => {};
    const cmd = new Promise<string>((r) => (finish = () => r("done")));
    const run = runUntilPromptOrDone(cmd, b, 10_000);
    void b.ask({ kind: "confirm", message: "m" });
    expect(await run).toEqual({ settled: false });
    finish();
    b.cancelAll();
    expect(await runUntilPromptOrDone(Promise.resolve(5), b, 10)).toEqual({ settled: true, value: 5 });
  });

  it("stops waiting at the limit", async () => {
    vi.useFakeTimers();
    const r = runUntilPromptOrDone(new Promise<number>(() => {}), new PromptBroker(1000), 50);
    vi.advanceTimersByTime(60);
    expect(await r).toEqual({ settled: false });
  });
});

describe("sysml_ui_state", () => {
  it("reports each message once and keeps a bounded queue", async () => {
    const d = new FakeDriver();
    for (const t of ["a", "b", "c", "d"]) d.messages.add("warning", t);
    const first = await call(d, "sysml_ui_state", {});
    expect(first.json.enabled).toBe(true);
    expect(first.json.messages.map((m: { text: string }) => m.text)).toEqual(["b", "c", "d"]);
    expect((await call(d, "sysml_ui_state", {})).json.messages).toEqual([]);
  });
});

describe("sysml_ui_diagram", () => {
  const P = `${ROOT}/a.sysmld`;
  it("returns the drag report (requested and applied delta, snapped, clamped)", async () => {
    const r = await call(new FakeDriver(), "sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "drag", id: "n3", dx: 0, dy: 10 } });
    expect(r.json.drag).toEqual({ requested: { dx: 0, dy: 10 }, applied: { dx: 0, dy: 8 }, snapped: true, clamped: true });
  });
  it("passes the drill-down gestures and reports where the diagrams are", async () => {
    const d = new FakeDriver();
    for (const gesture of [{ kind: "openInside", id: "n1" }, { kind: "goUp" }, { kind: "breadcrumb", label: "Fleet" }, { kind: "marker", id: "n2" }]) {
      const r = await call(d, "sysml_ui_diagram", { path: "a.sysmld", gesture });
      expect(r.isError).toBeFalsy();
    }
    expect(d.gestures.map((g) => g.gesture)).toEqual([{ kind: "openInside", id: "n1" }, { kind: "goUp" }, { kind: "breadcrumb", label: "Fleet" }, { kind: "marker", id: "n2" }]);
    const bad = await call(d, "sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "breadcrumb" } });
    expect(bad.isError).toBe(true);
    const state = (await call(d, "sysml_ui_state", {})).json;
    expect(state.diagrams[0]).toMatchObject({ path: "a.sysmld", canGoUp: true, unsaved: false });
    expect(state.diagrams[0].breadcrumb.map((l: { current: boolean }) => l.current)).toEqual([false, true]);
  });

  it("passes a valid gesture and returns the observation, with the menu labels", async () => {
    const d = new FakeDriver();
    const r = await call(d, "sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "contextmenu", id: "n1" } });
    expect(r.isError).toBeFalsy();
    expect(r.json.menu).toEqual(["Align Left"]);
    expect(d.gestures).toEqual([{ path: P, gesture: { kind: "contextmenu", id: "n1" } }]);
    await call(d, "sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "menuItem", label: "Align Left" } });
    expect(d.gestures[1]!.gesture).toEqual({ kind: "menuItem", label: "Align Left" });
  });
  it("refuses hostile input and runs nothing", async () => {
    const d = new FakeDriver();
    for (const input of [
      { path: "/etc/passwd.sysmld", gesture: { kind: "flush" } },
      { path: "../x.sysmld", gesture: { kind: "flush" } },
      { path: "a.txt", gesture: { kind: "flush" } },
      { path: "a.sysmld", gesture: { kind: "eval", code: "1" } },
      { path: "a.sysmld", gesture: { kind: "select" } },
      { path: "a.sysmld", gesture: { kind: "select", id: "n1", extra: 1 } },
      { path: "a.sysmld", gesture: { kind: "drag", id: "n1", dx: Infinity, dy: 0 } },
      { path: "a.sysmld", gesture: { kind: "drag", id: "n1", dx: 1e12, dy: 0 } },
      { path: "a.sysmld", gesture: { kind: "menu", id: "n1", action: "rm -rf" } },
      { path: "a.sysmld", gesture: { kind: "key", key: "x".repeat(1000) } },
      { path: "a.sysmld", gesture: { kind: "__proto__" } },
      { path: "a.sysmld", gesture: [] },
    ]) {
      const r = await call(d, "sysml_ui_diagram", input);
      expect(r.isError, JSON.stringify(input)).toBe(true);
    }
    expect(d.gestures).toEqual([]);
  });
  it("is gated", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: false, tutor: false, trusted: true };
    const r = await call(d, "sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "flush" } });
    expect(r.isError).toBe(true);
    expect(d.gestures).toEqual([]);
  });
});

describe("sysml_ui_requirements", () => {
  it("switches the view and builds gestures", async () => {
    const d = new FakeDriver();
    expect((await call(d, "sysml_ui_requirements", { package: "P", action: "view", view: "matrix" })).isError).toBeFalsy();
    await call(d, "sysml_ui_requirements", { package: "P", action: "dragToc", fromQn: "P::A", ontoQn: "P::B", position: "before" });
    await call(d, "sysml_ui_requirements", { file: "m.sysml", action: "click", selector: "[data-testid=add-root-requirement]" });
    expect(d.reqCalls[0]).toEqual({ scope: { kind: "package", qualifiedName: "P" }, action: { kind: "view", view: "matrix" } });
    expect(d.reqCalls[1]!.action).toEqual({ kind: "gesture", gesture: { kind: "dragToc", fromQn: "P::A", ontoQn: "P::B", position: "before" } });
    expect(d.reqCalls[2]!.scope).toEqual({ kind: "file", path: `${ROOT}/m.sysml` });
  });
  it("accepts table as the old name of the matrix view and refuses configurations", async () => {
    const d = new FakeDriver();
    await call(d, "sysml_ui_requirements", { package: "P", action: "open", view: "table" });
    await call(d, "sysml_ui_requirements", { package: "P", action: "view", view: "document" });
    expect(d.reqCalls[0]!.action).toEqual({ kind: "open", view: "matrix" });
    expect(d.reqCalls[1]!.action).toEqual({ kind: "view", view: "document" });
    expect((await call(d, "sysml_ui_requirements", { package: "P", action: "open", view: "configurations" })).isError).toBe(true);
  });
  it("refuses a bad scope, selector, path or view", async () => {
    const d = new FakeDriver();
    for (const input of [
      { action: "observe" },
      { package: "P", file: "m.sysml", action: "observe" },
      { file: "/etc/x.sysml", action: "observe" },
      { package: "P", action: "click", selector: "a\u0000b" },
      { package: "P", action: "click" },
      { package: "P", action: "exportMatrix", format: "csv", path: "/tmp/out.csv" },
      { package: "P", action: "view", view: "grid" },
      { package: "P", action: "eval" },
    ]) expect((await call(d, "sysml_ui_requirements", input)).isError, JSON.stringify(input)).toBe(true);
    expect(d.reqCalls).toEqual([]);
    expect((await call(d, "sysml_ui_requirements", { package: "P", action: "exportMatrix", format: "csv", path: "out.csv" })).isError).toBeFalsy();
    expect(d.reqCalls[0]!.action).toEqual({ kind: "exportMatrix", format: "csv", path: `${ROOT}/out.csv` });
  });
});

describe("sysml_ui_tree", () => {
  it("lists nodes and runs offered commands", async () => {
    const d = new FakeDriver();
    expect((await call(d, "sysml_ui_tree", { op: "list" })).json.nodes).toHaveLength(2);
    expect((await call(d, "sysml_ui_tree", { op: "command", command: "sysml.tree.rename", node: "pkg" })).isError).toBeFalsy();
    expect((await call(d, "sysml_ui_tree", { op: "command", command: "sysml.tree.refresh" })).isError).toBeFalsy();
    expect((await call(d, "sysml_ui_tree", { op: "command", command: "sysml.tree.newFile", node: "dir" })).isError).toBeFalsy();
    expect(d.treeRan).toEqual([{ command: "sysml.tree.rename", node: "pkg" }, { command: "sysml.tree.refresh", node: undefined }, { command: "sysml.tree.newFile", node: "dir" }]);
  });
  it("refuses a command not offered for the node, unknown nodes and unlisted commands", async () => {
    const d = new FakeDriver();
    for (const input of [
      { op: "command", command: "sysml.tree.deleteFile", node: "pkg" },
      { op: "command", command: "sysml.tree.rename", node: "dir" },
      { op: "command", command: "sysml.tree.rename" },
      { op: "command", command: "sysml.tree.rename", node: "nope" },
      { op: "command", command: "workbench.action.terminal.new", node: "pkg" },
      { op: "command", command: "sysml.tree.refresh", node: "pkg" },
      { op: "delete" },
      { op: "select", nodes: [] },
      { op: "select", nodes: ["pkg", "dir"] },
    ]) expect((await call(d, "sysml_ui_tree", input)).isError, JSON.stringify(input)).toBe(true);
    expect(d.treeRan).toEqual([]);
  });
});

describe("sysml_ui_screenshot", () => {
  it("returns a PNG image and refuses outside paths", async () => {
    const d = new FakeDriver();
    const r = await callTool("sysml_ui_screenshot", { path: "a.sysmld" }, ctxOf(d));
    expect(r.isError).toBeFalsy();
    expect(r.image?.mimeType).toBe("image/png");
    expect(d.shots).toEqual([{ kind: "diagram", path: `${ROOT}/a.sysmld` }]);
    expect((await call(d, "sysml_ui_screenshot", { path: "/etc/a.sysmld" })).isError).toBe(true);
    expect((await call(d, "sysml_ui_screenshot", {})).isError).toBe(true);
    d.shot = Buffer.from("not a png at all").toString("base64");
    expect((await call(d, "sysml_ui_screenshot", { path: "a.sysmld" })).isError).toBe(true);
  });
});

describe("tutor gate (D62, D69)", () => {
  const controlTools: [string, Record<string, unknown>][] = [["sysml_ui_command", { command: "undo" }], ["sysml_ui_answer", { cancel: true }], ["sysml_ui_diagram", { path: "a.sysmld", gesture: { kind: "flush" } }], ["sysml_ui_tree", { op: "list" }]];
  const tutorTools: [string, Record<string, unknown>][] = [["sysml_ui_highlight", { chrome: "modelTree", text: "Here" }], ["sysml_ui_wait_for_user", {}], ["sysml_ui_screenshot", { path: "a.sysmld" }]];

  it("tutor on and control off: tutor tools run, control tools are refused naming uiControl", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: false, tutor: true, trusted: true };
    for (const [n, i] of controlTools) {
      const r = await call(d, n, i);
      expect(r.isError, n).toBe(true);
      expect(r.text).toMatch(/sysml\.agent\.uiControl/);
    }
    for (const [n, i] of tutorTools) expect((await call(d, n, i)).isError, n).toBeFalsy();
    expect((await call(d, "sysml_ui_state", {})).json.enabled).toBe(true);
  });

  it("both off: tutor tools are refused naming the tutor setting", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: false, tutor: false, trusted: true };
    for (const [n, i] of tutorTools) {
      const r = await call(d, n, i);
      expect(r.isError, n).toBe(true);
      expect(r.text).toMatch(/sysml\.agent\.tutor/);
    }
    expect((await call(d, "sysml_ui_state", {})).json.enabled).toBe(false);
    expect(d.highlights).toEqual([]);
  });

  it("untrusted refuses everything, and every call is audited before it runs", async () => {
    const d = new FakeDriver();
    d.gateState = { enabled: true, tutor: true, trusted: false };
    for (const [n, i] of tutorTools) expect((await call(d, n, i)).isError, n).toBe(true);
    expect(d.lines.some((l) => l.startsWith("sysml_ui_highlight "))).toBe(true);
    expect(d.lines.some((l) => l.startsWith("sysml_ui_wait_for_user "))).toBe(true);
  });

  it("truncates long text in the audit line", async () => {
    const d = new FakeDriver();
    await call(d, "sysml_ui_highlight", { chrome: "modelTree", text: "x".repeat(1500) });
    expect(d.lines[0]!.length).toBeLessThan(1500);
  });
});

describe("sysml_ui_highlight", () => {
  it("resolves a diagram node, truncates the callout to 280 characters", async () => {
    const d = new FakeDriver();
    const r = await call(d, "sysml_ui_highlight", { path: "a.sysmld", node: "n1", text: "y".repeat(900) });
    expect(r.json.highlighted).toBe(true);
    expect(d.highlights[0]!.target).toEqual({ kind: "diagram", path: `${ROOT}/a.sysmld`, node: "n1" });
    expect(d.highlights[0]!.text).toHaveLength(280);
  });

  it("targets a requirements selector and refuses paths outside the workspace", async () => {
    const d = new FakeDriver();
    expect((await call(d, "sysml_ui_highlight", { package: "P", selector: "[data-testid=add-root-requirement]", text: "t" })).isError).toBeFalsy();
    expect(d.highlights[0]!.target).toMatchObject({ kind: "requirements", scope: { kind: "package", qualifiedName: "P" } });
    expect((await call(d, "sysml_ui_highlight", { path: "/etc/a.sysmld", node: "n", text: "t" })).isError).toBe(true);
  });

  it("describes chrome targets and says no overlay was drawn", async () => {
    const d = new FakeDriver();
    d.highlightResult = { ok: true, drawn: false };
    const r = await call(d, "sysml_ui_highlight", { chrome: "treeNewFile", text: "Click here" });
    expect(r.json.highlighted).toBe(false);
    expect(r.json.description).toMatch(/New File.*No overlay was drawn/);
    expect((await call(d, "sysml_ui_highlight", { chrome: "commandPalette", command: "evil.cmd", text: "t" })).isError).toBe(true);
  });

  it("needs exactly one target and passes a driver failure on", async () => {
    const d = new FakeDriver();
    await expect(call(d, "sysml_ui_highlight", { text: "t" })).resolves.toMatchObject({ isError: true });
    d.highlightResult = { ok: false, reason: "The target was not found in the page." };
    const r = await call(d, "sysml_ui_highlight", { path: "a.sysmld", node: "zz", text: "t" });
    expect(r.isError).toBe(true);
    expect(r.text).toMatch(/not found/);
  });
});

describe("sysml_ui_wait_for_user", () => {
  it("returns the user's event, or a timeout, with the default and capped waits", async () => {
    const d = new FakeDriver();
    d.events.push({ kind: "command", id: "sysml.newDiagram" });
    expect((await call(d, "sysml_ui_wait_for_user", {})).json.event).toEqual({ kind: "command", id: "sysml.newDiagram" });
    const t = await call(d, "sysml_ui_wait_for_user", { timeoutSeconds: 300 });
    expect(t.json).toEqual({ event: null, timedOut: true });
    expect(d.waits).toEqual([60_000, 300_000]);
  });
});

describe("tutor support", () => {
  it("gateFor, truncateCallout and waitMs", () => {
    expect(gateFor({ enabled: false, tutor: true, trusted: true }, "tutor")).toBeUndefined();
    expect(gateFor({ enabled: false, tutor: true, trusted: true }, "control")).toBeDefined();
    expect(gateFor({ enabled: true, tutor: false, trusted: true }, "tutor")).toBeUndefined();
    expect(truncateCallout("a".repeat(280))).toHaveLength(280);
    expect(truncateCallout("a".repeat(281))).toHaveLength(280);
    expect(waitMs(undefined)).toBe(60_000);
    expect(waitMs(0)).toBe(1000);
    expect(waitMs(1e6)).toBe(300_000);
  });

  it("UserEventQueue keeps early events, resolves a waiter, times out and is bounded", async () => {
    const q = new UserEventQueue(2);
    q.push({ kind: "editor" });
    q.push({ kind: "selection", id: "a" });
    q.push({ kind: "selection", id: "b" });
    expect(await q.wait(5)).toEqual({ kind: "selection", id: "a" });
    await q.wait(5);
    const pending = q.wait(1000);
    q.push({ kind: "command", id: "c" });
    expect(await pending).toEqual({ kind: "command", id: "c" });
    expect(await q.wait(5)).toBeUndefined();
  });
});

describe("two project folders (#996)", () => {
  it("sysml_ui_requirements refuses a package that several projects declare, and takes `project`", async () => {
    const d = new FakeDriver();
    d.packageProjects = () => [{ name: "lib", root: "/w/lib" }, { name: "app", root: "/w/app" }];
    const r = await call(d, "sysml_ui_requirements", { package: "Core", action: "open" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("project-ambiguous");
    expect(r.text).toContain("lib (/w/lib)");
    expect(d.reqCalls).toHaveLength(0);
    const ok = await call(d, "sysml_ui_requirements", { package: "Core", project: "lib", action: "open" });
    expect(ok.isError).toBeFalsy();
    expect(d.reqCalls[0]!.scope).toEqual({ kind: "package", qualifiedName: "Core", project: "lib" });
  });
  it("sysml_ui_diagram refuses a diagram file that is not there at once", async () => {
    const d = new FakeDriver();
    d.fileExists = () => false;
    const r = await call(d, "sysml_ui_diagram", { path: "nope/x.sysmld", gesture: { kind: "flush" } });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("No diagram file");
    expect(d.gestures).toHaveLength(0);
  });
  it("sysml_ui_diagram finds a new diagram that is open but not saved, in the second folder too", async () => {
    const d = new FakeDriver();
    d.workspaceRoots = () => ["/w/lib", "/w/app"];
    d.fileExists = (p) => p === path.join("/w/app", "New.sysmld");
    const r = await call(d, "sysml_ui_diagram", { path: "New.sysmld", gesture: { kind: "flush" } });
    expect(r.isError).toBeFalsy();
    expect(d.gestures[0]!.path).toBe(path.join("/w/app", "New.sysmld"));
  });
});
