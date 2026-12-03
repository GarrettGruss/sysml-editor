/** A small leveled logger. The extension backs it with the "SysML" LogOutputChannel; pure modules only see this interface. */
export interface Logger {
  debug(m: string): void;
  info(m: string): void;
  warn(m: string): void;
  error(m: string): void;
}

export const noopLogger: Logger = { debug() {}, info() {}, warn() {}, error() {} };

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
