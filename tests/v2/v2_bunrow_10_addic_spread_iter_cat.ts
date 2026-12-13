// Tests for v2bunrow5 (REPORT-v2bunrow 2.16):
// 1. ADD-IC transition filling in tsn2_set_slow/tsn2_setc_hit + frameless tsn2_set_add/tsn2_set_wb_add + tsn2_isheapv barrier skip
//    + grown literal slack alloc fast path (including frozen / sealed / preventExtensions / prototype setter / prototype RO invalidation)
// 2. Object spread & rest pre-sizing (tsn2_spread_obj0 / tsn2_spread_obj) with plain, >8-key, getter, Proxy, null/primitive,
//    symbol, non-enumerable, and __proto__ sources + streamlined PIC tsn2p_getm_any / tsn2p_callm_any + loop_callee `in` IC
// 3. Array for..of inline end-of-array termination + stack-iterator write-barrier skip (empty, 1-elem, sparse holes,
//    inherited hole getters, mid-loop push/truncate, break/throw IteratorClose, generator yield across array for..of)
// 4. Template tsn2_catstr string fast path, 1-part `${x}` / `"" + x` valueOf vs toString semantics, and 0..99 permanent int strings
export {};

// 1. Inline ADD-IC transitions & grown literal slack allocation
{
  function makeAndGrow(v: any, addIssue: boolean): any {
    const ds: any = { value: v }; // grows from cap=1 to cap=1+SLACK=3 after first overflow
    ds.typed = typeof v === "string";
    if (addIssue) {
      ds.issues = [{ kind: "validation", input: v }];
    }
    return ds;
  }

  const out1: string[] = [];
  for (let i = 0; i < 20; i++) {
    const r = makeAndGrow(i % 2 === 0 ? `ok_${i}` : i, i % 3 === 0);
    // Alternating 2-class reads ({ value, typed } vs { value, typed, issues }) exercise 2-entry PIC reads
    out1.push(`${r.typed}:${r.value}:${r.issues ? r.issues.length : 0}`);
  }
  console.log("1 grown-addic:", out1.slice(0, 6).join("|"), out1.length);

  // Verify non-extensible / frozen / sealed objects still throw TypeError on cached ADD-IC site
  function addFieldSite(o: any, x: any) {
    o.addedKey = x;
  }
  for (let i = 0; i < 6; i++) {
    const p: any = { base: i };
    addFieldSite(p, i * 10);
    if (p.addedKey !== i * 10) throw new Error("bad addFieldSite");
  }
  const errs1: string[] = [];
  for (const [tag, obj] of [
    ["noext", Object.preventExtensions({ base: 1 })],
    ["seal", Object.seal({ base: 2 })],
    ["freeze", Object.freeze({ base: 3 })],
  ] as const) {
    try {
      addFieldSite(obj, 99);
      errs1.push(`${tag}:no-throw`);
    } catch (e: any) {
      errs1.push(`${tag}:${e.name}:${"addedKey" in obj}`);
    }
  }
  console.log("1 integ-after-addic:", errs1.join(","));

  // Verify prototype epoch invalidation when a setter or read-only data property is installed on a custom prototype
  const proto1: any = {};
  function makeWithProto(n: number): any {
    const o: any = Object.create(proto1);
    o.base = n;
    return o;
  }
  let setterLog: any[] = [];
  function setHookKey(o: any, val: any) {
    o.hookKey = val;
  }
  for (let i = 0; i < 5; i++) {
    const x = makeWithProto(i);
    setHookKey(x, `v${i}`);
    if (x.hookKey !== `v${i}`) throw new Error("pre-proto hookKey mismatch");
  }
  Object.defineProperty(proto1, "hookKey", {
    set(v: any) {
      setterLog.push(this.base + "=" + v);
    },
    configurable: true,
  });
  const afterSet = makeWithProto(77);
  setHookKey(afterSet, "intercepted");
  console.log("1 proto-setter-epoch:", setterLog.join(","), Object.hasOwn(afterSet, "hookKey"));

  Object.defineProperty(proto1, "hookKey", {
    value: "readonly",
    writable: false,
    configurable: true,
  });
  let roErr = "none";
  try {
    setHookKey(makeWithProto(88), "fail");
  } catch (e: any) {
    roErr = e.name;
  }
  console.log("1 proto-ro-epoch:", roErr);
}

// 2. Object spread / rest pre-sizing + polymorphic leaf method dispatch + loop_callee `in` IC
{
  const sym = Symbol("meta");
  function buildBaseSchema(name: string) {
    return {
      kind: "schema",
      type: name,
      reference: buildBaseSchema,
      expects: name,
      async: false,
      message: undefined as any,
      extra1: 1,
      extra2: 2,
    };
  }
  function pipeSchema(base: any, tag: string) {
    const s: any = {
      ...base,
      pipe: [base, tag],
      run(ds: any) {
        return `${this.type}:${this.pipe[1]}:${ds.value}:${this.extra2}`;
      },
    };
    s.standard = { version: 1, vendor: "test" };
    return s;
  }
  const sA = pipeSchema(buildBaseSchema("str"), "trim");
  const sB = pipeSchema(buildBaseSchema("num"), "int");
  console.log(
    "2 spread-schema:",
    Object.keys(sA).join(","),
    sA.run({ value: "hi" }),
    sB.run({ value: 42 }),
    sA.standard.vendor,
  );

  // Edge cases of spread & rest: null, undefined, primitives, strings, getters, non-enumerable, symbols, Proxy, >32 keys
  const srcAcc: any = { a: 1 };
  Object.defineProperty(srcAcc, "hidden", { value: 999, enumerable: false });
  Object.defineProperty(srcAcc, "g", {
    get() {
      return this.a + 10;
    },
    enumerable: true,
  });
  srcAcc[sym] = "symv";
  const spAcc: any = { ...srcAcc, b: 2 };
  const { a: pickedA, ...restAcc } = spAcc;
  console.log(
    "2 spread-edge:",
    spAcc.a,
    spAcc.g,
    spAcc.b,
    spAcc.hidden,
    spAcc[sym],
    Object.getOwnPropertyDescriptor(spAcc, "g")?.value,
    pickedA,
    Object.keys(restAcc).join(","),
    restAcc[sym],
  );

  const spPrims = [
    Object.keys({ ...(null as any), k: 1 }).join(","),
    Object.keys({ ...(undefined as any), k: 2 }).join(","),
    Object.keys({ ...(42 as any), ...(true as any) }).join(","),
    JSON.stringify({ ...("ab" as any), z: 3 }),
  ];
  console.log("2 spread-prims:", spPrims.join(" | "));

  const pLog: string[] = [];
  const pSrc = new Proxy(
    { x: 10, y: 20 },
    {
      ownKeys(t) {
        pLog.push("ownKeys");
        return Reflect.ownKeys(t);
      },
      getOwnPropertyDescriptor(t, k) {
        pLog.push("gopd:" + String(k));
        return Reflect.getOwnPropertyDescriptor(t, k);
      },
      get(t, k, r) {
        pLog.push("get:" + String(k));
        return Reflect.get(t, k, r);
      },
    },
  );
  const spProxy = { ...pSrc, z: 30 };
  console.log("2 spread-proxy:", JSON.stringify(spProxy), pLog.join(","));

  // >32 keys spread object
  const bigSrc: any = {};
  for (let i = 0; i < 40; i++) bigSrc["k" + i] = i;
  const bigSp: any = { ...bigSrc, extraA: 100, extraB: 200 };
  console.log("2 spread-big:", Object.keys(bigSp).length, bigSp.k0, bigSp.k39, bigSp.extraA, bigSp.extraB);

  // Polymorphic leaf method targets (10 distinct ~run implementations) + loop_callee `in` check
  function checkOpts(bag: any, k: string): boolean {
    return k in bag;
  }
  const runners: Array<{ "~run"(ds: any, opts?: any): void; req?: any }> = [
    { req: 1, "~run"(ds) { ds.v += this.req; } },
    { req: 2, "~run"(ds) { ds.v += this.req; } },
    { req: 3, "~run"(ds) { ds.v += this.req; } },
    { req: 4, "~run"(ds) { ds.v += this.req; } },
    { req: 5, "~run"(ds) { ds.v += this.req; } },
    { req: 6, "~run"(ds) { ds.v += this.req; } },
    { req: 7, "~run"(ds) { ds.v += this.req; } },
    { req: 8, "~run"(ds) { ds.v += this.req; } },
    { req: 9, "~run"(ds, o) { if (o && checkOpts(o, "bonus")) ds.v += o.bonus; else ds.v += this.req; } },
    { req: 10, "~run"(ds, o) { if (o && checkOpts(o, "missing")) ds.v -= 999; else ds.v += this.req; } },
  ];
  let totalV = 0;
  for (let iter = 0; iter < 15; iter++) {
    const ds = { v: 0 };
    const bag = iter % 2 === 0 ? { bonus: 20 } : { other: 1 };
    for (const r of runners) {
      r["~run"](ds, bag);
    }
    totalV += ds.v;
  }
  console.log("2 poly-leaf-in:", totalV);

  // Calling non-function on cached CallM site throws TypeError
  const badRunners: any[] = [...runners.slice(0, 3), { "~run": 123 }];
  let callmErr = "none";
  try {
    for (const r of badRunners) r["~run"]({ v: 0 });
  } catch (e: any) {
    callmErr = e.name;
  }
  console.log("2 callm-nonfn:", callmErr);
}

// 3. Array for..of fast termination, sparse holes, mutation mid-loop, break/IteratorClose, and generator suspension
{
  const sumArr = (xs: number[]) => {
    let s = 0;
    let count = 0;
    for (const x of xs) {
      s += x;
      count++;
    }
    return `${count}:${s}`;
  };
  console.log("3 dense:", sumArr([]), sumArr([7]), sumArr([1, 2, 3, 4, 5]));

  // Sparse array with hole + prototype element
  const sparse: any[] = [10, , 30];
  const protoArr: any = Object.create(Array.prototype);
  protoArr[1] = 25;
  Object.setPrototypeOf(sparse, protoArr);
  const seenSparse: any[] = [];
  for (const x of sparse) seenSparse.push(x);
  console.log("3 sparse-proto:", seenSparse.join(","));

  // Mid-loop push and mid-loop truncation
  const grow: number[] = [1, 2];
  const seenGrow: number[] = [];
  for (const x of grow) {
    seenGrow.push(x);
    if (grow.length < 4) grow.push(x + 10);
  }
  const shrink: number[] = [10, 20, 30, 40];
  const seenShrink: number[] = [];
  for (const x of shrink) {
    seenShrink.push(x);
    if (x === 20) shrink.length = 2;
  }
  console.log("3 mutate:", seenGrow.join(","), "|", seenShrink.join(","));

  // Custom iterable IteratorClose on break & throw using stack iterator record
  let closedCount = 0;
  const customIter = {
    [Symbol.iterator]() {
      let i = 0;
      return {
        next() {
          return i < 5 ? { value: ++i, done: false } : { value: undefined, done: true };
        },
        return() {
          closedCount++;
          return { value: undefined, done: true };
        },
      };
    },
  };
  const customOut: any[] = [];
  for (const x of customIter) {
    customOut.push(x);
    if (x === 2) break;
  }
  try {
    for (const x of customIter) {
      if (x === 1) throw new Error("boom");
    }
  } catch {}
  console.log("3 close:", customOut.join(","), "closed=" + closedCount);

  // Generator yielding inside array for..of (copies C-stack TsnIter2 to/from TsnGFrame2 across yields)
  function* genOver(arr: Array<{ label: string }>) {
    for (const item of arr) {
      yield item.label;
    }
  }
  const gItems = [{ label: "a" }, { label: "b" }, { label: "c" }];
  const gOut: string[] = [];
  for (const v of genOver(gItems)) gOut.push(v);
  console.log("3 gen-forof:", gOut.join(","));
}

// 4. Template tsn2_catstr, 1-part `${x}` vs `x + ""`, and 0..99 permanent integer strings
{
  const tricky = {
    valueOf() {
      return 42;
    },
    toString() {
      return "str42";
    },
  };
  const t1 = `${tricky}`; // ToString -> "str42"
  const t2 = tricky + ""; // ToPrimitive(default) -> "42"
  const t3 = "" + tricky; // ToPrimitive(default) -> "42"
  const t4 = "" + tricky + ""; // ToPrimitive(default) -> "42"
  const sOnly = "hello";
  const t5 = `${sOnly}`;
  const t6 = "" + `${sOnly}` + "";
  let symErr = "none";
  try {
    const bad = `${Symbol("no") as any}`;
    console.log(bad);
  } catch (e: any) {
    symErr = e.name;
  }
  console.log("4 tpl-vs-add:", t1, t2, t3, t4, t5, t6, symErr);

  // 0..105, -0, negative, floats through String(), template `${n}`, and (n).toString()
  const nums = [-0, 0, 1, 9, 10, 11, 42, 98, 99, 100, 101, -1, -42, 3.5, 99.25, NaN, Infinity, -Infinity];
  const formatted = nums.map((n) => {
    const a = String(n);
    const b = `${n}`;
    const c = n.toString();
    if (a !== b || a !== c) throw new Error(`mismatch for ${n}: ${a} vs ${b} vs ${c}`);
    return a;
  });
  // Check all 0..99 round-trip and compare equal to multi-part constructed strings
  for (let i = 0; i < 100; i++) {
    const s = String(i);
    const built = i < 10 ? String.fromCharCode(48 + i) : String.fromCharCode(48 + Math.floor(i / 10), 48 + (i % 10));
    if (s !== built || s.length !== built.length || Number(s) !== i) {
      throw new Error(`int100 mismatch at ${i}: ${s} vs ${built}`);
    }
  }
  console.log("4 nums:", formatted.join(","));
}

// 5. Small array literals [], [x], [x, y] (pair-bump + TSN2_ARR_NN tracking) & typeof Proxy / plain / callable
{
  const make0 = () => [];
  const make1Num = (x: number) => [x];
  const make1Obj = (x: any) => [x];
  const make2Num = (x: number, y: number) => [x, y];
  const make2Mix = (x: number, y: any) => [x, y];

  let arrAcc = 0;
  const bag: any[] = [];
  for (let i = 0; i < 20; i++) {
    const a0: any[] = make0();
    const a1 = make1Num(i);
    const a1o = make1Obj({ k: i });
    const a2 = make2Num(i, i + 1);
    const a2m = make2Mix(i, "s" + i);
    a1.push(i + 2, i + 3, i + 4, i + 5); // grow past 4-word pair-bumped buffer
    for (const n of a1) arrAcc += n;
    for (const n of a2) arrAcc += n;
    bag.push(a0.length + a1o[0].k + a2m[1].length);
  }
  const pObj = new Proxy({ a: 1 }, {});
  const pFn = new Proxy(function () { return 7; }, { apply(t, th, a) { return Reflect.apply(t, th, a) + 1; } });
  console.log(
    "5 arr-typeof:",
    arrAcc,
    bag.slice(0, 4).join(","),
    typeof {},
    typeof [],
    typeof (() => {}),
    typeof pObj,
    typeof pFn,
    pFn(),
  );
}
