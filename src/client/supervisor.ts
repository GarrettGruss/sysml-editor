import { RestartPolicy } from "./restart-policy.js";

/** One server connection. `stop` ends it, `dispose` releases everything it owns (client, file watcher). */
export interface ServerHandle {
  start(): Promise<void>;
  stop(): Promise<void>;
  dispose(): void;
}

export type SupState = "starting" | "running" | "restarting" | "failed" | "stopped";

export interface SupervisorHooks {
  /** Creates a handle; it must call `closed` when its server exits unexpectedly. */
  create(closed: () => void): ServerHandle;
  onState(state: SupState, detail: string): void;
  onGiveUp(crashes: number): void;
  log(message: string): void;
  now(): number;
}

/** Supervises one server at a time (D127). Pure: no `vscode` import. */
export class Supervisor {
  private handle: ServerHandle | undefined;
  private timer: ReturnType<typeof setTimeout> | undefined;
  private policy = new RestartPolicy();
  private _state: SupState = "starting";
  private _restarts = 0;
  private disposed = false;
  private current: Promise<void> = Promise.resolve();

  constructor(private readonly hooks: SupervisorHooks) {}

  get state(): SupState {
    return this._state;
  }
  get restarts(): number {
    return this._restarts;
  }
  ready(): Promise<void> {
    return this.current.then(() => {
      if (this._state !== "running") throw new Error(`server not running (${this._state})`);
    });
  }

  private set(s: SupState, detail = ""): void {
    this._state = s;
    this.hooks.onState(s, detail);
  }

  start(): void {
    if (this.disposed) return;
    this.clearTimer();
    this.discard();
    this.set("starting");
    const h: ServerHandle = this.hooks.create(() => this.closed(h));
    this.handle = h;
    this.current = h.start().then(
      () => {
        if (this.handle === h) this.set("running");
      },
      (e: unknown) => {
        this.hooks.log(`server failed to start: ${String(e)}`);
        this.closed(h);
      },
    );
  }

  /** The "Restart" action: stops the current server, forgets past crashes, starts a new one. */
  restart(): void {
    this.policy.reset();
    this.start();
  }

  private closed(h: ServerHandle): void {
    if (this.disposed || this.handle !== h) return;
    this.discard();
    const d = this.policy.onCrash(this.hooks.now());
    if (d.action === "giveUp") {
      this.set("failed", "The language server crashed repeatedly; text editing only.");
      this.hooks.onGiveUp(d.crashes);
      return;
    }
    this.set("restarting", `Restarting in ${d.delayMs} ms (attempt ${d.attempt} of 3)`);
    this.hooks.log(`server exited unexpectedly; restart ${d.attempt} of 3 in ${d.delayMs} ms`);
    this.clearTimer();
    this.timer = setTimeout(() => {
      this.timer = undefined;
      this._restarts++;
      this.start();
    }, d.delayMs);
  }

  private clearTimer(): void {
    if (this.timer) clearTimeout(this.timer);
    this.timer = undefined;
  }

  /** Detaches and releases the current handle; late events from it are ignored. */
  private discard(): Promise<void> {
    const h = this.handle;
    this.handle = undefined;
    if (!h) return Promise.resolve();
    return h.stop().then(
      () => h.dispose(),
      () => h.dispose(),
    );
  }

  async dispose(): Promise<void> {
    this.disposed = true;
    this.clearTimer();
    this.set("stopped");
    await this.discard();
  }
}
