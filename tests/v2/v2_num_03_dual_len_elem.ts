// `o[i]` and `o.length` where the solve does not know whether o is a string or an array (rt/tsn2_elem.h
// tsn2p_get_elema2 / tsn2p_getlen2): one-byte strings, two-byte strings, ropes, substrings, arrays with holes, typed
// arrays, objects with a `length` of their own, indices out of range / negative / fractional / NaN / strings.
export {};
function at(o: any, i: any): any { return o[i]; }
function len(o: any): any { return o.length; }
class Buf {
  buffer: any;
  pos = 0;
  constructor(b: any) { this.buffer = b; }
  peek(n: number): any { return this.buffer[this.pos + n]; }
  // a function a loop calls: no loop of its own
  step(): any {
    const ch = this.buffer[this.pos];
    if (this.pos < this.buffer.length) this.pos += 1;
    return ch;
  }
  rest(): number { return this.buffer.length - this.pos; }
}
let rope = "";
for (let i = 0; i < 40; i++) rope += String.fromCharCode(97 + (i % 26));
const two = "héllo wörld ☃ 𝒳";
const sub = (rope + rope).slice(7, 31);
const holes: any[] = [1, , 3, undefined, null, "x"];
const ta = new Uint8Array([9, 8, 7]);
const fa = new Float64Array([0.5, -0, NaN]);
const objlen = { length: "seven", 0: "zero", 1: "one" };
const fn = function (a: any, b: any) { return a + b; };
const recvs: any[] = ["", "a", "hello", rope, two, sub, [], [1, 2, 3], holes, ta, fa, objlen, fn, new String("boxed"), { 2: "two" }, 42, true];
const idxs: any[] = [0, 1, 2, 5, 39, 40, -1, -0, 0.5, NaN, Infinity, 4294967295, 4294967296, "0", "1", "length", 1e-7, 2.0000000000000004];
const out: string[] = [];
for (const r of recvs) {
  let line = typeof r + " len=" + String(len(r)) + ":";
  for (const i of idxs) line += " " + JSON.stringify(at(r, i)) ;
  out.push(line);
}
for (const l of out) console.log(l);
// through the class: the same site sees a string, then an array, then a typed array, then a rope
let acc = "";
for (const b of ["abc", ["x", "y", "z"], ta, rope, two, sub, holes]) {
  const s = new Buf(b);
  let n = 0;
  for (;;) {
    const c = s.step();
    if (s.rest() === 0 && c === undefined && n > 0) break;
    acc += String(c) + (s.peek(1) === undefined ? "!" : "");
    if (++n > 50) break;
  }
  acc += "|";
}
console.log(acc);
// null / undefined receivers throw as before
for (const bad of [null, undefined]) {
  try { at(bad, 0); } catch (e) { console.log((e as Error).constructor.name); }
  try { len(bad); } catch (e) { console.log((e as Error).constructor.name); }
}
// a string's index is read-only, an array's is not; the same write site
function put(o: any, i: any, v: any) { try { o[i] = v; } catch (e) { return "throw"; } return o[i]; }
console.log(put("abc", 1, "X"), put(["a", "b"], 1, "X"), put(ta, 1, 300), put(objlen, 1, "ONE"));
// String.prototype patched with an index-like key, Array.prototype too: out-of-range reads see them
(String.prototype as any)[7] = "S7";
(Array.prototype as any)[7] = "A7";
console.log(at("abc", 7), at("abcdefghij", 7), at([1], 7), at(holes, 1), len("abc"), len([1, 2]));
delete (String.prototype as any)[7];
delete (Array.prototype as any)[7];
let sum = 0;
function count(o: any): number { let n = 0; for (let i = 0; i < o.length; i++) if (o[i] === "l" || o[i] === 2) n++; return n; }
for (let k = 0; k < 2000; k++) sum += count(k % 3 === 0 ? "hello world" : k % 3 === 1 ? [1, 2, 2, 3] : two);
console.log(sum);
