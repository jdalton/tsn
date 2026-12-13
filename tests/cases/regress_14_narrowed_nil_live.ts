// Bug (found in probes, same pattern as bug1 2.1): a variable/field declared as T | undefined and just assigned undefined, then modified by a closure or a called function;
// the type checker cannot see that modification, assumes it "must be undefined", and the compiler follows that and compiles it into the constant undefined.
function t1(): string {
  let opt: number[] | undefined = undefined;
  let name: string | null = null;
  let n: number | undefined = undefined;
  const set = (): void => { opt = [1, 2]; name = "set"; n = 0; };
  set();
  const o: number[] = opt ?? [];
  const parts: string[] = [];
  parts.push(o.join(","));
  parts.push(String(opt === undefined));
  parts.push(typeof opt);
  parts.push(name ?? "none");
  parts.push(String(name === null));
  parts.push(`${n}`);
  parts.push(String(n ?? -1));
  parts.push(n === undefined ? "undef" : "num");
  parts.push(!opt ? "falsy" : "truthy");
  if (opt) parts.push("if-yes"); else parts.push("if-no");
  return parts.join("|");
}
console.log(t1());

class Loader {
  cache: string[] | undefined;
  count: number | null = null;
  load(): void { this.cache = ["a", "b"]; this.count = 2; }
  get(): string {
    this.cache = undefined;
    this.count = null;
    this.load();
    const c: string[] = this.cache ?? [];
    return c.join("+") + "|" + String(this.count === null) + "|" + String(this.count);
  }
  miss(): string {
    this.cache = undefined;
    const c: string[] = this.cache ?? ["empty"];
    return c.join("+") + "|" + String(this.cache === undefined);
  }
}
console.log(new Loader().get());
console.log(new Loader().miss());

let g: string | undefined = undefined;
function setG(): void { g = "set"; }
console.log(g ?? "unset", g === undefined, String(g));
setG();
console.log(g ?? "unset", g === undefined, String(g));

interface Box { v: number | undefined }
const bx: Box = { v: 1 };
function fill(b: Box): void { b.v = 7; }
bx.v = undefined;
console.log(bx.v ?? -1, bx.v === undefined);
bx.v = undefined;
fill(bx);
console.log(bx.v ?? -1, bx.v === undefined);

// Assign to a variable, parameter, or return value with an explicit type.
let pending: number[] | undefined = undefined;
function schedule(): void { pending = [3, 4]; }
function len(xs: number[] | undefined): number { return xs === undefined ? -1 : xs.length; }
function current(): number[] | undefined { schedule(); return pending; }
schedule();
const copy: number[] | undefined = pending;
console.log(len(pending), len(copy), len(current()));

// The author asserts "there is a value here" (x!, x as T).
class Pt { x: number; tags: string[]; constructor(x: number) { this.x = x; this.tags = ["t" + x]; } }
let gPt: Pt | null = null;
let hArr: number[] | undefined = undefined;
function initG(): void { gPt = new Pt(3); hArr = [1, 2]; }
initG();
console.log(gPt === null ? "null" : (gPt as Pt).tags.join(""), (gPt as Pt | null)?.x);
const harr: number[] = hArr!;
console.log(harr.length, (hArr as number[] | undefined)?.length);
