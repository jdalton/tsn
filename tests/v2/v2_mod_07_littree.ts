export {};
// Literals of constants are built from a table (src/lir_lit.rs): the same objects the stores would make, new ones at
// each evaluation.
const table = { k0: { id: "m0", n: 0, tags: ["t0", "x"], cost: { a: 0.5, b: -0 } }, k1: { id: "m1", n: 1, tags: ["t1", "x"], cost: { a: 1.5, b: -1 } }, k2: { id: "m2", n: 2, tags: ["t2", "x"], cost: { a: 2.5, b: -2 } }, k3: { id: "m3", n: 3, tags: ["t3", "x"], cost: { a: 3.5, b: -3 } }, k4: { id: "m4", n: 4, tags: ["t4", "x"], cost: { a: 4.5, b: -4 } }, k5: { id: "m5", n: 5, tags: ["t5", "x"], cost: { a: 5.5, b: -5 } }, k6: { id: "m6", n: 6, tags: ["t6", "x"], cost: { a: 6.5, b: -6 } }, k7: { id: "m7", n: 7, tags: ["t7", "x"], cost: { a: 7.5, b: -7 } }, k8: { id: "m8", n: 8, tags: ["t8", "x"], cost: { a: 8.5, b: -8 } }, k9: { id: "m9", n: 9, tags: ["t9", "x"], cost: { a: 9.5, b: -9 } }, k10: { id: "m10", n: 10, tags: ["t10", "x"], cost: { a: 10.5, b: -10 } }, k11: { id: "m11", n: 11, tags: ["t11", "x"], cost: { a: 11.5, b: -11 } }, k12: { id: "m12", n: 12, tags: ["t12", "x"], cost: { a: 12.5, b: -12 } }, k13: { id: "m13", n: 13, tags: ["t13", "x"], cost: { a: 13.5, b: -13 } }, k14: { id: "m14", n: 14, tags: ["t14", "x"], cost: { a: 14.5, b: -14 } }, k15: { id: "m15", n: 15, tags: ["t15", "x"], cost: { a: 15.5, b: -15 } }, k16: { id: "m16", n: 16, tags: ["t16", "x"], cost: { a: 16.5, b: -16 } }, k17: { id: "m17", n: 17, tags: ["t17", "x"], cost: { a: 17.5, b: -17 } }, k18: { id: "m18", n: 18, tags: ["t18", "x"], cost: { a: 18.5, b: -18 } }, k19: { id: "m19", n: 19, tags: ["t19", "x"], cost: { a: 19.5, b: -19 } }, k20: { id: "m20", n: 20, tags: ["t20", "x"], cost: { a: 20.5, b: -20 } }, k21: { id: "m21", n: 21, tags: ["t21", "x"], cost: { a: 21.5, b: -21 } }, k22: { id: "m22", n: 22, tags: ["t22", "x"], cost: { a: 22.5, b: -22 } }, k23: { id: "m23", n: 23, tags: ["t23", "x"], cost: { a: 23.5, b: -23 } }, k24: { id: "m24", n: 24, tags: ["t24", "x"], cost: { a: 24.5, b: -24 } }, k25: { id: "m25", n: 25, tags: ["t25", "x"], cost: { a: 25.5, b: -25 } }, k26: { id: "m26", n: 26, tags: ["t26", "x"], cost: { a: 26.5, b: -26 } }, k27: { id: "m27", n: 27, tags: ["t27", "x"], cost: { a: 27.5, b: -27 } }, k28: { id: "m28", n: 28, tags: ["t28", "x"], cost: { a: 28.5, b: -28 } }, k29: { id: "m29", n: 29, tags: ["t29", "x"], cost: { a: 29.5, b: -29 } }, k30: { id: "m30", n: 30, tags: ["t30", "x"], cost: { a: 30.5, b: -30 } }, k31: { id: "m31", n: 31, tags: ["t31", "x"], cost: { a: 31.5, b: -31 } }, k32: { id: "m32", n: 32, tags: ["t32", "x"], cost: { a: 32.5, b: -32 } }, k33: { id: "m33", n: 33, tags: ["t33", "x"], cost: { a: 33.5, b: -33 } }, k34: { id: "m34", n: 34, tags: ["t34", "x"], cost: { a: 34.5, b: -34 } }, k35: { id: "m35", n: 35, tags: ["t35", "x"], cost: { a: 35.5, b: -35 } }, k36: { id: "m36", n: 36, tags: ["t36", "x"], cost: { a: 36.5, b: -36 } }, k37: { id: "m37", n: 37, tags: ["t37", "x"], cost: { a: 37.5, b: -37 } }, k38: { id: "m38", n: 38, tags: ["t38", "x"], cost: { a: 38.5, b: -38 } }, k39: { id: "m39", n: 39, tags: ["t39", "x"], cost: { a: 39.5, b: -39 } } };
const keys = Object.keys(table);
console.log(keys.length, keys[0], keys[39], JSON.stringify(table.k7), JSON.stringify(Object.values(table).map((m) => m.cost.a + m.cost.b)));
table.k3.tags.push("more");
table.k3.n = 99;
(table.k3.cost as any).extra = { deep: true };
console.log(JSON.stringify(table.k3), table.k4.tags.length, Object.keys(table.k4.cost).join());
function rows() {
  return [{ id: "f0", on: false, w: 0 }, { id: "f1", on: true, w: 1 }, { id: "f2", on: false, w: 2 }, { id: "f3", on: true, w: 3 }, { id: "f4", on: false, w: 4 }, { id: "f5", on: true, w: 5 }, { id: "f6", on: false, w: 6 }, { id: "f7", on: true, w: 7 }, { id: "f8", on: false, w: 8 }, { id: "f9", on: true, w: 9 }, { id: "f10", on: false, w: 10 }, { id: "f11", on: true, w: 11 }, { id: "f12", on: false, w: 12 }, { id: "f13", on: true, w: 13 }, { id: "f14", on: false, w: 14 }, { id: "f15", on: true, w: 15 }, { id: "f16", on: false, w: 16 }, { id: "f17", on: true, w: 17 }, { id: "f18", on: false, w: 18 }, { id: "f19", on: true, w: 19 }, { id: "f20", on: false, w: 20 }, { id: "f21", on: true, w: 21 }, { id: "f22", on: false, w: 22 }, { id: "f23", on: true, w: 23 }];
}
const r1 = rows(), r2 = rows();
r1[0].id = "changed";
r1.push(r1[1]);
console.log(r1 === r2, r1[0] === r2[0], r1[0].id, r2[0].id, r1.length, r2.length, r2.filter((x) => x.on).length, r2.reduce((s, x) => s + x.w, 0));
// values: every kind of constant, -0 and NaN, holes are not constants, strings outside Latin-1, lone surrogates
const odd = { a: -0, b: NaN, c: Infinity, d: null, e: undefined, f: "h\u00e9llo \u4e2d \ud83d\ude00", g: "\ud800", h: "", i: "q\"\\\n", j: 1e21, k: [], l: {}, m: [[], [[]], {}], n: [1, 2.5, -0], o: [1, 2, 3], p: [1, "x", null] };
console.log(Object.is(odd.a, -0), odd.b, odd.c, odd.d, odd.e, odd.f, odd.g.charCodeAt(0), odd.h.length, odd.i, odd.j, odd.k, odd.l, odd.m, odd.n, Object.is(odd.n[2], -0), odd.o, odd.p);
odd.o.push(0.5);
(odd.n as any[]).push("s");
odd.k.push(1 as never);
console.log(odd.o, odd.n, odd.k);
// keys: index-like ones, repeated ones (computed), __proto__ as a plain key
const ks = { b: 1, 2: "two", a: 3, 1: "one", "x-y": [1, 2, 3, 4, 5, 6, 7, 8] };
console.log(JSON.stringify(ks), Object.keys(ks).length);
const pr = { ["__proto__"]: 1, z: [1, 2, 3, 4, 5, 6, 7, 8] };
console.log(Object.keys(pr).join(), Object.getPrototypeOf(pr) === Object.prototype);
// an inner literal with another use, and one shared by a loop's literals
const inner = { shared: 1, list: [1, 2, 3, 4, 5, 6, 7, 8] };
const outer = { inner, more: [1, 2, 3, 4, 5, 6, 7, 8, 9] };
inner.shared = 2;
console.log(outer.inner === inner, outer.inner.shared);
const made: any[] = [];
for (let i = 0; i < 3; i++) made.push({ outer: [1, 2, 3, 4, 5, 6, 7, 8, 9], nested: { a: "a", b: "b" } });
made[0].outer.push(10);
made[1].nested.a = "z";
console.log(made[0].outer.length, made[1].outer.length, made[0].nested === made[1].nested, made[0].nested.a, made[1].nested.a);
// shapes shared with objects made elsewhere
const like = { id: "dyn" + made.length, n: made.length, tags: ["a"], cost: { a: 1, b: 2 } };
const all = [...Object.values(table), like];
console.log(all.map((m) => m.id + m.n + m.tags.length).join(" "));
try {
  const t = { a: [1, 2, 3, 4, 5, 6, 7, 8, 9], f: { g: "in try" } };
  if (t.a.length === 9) throw new Error(t.f.g);
} catch (e) {
  console.log((e as Error).message);
}
for (let i = 0; i < 2000; i++) JSON.stringify({ i, s: "garbage" + i });
console.log(JSON.stringify(table).length, JSON.stringify(r2).length);
