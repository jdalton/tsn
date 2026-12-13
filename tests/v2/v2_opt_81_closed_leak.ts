// tsn-opt: -seal
// (changes built-ins in ways the compiler does not see: sealed by default, rt/tsn2_closed.h; this test covers the old inference)
export {};
// Closed world for the built-in prototypes (opt closed): once a built-in prototype goes somewhere other than straight to
// a property access (an argument, a stored value, a return value) or a function returning one is read as a value, any
// unknown receiver may be one again: these writes through unknown values must be seen by every object.
const reg: any = {
  put(k: string, v: unknown) {
    (this as any)[k] = v;
  },
};
(globalThis as any).__reg = reg;
const sink: any = (globalThis as any).__reg;
sink.put("alpha", 1);
function poison(o: any, k: string) {
  o[k] = "x-" + k;
}
const protos: any[] = [Object.prototype];
poison(protos[0], "q1");
console.log(({} as any).q1, ({ a: 1 } as any).alpha);
const hold = { p: Array.prototype as any };
hold.p.q2 = 2;
console.log(([] as any).q2);
function getp(): any {
  return String.prototype;
}
getp().q3 = 3;
console.log(("s" as any).q3);
const gp = Object.getPrototypeOf;
(gp(1) as any).q4 = 4;
console.log((7 as any).q4);
const d = Object.getOwnPropertyDescriptor(Boolean, "prototype")!;
d.value.q5 = 5;
console.log((true as any).q5);
const plain: any = { a: 1 };
console.log(plain.q1, JSON.stringify(plain));
