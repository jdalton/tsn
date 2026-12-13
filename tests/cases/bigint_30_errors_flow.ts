// Errors thrown by operations propagate out along the call chain; once caught, the program keeps running with its state intact.
function avg(xs: bigint[]): bigint {
  let sum = 0n;
  for (const x of xs) sum += x;
  return sum / BigInt(xs.length);
}
function report(xs: bigint[]): string {
  try {
    return `avg=${avg(xs)}`;
  } catch (e) {
    if (e instanceof RangeError) return `caught ${e.name}: ${e.message}`;
    return "?";
  }
}
console.log(report([1n, 2n, 3n]), report([]), report([2n ** 70n, 2n ** 70n + 2n]));
let total = 0n;
const inputs = ["12", "x1", "0x10", "1.5", "", "99999999999999999999"];
for (const s of inputs) {
  try {
    total += BigInt(s);
    console.log("ok", s, total);
  } catch (e) {
    if (e instanceof SyntaxError) console.log("bad", e.message, total);
  }
}
function parseAll(nums: number[]): bigint {
  let acc = 1n;
  for (const n of nums) acc *= BigInt(n);
  return acc;
}
try {
  console.log(parseAll([2, 3, 4]));
  console.log(parseAll([2, 3.5, 4]));
  console.log("not reached");
} catch (e) {
  if (e instanceof Error) console.log(e.name, e.message, e instanceof RangeError, e instanceof SyntaxError);
} finally {
  console.log("finally");
}
let state = 5n;
try {
  state = state * 2n;
  state = state / (state - 10n);
  state = 0n;
} catch (e) {
  console.log("state kept", state);
}
try {
  console.log(1n, 2n % 0n, 3n);
} catch (e) {
  console.log("nothing printed before this");
}
const r = [10n, 0n, 5n].map((d) => {
  try {
    return 100n / d;
  } catch (e) {
    return -1n;
  }
});
console.log(r.join(","));
