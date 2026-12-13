export {};
type N = { v: number; next?: N; f?: () => number; g?: (x: number) => number };
const list: N = { v: 1, next: { v: 2, f() { return this.v * 10; } } };
const none: N | undefined = undefined as N | undefined;
console.log(list.next?.v, list.next?.next?.v, none?.v, (none as any)?.next.v, list.next?.f?.(), list.f?.(), list.next!.f!());
const arr: number[] | null = Math2() ? [1] : null;
function Math2() { return false; }
console.log(arr?.[0], arr?.length, (null as any)?.a.b.c(), list?.["v"]);
const fnOrNull: ((a: number) => number) | undefined = (a) => a + 1;
console.log(fnOrNull?.(41), (undefined as any)?.(1));
let calls = 0;
const side = () => { calls++; return list; };
console.log(side()?.next?.v, calls);

function kind(x: any): string {
  switch (typeof x) {
    case "number":
      if (x > 100) return "big";
    case "bigint":
      return "numeric";
    case "string": {
      const l = x.length;
      return "str" + l;
    }
    default:
      return "other";
    case "boolean":
      return "bool";
  }
}
console.log(kind(5), kind(500), kind("abc"), kind(true), kind(null));
function sw2(n: number) {
  const out: string[] = [];
  for (let i = 0; i < n; i++) {
    switch (i % 3) {
      case 0: out.push("zero"); break;
      case 1: out.push("one"); continue;
      default: out.push("many");
    }
    out.push(";");
  }
  return out.join("");
}
console.log(sw2(7));
outer: for (let i = 0; i < 4; i++) {
  for (let j = 0; j < 4; j++) {
    if (j === 2) continue outer;
    if (i === 3) break outer;
    console.log("ij", i, j);
  }
}
blk: {
  console.log("in block");
  if (calls > 0) break blk;
  console.log("never");
}
let w = 0;
loop2: while (true) { do { w++; if (w > 5) break loop2; } while (w % 2); }
console.log(w);
console.log((calls++, calls++, calls), void 0, void calls, "v" in list, 0 in [5]);
const del: any = { a: 1, b: 2, c: 3 };
console.log(delete del.b, del, delete del["zz"], delete del.a, del);
for (const x of [10, 20, 30]) console.log("of", x);
for (const ch of "hey") console.log("ch", ch);
const fs: (() => number)[] = [];
for (const v of [1, 2, 3]) fs.push(() => v * 2);
console.log(fs.map((f) => f()));
for (const [k, v] of [["a", 1], ["b", 2]] as [string, number][]) console.log(k, v);
let last: number = 0;
for (last of [7, 8]) {}
console.log(last);
class P0 { inherited = 1; }
const o3: any = Object2(new P0());
function Object2(x: any) { x.own = 2; x[1] = "one"; x[0] = "zero"; return x; }
for (const k in o3) console.log("in", k, o3[k]);
for (const k in [4, 5]) console.log("idx", k, typeof k);
for (const k in ("ab" as any)) console.log("sidx", k);
const victim: any = { a: 1, b: 2, c: 3 };
for (const k in victim) { console.log("k", k); delete victim.b; }
for (const k in (null as any)) console.log("never", k);
