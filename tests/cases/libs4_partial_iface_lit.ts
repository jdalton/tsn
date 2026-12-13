// Partial<interface> used as the interface (htmlparser2's cbs: Partial<Handler>): the object literal provides only some methods, and optionally calling a missing method does nothing
interface Handler { ontext(t: string): void; onend(): void; onclosetag(name: string, implied: boolean): void; count(n: number): number }
class P {
  cbs: Partial<Handler>;
  constructor(cbs?: Partial<Handler> | null) { this.cbs = cbs ?? {}; }
  run() {
    this.cbs.ontext?.("x");
    this.cbs.onclosetag?.("div", true);
    this.cbs.onend?.();
    if (this.cbs.onclosetag) this.cbs.onclosetag("y", false);
    return this.cbs.count?.(3) ?? -1;
  }
}
class Q implements Handler {
  ontext(t: string) { console.log("Q", t); }
  onend() { console.log("Qend"); }
  onclosetag(n: string, i: boolean) { console.log("Qclose", n, i); }
  count(n: number) { return n * 2; }
}
console.log(new P({ ontext: (t) => console.log("lit", t) }).run());
console.log(new P({ onclosetag: (n, i) => console.log("lit close", n, i), count: (n) => n + 1 }).run());
console.log(new P().run());
console.log(new P(new Q()).run());
