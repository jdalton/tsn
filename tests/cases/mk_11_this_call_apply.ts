class Ren {
  tag = "b";
  wrap(s: string): string { return "<" + this.tag + ">" + s + "</" + this.tag + ">"; }
  heading(s: string, d: number): string { return "<h" + d + ">" + s; }
}
type RA = Omit<Ren, "tag">;
type RO = { [K in keyof RA]?: (this: Ren, ...args: Parameters<RA[K]>) => ReturnType<RA[K]> | false };
const ro: RO = {
  heading(s: string, d: number) {
    if (d > 2) return false;
    return this.wrap(s) + "#" + d;
  },
};
const r = new Ren();
type G = (...args: unknown[]) => string | false;
const f = ro.heading as G;
console.log(f.apply(r, ["x", 1]), f.apply(r, ["y", 3]), ro.heading!.call(r, "z", 2));
interface This { name: string }
const g = function (this: This, a: number) { return this.name + a; };
console.log(g.call({ name: "n" }, 5));
