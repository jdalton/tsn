// entry contracts (src/predict_contract.rs, on by default; TSN_V2_CONTRACT=off) on wide classes: inline capacity 64 at most
// (rt/tsn2_class.h tsn2_inst_cap), slots 63.. out of line; a class of exactly 64 keys stays inline
class Wide {
  #f0 = 0;
  f1 = 1;
  f2 = 2;
  #f3 = 3;
  f4 = 4;
  f5 = 5;
  #f6 = 6;
  f7 = 7;
  f8 = 8;
  #f9 = 9;
  f10 = 10;
  f11 = 11;
  #f12 = 12;
  f13 = 13;
  f14 = 14;
  #f15 = 15;
  f16 = 16;
  f17 = 17;
  #f18 = 18;
  f19 = 19;
  f20 = 20;
  #f21 = 21;
  f22 = 22;
  f23 = 23;
  #f24 = 24;
  f25 = 25;
  f26 = 26;
  #f27 = 27;
  f28 = 28;
  f29 = 29;
  #f30 = 30;
  f31 = 31;
  f32 = 32;
  #f33 = 33;
  f34 = 34;
  f35 = 35;
  #f36 = 36;
  f37 = 37;
  f38 = 38;
  #f39 = 39;
  f40 = 40;
  f41 = 41;
  #f42 = 42;
  f43 = 43;
  f44 = 44;
  #f45 = 45;
  f46 = 46;
  f47 = 47;
  #f48 = 48;
  f49 = 49;
  f50 = 50;
  #f51 = 51;
  f52 = 52;
  f53 = 53;
  #f54 = 54;
  f55 = 55;
  f56 = 56;
  #f57 = 57;
  f58 = 58;
  f59 = 59;
  #f60 = 60;
  f61 = 61;
  f62 = 62;
  #f63 = 63;
  f64 = 64;
  f65 = 65;
  #f66 = 66;
  f67 = 67;
  f68 = 68;
  #f69 = 69;
  sum(): number {
    return this.#f0 + this.f1 + this.#f30 + this.f31 + this.f32 + this.f61 + this.f62 + this.#f63 + this.f64 + this.#f69;
  }
  bump(k: number): void {
    this.#f0 += k;
    this.f1 += k;
    this.#f30 += k;
    this.f31 += k;
    this.f32 += k;
    this.f61 += k;
    this.f62 += k;
    this.#f63 += k;
    this.f64 += k;
    this.#f69 += k;
  }
}
class Exact {
  f0 = 0;
  f1 = 1;
  f2 = 2;
  f3 = 3;
  f4 = 4;
  f5 = 5;
  f6 = 6;
  f7 = 7;
  f8 = 8;
  f9 = 9;
  f10 = 10;
  f11 = 11;
  f12 = 12;
  f13 = 13;
  f14 = 14;
  f15 = 15;
  f16 = 16;
  f17 = 17;
  f18 = 18;
  f19 = 19;
  f20 = 20;
  f21 = 21;
  f22 = 22;
  f23 = 23;
  f24 = 24;
  f25 = 25;
  f26 = 26;
  f27 = 27;
  f28 = 28;
  f29 = 29;
  f30 = 30;
  f31 = 31;
  f32 = 32;
  f33 = 33;
  f34 = 34;
  f35 = 35;
  f36 = 36;
  f37 = 37;
  f38 = 38;
  f39 = 39;
  f40 = 40;
  f41 = 41;
  f42 = 42;
  f43 = 43;
  f44 = 44;
  f45 = 45;
  f46 = 46;
  f47 = 47;
  f48 = 48;
  f49 = 49;
  f50 = 50;
  f51 = 51;
  f52 = 52;
  f53 = 53;
  f54 = 54;
  f55 = 55;
  f56 = 56;
  f57 = 57;
  f58 = 58;
  f59 = 59;
  f60 = 60;
  f61 = 61;
  f62 = 62;
  f63 = 63;
  sum(): number {
    return this.f0 + this.f1 + this.f30 + this.f31 + this.f32 + this.f61 + this.f62 + this.f63 + this.f63;
  }
  bump(k: number): void {
    this.f0 += k;
    this.f1 += k;
    this.f30 += k;
    this.f31 += k;
    this.f32 += k;
    this.f61 += k;
    this.f62 += k;
    this.f63 += k;
    this.f63 += k;
  }
}
class Under {
  f0 = 0;
  f1 = 1;
  f2 = 2;
  f3 = 3;
  f4 = 4;
  f5 = 5;
  f6 = 6;
  f7 = 7;
  f8 = 8;
  f9 = 9;
  f10 = 10;
  f11 = 11;
  f12 = 12;
  f13 = 13;
  f14 = 14;
  f15 = 15;
  f16 = 16;
  f17 = 17;
  f18 = 18;
  f19 = 19;
  f20 = 20;
  f21 = 21;
  f22 = 22;
  f23 = 23;
  f24 = 24;
  f25 = 25;
  f26 = 26;
  f27 = 27;
  f28 = 28;
  f29 = 29;
  f30 = 30;
  f31 = 31;
  f32 = 32;
  f33 = 33;
  f34 = 34;
  f35 = 35;
  f36 = 36;
  f37 = 37;
  f38 = 38;
  f39 = 39;
  f40 = 40;
  f41 = 41;
  f42 = 42;
  f43 = 43;
  f44 = 44;
  f45 = 45;
  f46 = 46;
  f47 = 47;
  f48 = 48;
  f49 = 49;
  f50 = 50;
  f51 = 51;
  f52 = 52;
  f53 = 53;
  f54 = 54;
  f55 = 55;
  f56 = 56;
  f57 = 57;
  f58 = 58;
  f59 = 59;
  f60 = 60;
  f61 = 61;
  f62 = 62;
  sum(): number {
    return this.f0 + this.f1 + this.f30 + this.f31 + this.f32 + this.f61 + this.f62 + this.f62;
  }
  bump(k: number): void {
    this.f0 += k;
    this.f1 += k;
    this.f30 += k;
    this.f31 += k;
    this.f32 += k;
    this.f61 += k;
    this.f62 += k;
    this.f62 += k;
  }
}
class Wider extends Wide {
  g0 = 'a';
  g1 = 'b';
  tag(): string {
    return this.g0 + this.g1 + this.sum();
  }
}
const xs: any[] = [new Wide(), new Exact(), new Under(), new Wider()];
(globalThis as any).keep = xs; // escapes: the methods' `this` is unknown to the solver
for (let r = 0; r < 50; r++) for (const x of xs) x.bump(r % 3);
for (const x of xs) console.log(x.constructor.name, x.sum());
const late: any = new Exact();
late.extra = 1; // a 65th key: the instance overflows, its slot 63 moves out of line
for (let r = 0; r < 3; r++) { late.bump(1); console.log(late.sum(), late.f63, late.extra); }
const w = new Wider();
for (let r = 0; r < 3; r++) console.log(w.tag());
