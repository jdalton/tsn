// Array.from(generator, f): f runs interleaved with the generator (msgpack decodeMulti).
function* gen(n: number): Generator<number, void, unknown> {
  try {
    for (let i = 0; i < n; i++) {
      console.log("yield", i);
      yield i * 10;
    }
  } finally {
    console.log("gen done");
  }
}
const out = Array.from(gen(3), (v, i) => {
  console.log("map", v, i);
  return `${v}:${i}`;
});
console.log(out.join(","));
const one = Array.from(gen(2), (v) => v + 1);
console.log(one.join(","));
try {
  Array.from(gen(5), (v) => {
    if (v === 10) throw new Error("stop at " + v);
    return v;
  });
} catch (e) {
  console.log("caught", (e as Error).message);
}
