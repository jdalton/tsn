// expect-error: error[TSN2017]: a listener passed to an interface method overloaded by event name: the argument has side effects, not supported yet (store it in a variable first)
// A listener handed to an interface method overloaded per event, computed by a call: the erased-slot adapter would evaluate it out of
// argument order, so it is refused explicitly (store it in a variable first).
interface Bus {
  on(event: "tick", listener: (n: number) => void): this;
  on(event: "named", listener: (name: string, at: number) => void): this;
  on(event: "label", listener: (text: string) => void): this; // same count as "tick": the slot is erased
}
class MiniBus implements Bus {
  private ls = new Map<string, ((...args: any[]) => void)[]>();
  on(event: string, listener: (...args: any[]) => void): this {
    this.ls.set(event, [...(this.ls.get(event) ?? []), listener]);
    return this;
  }
  fire(event: string, ...args: unknown[]): void { for (const l of this.ls.get(event) ?? []) l(...args); }
}
let made = 0;
function make(): (n: number) => void { made++; return (n) => console.log("tick", n, made); }
const mb = new MiniBus();
const bus: Bus = mb;
bus.on("tick", make());
mb.fire("tick", 1);
