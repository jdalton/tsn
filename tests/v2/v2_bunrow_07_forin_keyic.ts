// Tests for hidden-class for-in enum cache, for-in / `in` -> o[key] fast read,
// and keyed write (`o[key] = v`) / `key in o` per-site ICs (REPORT-v2bunrow 2.13).
export {};

function copyViaForIn(src: any, schema: any): any {
  const out: any = {};
  for (const k in schema) {
    const tag = schema[k];
    if (k in src) {
      out[k] = tag + ":" + src[k];
    }
  }
  return out;
}

// 1. Basic inline and overflow (>4 keys) for-in + in + keyed read + keyed write
{
  const schema = { a: "A", b: "B", c: "C", d: "D", e: "E", f: "F", g: "G" };
  let sum = 0;
  for (let i = 0; i < 20; i++) {
    const src: any = { a: i, b: i + 1, c: i + 2, d: i + 3, e: i + 4, f: i + 5, g: i + 6 };
    const r = copyViaForIn(src, schema);
    if (i === 0 || i === 19) console.log("1:", i, JSON.stringify(r));
    sum += Object.keys(r).length;
  }
  console.log("1 sum:", sum);
}

// 2. Property deletion and addition during for-in (hidden class changes mid-loop)
{
  const o: any = { a: 1, b: 2, c: 3, d: 4 };
  const got: string[] = [];
  for (const k in o) {
    got.push(k + "=" + o[k]);
    if (k === "a") delete o.c;
    if (k === "b") o.e = 5;
  }
  console.log("2 del/add:", got.join(","));

  // Delete before reading o[k] in same iteration
  const o2: any = { x: 10, y: 20 };
  const got2: string[] = [];
  for (const k in o2) {
    if (k === "x") delete o2.x;
    got2.push(k + "=" + String(o2[k]));
  }
  console.log("2 del-self:", got2.join(","));
}

// 3. Prototype enumerable properties & epoch invalidation
{
  const proto: any = {};
  const make = () => Object.assign(Object.create(proto), { a: 1, b: 2 });
  const run = (o: any) => {
    const ks: string[] = [];
    for (const k in o) ks.push(k + ":" + o[k]);
    return ks.join(",");
  };
  const a1 = make();
  console.log("3a:", run(a1));
  console.log("3b:", run(make())); // hits enum cache
  proto.p1 = 99; // bumps proto epoch!
  console.log("3c:", run(a1));
  console.log("3d:", run(make()));
  delete proto.p1; // back to no enumerable keys on proto
  console.log("3e:", run(a1));
  Object.defineProperty(proto, "hidden", { value: 7, enumerable: false, configurable: true });
  console.log("3f:", run(a1));
  Object.defineProperty(proto, "hidden", { value: 7, enumerable: true, configurable: true });
  console.log("3g:", run(a1));
  delete proto.hidden;
  console.log("3h:", run(a1));
}

// 4. Null-prototype object and "__proto__" property
{
  const np: any = Object.create(null);
  np.x = 1;
  np["__proto__"] = "own_proto";
  np.y = 2;
  const ks: string[] = [];
  for (const k in np) ks.push(k + "=" + np[k]);
  console.log("4 null-proto:", ks.join(","), "__proto__" in np, Object.getPrototypeOf(np));

  // Normal object: o["__proto__"] = custom must invoke Object.prototype.__proto__ setter!
  const target: any = { a: 1 };
  const customProto = { inherited: 42 };
  const keys = ["b", "__proto__", "c"];
  for (let i = 0; i < keys.length; i++) {
    const k = keys[i];
    target[k] = k === "__proto__" ? customProto : i;
  }
  console.log("4 proto-set:", target.a, target.b, target.c, target.inherited, Object.getPrototypeOf(target) === customProto);
}

// 5. Getters, setters, read-only, non-configurable, sealed, frozen
{
  let gcount = 0;
  let scount = 0;
  const accObj: any = { a: 1 };
  Object.defineProperty(accObj, "g", {
    get() { gcount++; return 100 + gcount; },
    set(v: any) { scount += v; },
    enumerable: true,
    configurable: true,
  });
  accObj.z = 3;
  // for-in reading getter must call getter every time
  const r1: string[] = [];
  for (let t = 0; t < 3; t++) {
    for (const k in accObj) r1.push(k + "=" + accObj[k]);
  }
  console.log("5 getter:", gcount, r1.join(","));

  // `in` followed by read on getter must STILL call getter
  const keys = ["a", "g", "z"];
  let gsum = 0;
  for (let t = 0; t < 3; t++) {
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k in accObj) gsum += accObj[k];
    }
  }
  console.log("5 in-getter:", gcount, gsum);

  // keyed write on setter and read-only and sealed/frozen
  for (let i = 0; i < 3; i++) {
    const k = i === 1 ? "g" : "a";
    accObj[k] = 10;
  }
  console.log("5 setter:", scount, accObj.a);

  // Read-only own property
  const ro: any = { a: 1 };
  Object.defineProperty(ro, "r", { value: 5, writable: false, enumerable: true });
  let roErr = 0;
  for (const k of ["a", "r", "a"]) {
    try { ro[k] = 9; } catch (e) { roErr++; }
  }
  console.log("5 ro:", ro.a, ro.r, roErr);

  // Inherited setter and inherited read-only on prototype
  let pset = 0;
  const pacc: any = {};
  Object.defineProperty(pacc, "ps", { set(v: any) { pset += v; }, enumerable: false });
  Object.defineProperty(pacc, "pr", { value: 7, writable: false, enumerable: false });
  const child: any = Object.create(pacc);
  let prErr = 0;
  for (const k of ["x", "ps", "pr", "x"]) {
    try { child[k] = 3; } catch (e) { prErr++; }
  }
  console.log("5 proto-set/ro:", child.x, pset, prErr, "ps" in child, "pr" in child);

  // Sealed and frozen objects
  const sealed: any = Object.seal({ a: 1, b: 2 });
  let sealErr = 0;
  for (const k of ["a", "c", "b"]) {
    try { sealed[k] = 99; } catch (e) { sealErr++; }
  }
  const sgot: string[] = [];
  for (const k in sealed) sgot.push(k + "=" + sealed[k]);
  console.log("5 sealed:", sgot.join(","), sealErr);

  const frozen: any = Object.freeze({ a: 1, b: 2 });
  let frzErr = 0;
  for (const k of ["a", "b", "c"]) {
    try { frozen[k] = 77; } catch (e) { frzErr++; }
  }
  const fgot: string[] = [];
  for (const k in frozen) fgot.push(k + "=" + frozen[k]);
  console.log("5 frozen:", fgot.join(","), frzErr);
}

// 6. Index keys on plain objects and arrays
{
  const idxObj: any = { b: "B", "10": "TEN", "2": "TWO", a: "A", "0": "ZERO" };
  for (let t = 0; t < 3; t++) {
    const out: string[] = [];
    for (const k in idxObj) out.push(k + "=" + idxObj[k]);
    if (t === 0 || t === 2) console.log("6 idx-plain:", t, out.join(","));
  }
  const arr: any = ["x", , "z"];
  arr.extra = "E";
  const aout: string[] = [];
  for (const k in arr) aout.push(k + "=" + arr[k]);
  console.log("6 idx-arr:", aout.join(","));

  // Polymorphic receiver (array + plain object) at same keyed write site
  const targets: any[] = [[1, 2, 3], { a: 0 }, [4, 5]];
  const ks: any[] = [1, "a", "b", 0];
  for (let i = 0; i < targets.length; i++) {
    const t = targets[i];
    const k = ks[i];
    t[k] = 100 + i;
  }
  console.log("6 poly:", JSON.stringify(targets));
}

// 7. `key in o` invalidation & non-object throw & dynamic non-interned keys
{
  const p: any = {};
  const o: any = Object.create(p);
  o.own = 1;
  const check = (obj: any, k: string) => {
    let r = false;
    for (let i = 0; i < 2; i++) r = k in obj;
    return r;
  };
  console.log("7 in-1:", check(o, "own"), check(o, "miss"), check(o, "m" + "iss"));
  p.miss = 2;
  console.log("7 in-2:", check(o, "miss"), check(o, "m" + "iss"));
  delete p.miss;
  console.log("7 in-3:", check(o, "miss"));

  let nonObjErr = 0;
  for (const v of [null, undefined, 42, "str"]) {
    try { void ("a" in (v as any)); } catch (e) { nonObjErr++; }
  }
  console.log("7 non-obj:", nonObjErr);
}

// 8. Proxy traps with for-in, in, keyed read/write
{
  const log: string[] = [];
  const base: any = { a: 1, b: 2 };
  const px = new Proxy(base, {
    ownKeys(t) { log.push("ownKeys"); return ["b", "a"]; },
    has(t, k) { log.push("has:" + String(k)); return k === "a" || k === "virt"; },
    get(t, k) { log.push("get:" + String(k)); return t[k]; },
    set(t, k, v) { log.push("set:" + String(k)); t[k] = v; return true; },
  });
  const got: string[] = [];
  for (const k in px) {
    if (k in px) got.push(k + "=" + px[k]);
    px[k] = (px[k] || 0) + 10;
  }
  console.log("8 proxy:", got.join(","), base.a, base.b, log.join("|"));
}

// 9. Nested for-in loops & dictionary-mode objects & class kinded fields
{
  const a: any = { x: 1, y: 2 };
  const b: any = { p: 10, q: 20 };
  const pairs: string[] = [];
  for (const k1 in a) {
    for (const k2 in b) {
      pairs.push(k1 + ":" + a[k1] + "/" + k2 + ":" + b[k2]);
    }
    pairs.push("after:" + k1 + "=" + a[k1]);
  }
  console.log("9 nested:", pairs.join(","));

  // Dictionary mode (many deletes)
  const dict: any = {};
  for (let i = 0; i < 20; i++) dict["k" + i] = i;
  for (let i = 0; i < 15; i++) delete dict["k" + i];
  const dk: string[] = [];
  for (const k in dict) {
    if (k in dict) {
      dict[k] = dict[k] * 2;
      dk.push(k + "=" + dict[k]);
    }
  }
  console.log("9 dict:", dk.join(","));

  // Kinded class instance fields written via keyed write
  class Point {
    x: any;
    y: any;
    constructor(x: number, y: number) { this.x = x; this.y = y; }
  }
  const pt = new Point(3, 4);
  for (const k in pt) {
    if (k === "x") (pt as any)[k] = "broken_num";
  }
  console.log("9 kinded:", pt.x, pt.y);
}

// 10. Switch key kinds at a single site after populating its string cache.
{
  const sym = Symbol("key");
  const other = Symbol("key");
  let conversions = 0, getters = 0, traps = 0;
  const proto: any = Object.defineProperty({}, sym, {
    configurable: true,
    get() { getters++; throw new Error("unexpected getter"); },
  });
  const obj = Object.create(proto);
  obj.key = undefined;
  obj[0] = 1;
  const converted = { [Symbol.toPrimitive]() { conversions++; return sym; } };
  const bad = { [Symbol.toPrimitive]() { conversions++; throw new RangeError(); } };
  const proxy = new Proxy({}, { has(_, k) { traps++; return k === sym; } });
  const keys: any[] = ["key", "key", "key", sym, other, 0, 1, converted, bad, sym, "key", "key", sym];
  const targets: any[] = [obj, obj, obj, obj, obj, obj, obj, obj, obj, proxy, null, obj, obj];
  const seen: string[] = [];
  for (let i = 0; i < keys.length; i++) {
    if (i === keys.length - 1) delete proto[sym];
    try { seen.push(keys[i] in targets[i] ? "yes" : "no"); }
    catch (e: any) { seen.push(e.name); }
  }
  console.log("10 mixed", seen.join(","), conversions, getters, traps);
}
