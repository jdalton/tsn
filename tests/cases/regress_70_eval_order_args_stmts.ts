// Arguments are evaluated in source order (second half of step 5: call_args_ord orders by effect on values; the order of the statements is the order of evaluation).
const log: string[] = [];
function t(tag: string, v: number): number { log.push(tag); return v; }
function thrower(tag: string): number { log.push(tag); if (log.length > 0) throw new Error("boom " + tag); return 0; }
function add3(a: number, b: number, c: number): number { return a * 100 + b * 10 + c; }
function show(label: string, v: number | string): void { console.log(label, v, log.join(",")); log.length = 0; }

class Box {
  n = 1;
  items: number[] = [1, 2, 3];
  get(): number { return this.n; }
  bump(): number { this.n += 1; return this.n; }
  sum(a: number, b: number, c: number = 7): number { return a + b * 10 + c * 100 + this.n * 1000; }
  rest(first: number, ...more: number[]): string { return first + ":" + more.join("|"); }
}
const b = new Box();
let g = 5;
function setG(v: number): number { g = v; return v; }

// Read before write: the earlier read must be settled first.
show("read-then-write", add3(g, setG(9), g));
show("field-then-bump", add3(b.n, b.bump(), b.n));
show("method recv/args", b.sum(b.n, b.bump()));
show("default arg", b.sum(t("a", 1), t("b", 2)));
show("nested", add3(t("a", 1), add3(t("b", 2), t("c", 3), t("d", 4)), t("e", 5)));
show("rest", b.rest(t("a", 1), t("b", 2), g, setG(3), g));
show("spread", add3(t("a", 1), ...[t("b", 2), t("c", 3)]));
show("len-then-push", add3(b.items.length, b.items.push(4), b.items.length));

// When it throws, the later arguments are not evaluated.
try { add3(t("a", 1), thrower("b"), t("c", 3)); } catch (e) { show("throw mid", (e as Error).message); }
try { b.sum(thrower("a"), t("b", 2)); } catch (e) { show("throw first", (e as Error).message); }

// Function values, closures.
const fv = (x: number, y: number): number => x - y;
let cur = fv;
show("fn value", cur(t("a", 10), t("b", 3)));
const mk = (): ((x: number, y: number) => number) => { log.push("mk"); return fv; };
show("computed callee", mk()(t("a", 10), t("b", 4)));

// Calls in conditions: arguments are evaluated only when reached.
const flag = g > 100;
show("cond", flag ? add3(t("x", 1), t("y", 2), t("z", 3)) : add3(t("p", 4), t("q", 5), t("r", 6)));
show("and", (flag && t("no", 1) > 0) ? 1 : add3(t("a", 1), g, setG(1)));
