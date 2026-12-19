/** Compare mode in the extension host (D131): runs a pass after the model changes and logs the differences. Local only. */
import * as vscode from "vscode";
import { computeFileProblems } from "../diagnostics/problems.js";
import { type ModelIndex } from "../model/index.js";
import { isLibraryUri } from "../shared/model/library-uri.js";
import type { Element } from "../shared/model/types.js";
import { comparePass, type PassResult, type TsFile } from "./compare-runner.js";
import type { RustClient } from "./index.js";

const DEBOUNCE_MS = 3000;

export interface CompareHandle extends vscode.Disposable {
  /** Runs one pass now (a test hook; passes also run after `model/changed`). */
  run(): Promise<PassResult>;
  readonly passes: number;
  /** The result of the last pass. */
  last(): PassResult | undefined;
}

function tsFiles(index: ModelIndex): TsFile[] {
  const out: TsFile[] = [];
  for (const uri of index.uris()) {
    if (isLibraryUri(uri)) continue;
    const doc = index.getDocument(uri);
    if (!doc || doc.detailsPending) continue;
    const names: string[] = [];
    const add = (e: Element): void => {
      if (e.qualifiedName) names.push(e.qualifiedName);
    };
    for (const r of doc.model.roots) {
      add(r);
      for (const m of r.members) add(m);
    }
    const diagnostics = computeFileProblems(index, uri).problems.map((p) => ({ line: p.line, column: p.column, endLine: p.endLine, endColumn: p.endColumn, severity: p.severity, message: p.message }));
    out.push({ uri, syntaxErrors: doc.errors.length > 0, diagnostics, names });
  }
  return out;
}

export function startCompare(index: ModelIndex, rc: RustClient, log: (m: string) => void): CompareHandle {
  const channel = vscode.window.createOutputChannel("SysML Core Compare");
  let timer: NodeJS.Timeout | undefined;
  let last: PassResult | undefined;
  let passes = 0;
  const run = async (): Promise<PassResult> => {
    await rc.ready();
    const result = await comparePass(tsFiles(index), rc.requests);
    last = result;
    passes++;
    for (const l of result.lines) channel.appendLine(l);
    log(result.lines.at(-1)!);
    return result;
  };
  const off = rc.requests.onChanged(() => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      timer = undefined;
      void run().catch((e) => channel.appendLine(`compare failed: ${String(e)}`));
    }, DEBOUNCE_MS);
  });
  channel.appendLine("compare mode: the TypeScript core answers; differences from the Rust server are listed here (nothing leaves this machine)");
  return {
    run,
    get passes() {
      return passes;
    },
    last: () => last,
    dispose: () => {
      off();
      if (timer) clearTimeout(timer);
      channel.dispose();
    },
  };
}
