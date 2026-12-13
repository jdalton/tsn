export {};
// elements of typed arrays and strings at sites of unknown receiver, comparisons, charCodeAt after a method load
const kinds: any[] = [Int8Array, Uint8Array, Uint8ClampedArray, Int16Array, Uint16Array, Int32Array, Uint32Array, Float32Array, Float64Array];
const keys: any[] = [0, -0, 1, 2, 3, 4, -1, 0.5, NaN, Infinity, 4294967295, 4294967296, 1e20, "0", "1", "-0", "01", "length", "x", Symbol.iterator];
const vals: any[] = [0, -0, 1, -1, 255, 256, 127.5, 128.5, -0.5, 65535, 65536, 2147483648, 4294967295, 1e300, NaN, Infinity, "7", true, null, undefined, { valueOf: () => 9 }];
const get = (o: any, k: any) => o[k];
const set = (o: any, k: any, v: any) => { o[k] = v; };
for (const K of kinds) {
  const t = new K(4);
  t[1] = 1.5; t[2] = -2; t[3] = 300;
  const out: any[] = [];
  for (const k of keys) { const g = get(t, k); out.push(typeof g === "function" ? "fn" : Object.is(g, -0) ? "-0" : String(g)); }
  console.log(K.name, out.join());
  const sv: any[] = [];
  for (const v of vals) { set(t, 0, v); set(t, 4, v); set(t, -1, v); set(t, 0.5, v); sv.push(Object.is(t[0], -0) ? "-0" : t[0]); }
  console.log(sv.join(), t.length, Object.keys(t).join());
  const sub = t.subarray(1, 3); set(sub, 0, 77); set(sub, 2, 5);
  console.log(get(t, 1), get(sub, 0), get(sub, 2), get(t, 3));
}
const b = new BigInt64Array(2);
set(b, 1, 5n); console.log(get(b, 1), get(b, 2));
try { set(b, 0, 1); } catch (e) { console.log((e as Error).message); }
try { set(new Uint8Array(1), 0, 1n); } catch (e) { console.log((e as Error).message); }
const dv: any = new DataView(new ArrayBuffer(4)); console.log(get(dv, 0)); dv[0] = 3; console.log(get(dv, 0), dv.getUint8(0));
const buf = new TextEncoder().encode("héllo"); console.log(get(buf, 1), get(buf, 9), get(buf, "1"));
const strs: any[] = ["abc", "aéz", "文字x", "", "q".repeat(600).slice(3) + "é", new String("obj")];
for (const s of strs) console.log([0, 1, 2, 3, -1, 0.5, "1"].map((k) => String(get(s, k))).join());
class P { i = 0; get next() { log.push("get"); return this.i++; } }
const log: string[] = [], p = new P();
const code = (s: any, f: () => any) => s.charCodeAt(f());
console.log(code("hello", () => p.next), code("文字", () => p.next), code("ab", () => p.next), code("ab", () => "1"), code("ab", () => -0.5), code("ab", () => undefined), code("y".repeat(700) + "z", () => 700), log.length);
console.log(code({ charCodeAt: (x: number) => "own" + x }, () => 3));
try { code(5, () => 1); } catch (e) { console.log((e as Error).message); }
try { code(undefined, () => { log.push("no"); return 1; }); } catch (e) { console.log((e as Error).message, log.includes("no")); }
const real = String.prototype.charCodeAt;
console.log(code("abc", () => { String.prototype.charCodeAt = function () { return -7; }; return 1; }), code("abc", () => 1));
String.prototype.charCodeAt = real;
console.log(code("abc", () => 1));
const cmp: any[] = [0, -0, 1, NaN, Infinity, "1", "10", "9", "", null, undefined, true, 5n, { valueOf: () => 2 }, { toString: () => "3" }];
for (const x of cmp) console.log(cmp.map((y) => [x < y, x <= y, x > y, x >= y, x == y, x != y].map(Number).join("")).join(" "));
let n = 0; for (let x: any = 0; x < (cmp as any)[2] * 1000; x++) if (x >= 500 && x <= 600) n++;
console.log(n);
// a heap with many small blocks of many sizes, most of them dropped
const keep: any[] = [];
for (let r = 0; r < 4; r++) for (let i = 0; i < 400; i++) { const o: any = { r, i, l: [] }; for (let j = 0; j < i % 13; j++) o.l.push({ j, s: "s" + j }); if (i % 7 === 0) keep.push(o); }
let sum = 0; for (const o of keep) for (const e of o.l) sum += e.j + e.s.length;
console.log(keep.length, sum);
