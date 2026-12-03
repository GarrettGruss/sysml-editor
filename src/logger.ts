export type LogLevel = "trace" | "debug" | "info" | "warn" | "error";

/** A small leveled logger. The extension backs it with the "SysML" LogOutputChannel; pure modules only see this interface. */
export interface Logger {
  trace(m: string): void;
  debug(m: string): void;
  info(m: string): void;
  warn(m: string): void;
  error(m: string): void;
  /** Whether a line at `level` would be kept; absent means always. Lets callers skip building events. */
  isEnabled?(level: LogLevel): boolean;
}

export const isEnabled = (logger: Logger, level: LogLevel): boolean => logger.isEnabled?.(level) ?? true;

export const noopLogger: Logger = { trace() {}, debug() {}, info() {}, warn() {}, error() {} };

export type LogFields = Record<string, string | number | boolean | undefined | null | readonly (string | number)[]>;

const fmtValue = (v: unknown): string => {
  const s = Array.isArray(v) ? v.join(",") : String(v);
  return /[\s"=]/.test(s) || s === "" ? JSON.stringify(s) : s;
};

/** `name id=<id> key=value …`; values with spaces are quoted, undefined and null fields are left out. Never pass documentation, values or file contents. */
export function formatEvent(name: string, fields: LogFields = {}, id?: string): string {
  const parts = [name];
  if (id !== undefined) parts.push(`id=${id}`);
  for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null) parts.push(`${k}=${fmtValue(v)}`);
  return parts.join(" ");
}

/** Log a structured event at `level`. */
export function logEvent(logger: Logger, level: LogLevel, name: string, fields: LogFields | (() => LogFields) = {}, id?: string): void {
  if (!isEnabled(logger, level)) return;
  logger[level](formatEvent(name, typeof fields === "function" ? fields() : fields, id));
}

let counter = 0;
/** A short correlation id, unique within a session: `d1`, `t2`, … */
export function newId(prefix = "c"): string {
  counter += 1;
  return `${prefix}${counter.toString(36)}`;
}

/** The path of a `file:` URI (or a plain path) relative to the first workspace root that contains it; the bare path otherwise. */
export function relPath(uri: string, roots: readonly string[]): string {
  const strip = (u: string) => { try { return decodeURIComponent(u.replace(/^file:\/\//, "")); } catch { return u.replace(/^file:\/\//, ""); } };
  const p = strip(uri.split(/[?#]/, 1)[0]!);
  for (const r of roots) {
    const root = strip(r).replace(/\/+$/, "");
    if (p.startsWith(root + "/")) return p.slice(root.length + 1);
  }
  return p.startsWith("/") && p.includes("sysml.library") ? p.slice(p.indexOf("sysml.library")) : p;
}

/** Starts a timer; `end()` logs `name … ms=N` (plus extra fields) and returns N. `lap()` reads the elapsed ms without logging. */
export function startTimer(logger: Logger, level: LogLevel, name: string, fields: LogFields = {}, id?: string, now: () => number = () => performance.now()) {
  const t0 = now();
  return {
    lap: (): number => Math.round(now() - t0),
    end(extra: LogFields = {}): number {
      const ms = Math.round(now() - t0);
      logEvent(logger, level, name, { ...fields, ...extra, ms }, id);
      return ms;
    },
  };
}

const MAX_IDS = 4;
const MAX_LEN = 60;
const ID_FIELDS = ["id", "ids", "qn", "ownerId", "sourceId", "targetId", "ownerQn", "siblingOf", "names"];

const short = (v: string): string => (v.length > MAX_LEN ? `${v.slice(0, MAX_LEN)}…` : v);

function idsOf(o: Record<string, unknown>): string[] {
  const out: string[] = [];
  for (const f of ID_FIELDS) {
    const v = o[f];
    if (typeof v === "string") out.push(short(v));
    else if (Array.isArray(v)) {
      for (const x of v.slice(0, MAX_IDS)) if (typeof x === "string") out.push(short(x));
      if (v.length > MAX_IDS) out.push(`+${v.length - MAX_IDS} more`);
    }
  }
  return out;
}

/** `type[/kind] ids` for a webview message: type, intent or edit kind and short ids; never full payloads or element text. */
export function describeWebviewMessage(m: unknown): string {
  if (typeof m !== "object" || m === null) return "(invalid message)";
  const o = m as Record<string, unknown>;
  const type = typeof o.type === "string" ? o.type : "?";
  const inner = (typeof o.intent === "object" && o.intent) || (typeof o.edit === "object" && o.edit) || undefined;
  const io = inner ? (inner as Record<string, unknown>) : undefined;
  const sub = io ? (typeof io.kind === "string" ? io.kind : typeof io.type === "string" ? io.type : undefined) : typeof o.command === "string" ? o.command : undefined;
  const ids = [...idsOf(o), ...(io ? idsOf(io) : [])];
  return [sub ? `${type}/${sub}` : type, ...ids].join(" ");
}
