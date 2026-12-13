// Predicate functions like Number.isInteger used as values (valibot's `requirement: Number.isInteger`)
interface Action {
  requirement: (input: number) => boolean;
  check(x: number): string;
}
function action(requirement: (input: number) => boolean): Action {
  return {
    requirement,
    check(x) {
      return this.requirement(x) ? "ok" : "no";
    },
  };
}
const acts = [action(Number.isInteger), action(Number.isFinite), action(Number.isSafeInteger), action(Number.isNaN)];
for (const a of acts) console.log([1, 1.5, NaN, Infinity, 2 ** 60].map((x) => a.check(x)).join(" "));
const anyPred: (v: unknown) => boolean = Number.isInteger;
console.log(anyPred(3), anyPred("3"), anyPred(3.5));
const preds = [Number.isInteger, Number.isNaN];
console.log(preds.map((p) => p(NaN)).join(","));
