export {};

// A shadowing property must remain observable to ordinary property reads only.
const data = new Uint8Array([4, 1, 1, 1]);
let reads = 0;
Object.defineProperty(data, "length", { get() { reads++; return 1; } });
console.log(data.join(), reads);
console.log(data.length, reads);
const join = Uint8Array.prototype.join;
const other = new Float64Array([-0, NaN, 1.5, Infinity]);
Object.defineProperty(other, "length", { get() { throw new Error("length"); } });
console.log(join.call(other, "|"));
console.log(new Uint8Array(new SharedArrayBuffer(2)).join());

// The separator is converted once, even on an empty view, before reading elements.
let conversions = 0;
const sep = { toString() { conversions++; data[2] = 9; return ":"; } };
console.log(data.join(sep as any), conversions, reads);
console.log(JSON.stringify(new Uint8Array().join(sep as any)), conversions);
function attempt(receiver: any, separator: any) {
  try {
    console.log("joined", join.call(receiver, separator));
  } catch (e) {
    console.log((e as Error).name);
  }
}
attempt(new Uint8Array(), Symbol("sep"));
attempt(data, { toString() { throw new RangeError("separator"); } });
attempt({ length: 1 }, sep);
attempt(new DataView(new ArrayBuffer(4)), sep);
console.log(conversions);

// Detaching during conversion leaves empty fields for the original length.
// A view that was already detached must throw before converting the separator.
const memory = new WebAssembly.Memory({ initial: 1, maximum: 2 });
const view = new Uint8Array(memory.buffer, 2, 4);
view.fill(7);
console.log(view.join({ toString() { memory.grow(1); return "|"; } } as any));
attempt(view, sep);
console.log(conversions);
