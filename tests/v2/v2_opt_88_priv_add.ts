// Private names added through the program's set cache (rt/tsn2_class.h tsn2_priv_add): the same class and name again
// takes the cached next class; everything else (a second initialization, another receiver class, a class evaluated again
// with new names, a frozen receiver) stays what it was.
class A {
  x: number;
  #a = 1;
  #b: string;
  #c: number[] = [];
  y = 7;
  #d = false;
  constructor(x: number, b: string) {
    this.x = x;
    this.#b = b;
  }
  #m(): number {
    return this.#a + this.x;
  }
  get #g(): string {
    return this.#b + this.#c.length;
  }
  sum(): string {
    this.#c.push(this.x);
    this.#d = !this.#d;
    return this.#m() + ":" + this.#g + ":" + this.#d + ":" + this.y;
  }
  static has(o: object): boolean {
    return #a in o;
  }
}
class B extends A {
  #e = "e";
  z = 3;
  e(): string {
    return this.#e + this.z + this.sum();
  }
}
let acc = "";
for (let i = 0; i < 50; i++) {
  const o = i % 3 === 0 ? new B(i, "b" + i) : new A(i, "a" + i);
  acc = o.sum() + (o instanceof B ? o.e() : "");
}
console.log(acc, A.has(new A(1, "q")), A.has({}));

// the constructor's return value replaces `this`: the derived class adds its names to whatever came back
class Ret {
  constructor(o: object) {
    return o;
  }
}
class Stamp extends Ret {
  #id = 5;
  static id(o: object): number {
    return (o as Stamp).#id;
  }
  static put(o: object): void {
    new Stamp(o);
  }
}
const shared = { k: 1 };
for (let i = 0; i < 4; i++) {
  const t = { k: i };
  Stamp.put(t);
  if (Stamp.id(t) !== 5) console.log("bad");
}
Stamp.put(shared);
try {
  Stamp.put(shared);
  console.log("no error");
} catch (e) {
  console.log((e as Error).constructor.name);
}
// a frozen object still takes a private name; so does an array and a function
const fr = Object.freeze({ a: 1 });
Stamp.put(fr);
const arr = [1, 2];
Stamp.put(arr);
const fn = function () {};
Stamp.put(fn);
console.log(Stamp.id(fr), Stamp.id(arr), Stamp.id(fn), Object.isFrozen(fr), Object.keys(fr).join(), arr.length);
try {
  Stamp.id({ k: 1 });
} catch (e) {
  console.log((e as Error).constructor.name);
}

// a class evaluated again has new names: instances of one evaluation are not instances of the other
function make(tag: string) {
  return class P {
    #t = tag;
    #n = 0;
    bump(): string {
      return this.#t + ++this.#n;
    }
    static t(o: object): string {
      return (o as P).#t;
    }
  };
}
const P1 = make("p");
const P2 = make("q");
let out = "";
for (let i = 0; i < 6; i++) {
  const a = new P1();
  const b = new P2();
  out = a.bump() + b.bump() + b.bump();
}
console.log(out, P1.t(new P1()), P2.t(new P2()));
try {
  P1.t(new P2());
} catch (e) {
  console.log((e as Error).constructor.name);
}
// many private names (past the inline slots)
class Wide {
  #p0 = 0; #p1 = 1; #p2 = 2; #p3 = 3; #p4 = 4; #p5 = 5; #p6 = 6; #p7 = 7; #p8 = 8; #p9 = 9;
  #q0 = 10; #q1 = 11; #q2 = 12; #q3 = 13; #q4 = 14; #q5 = 15; #q6 = 16; #q7 = 17; #q8 = 18; #q9 = 19;
  total(): number {
    return this.#p0 + this.#p1 + this.#p2 + this.#p3 + this.#p4 + this.#p5 + this.#p6 + this.#p7 + this.#p8 + this.#p9 +
      this.#q0 + this.#q1 + this.#q2 + this.#q3 + this.#q4 + this.#q5 + this.#q6 + this.#q7 + this.#q8 + this.#q9;
  }
}
let tot = 0;
for (let i = 0; i < 10; i++) tot += new Wide().total();
console.log(tot);
