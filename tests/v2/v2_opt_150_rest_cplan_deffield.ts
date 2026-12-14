// Edge-case verification for copy plans with excluded keys, empty-object spread,
// digit-prefixed non-index keys, and tsn2_def_field inline overwrite cache.

// 1. Plain rest destructuring: excluded absent vs present (exercises exmask=0 & exmask!=0 plans)
for (let i = 0; i < 10; i++) {
  const s1: any = { kind: "running", sinceSeq: i, phase: "thinking", lastEventAt: i * 10 };
  const { adapterQueue, inputAdmission, ...core } = s1;
  const { phase, ...noPhase } = s1;
  const updated = { ...core, lastEventAt: i * 100, extra: i };
  if (i === 9) {
    console.log("1a:", JSON.stringify(core), Object.keys(core).join(","));
    console.log("1b:", JSON.stringify(noPhase), Object.keys(noPhase).join(","));
    console.log("1c:", JSON.stringify(updated), Object.keys(updated).join(","));
  }
}

// 2. Conditional empty-object spread
for (let i = 0; i < 10; i++) {
  const o = {
    ...({ a: 1 }),
    ...(i % 2 === 0 ? {} : { b: 2 }),
    ...({}),
    ...(i > 5 ? { c: 3 } : {}),
    a: i + 10,
  };
  if (i === 4 || i === 7) console.log("2:", i, JSON.stringify(o), Object.keys(o).join(","));
}

// 3. Excluded getter MUST NOT fire; non-excluded getter MUST fire
let log: string[] = [];
const withGetters: any = {};
Object.defineProperty(withGetters, "skip", {
  enumerable: true,
  get() { log.push("skip"); return 1; },
});
Object.defineProperty(withGetters, "keep", {
  enumerable: true,
  get() { log.push("keep"); return 2; },
});
withGetters.plain = 3;
const { skip: _s, ...kept } = withGetters;
console.log("3:", log.join(","), JSON.stringify(kept));

// 4. Symbols: excluded symbol omitted, non-excluded symbol copied
const symA = Symbol("a");
const symB = Symbol("b");
const symObj: any = { x: 1, [symA]: 10, y: 2, [symB]: 20 };
const { [symA]: _sa, ...symRest } = symObj;
console.log("4:", Object.keys(symRest).join(","), symRest[symA], symRest[symB]);

// 5. Digit-prefixed non-index keys vs canonical array index keys (order must match Node)
const uuidObj: any = { z: 1, "0a1b": 2, "123abc": 3, a: 4 };
const { z: _z, ...uuidRest } = uuidObj;
console.log("5a:", Object.keys(uuidRest).join(","), JSON.stringify(uuidRest));

const idxObj: any = { z: 1, "10": 10, "2": 2, "0": 0, a: 4 };
const { "2": _two, ...idxRest } = idxObj;
console.log("5b:", Object.keys(idxRest).join(","), JSON.stringify(idxRest));

// 6. Dictionary-mode object (after delete) spread & rest
const dict: any = { a: 1, b: 2, c: 3, d: 4 };
delete dict.b;
dict.e = 5;
const { c: _c, ...dictRest } = dict;
console.log("6:", Object.keys(dictRest).join(","), JSON.stringify(dictRest));

// 7. Computed key with side effect on excluded + __proto__ data property
const protoSrc: any = JSON.parse('{"__proto__": {"polluted": 1}, "x": 42}');
const { missing: _m, ...protoRest } = protoSrc;
console.log("7:", Object.prototype.hasOwnProperty.call(protoRest, "__proto__"), protoRest.x, ({} as any).polluted);

// 8. Class field / post-spread overwrite on read-only & non-configurable properties (must not bypass)
const target: any = { x: 1 };
Object.defineProperty(target, "ro", { value: 5, writable: false, enumerable: true, configurable: true });
const ov = { ...target, ro: 99, x: 77 };
console.log("8:", ov.ro, ov.x, Object.getOwnPropertyDescriptor(ov, "ro")?.writable);
