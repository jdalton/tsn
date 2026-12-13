// bug1 report section 3's "calling .get() not supported yet": method calls on optional chains, x?.m(...).
const m = new Map<string, Map<string, number>>();
m.set("a", new Map<string, number>([["b", 2]]));
console.log(m.get("a")?.get("b"), m.get("z")?.get("b"), m.get("a")?.get("zz"), m.get("a")?.has("b"), m.get("q")?.has("b"));
console.log(m.get("a")?.size, m.get("z")?.size);

let calls = 0;
function arg(): string { calls += 1; return "b"; }
console.log(m.get("zz")?.get(arg()), calls, m.get("a")?.get(arg()), calls);

function words(s: string | undefined): string[] | undefined { return s?.split(" "); }
function shout(s: string | null): string { return s?.toUpperCase() ?? "(none)"; }
console.log(words("a b c")?.join("+"), words(undefined)?.join("+"), shout("hi"), shout(null));
const lens: (string | undefined)[] = ["abc", undefined, ""];
console.log(lens.map((s) => s?.trim().length ?? -1).join(","), lens.map((s) => String(s?.includes("b"))).join(","));

function total(xs: number[] | undefined): number { return xs?.reduce((a, b) => a + b, 0) ?? -1; }
function firstBig(xs: number[] | undefined): number | undefined { return xs?.find((x) => x > 1); }
console.log(total([1, 2, 3]), total(undefined), firstBig([1, 5]), firstBig(undefined), firstBig([0]));
const log: string[] = [];
function note(xs: string[] | undefined, s: string): void { xs?.push(s); }
note(log, "x"); note(undefined, "y"); note(log, "z");
console.log(log.join(""));

class Counter { n: number = 0; inc(by: number): number { this.n += by; return this.n; } name(): string { return "c" + this.n; } }
function bump(c: Counter | undefined): number | undefined { return c?.inc(2); }
const ctr = new Counter();
console.log(bump(ctr), bump(undefined), bump(ctr), ctr?.name());
function nameOf(c: Counter | null): string | undefined { return c?.name(); }
console.log(nameOf(null), nameOf(ctr));
const seen: Set<string> | undefined = calls > 100 ? undefined : new Set<string>();
seen?.add("k");
console.log(seen?.has("k"), seen?.size);
