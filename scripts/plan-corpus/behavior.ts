// Corpus cases of the batch 3 behavior operations.
//
// Elements without a qualified name (statements, unnamed control nodes) are addressed as the n-th direct member of a kind
// under the target owner: `{ member: { kind, index } }`. A node argument is `{ text: "start" | "done" }`, `{ ref }` or `{ member }`.
import { analyze, interactionOf, isActionNode, isControlNode, isStateNode, isStateKind, virtualNode } from "../../src/shared/model/behavior.js";
import { type Element } from "../../src/shared/model/types.js";
import {
  planAddConnectedNode, planAddMessage, planAddPseudoNode, planAddStateAction, planAddSuccession, planAddTransition, planDeleteBehavior,
  planReconnect, planRemoveStateAction, planSetStateAction, planSetTransition, type PlanResult,
} from "../../src/edit/index.js";
import type { Ctx, E, Ref } from "./ctx.js";

type Node = { text: "start" | "done" } | { ref: Ref } | { member: { kind: string; index: number } };
type MemberRef = { kind: string; index: number };

export function behaviorCases(c0: Ctx): void {
  // Spread the 14 cases of an operation over the workspaces: the behavior fixtures (added last) keep a share.
  const mine = [...c0.texts.keys()].some((u) => /workspace-basic|self-transitions|run14|run18/.test(u));
  const used = new Map<string, number>();
  const c: Ctx = {
    ...c0,
    rec: (op, target, args, run) => {
      const n = used.get(op) ?? 0;
      if (n >= (mine ? 5 : 2) || c0.count(op) >= (mine ? 14 : 8)) return;
      used.set(op, n + 1);
      c0.rec(op, target, args, run);
    },
  };
  const { ix, wsi, all } = c;
  const refOf = (el: Element): Ref | undefined => all.find((x) => x.el === el)?.ref;
  const memberOf = (owner: Element, el: Element): MemberRef => ({ kind: el.kind, index: owner.members.filter((m) => m.kind === el.kind).indexOf(el) });
  const memberEl = (owner: Element, m: MemberRef): Element => owner.members.filter((x) => x.kind === m.kind)[m.index]!;
  /** How a node is addressed in the args; undefined when it cannot be (nested unnamed). */
  const nodeArg = (owner: Element, el: Element): Node | undefined => {
    if (el.kind === "start" || el.kind === "done") return { text: el.kind };
    const r = refOf(el);
    if (r) return { ref: r };
    return el.owner === owner ? { member: memberOf(owner, el) } : undefined;
  };
  const nodeEl = (owner: Element, n: Node): Element => ("text" in n ? virtualNode(owner, n.text) : "ref" in n ? c.freshRef(n.ref) : memberEl(owner, n.member));
  const flowNodes = (owner: Element): Element[] => analyze(ix, owner).nodes.filter((n) => n.owner === owner && (isActionNode(n) || isControlNode(n)));
  const stateNodes = (owner: Element): Element[] => analyze(ix, owner).nodes.filter((n) => n.owner === owner && isStateNode(n));
  const fresh = (t: E): Element => c.fresh(t);

  const actionOwners = all.filter((x) => !x.el.isUsage || x.el.kind === "action" ? flowNodes(x.el).length >= 2 : false);
  const stateOwners = all.filter((x) => stateNodes(x.el).length >= 2);
  const messageOwners = all.filter((x) => interactionOf(ix, x.el).messages.length > 0 && x.el.members.some((m) => m.kind === "message"));
  const statesAll = all.filter((x) => isStateKind(x.el.kind) && (x.el.isUsage || x.el.isDefinition));

  // ---- addSuccession
  for (const o of c.choose(actionOwners, 2, wsi)) {
    const ns = flowNodes(o.el);
    const a = ns[0]!, b = ns[ns.length - 1]!, mid = ns[Math.floor(ns.length / 2)]!;
    const arg = (n: Element): Node | undefined => nodeArg(o.el, n);
    const rec = (args: { source: Node | undefined; target: Node | undefined; guard?: string }) => {
      if (!args.source || !args.target) return;
      const { source, target, guard } = args;
      c.rec("addSuccession", o, { source, target, ...(guard !== undefined ? { guard } : {}) }, () => planAddSuccession(ix, fresh(o), nodeEl(fresh(o), source), nodeEl(fresh(o), target), guard));
    };
    rec({ source: arg(a), target: arg(b) });
    rec({ source: arg(b), target: arg(a) });
    rec({ source: arg(mid), target: arg(b), guard: "x > 1" });
    rec({ source: { text: "start" }, target: arg(a) });
    rec({ source: arg(b), target: { text: "done" } });
    rec({ source: arg(a), target: arg(a) });
    rec({ source: { text: "done" }, target: arg(a) });
    rec({ source: arg(a), target: arg(b), guard: "a; b" });
  }
  for (const o of c.choose(actionOwners, 1, wsi + 1)) {
    const foreign = actionOwners.find((x) => x !== o && flowNodes(x.el).length > 0);
    const a = flowNodes(o.el)[0]!;
    if (foreign && nodeArg(o.el, a) && nodeArg(foreign.el, flowNodes(foreign.el)[0]!)?.hasOwnProperty("ref")) {
      const source = nodeArg(o.el, a)!, target = nodeArg(foreign.el, flowNodes(foreign.el)[0]!)!;
      c.rec("addSuccession", o, { source, target }, () => planAddSuccession(ix, fresh(o), nodeEl(fresh(o), source), nodeEl(fresh(o), target)));
    }
  }
  // unnamed control nodes get a name
  for (const o of c.choose(actionOwners.filter((x) => x.el.members.some((m) => isControlNode(m) && m.name === undefined)), 2, wsi)) {
    const ctl = o.el.members.find((m) => isControlNode(m) && m.name === undefined)!;
    const a = flowNodes(o.el).find((n) => n !== ctl)!;
    const source = nodeArg(o.el, a), target = nodeArg(o.el, ctl);
    if (source && target) c.rec("addSuccession", o, { source, target }, () => planAddSuccession(ix, fresh(o), nodeEl(fresh(o), source), nodeEl(fresh(o), target)));
  }

  // ---- addTransition
  for (const o of c.choose(stateOwners, 3, wsi)) {
    const ns = stateNodes(o.el);
    const a = ns[0]!, b = ns[ns.length - 1]!;
    const rec = (source: Node | undefined, target: Node | undefined, parts: { trigger?: string; guard?: string; effect?: string }) => {
      if (!source || !target) return;
      c.rec("addTransition", o, { source, target, ...parts }, () => planAddTransition(ix, fresh(o), nodeEl(fresh(o), source), nodeEl(fresh(o), target), parts));
    };
    rec(nodeArg(o.el, a), nodeArg(o.el, b), {});
    rec(nodeArg(o.el, b), nodeArg(o.el, a), { trigger: "Go", guard: "ready" });
    rec(nodeArg(o.el, a), nodeArg(o.el, b), { trigger: "Go", guard: "x > 1", effect: "action logIt" });
    rec({ text: "start" }, nodeArg(o.el, a), {});
    rec(nodeArg(o.el, b), { text: "done" }, { trigger: "Stop" });
    rec(nodeArg(o.el, a), nodeArg(o.el, a), { guard: "a; b" });
    rec(nodeArg(o.el, a), nodeArg(o.el, b), { trigger: "x\ny" });
  }
  // refusals: a non-state end
  for (const o of c.choose(actionOwners, 1, wsi)) {
    const ns = flowNodes(o.el);
    const source = nodeArg(o.el, ns[0]!), target = nodeArg(o.el, ns[ns.length - 1]!);
    if (source && target) c.rec("addTransition", o, { source, target }, () => planAddTransition(ix, fresh(o), nodeEl(fresh(o), source), nodeEl(fresh(o), target)));
  }

  // ---- setTransition
  const transOwners = all.filter((x) => x.el.members.some((m) => m.kind === "transition"));
  for (const o of c.choose(transOwners, 3, wsi)) {
    const trs = o.el.members.filter((m) => m.kind === "transition");
    const set = (k: number, parts: { trigger?: string; guard?: string; effect?: string }) => {
      const t = trs[k];
      if (!t) return;
      const member = memberOf(o.el, t);
      c.rec("setTransition", o, { member, ...parts }, () => planSetTransition(ix, memberEl(fresh(o), member), parts));
    };
    set(0, { guard: "ready and set" });
    set(0, { trigger: "Go", effect: "" });
    set(Math.floor(trs.length / 2), { trigger: "Ping", guard: "n > 0", effect: "action doIt" });
    set(trs.length - 1, { guard: "a +" });
    set(trs.length - 1, { effect: "x; y" });
    set(0, {});
  }

  // ---- addMessage
  for (const o of c.choose(messageOwners, 3, wsi)) {
    const inter = interactionOf(ix, o.el);
    const names = inter.participants.map((p) => p.name);
    if (names.length < 2) continue;
    const from = names[0]!, to = names[names.length - 1]!;
    const add = (args: { from: string; to: string; name?: string; newPart?: boolean; itemType?: { text: string } | { ref: Ref } }) => {
      c.rec("addMessage", o, args, () => planAddMessage(ix, fresh(o), args.from, args.to, {
        ...(args.name !== undefined ? { name: args.name } : {}),
        ...(args.newPart ? { newPart: true } : {}),
        ...(args.itemType ? { itemType: "text" in args.itemType ? args.itemType.text : c.freshRef(args.itemType.ref) } : {}),
      }));
    };
    add({ from, to });
    add({ from: to, to: from, name: "zzPing", itemType: { text: "ScalarValues::Real" } });
    add({ from, to, name: "zzMsg" });
    add({ from: "nobody", to });
    add({ from, to: "zzNewPart", newPart: true });
    add({ from, to, newPart: true });
    add({ from: "nobody", to: "zzNewPart", newPart: true });
    const existing = inter.messages.find((m) => m.name !== undefined)?.name;
    if (existing) add({ from, to, name: existing });
    const itemDef = all.find((x) => x.el.kind === "item def");
    if (itemDef) add({ from, to, name: "zzItem", itemType: { ref: itemDef.ref } });
    add({ from, to, name: "zz msg", itemType: { text: "bad type!" } });
  }

  // ---- deleteBehavior
  const delTargets: { o: E; member?: MemberRef; el: Element }[] = [];
  for (const o of all) {
    if (!(analyze(ix, o.el).nodes.length > 0 || o.el.members.some((m) => m.kind === "message"))) continue;
    for (const m of o.el.members) if (isActionNode(m) || isStateNode(m) || isControlNode(m) || m.kind === "message" || m.kind === "succession" || m.kind === "transition") delTargets.push({ o, member: memberOf(o.el, m), el: m });
  }
  for (const t of c.choose(delTargets, 9, wsi)) {
    const named = refOf(t.el);
    const e = named ? all.find((x) => x.el === t.el)! : t.o;
    const member = named ? undefined : t.member;
    c.rec("deleteBehavior", e, member ? { member } : {}, () => planDeleteBehavior(ix, member ? memberEl(fresh(t.o), member) : fresh(e)));
  }

  // ---- addPseudoNode
  const pseudoOwners = all.filter((x) => ["action", "action def", "state", "state def"].includes(x.el.kind) && x.el.members.length > 0);
  for (const o of c.choose(pseudoOwners, 8, wsi)) {
    for (const kind of ["start", "done"] as const) {
      const states = o.el.members.filter((m) => isStateNode(m) && m.name !== undefined);
      const target = kind === "start" && isStateKind(o.el.kind) && states.length > 1 ? refOf(states[states.length - 1]!) : undefined;
      const args = { kind, ...(target ? { target } : {}) };
      c.rec("addPseudoNode", o, args, () => planAddPseudoNode(ix, fresh(o), kind, target ? c.freshRef(target) : undefined));
    }
  }
  for (const o of c.choose(all.filter((x) => x.el.kind === "part def" || x.el.kind === "package"), 1, wsi)) c.rec("addPseudoNode", o, { kind: "start" }, () => planAddPseudoNode(ix, fresh(o), "start"));

  // ---- state actions
  const kinds = ["entry", "do", "exit"] as const;
  const withActions = statesAll.filter((x) => x.el.members.some((m) => kinds.includes(m.kind as never)));
  const withoutActions = statesAll.filter((x) => !x.el.members.some((m) => kinds.includes(m.kind as never)));
  for (const s of c.choose(withoutActions, 3, wsi)) {
    for (const k of kinds) {
      const text = k === "do" ? "action zzRun" : "zzAct";
      c.rec("addStateAction", s, { kind: k, text }, () => planAddStateAction(ix, fresh(s), k, text));
    }
  }
  for (const s of c.choose(withActions, 4, wsi)) {
    const has = (k: string) => stateActionKinds(s.el).includes(k);
    for (const k of kinds) {
      if (has(k)) {
        c.rec("addStateAction", s, { kind: k, text: "zzAgain" }, () => planAddStateAction(ix, fresh(s), k, "zzAgain"));
        c.rec("setStateAction", s, { kind: k, text: "zzChanged" }, () => planSetStateAction(ix, fresh(s), k, "zzChanged"));
        c.rec("setStateAction", s, { kind: k, text: "action zz Two" }, () => planSetStateAction(ix, fresh(s), k, "action zz Two"));
        c.rec("removeStateAction", s, { kind: k }, () => planRemoveStateAction(ix, fresh(s), k));
      } else {
        c.rec("addStateAction", s, { kind: k, text: "zzNew" }, () => planAddStateAction(ix, fresh(s), k, "zzNew"));
        c.rec("setStateAction", s, { kind: k, text: "zzChanged" }, () => planSetStateAction(ix, fresh(s), k, "zzChanged"));
        c.rec("removeStateAction", s, { kind: k }, () => planRemoveStateAction(ix, fresh(s), k));
      }
    }
  }
  for (const s of c.choose(statesAll, 2, wsi + 1)) {
    c.rec("addStateAction", s, { kind: "entry", text: "a; b" }, () => planAddStateAction(ix, fresh(s), "entry", "a; b"));
    c.rec("addStateAction", s, { kind: "after", text: "zz" }, () => planAddStateAction(ix, fresh(s), "after" as never, "zz"));
  }
  for (const s of c.choose(all.filter((x) => x.el.kind === "part def"), 1, wsi)) c.rec("addStateAction", s, { kind: "entry", text: "zz" }, () => planAddStateAction(ix, fresh(s), "entry", "zz"));

  // ---- addConnectedNode
  for (const o of c.choose(actionOwners, 3, wsi)) {
    const ns = flowNodes(o.el);
    const src = nodeArg(o.el, ns[Math.floor(ns.length / 2)]!);
    if (!src) continue;
    const rec = (source: Node, kind: string, relation: "succession" | "transition", name: string) =>
      c.rec("addConnectedNode", o, { source, kind, relation, name }, () => planAddConnectedNode(ix, fresh(o), nodeEl(fresh(o), source), kind, relation, name));
    rec(src, "fork", "succession", "zzFork");
    rec(src, "done", "succession", "zzDone");
    rec({ text: "start" }, "done", "succession", "zzDone");
    rec(src, "done", "transition", "zzDone");
    rec(src, "action", "succession", "zzAct");
    rec({ text: "start" }, "decide", "succession", "zzDec");
    rec(src, "state", "succession", "zzS");
    rec(src, "action", "transition", "zzT");
    rec({ text: "done" }, "merge", "succession", "zzM");
    rec(src, "join", "succession", ns[0]!.name ?? "x");
  }
  for (const o of c.choose(stateOwners, 3, wsi)) {
    const ns = stateNodes(o.el);
    const src = nodeArg(o.el, ns[0]!);
    if (!src) continue;
    c.rec("addConnectedNode", o, { source: src, kind: "state", relation: "transition", name: "zzState" }, () => planAddConnectedNode(ix, fresh(o), nodeEl(fresh(o), src), "state", "transition", "zzState"));
    c.rec("addConnectedNode", o, { source: { text: "start" }, kind: "state", relation: "transition", name: "zzFirst" }, () => planAddConnectedNode(ix, fresh(o), nodeEl(fresh(o), { text: "start" }), "state", "transition", "zzFirst"));
  }

  // ---- reconnect
  const lines: { o: E; st: Element }[] = [];
  for (const o of all) {
    const a = analyze(ix, o.el);
    for (const s of a.successions) if (!s.implied) lines.push({ o, st: s.statement });
    for (const t of a.transitions) lines.push({ o, st: t.statement });
    for (const f of a.flows) lines.push({ o, st: f.statement });
  }
  for (const l of c.choose(lines, 10, wsi)) {
    const a = analyze(ix, l.o.el);
    const ns = [...flowNodes(l.o.el), ...stateNodes(l.o.el)];
    if (ns.length === 0) continue;
    const member = memberOf(l.o.el, l.st);
    const pick = (k: number) => ns[(k + wsi) % ns.length]!;
    const variants: { end: "source" | "target"; node: Node | undefined }[] = [
      { end: "target", node: nodeArg(l.o.el, pick(0)) },
      { end: "source", node: nodeArg(l.o.el, pick(1)) },
      { end: "target", node: { text: "done" } },
      { end: "source", node: { text: "start" } },
    ];
    const v = variants[(c.count("reconnect") + wsi) % variants.length]!;
    if (!v.node) continue;
    const node = v.node;
    void a;
    c.rec("reconnect", l.o, { member, end: v.end, node }, () => planReconnect(ix, memberEl(fresh(l.o), member), v.end, nodeEl(fresh(l.o), node)));
  }
  // moving to the node it already ends at, and a foreign node
  for (const l of c.choose(lines, 2, wsi + 1)) {
    const an = analyze(ix, l.o.el);
    const s = an.successions.find((x) => x.statement === l.st) ?? an.transitions.find((x) => x.statement === l.st);
    const member = memberOf(l.o.el, l.st);
    const tgt = s && nodeArg(l.o.el, s.target);
    if (tgt) c.rec("reconnect", l.o, { member, end: "target", node: tgt }, () => planReconnect(ix, memberEl(fresh(l.o), member), "target", nodeEl(fresh(l.o), tgt)));
  }
}

const stateActionKinds = (el: Element): string[] => el.members.filter((m) => m.kind === "entry" || m.kind === "do" || m.kind === "exit").map((m) => m.kind);

export type { PlanResult };
