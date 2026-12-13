// Tests for Proposal C (REPORT-v2bunrow 2.15):
// 1. Object.create(null) cached tsn2_null_root fast path + Object.create(null, props)
// 2. tsn2p_set_elem_kc / tsn2p_has_kc tsn2_icache fast lookup for sliced non-interned string keys
// 3. Object.hasOwn string fast path + tsn2_str_hash / tsn2_str_eq 4/8-byte fast paths
export {};

// 1. Object.create(null) & Object.create(null, props)
{
  const a: any = Object.create(null);
  const b: any = Object.create(null, undefined as any);
  console.log("1 proto:", Object.getPrototypeOf(a), Object.getPrototypeOf(b));
  console.log("1 no-objproto:", "toString" in a, "valueOf" in a, "__proto__" in a, Object.hasOwn(a, "toString"));

  // "__proto__" on null-proto object is a normal own data property
  a["__proto__"] = "plain_val";
  a.x = 10;
  a.y = 20;
  a.z = 30;
  a.w = 40;
  a.ovf1 = 50; // overflow (>4 inline cap)
  a.ovf2 = 60;
  console.log("1 own:", a.__proto__, Object.getPrototypeOf(a), Object.keys(a).join(","), a.ovf1, a.ovf2);

  // Sharing transitions with Object.setPrototypeOf({}, null) and using null-proto object as prototype
  const c: any = {};
  Object.setPrototypeOf(c, null);
  c["__proto__"] = "c_val";
  c.x = 11;
  console.log("1 setproto-null:", Object.getPrototypeOf(c), c.__proto__, c.x);

  const child: any = Object.create(a);
  console.log("1 child-of-nullroot:", Object.getPrototypeOf(child) === a, child.x, Object.hasOwn(child, "x"), "x" in child);
  a.addedLater = 99;
  console.log("1 child-inh:", child.addedLater, Object.hasOwn(child, "addedLater"), "addedLater" in child);

  // Object.create(null, propertiesObject)
  const sym = Symbol("dSym");
  let gCalls = 0;
  const withProps: any = Object.create(null, {
    p: { value: 123, writable: true, enumerable: true, configurable: true },
    ro: { value: "fixed", writable: false, enumerable: false, configurable: false },
    acc: {
      get() { gCalls++; return "G" + gCalls; },
      enumerable: true,
      configurable: true,
    },
    [sym]: { value: "symVal", enumerable: true },
  });
  console.log(
    "1 props:",
    Object.getPrototypeOf(withProps),
    withProps.p,
    withProps.ro,
    withProps.acc,
    withProps[sym],
    Object.keys(withProps).join(","),
    Object.hasOwn(withProps, "ro"),
    Object.hasOwn(withProps, "acc"),
    Object.hasOwn(withProps, sym),
  );

  // Error cases for Object.create
  const errs: string[] = [];
  for (const bad of [undefined, 42, "str", true] as any[]) {
    try { Object.create(bad); } catch (e: any) { errs.push(e.name); }
  }
  try { (Object.create as any)(); } catch (e: any) { errs.push("noarg:" + e.name); }
  try { Object.create(null, null as any); } catch (e: any) { errs.push("nullprops:" + e.name); }
  try { Object.create(null, undefined as any); errs.push("undefprops:ok"); } catch (e: any) { errs.push("undefprops:" + e.name); }
  console.log("1 errs:", errs.join(","));
}

// 2. Sliced non-interned string keys in hasOwn -> o[k] -> o[k]=v -> k in o (small <=4 IC & big >4 IC)
{
  // Pre-intern keys on first pass, then slice fresh non-interned copies on subsequent passes (smol-toml pattern)
  const rawSmall = "alpha|beta|gamma|delta";
  const spansSmall: [number, number][] = [[0, 5], [6, 10], [11, 16], [17, 22]];

  function runSmall(iter: number): string {
    const tbl: any = Object.create(null);
    const meta: any = Object.create(null);
    for (let pass = 0; pass < 2; pass++) {
      for (let i = 0; i < spansSmall.length; i++) {
        const [s, e] = spansSmall[i];
        const k = rawSmall.slice(s, e); // fresh non-interned S1 slice
        if (!Object.hasOwn(tbl, k)) {
          tbl[k] = iter * 10 + i;
          meta[k] = "m" + i;
        } else {
          tbl[k] = tbl[k] + 100;
        }
        if (!(k in meta)) throw new Error("missing in meta: " + k);
      }
    }
    const out: string[] = [];
    for (let i = 0; i < spansSmall.length; i++) {
      const k = rawSmall.slice(spansSmall[i][0], spansSmall[i][1]);
      if (k in tbl && Object.hasOwn(tbl, k)) out.push(k + "=" + tbl[k] + "/" + meta[k]);
    }
    return out.join(",");
  }

  let sLast = "";
  for (let it = 0; it < 12; it++) sLast = runSmall(it);
  console.log("2 small-ic:", sLast);

  // Big >4-entry site IC (promotes from 4-entry sm to 128-entry table) + overflow slots + >=16-char long keys
  const rawBig = "k01_short|k02_short|k03_short|k04_short|k05_very_long_sliced_key_name_A|k06_very_long_sliced_key_name_B|k07_dyn_" + String(77) + "|k08_ tail";
  const parts = rawBig.split("|");
  const offsets: [number, number][] = [];
  let pos = 0;
  for (const p of parts) {
    offsets.push([pos, pos + p.length]);
    pos += p.length + 1;
  }

  function runBig(round: number): number {
    const o: any = Object.create(null);
    for (let i = 0; i < offsets.length; i++) {
      const k = rawBig.slice(offsets[i][0], offsets[i][1]);
      if (Object.hasOwn(o, k)) throw new Error("unexpected own");
      o[k] = round + i;
    }
    let acc = 0;
    for (let i = 0; i < offsets.length; i++) {
      const k = rawBig.slice(offsets[i][0], offsets[i][1]);
      if (Object.hasOwn(o, k) && (k in o)) {
        acc += o[k];
        o[k] = o[k] + 1;
        acc += o[k];
      }
    }
    return acc;
  }

  let bigSum = 0;
  for (let r = 0; r < 15; r++) bigSum += runBig(r);
  console.log("2 big-ic:", bigSum);
}

// 3. Index keys ("0", "12", 0, 12, -0, "01", max array index) on plain objects, arrays, strings, typed arrays
{
  const p: any = Object.create(null);
  const idxSrc = "0,12,01,4294967294,4294967295";
  const idxSpans: [number, number][] = [[0, 1], [2, 4], [5, 7], [8, 18], [19, 29]];
  for (let i = 0; i < idxSpans.length; i++) {
    const k = idxSrc.slice(idxSpans[i][0], idxSpans[i][1]);
    p[k] = "v" + i;
  }
  console.log(
    "3 plain-idx:",
    Object.hasOwn(p, "00".slice(0, 1)),
    Object.hasOwn(p, 0),
    Object.hasOwn(p, -0),
    Object.hasOwn(p, "x12y".slice(1, 3)),
    Object.hasOwn(p, 12),
    Object.hasOwn(p, "01"),
    Object.hasOwn(p, 1),
    Object.hasOwn(p, 4294967294),
    Object.hasOwn(p, 4294967295),
    Object.hasOwn(p, 4294967296),
  );

  const arr: any = ["a", , "c"];
  arr.extra = 7;
  console.log(
    "3 arr:",
    Object.hasOwn(arr, 0),
    Object.hasOwn(arr, "0"),
    Object.hasOwn(arr, 1),     // hole -> false
    Object.hasOwn(arr, "1"),   // hole -> false
    Object.hasOwn(arr, 2),
    Object.hasOwn(arr, 3),
    Object.hasOwn(arr, "length"),
    Object.hasOwn(arr, "len" + "gth"),
    Object.hasOwn(arr, "extra"),
    Object.hasOwn(arr, "slice"),
  );

  const str: any = "hello";
  console.log(
    "3 str:",
    Object.hasOwn(str, 0),
    Object.hasOwn(str, "4"),
    Object.hasOwn(str, 5),
    Object.hasOwn(str, "length"),
    Object.hasOwn("café😀" as any, 4),
  );

  const ta = new Uint8Array([10, 20, 30]);
  console.log("3 ta:", Object.hasOwn(ta, 0), Object.hasOwn(ta, "2"), Object.hasOwn(ta, 3), Object.hasOwn(ta, "byteLength"));
}

// 4. Dictionary-mode objects (delete transitions, tombstones, >10 keys dict hash index, all-deleted dict)
{
  const d: any = Object.create(null);
  for (let i = 0; i < 16; i++) d["dk_" + i] = i * 3;
  delete d.dk_3;
  delete d.dk_9;
  const hit: string[] = [];
  for (let i = 0; i < 16; i++) {
    const k = ("prefix_dk_" + i + "_suf").slice(7, 10 + String(i).length);
    if (Object.hasOwn(d, k)) {
      d[k] = d[k] + 1;
      if (k in d) hit.push(k + ":" + d[k]);
    }
  }
  console.log("4 dict:", hit.length, hit[0], hit[hit.length - 1], Object.hasOwn(d, "dk_3"), "dk_9" in d);

  // Delete every single key from dict object so live keys == 0 while nkeys > 0 (tombstones)
  const dEmpty: any = { a: 1, b: 2, c: 3 };
  delete dEmpty.a;
  delete dEmpty.b;
  delete dEmpty.c;
  console.log("4 dict-empty:", Object.hasOwn(dEmpty, "a"), Object.hasOwn(dEmpty, ("xa").slice(1)), "b" in dEmpty);
  dEmpty[("xnew").slice(1)] = 42;
  console.log("4 dict-readd:", Object.hasOwn(dEmpty, "new"), dEmpty.new);
}

// 5. Inherited properties, own getters/setters after Object.hasOwn, frozen/sealed objects
{
  const proto: any = { inh: "fromProto" };
  Object.defineProperty(proto, "inhGet", { get() { return "PG"; }, enumerable: true });
  const sub: any = Object.create(proto);
  sub.own = "mine";
  let ownGetterRuns = 0;
  Object.defineProperty(sub, "ownGet", {
    get() { ownGetterRuns++; return "OG" + ownGetterRuns; },
    enumerable: true,
    configurable: true,
  });

  const kInh = ("__inh__").slice(2, 5);
  const kOwn = ("__own__").slice(2, 5);
  const kOwnGet = ("__ownGet__").slice(2, 8);
  console.log(
    "5 inh:",
    Object.hasOwn(sub, kInh),
    kInh in sub,
    Object.hasOwn(sub, "inhGet"),
    "inhGet" in sub,
    Object.hasOwn(sub, kOwn),
    sub[kOwn],
  );
  // Reading sub[kOwnGet] right after Object.hasOwn(sub, kOwnGet) MUST invoke getter, not read raw slot!
  const gRes: string[] = [];
  for (let i = 0; i < 3; i++) {
    const kg = ("_" + "ownGet" + "_").slice(1, 7);
    if (Object.hasOwn(sub, kg)) gRes.push(sub[kg]);
  }
  console.log("5 own-getter:", ownGetterRuns, gRes.join(","));

  const fr = Object.freeze({ f1: 10, f2: 20 });
  console.log("5 frozen:", Object.hasOwn(fr, ("xf1").slice(1)), Object.hasOwn(fr, ("xf3").slice(1)));
}

// 6. Proxies, Symbols, Functions, Errors, Primitives, and Exception Ordering
{
  const log: string[] = [];
  const target: any = { real: 1 };
  const p = new Proxy(target, {
    getOwnPropertyDescriptor(t, prop) {
      log.push("gopd:" + String(prop));
      if (prop === "virtual") return { value: 99, writable: true, enumerable: true, configurable: true };
      return Object.getOwnPropertyDescriptor(t, prop);
    },
    has(t, prop) {
      log.push("has:" + String(prop));
      return prop === "virtual" || prop in t;
    },
    set(t, prop, val) {
      log.push("set:" + String(prop));
      t[prop] = val;
      return true;
    },
  });

  const kv = ("_virtual_").slice(1, 8);
  const kr = ("_real_").slice(1, 5);
  const km = ("_miss_").slice(1, 5);
  console.log("6 proxy-hasown:", Object.hasOwn(p, kv), Object.hasOwn(p, kr), Object.hasOwn(p, km));
  console.log("6 proxy-in:", kv in p, km in p);
  p[kr] = 2;
  console.log("6 proxy-log:", log.join(","), target.real);

  // Throwing ToPropertyKey on Proxy must NOT invoke getOwnPropertyDescriptor trap
  log.length = 0;
  const badKey = { toString() { log.push("key-tostr"); throw new RangeError("bad key"); } };
  try {
    Object.hasOwn(p, badKey as any);
  } catch (e: any) {
    log.push("caught:" + e.name);
  }
  console.log("6 proxy-throw-order:", log.join(","));

  // Nullish first arg in Object.hasOwn throws TypeError BEFORE key.toString()
  const orderLog: string[] = [];
  const noisyKey = { toString() { orderLog.push("tostr"); return "a"; } };
  try { Object.hasOwn(null as any, noisyKey as any); } catch (e: any) { orderLog.push("hasOwn-null:" + e.name); }
  try { Object.hasOwn(undefined as any, noisyKey as any); } catch (e: any) { orderLog.push("hasOwn-undef:" + e.name); }
  // Key whose toString mutates target before lookup
  const mutTarget: any = {};
  const mutKey = { toString() { mutTarget.added = 1; return "added"; } };
  console.log("6 order-and-mut:", orderLog.join(","), Object.hasOwn(mutTarget, mutKey as any));

  // Symbols, primitives, functions, errors
  const s1 = Symbol("s1");
  const s2 = Symbol();
  const sGlobal = Symbol.for("bunrow09.sym");
  const so: any = { [s1]: 1, [sGlobal]: 2 };
  function sampleFn(a: number, b: number) { return a + b; }
  const err = new Error("boom");
  console.log(
    "6 misc:",
    Object.hasOwn(so, s1),
    Object.hasOwn(so, s2),
    Object.hasOwn(so, sGlobal),
    s1 in so,
    s2 in so,
    Object.hasOwn(42 as any, "toString"),
    Object.hasOwn(true as any, "valueOf"),
    Object.hasOwn(s1 as any, "description"),
    Object.hasOwn(sampleFn, "name"),
    Object.hasOwn(sampleFn, "length"),
    Object.hasOwn(sampleFn, "nonexistent"),
    Object.hasOwn(err, "message"),
    Object.hasOwn(err, "stack"),
  );
}

// 7. Wide S2 strings & hash/equality across all short/medium/long lengths (0..65 units, S1 & S2 & TSN2_SLICE)
{
  const baseS1 = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_-+=";
  const baseS2 = "αβγδεζηθικλμνξοπρστυφχψω—©2026“quotes”😀🎉🚀café naïve résumé Ω≈ç√∫˜µ";
  const lens = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 12, 15, 16, 17, 23, 24, 31, 32, 33, 48, 64];

  const box1: any = Object.create(null);
  const box2: any = Object.create(null);
  for (let i = 0; i < lens.length; i++) {
    const L = lens[i];
    const k1 = ("!!" + baseS1 + "??").slice(2, 2 + L);
    const k2 = ("!!" + baseS2 + "??").slice(2, 2 + L);
    box1[k1] = L + 100;
    box2[k2] = L + 200;
  }

  let ok1 = 0;
  let ok2 = 0;
  for (let round = 0; round < 5; round++) {
    for (let i = 0; i < lens.length; i++) {
      const L = lens[i];
      // Slice from a different offset so the fresh string pointer differs every time!
      const pad = ".".repeat(round + 1);
      const k1 = (pad + baseS1 + pad).slice(round + 1, round + 1 + L);
      const k2 = (pad + baseS2 + pad).slice(round + 1, round + 1 + L);
      if (Object.hasOwn(box1, k1) && (k1 in box1) && box1[k1] === L + 100) ok1++;
      if (Object.hasOwn(box2, k2) && (k2 in box2) && box2[k2] === L + 200) ok2++;
      // Near-miss check (differ in last unit when L > 0)
      if (L > 0) {
        const miss1 = k1.slice(0, L - 1) + "~";
        const miss2 = k2.slice(0, L - 1) + "Ж";
        if (Object.hasOwn(box1, miss1) || (miss1 in box1)) throw new Error("false hit S1 len " + L);
        if (Object.hasOwn(box2, miss2) || (miss2 in box2)) throw new Error("false hit S2 len " + L);
      }
    }
  }
  console.log("7 str-hash-eq:", ok1, ok2, lens.length * 5);
}
