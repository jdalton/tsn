// An unref'd timer for the library's own idle timeouts (Node's setUnrefTimeout, or a Timeout it unref()s: socket timeouts,
// http's connection checks, fs.watchFile with persistent: false): it fires while the event loop is alive for other reasons
// and never keeps it alive. A global Timeout (setTimeout / setInterval) with unref(), as in Node; refresh() restarts it
// from now. (It used to be a timerfd of its own, before the runtime's Timeout had ref / unref.)
declare function __tsn2_timer_rearm(t: unknown, ms: number): void;
declare function __tsn2_timer_disarm(t: unknown): void;

export class UnrefTimer {
  #t: ReturnType<typeof setTimeout> | null;
  constructor(fn: () => void, ms: number, repeat: boolean = false) {
    const t = repeat ? setInterval(fn, ms) : setTimeout(fn, ms);
    t.unref();
    this.#t = t;
  }
  // start over from now (Timeout.refresh)
  refresh(): this {
    if (this.#t !== null) this.#t.refresh();
    return this;
  }
  // reuse an existing one-shot unref timer with a new duration without allocating
  rearm(ms: number): void {
    if (this.#t !== null) __tsn2_timer_rearm(this.#t, ms);
  }
  // unlink without permanently clearing so rearm() can re-insert it later
  disarm(): void {
    if (this.#t !== null) __tsn2_timer_disarm(this.#t);
  }
  close(): void {
    if (this.#t !== null) {
      clearTimeout(this.#t);
      this.#t = null;
    }
  }
}
