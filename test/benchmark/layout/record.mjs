#!/usr/bin/env node
/**
 * One run of the benchmark record, from the agent's transcript and the grade of the result.
 *
 *   node test/benchmark/layout/record.mjs --transcript SESSION.jsonl --grade GRADE.json
 *
 * The transcript is the Claude Code session file (one JSON object per line). It holds one line per content block, and the blocks of one
 * answer repeat its usage, so tokens are counted once per message id and calls once per tool-use id.
 */
import { readFileSync } from "node:fs";

const arg = (name) => { const i = process.argv.indexOf(`--${name}`); return i < 0 ? undefined : process.argv[i + 1]; };
if (!arg("transcript") || !arg("grade")) { console.error("usage: record.mjs --transcript SESSION.jsonl --grade GRADE.json"); process.exit(2); }
const lines = readFileSync(arg("transcript"), "utf8").split("\n").flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
const usage = new Map(), calls = new Map(), suspect = [];
for (const { type, message } of lines) {
  if (type !== "assistant" || !message) continue;
  if (message.usage) usage.set(message.id, message.usage);
  for (const c of Array.isArray(message.content) ? message.content : []) {
    if (c.type !== "tool_use") continue;
    calls.set(c.id, c.name);
    const input = JSON.stringify(c.input ?? {});
    if (/\bgit (show|checkout|restore|log|stash|worktree|cat-file|archive)\b/.test(input) || /^(Agent|Task)$/.test(c.name)) suspect.push(`${c.name} ${input.slice(0, 200)}`);
  }
}
const sum = (k) => [...usage.values()].reduce((s, u) => s + (u[k] ?? 0), 0);
const input = sum("input_tokens") + sum("cache_creation_input_tokens"), output = sum("output_tokens");
const times = lines.map((l) => Date.parse(l.timestamp)).filter(Number.isFinite);
const grade = JSON.parse(readFileSync(arg("grade"), "utf8"));
const byTool = {};
for (const n of calls.values()) byTool[n] = (byTool[n] ?? 0) + 1;
console.log(JSON.stringify({
  toolCalls: calls.size,
  byTool,
  tokens: { input, output, cacheRead: sum("cache_read_input_tokens"), total: input + output },
  wallSeconds: times.length ? Math.round((times.reduce((a, b) => Math.max(a, b)) - times.reduce((a, b) => Math.min(a, b))) / 1000) : 0,
  metBar: grade.metBar,
  overCap: grade.overCap,
  crossings: grade.crossings,
  changed: grade.diagrams.filter((d) => d.changed).length,
  failed: grade.diagrams.filter((d) => !d.metBar).map((d) => `${d.path}: ${d.fail.join("; ")}`.slice(0, 300)),
  suspect,
}, null, 2));
