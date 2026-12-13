// An unref'd timer for the library's own idle timeouts (Node's setUnrefTimeout, or a Timeout it unref()s: socket timeouts,
// http's connection checks, fs.watchFile with persistent: false): it fires while the event loop is alive for other reasons
// and never keeps it alive. A global Timeout (setTimeout / setInterval) with unref(), as in Node; refresh() restarts it
// from now. (It used to be a timerfd of its own, before the runtime's Timeout had ref / unref.)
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
  close(): void {
    if (this.#t !== null) {
      clearTimeout(this.#t);
      this.#t = null;
    }
  }
}
