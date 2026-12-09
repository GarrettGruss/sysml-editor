/** Restart policy for the language server (D127): up to 3 restarts within 60 s with exponential backoff, then give up. Pure, no `vscode` import. */
export type RestartDecision = { action: "restart"; delayMs: number; attempt: number } | { action: "giveUp"; crashes: number };

export class RestartPolicy {
  private crashes: number[] = [];

  constructor(
    private readonly maxRestarts = 3,
    private readonly windowMs = 60_000,
    private readonly baseDelayMs = 500,
  ) {}

  /** Records a crash at `now` and says what to do. The fourth crash inside the window gives up. */
  onCrash(now: number): RestartDecision {
    this.crashes = this.crashes.filter((t) => now - t < this.windowMs);
    this.crashes.push(now);
    if (this.crashes.length > this.maxRestarts) return { action: "giveUp", crashes: this.crashes.length };
    const attempt = this.crashes.length;
    return { action: "restart", delayMs: this.baseDelayMs * 2 ** (attempt - 1), attempt };
  }

  reset(): void {
    this.crashes = [];
  }
}

/** True when `sysml --version` output (`sysml 0.9.0`) names the extension version. */
export function versionMatches(output: string, extensionVersion: string): boolean {
  return /\d+\.\d+\.\d+\S*/.exec(output)?.[0] === extensionVersion;
}
