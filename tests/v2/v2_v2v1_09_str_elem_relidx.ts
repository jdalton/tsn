// w-v2v1 2.10: tsn2_get_elem_num string-index fast path (TSN2_S1, TSN2_SLICE, flattened/unflattened TSN2_SROPE,
// 2-byte strings, epoch-guarded past-the-end reads) and inline tsn2_relidx_in in String/Array.prototype.slice.

// Polymorphic numeric read -> tsn2p_get_elema -> tsn2p_get_elemn -> tsn2_get_elem_num
function elemNum(o: unknown, i: number): unknown {
  return (o as Record<number, unknown>)[i];
}

// Polymorphic generic read -> tsn2p_get_elemv -> tsn2_get_elem
function elemAny(o: unknown, k: unknown): unknown {
  return (o as Record<PropertyKey, unknown>)[k as PropertyKey];
}

// Ensure polymorphic targets exist for both helpers
const warmArr = ["w0", "w1"];
console.log("warm:", elemNum(warmArr, 0), elemAny(warmArr, 1));

// 1. TSN2_S1 (flat 1-byte string, including Latin-1 > 0x7F <= 0xFF)
const s1 = "hello\xE9world";
const s1Chars: string[] = [];
for (let i = 0; i <= s1.length + 1; i++) {
  const a = elemNum(s1, i);
  const b = elemAny(s1, i);
  if (a !== b) throw new Error(`s1 mismatch at ${i}: ${String(a)} vs ${String(b)}`);
  s1Chars.push(a === undefined ? "_" : String(a));
}
console.log("s1:", s1Chars.join(","));

// 2. TSN2_SLICE (>= 16 units substring of 1-byte string and 2-byte string)
const base1 = "0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ_tail_padding_for_detach";
const slice1 = base1.slice(10, 36); // 26 units >= TSN2_SLICE_MIN (16), 1-byte TSN2_SLICE
const sl1Out: string[] = [];
for (const idx of [0, 1, 15, 25, 26, 100]) {
  const a = elemNum(slice1, idx);
  const b = elemAny(slice1, idx);
  if (a !== b) throw new Error(`slice1 mismatch at ${idx}`);
  sl1Out.push(a === undefined ? "_" : String(a));
}
console.log("slice1:", slice1.length, sl1Out.join(","));

const base2 = "prefix_0123456789_αβγδεζηθικλμνξοπρστυφχψω_suffix_padding_wide";
const slice2 = base2.slice(7, 35); // 28 units >= 16, 2-byte TSN2_SLICE
const sl2Out: string[] = [];
for (const idx of [0, 10, 11, 12, 27, 28]) {
  const a = elemNum(slice2, idx);
  const b = elemAny(slice2, idx);
  if (a !== b) throw new Error(`slice2 mismatch at ${idx}`);
  sl2Out.push(a === undefined ? "_" : String(a));
}
console.log("slice2:", slice2.length, sl2Out.join(","));

// Allocate temporary objects so short slices of long strings get detached across GC
let churn = 0;
for (let g = 0; g < 400; g++) {
  const tmp = [g, { x: g }, "tmp_" + g];
  churn += (tmp[0] as number);
}
console.log("slice1AfterGC:", churn > 0, elemNum(slice1, 0), elemNum(slice1, 25), elemNum(slice1, 26));
console.log("slice2AfterGC:", elemNum(slice2, 0), elemNum(slice2, 11), elemNum(slice2, 27), elemNum(slice2, 28));

// 3. Unflattened & flattened TSN2_SROPE (1-byte and 2-byte ropes >= 13 units)
function makeRope1(tag: string): string {
  return "left_part_12345_" + tag + "_right_part_67890";
}
const rope1Unflat = makeRope1("A");
// First read hits unflattened rope -> flattens; subsequent reads hit flattened 1-byte TSN2_SROPE fast path
const r1First = elemNum(rope1Unflat, 0);
const r1Mid = elemNum(rope1Unflat, 16);
const r1Last = elemNum(rope1Unflat, rope1Unflat.length - 1);
const r1Past = elemNum(rope1Unflat, rope1Unflat.length);
console.log("rope1:", r1First, r1Mid, r1Last, r1Past);

const rope1ExplicitFlat = makeRope1("B");
// Force flatten via indexOf before indexing
const flatPos = rope1ExplicitFlat.indexOf("B");
console.log("rope1Flat:", flatPos, elemNum(rope1ExplicitFlat, 0), elemNum(rope1ExplicitFlat, flatPos), elemNum(rope1ExplicitFlat, 999));

function makeRope2(tag: string): string {
  return "wide_left_αβγδ_" + tag + "_wide_right_中文😀";
}
const rope2 = makeRope2("Ω");
const r2Len = rope2.length;
console.log(
  "rope2:",
  elemNum(rope2, 0),
  elemNum(rope2, 10),
  elemNum(rope2, 15),
  (elemNum(rope2, r2Len - 2) as string).charCodeAt(0),
  (elemNum(rope2, r2Len - 1) as string).charCodeAt(0),
  elemNum(rope2, r2Len),
);

// 4. Flat 2-byte strings (TSN2_S2): ASCII units, BMP > 0xFF, surrogates
const s2 = "Aα中😀Z";
const s2Codes: string[] = [];
for (let i = 0; i <= s2.length; i++) {
  const v = elemNum(s2, i);
  s2Codes.push(v === undefined ? "undef" : `${String(v)}:${(v as string).charCodeAt(0)}`);
}
console.log("s2:", s2Codes.join("|"));

// 5. Special numeric indices: -0, negative, float, NaN, ±Infinity, 2^32-2, 2^32-1, 2^32, 1e20
const specialIdxs = [-0, -1, -0.5, 0.5, 1.5, 2.9, NaN, Infinity, -Infinity, 4294967294, 4294967295, 4294967296, 1e20];
const spStr = "abcd";
const spOut: string[] = [];
for (const k of specialIdxs) {
  const a = elemNum(spStr, k);
  const b = elemAny(spStr, k);
  if (a !== b) throw new Error(`special index ${String(k)} mismatch: ${String(a)} vs ${String(b)}`);
  spOut.push(`${Object.is(k, -0) ? "-0" : String(k)}=>${String(a)}`);
}
console.log("specialIdx:", spOut.join(","));
console.log("emptyNegZero:", elemNum("", -0), elemAny("", -0));

// Non-string receivers through elemNum (arrays with holes/past-end, plain objects, typed arrays, wrapper String)
const holey: (string | undefined)[] = ["h0", , "h2"];
const plainIdx: Record<string, unknown> = { 0: "p0", 2: "p2", "-1": "neg1", "1.5": "flt", NaN: "nanv", Infinity: "infv" };
const i32 = new Int32Array([11, 22, 33]);
// eslint-disable-next-line no-new-wrappers
const strWrap = new String("xy");
console.log(
  "nonStr:",
  elemNum(holey, 0), elemNum(holey, 1), elemNum(holey, 5),
  elemNum(plainIdx, 0), elemNum(plainIdx, 1), elemNum(plainIdx, 2),
  elemNum(plainIdx, -1), elemNum(plainIdx, 1.5), elemNum(plainIdx, NaN), elemNum(plainIdx, Infinity),
  elemNum(i32, 1), elemNum(i32, 5),
  elemNum(strWrap, 0), elemNum(strWrap, 1), elemNum(strWrap, 2),
);

// 6. Prototype mutations & tsn2_proto_epoch invalidation on String.prototype and Object.prototype!
// Warm the clean past-the-end epoch cache first:
console.log("preProto:", elemNum("abc", 0), elemNum("abc", 5), elemNum("", 0));

// Mutate String.prototype[0], String.prototype[5], and getter String.prototype[7]
(String.prototype as unknown as Record<number, unknown>)[0] = "SP0";
(String.prototype as unknown as Record<number, unknown>)[5] = "SP5";
Object.defineProperty(String.prototype, 7, {
  get() { "use strict"; return `SG7:${typeof this}:${String(this)}`; },
  configurable: true,
});
const spRes = [
  elemNum("abc", 0),   // own index 0 ("a") must shadow String.prototype[0]
  elemNum("", 0),      // empty string has no index 0 -> inherits "SP0"
  elemNum("abc", 5),   // past-the-end -> inherits "SP5"
  elemNum("abc", 6),   // still undefined
  elemNum("abc", 7),   // getter on String.prototype
  elemNum(slice1, 40), // past-the-end on slice
  elemAny("abc", 5),
  elemAny("abc", 7),
];
delete (String.prototype as unknown as Record<number, unknown>)[0];
delete (String.prototype as unknown as Record<number, unknown>)[5];
delete (String.prototype as unknown as Record<number, unknown>)[7];
console.log("strProtoMut:", ...spRes);
console.log("strProtoClean:", elemNum("", 0), elemNum("abc", 5), elemNum("abc", 7), elemAny("abc", 5));

// Mutate Object.prototype[5] and getter Object.prototype[7] (delete before console.log so Node's console doesn't hit getter!)
(Object.prototype as unknown as Record<number, unknown>)[5] = "OP5";
Object.defineProperty(Object.prototype, 7, {
  get() { "use strict"; return `OG7:${typeof this}:${String(this)}`; },
  configurable: true,
});
const opRes = [
  elemNum("abc", 2),
  elemNum("abc", 5),
  elemNum("abc", 7),
  elemNum("abc", 8),
  elemAny("abc", 5),
  elemAny("abc", 7),
];
delete (Object.prototype as unknown as Record<number, unknown>)[5];
delete (Object.prototype as unknown as Record<number, unknown>)[7];
console.log("objProtoMut:", ...opRes);
console.log("objProtoClean:", elemNum("abc", 5), elemNum("abc", 7));

// Non-array-index numeric property on String.prototype (e.g. -1, 1.5, 4294967295)
(String.prototype as unknown as Record<string, unknown>)["-1"] = "NEG1";
(String.prototype as unknown as Record<string, unknown>)["1.5"] = "FLT15";
(String.prototype as unknown as Record<string, unknown>)["4294967295"] = "MAXU32";
console.log("strProtoSpecial:", elemNum("abc", -1), elemNum("abc", 1.5), elemNum("abc", 4294967295));
delete (String.prototype as unknown as Record<string, unknown>)["-1"];
delete (String.prototype as unknown as Record<string, unknown>)["1.5"];
delete (String.prototype as unknown as Record<string, unknown>)["4294967295"];
console.log("strProtoSpecialClean:", elemNum("abc", -1), elemNum("abc", 1.5), elemNum("abc", 4294967295));

// 7. String.prototype.slice & Array.prototype.slice via tsn2_relidx_in (all arities & edge cases)
function dynSlice(target: { slice(...a: unknown[]): unknown }, ...args: unknown[]): unknown {
  if (args.length === 0) return target.slice();
  if (args.length === 1) return target.slice(args[0]);
  return target.slice(args[0], args[1]);
}

const slStr = "abcdefgh";
const slArr = [10, 20, 30, 40, 50, 60];
console.log("slice0:", dynSlice(slStr), (dynSlice(slArr) as number[]).join(","));

const sliceEdges: unknown[] = [
  0, -0, 1, 3, 6, 8, 9, 100,
  0.1, 0.9, 2.7, 5.99, 8.0, 8.9,
  -0.1, -0.5, -0.999, -1, -1.2, -3, -5.9, -6, -8, -8.5, -100,
  NaN, Infinity, -Infinity, 1e20, -1e20, 4503599627370496, -4503599627370496,
  undefined, null, true, false, "", "2", "-2", "3.8", "nope",
  { valueOf() { return 2; } },
  { valueOf() { return -2; } },
  { valueOf() { return -0.0; } },
  { valueOf() { return NaN; } },
];

const sRes: string[] = [];
const aRes: string[] = [];
for (const x of sliceEdges) {
  sRes.push(String(dynSlice(slStr, x)));
  sRes.push(String(dynSlice(slStr, 2, x)));
  sRes.push(String(dynSlice(slStr, x, 6)));
  aRes.push((dynSlice(slArr, x) as number[]).join("."));
  aRes.push((dynSlice(slArr, 1, x) as number[]).join("."));
  aRes.push((dynSlice(slArr, x, 5) as number[]).join("."));
}
console.log("strSliceEdges:", sRes.length, sRes.join("|"));
console.log("arrSliceEdges:", aRes.length, aRes.join("|"));
