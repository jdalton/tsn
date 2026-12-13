// An arrow function that only throws (return type never) placed where a function with parameters returning a string is expected: wrap it in an adapter layer
interface Ctx { onAnchor: (source: unknown) => string; n: number }
function make(fail: boolean): Ctx {
  return { onAnchor: fail ? () => { throw new Error("should not happen"); } : (s: unknown) => "a" + String(s), n: 1 };
}
console.log(make(false).onAnchor(3));
try {
  make(true).onAnchor(4);
} catch (e) {
  console.log("caught", (e as Error).message);
}
