// o[k] with string keys in loops (REPORT-v2mega round 4: per-site caches for them were tried, notes/w88/keyc.diff, not kept):
// for-in copies, more than 8 keys through one site, built (non-interned) keys, index-like keys, getters / setters /
// read-only keys put on the prototype after the sites are warm, frozen / sealed / non-extensible objects, class
// instances, many-key objects, deletes, arrays / numbers / symbols through the same site.
export {};
function copy(src: any, dst: any): any {
  for (const k in src) dst[k] = src[k];
  return dst;
}
function sum(o: any, keys: string[]): string {
  let r = "";
  for (let i = 0; i < keys.length; i++) r += String(o[keys[i]]) + ",";
  return r;
}
const base = { a: 1, b: 2, c: 3, d: 4, e: 5, f: 6, g: 7 };
let out = "";
for (let r = 0; r < 200; r++) {
  const c = copy(base, {});
  if (r === 199) out += JSON.stringify(c) + " ";
}
// 20 keys through one site: entries replaced all the time
const many: any = {};
const names: string[] = [];
for (let i = 0; i < 20; i++) { names.push("key" + i); many["key" + i] = i * i; }
let acc = 0;
for (let r = 0; r < 50; r++) for (let i = 0; i < names.length; i++) acc += many[names[i]];
out += acc + " ";
// built keys (not interned until used), index-like keys, an empty key
const built: any = {};
for (let r = 0; r < 30; r++) {
  for (const k of ["x", "y", "", "0", "12", "1x", "-1", "1.5"]) {
    const kk = (k + "|").slice(0, k.length);
    built[kk] = (built[kk] ?? 0) + 1;
  }
}
out += JSON.stringify(built) + " " + Object.keys(built).join("/") + " ";
// prototype accessors after warm-up
class P { [k: string]: any; }
const ks = ["p", "q", "r"];
const log: string[] = [];
for (let round = 0; round < 3; round++) {
  if (round === 1) Object.defineProperty(P.prototype, "q", { get() { return "getq"; }, set(v: any) { log.push("setq=" + v); }, configurable: true });
  if (round === 2) Object.defineProperty(P.prototype, "r", { value: "ro", writable: false, configurable: true });
  const insts: any[] = [];
  for (let i = 0; i < 5; i++) insts.push(new P());
  for (const o of insts) {
    for (const k of ks) {
      try { o[k] = round * 10 + k.length; } catch (e) { log.push("threw " + k); }
    }
  }
  log.push(sum(insts[0], ks));
}
out += log.join(";") + " ";
// frozen / sealed / non-extensible
const fz = Object.freeze({ m: 1 }), sl = Object.seal({ m: 1 }), ne = Object.preventExtensions({ m: 1 });
const tgt: any[] = [fz, sl, ne, { m: 1 }];
const errs: string[] = [];
for (let r = 0; r < 3; r++) for (const o of tgt) for (const k of ["m", "n"]) {
  try { (o as any)[k] = r; } catch (e) { errs.push((e as Error).constructor.name); }
}
out += tgt.map((o) => JSON.stringify(o)).join("") + " " + errs.length + " ";
// deletes between uses, then the key again
const dd: any = { u: 1, v: 2, w: 3 };
let dl = "";
for (let r = 0; r < 6; r++) {
  for (const k of ["u", "v", "w"]) { dl += dd[k] ?? "-"; if (r % 2 === 0 && k === "v") delete dd[k]; else dd[k] = r; }
}
out += dl + " ";
// one site, mixed receivers and keys: arrays, numbers, strings, symbols, a Map-like class
const sym = Symbol("s");
const recv: any[] = [[10, 20, 30], { length: 7, 0: "z" }, "str", new P(), { [sym]: "sy" }];
const keysMix: any[] = [0, "length", "1", sym, "x", 2];
let mix = "";
for (let r = 0; r < 3; r++) for (const o of recv) for (const k of keysMix) { const v = o[k]; mix += (typeof v === "symbol" ? "S" : String(v)) + ","; }
out += mix.length + ":" + mix.slice(0, 120);
console.log(out);
// a store site that adds keys in turn (dataset.value[key] = ...), objects read back in another order
function build(keys: string[], n: number): any[] {
  const res: any[] = [];
  for (let i = 0; i < n; i++) { const o: any = {}; for (const k of keys) o[k] = k + i; res.push(o); }
  return res;
}
const b1 = build(["n1", "n2", "n3", "n4", "n5", "n6", "n7", "n8", "n9", "n10"], 100);
const b2 = build(["n10", "n1", "n2"], 100);
console.log(Object.keys(b1[99]).join(""), b1[50].n7, b2[3].n10, Object.keys(b2[7]).join(""), JSON.stringify(b1[0]).length);
// many-key objects (dictionary mode or overflow) through the same sites
const big: any = {};
for (let i = 0; i < 300; i++) big["k" + (i * 7919 % 300)] = i;
let bs = 0;
for (let r = 0; r < 3; r++) for (let i = 0; i < 300; i++) bs += big["k" + i];
delete big.k5; big.k5 = -1;
console.log(bs, big.k5, Object.keys(big).length, copy(big, {}).k299);
