// A typed array element in boolean position can still be used as a value.
// Include non-integer keys, a nonzero view offset and high-bit Uint32 values.
const backing = new Uint32Array([0, 0x80000000, 0, 0xffffffff]);
const words = new Uint32Array(backing.buffer, 4, 3);
const keys = [-0, 0, 1, 2, -1, 3, 0.5, NaN, Infinity, -Infinity, 2 ** 64];
let count = 0;
let i = 0;
while (keys.length > 0) {
  const x = words[keys.shift()!];
  if (x) { count++; console.log(i, x); }
  i++;
}
console.log(count);

const signed = new Int16Array([-2, 0, 7]);
const clamped = new Uint8ClampedArray([-1, 0, 257]);
let bits = "";
for (let i = -1; i < 4; i++) {
  if (signed[i]) bits += "s";
  if (clamped[i]) bits += "u";
  bits += "/";
}
console.log(bits);

// Each index conversion runs exactly once. A failed conversion must skip
// the branch, and a detached view has no accessible indexed elements.
const memory = new WebAssembly.Memory({initial: 1, maximum: 2});
const view = new Uint8Array(memory.buffer, 2, 3);
view.set([9, 0, 4]);
let events = "";
const dynamic: any[] = [-0, "0", "-0", 1.5, -1, 2, NaN,
  {toString() { events += "a"; return "0"; }},
  {toString() { events += "b"; throw new Error("key"); }},
  {toString() { events += "c"; memory.grow(1); return "0"; }},
  0, 2,
];
function consume() {
  while (dynamic.length) {
    const key = dynamic.shift();
    if (view[key]) events += "T";
    else events += "F";
  }
}
// Invoke indirectly so the loop keeps its own exception edge inside and
// outside the catch. Both invocations must use the same read site.
try {
  Reflect.apply(consume, undefined, []);
} catch (e) {
  events += (e as Error).message;
}
Reflect.apply(consume, undefined, []);
console.log(events, view.length);
