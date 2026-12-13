// pi's modes/interactive/theme/theme.ts: the exported `theme` is a Proxy whose get trap forwards every property read
// to the current instance stored on globalThis under a Symbol.for key. Methods fetched through the proxy run with this = the proxy,
// so their own this.x reads go through the trap again (and see an instance swapped in meanwhile).
class Painter {
  readonly name: string;
  private readonly codes = new Map<string, string>();
  private calls = 0;
  constructor(name: string, red: string) {
    this.name = name;
    this.codes.set("red", red);
  }
  private code(color: string): string {
    const c = this.codes.get(color);
    if (c === undefined) throw new Error(`Unknown color: ${color}`);
    return c;
  }
  fg(color: string, text: string): string {
    return `${this.code(color)}${text}|${this.name}`;
  }
  get label(): string {
    return "<" + this.name + ">";
  }
  isSelf(): boolean {
    return this === painter;
  }
  me(): Painter {
    return this;
  }
  count(): number {
    return ++holder.n;
  }
}

const holder = { n: 0 };
const KEY = Symbol.for("tsn-test:painter");

export const painter: Painter = new Proxy({} as Painter, {
  get(_target, prop) {
    const t = (globalThis as Record<symbol, Painter>)[KEY];
    if (!t) throw new Error("Painter not initialized.");
    return (t as unknown as Record<string | symbol, unknown>)[prop];
  },
});

function setPainter(p: Painter): void {
  (globalThis as Record<symbol, Painter>)[KEY] = p;
}

function show(p: Painter, text: string): string {
  return p.fg("red", text) + " " + p.label;
}

try {
  console.log(painter.name);
} catch (e) {
  console.log("error:", (e as Error).message);
}
setPainter(new Painter("dark", "R1"));
console.log(painter.fg("red", "hello"));
console.log(painter.label, painter.name);
console.log(show(painter, "via param"));
console.log(show(new Painter("plain", "R0"), "plain instance"));
console.log(painter.isSelf(), new Painter("x", "R").isSelf());
const kept = painter.me();
console.log(kept === painter);
setPainter(new Painter("light", "R2"));
console.log(kept.fg("red", "after swap"), kept.name);
console.log(painter.count(), painter.count());
try {
  console.log(painter.fg("blue", "x"));
} catch (e) {
  console.log("error:", (e as Error).message);
}
