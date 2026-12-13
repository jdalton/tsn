// Bindings from destructuring captured by a hoisted inner function declaration (micromark-extension-cjk-friendly's tokenizeAttention:
// `const { now, sliceSerialize, previous: tentativePrevious } = this;` then `return start;` and the hoisted `function inside(…)` using them).
interface Ctx { previous: number | null; now(): number; sliceSerialize(n: number): string }
function tokenize(this: Ctx, base: number): () => string {
  const { now, sliceSerialize, previous: tentativePrevious } = this;
  const [first, second] = [base, base * 2];
  return inside;
  function inside(): string {
    return sliceSerialize(now() + first) + ":" + (tentativePrevious ?? -1) + ":" + second;
  }
}
let t = 10;
const ctx: Ctx = { previous: 7, now: () => t++, sliceSerialize: (n) => "s" + n };
const f = tokenize.call(ctx, 100);
console.log(f(), f());
