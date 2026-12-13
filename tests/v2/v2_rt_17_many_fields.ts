export {};
const CD = "cd";
// classes of many fields: slots inside the object (up to 64, parent classes' too) and past them; private methods; fields named twice
class A {
  k0: any = 0;
  k1: any = 1;
  k2: any = 2;
  k3: any = 3;
  k4: any = 4;
  k5: any = 5;
  k6: any = 6;
  k7: any = 7;
  k8: any = 8;
  k9: any = 9;
  k10: any = 10;
  k11: any = 11;
  k12: any = 12;
  k13: any = 13;
  k14: any = 14;
  k15: any = 15;
  k16: any = 16;
  k17: any = 17;
  k18: any = 18;
  k19: any = 19;
  k20: any = 20;
  k21: any = 21;
  k22: any = 22;
  k23: any = 23;
  k24: any = 24;
  k25: any = 25;
  k26: any = 26;
  k27: any = 27;
  k28: any = 28;
  k29: any = 29;
  #p = 1; #q = "q";
  #m1() { return this.#p; }
  #m2(x: number) { return this.#q + x; }
  get #g() { return this.k3; }
  set #g(v: any) { this.k3 = v; }
  go() { this.#g = this.#m1() + 1; this.#p++; return [this.#g, this.#m2(5), this.#p].join(); }
  has(x: any) { return #m1 in x; }
}
class B extends A {
  k30: any = 30;
  k31: any = 31;
  k32: any = 32;
  k33: any = 33;
  k34: any = 34;
  k35: any = 35;
  k36: any = 36;
  k37: any = 37;
  k38: any = 38;
  k39: any = 39;
  k40: any = 40;
  k41: any = 41;
  k42: any = 42;
  k43: any = 43;
  k44: any = 44;
  k45: any = 45;
  k46: any = 46;
  k47: any = 47;
  k48: any = 48;
  k49: any = 49;
  k50: any = 50;
  k51: any = 51;
  k52: any = 52;
  k53: any = 53;
  k54: any = 54;
  k55: any = 55;
  k56: any = 56;
  k57: any = 57;
  k58: any = 58;
  k59: any = 59;
  k1: any = "again";
  constructor(public k60: any, readonly k61: any) { super(); this.k2 = "B" + k60; }
}
class C extends B {
  k62: any = 62;
  k63: any = 63;
  k64: any = 64;
  k65: any = 65;
  k66: any = 66;
  k67: any = 67;
  k68: any = 68;
  k69: any = 69;
  k70: any = 70;
  k71: any = 71;
  k72: any = 72;
  k73: any = 73;
  k74: any = 74;
  [CD] = 1; "e f" = 2; 7 = 3;
  late?: any;
}
class D extends C {}
function Old(this: any, n: number) { this.n = n; this.m = n + 1; if (n > 3) { this.big = true; } }
for (let r = 0; r < 3; r++) {
  const o: any[] = [new A(), new B(1, 2), new C(3, 4), new D(5, 6), new (Old as any)(r + 2)];
  for (const x of o) {
    x.added = r; x["extra" + r] = { r };
    const ks = Object.keys(x);
    let s = 0;
    for (const k of ks) if (typeof x[k] === "number") s += x[k];
    console.log(x.constructor.name, ks.length, ks.slice(-6).join(), s, x.k1, x.k2, x.k59, x.k61, x.k74, x.cd, x["e f"], x[7], x instanceof A ? x.go() + x.has(x) + x.has({}) : "");
    for (let i = 0; i < 75; i += 4) if (("k" + i) in x) x["k" + i] = -i;
    x.late = [1]; delete x.added;
    console.log(JSON.stringify(x).length, x.late, x["extra" + r].r, "added" in x);
  }
}
class N { constructor(public next: N | null, public v: number) {} }
let l: N | null = null;
for (let i = 0; i < 50; i++) l = new N(l, i);
let t = 0; for (let x = l; x; x = x.next) t += x.v;
console.log(t);
