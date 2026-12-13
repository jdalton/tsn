// Tests using symbol as a unique marker: a function uses it to mean "retry" and the caller compares whether it is the same one; put it into unknown and recognize it again; throw it as an exception and catch it.
const RESTART = Symbol("restart");
const SKIP = Symbol("skip");
const ANON = Symbol();

function step(n: number): number | typeof RESTART | typeof SKIP {
  if (n % 5 === 0) return RESTART;
  if (n % 3 === 0) return SKIP;
  return n * 2;
}

function classify(v: unknown): string {
  if (v === RESTART) return "restart";
  if (v === SKIP) return "skip";
  if (typeof v === "symbol") return "other-symbol";
  return typeof v;
}

let total = 0, restarts = 0, skips = 0;
for (let i = 1; i <= 12; i++) {
  const r = step(i);
  if (r === RESTART) restarts++;
  else if (r === SKIP) skips++;
  else total += r;
}
console.log(total, restarts, skips);
console.log(classify(RESTART), classify(SKIP), classify(ANON), classify(Symbol("restart")), classify(1), classify("s"));
console.log(RESTART === RESTART, Symbol("a") === Symbol("a"), typeof RESTART, typeof ANON);
function run(n: number): string {
  try {
    if (n > 1) throw RESTART;
    return "done";
  } catch (e) {
    return e === RESTART ? "caught-restart" : "caught-other";
  }
}
console.log(run(1), run(2));
