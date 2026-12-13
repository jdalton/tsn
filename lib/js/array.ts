// Array.prototype methods that take a callback, written in TypeScript (docs/design-v2-ir.md §8.5, docs/REPORT-v2inl.md):
// compiled with the program, so a call on a proven array is inlined and specialized like user code (the callback too).
// ECMA-262 23.1.3 step by step; the abstract operations TypeScript cannot express are natives (rt/tsn2_js.h).
// Runs before the program (src/nodelib.rs BOOTSTRAP). Written to specialize well: indexed loops, no `arguments`, no
// closure made per call; `__tsn2_call3/4(f, thisArg, ...)` is [[Call]] with an explicit this (src/mir.rs).
export {};
declare function __tsn2_js_this(t: unknown, name: string): any;
declare function __tsn2_js_len(o: unknown): number;
declare function __tsn2_js_has(o: unknown, k: number): boolean;
declare function __tsn2_js_not_callable(f: unknown): never;
declare function __tsn2_js_reduce_empty(): never;
declare function __tsn2_js_species_create(o: unknown, len: number): any;
declare function __tsn2_js_define(a: unknown, k: number, v: unknown): void;
declare function __tsn2_js_is_array(v: unknown): boolean;
declare function __tsn2_js_install_array(methods: unknown, lengths: unknown): void;
declare function __tsn2_call3(f: unknown, t: unknown, a: unknown, b: unknown, c: unknown): any;
declare function __tsn2_call4(f: unknown, t: unknown, a: unknown, b: unknown, c: unknown, d: unknown): any;

const methods = {
  // 23.1.3.21
  map(this: unknown, callbackfn: unknown, thisArg: unknown): unknown {
    const O = __tsn2_js_this(this, "map");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    const A = __tsn2_js_species_create(O, len);
    for (let k = 0; k < len; k++) {
      if (__tsn2_js_has(O, k)) __tsn2_js_define(A, k, __tsn2_call3(callbackfn, thisArg, O[k], k, O));
    }
    return A;
  },
  // 23.1.3.10
  filter(this: unknown, callbackfn: unknown, thisArg: unknown): unknown {
    const O = __tsn2_js_this(this, "filter");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    const A = __tsn2_js_species_create(O, 0);
    let to = 0;
    for (let k = 0; k < len; k++) {
      if (__tsn2_js_has(O, k)) {
        const v = O[k];
        if (__tsn2_call3(callbackfn, thisArg, v, k, O)) {
          __tsn2_js_define(A, to, v);
          to++;
        }
      }
    }
    return A;
  },
  // 23.1.3.15
  forEach(this: unknown, callbackfn: unknown, thisArg: unknown): undefined {
    const O = __tsn2_js_this(this, "forEach");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    for (let k = 0; k < len; k++) {
      if (__tsn2_js_has(O, k)) __tsn2_call3(callbackfn, thisArg, O[k], k, O);
    }
    return undefined;
  },
  // 23.1.3.24 (`initialValue` present = passed, even as undefined: hence the rest parameter)
  reduce(this: unknown, callbackfn: unknown, ...initialValue: unknown[]): unknown {
    const O = __tsn2_js_this(this, "reduce");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    // two loops: the accumulator starts as the initial value or as the first present element, never as undefined
    if (initialValue.length > 0) {
      let acc = initialValue[0];
      for (let k = 0; k < len; k++) {
        if (__tsn2_js_has(O, k)) acc = __tsn2_call4(callbackfn, undefined, acc, O[k], k, O);
      }
      return acc;
    }
    let k = 0;
    while (k < len && !__tsn2_js_has(O, k)) k++;
    if (k >= len) __tsn2_js_reduce_empty();
    let acc = O[k];
    for (k++; k < len; k++) {
      if (__tsn2_js_has(O, k)) acc = __tsn2_call4(callbackfn, undefined, acc, O[k], k, O);
    }
    return acc;
  },
  // 23.1.3.25
  reduceRight(this: unknown, callbackfn: unknown, ...initialValue: unknown[]): unknown {
    const O = __tsn2_js_this(this, "reduceRight");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    if (initialValue.length > 0) {
      let acc = initialValue[0];
      for (let k = len - 1; k >= 0; k--) {
        if (__tsn2_js_has(O, k)) acc = __tsn2_call4(callbackfn, undefined, acc, O[k], k, O);
      }
      return acc;
    }
    let k = len - 1;
    while (k >= 0 && !__tsn2_js_has(O, k)) k--;
    if (k < 0) __tsn2_js_reduce_empty();
    let acc = O[k];
    for (k--; k >= 0; k--) {
      if (__tsn2_js_has(O, k)) acc = __tsn2_call4(callbackfn, undefined, acc, O[k], k, O);
    }
    return acc;
  },
  // 23.1.3.9 / .10 / .11 / .12: every index is visited (holes read as what [[Get]] gives)
  find(this: unknown, predicate: unknown, thisArg: unknown): unknown {
    const O = __tsn2_js_this(this, "find");
    const len = __tsn2_js_len(O);
    if (typeof predicate !== "function") __tsn2_js_not_callable(predicate);
    for (let k = 0; k < len; k++) {
      const v = O[k];
      if (__tsn2_call3(predicate, thisArg, v, k, O)) return v;
    }
    return undefined;
  },
  findIndex(this: unknown, predicate: unknown, thisArg: unknown): number {
    const O = __tsn2_js_this(this, "findIndex");
    const len = __tsn2_js_len(O);
    if (typeof predicate !== "function") __tsn2_js_not_callable(predicate);
    for (let k = 0; k < len; k++) {
      if (__tsn2_call3(predicate, thisArg, O[k], k, O)) return k;
    }
    return -1;
  },
  findLast(this: unknown, predicate: unknown, thisArg: unknown): unknown {
    const O = __tsn2_js_this(this, "findLast");
    const len = __tsn2_js_len(O);
    if (typeof predicate !== "function") __tsn2_js_not_callable(predicate);
    for (let k = len - 1; k >= 0; k--) {
      const v = O[k];
      if (__tsn2_call3(predicate, thisArg, v, k, O)) return v;
    }
    return undefined;
  },
  findLastIndex(this: unknown, predicate: unknown, thisArg: unknown): number {
    const O = __tsn2_js_this(this, "findLastIndex");
    const len = __tsn2_js_len(O);
    if (typeof predicate !== "function") __tsn2_js_not_callable(predicate);
    for (let k = len - 1; k >= 0; k--) {
      if (__tsn2_call3(predicate, thisArg, O[k], k, O)) return k;
    }
    return -1;
  },
  // 23.1.3.29 / 23.1.3.6
  some(this: unknown, callbackfn: unknown, thisArg: unknown): boolean {
    const O = __tsn2_js_this(this, "some");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    for (let k = 0; k < len; k++) {
      if (__tsn2_js_has(O, k) && __tsn2_call3(callbackfn, thisArg, O[k], k, O)) return true;
    }
    return false;
  },
  every(this: unknown, callbackfn: unknown, thisArg: unknown): boolean {
    const O = __tsn2_js_this(this, "every");
    const len = __tsn2_js_len(O);
    if (typeof callbackfn !== "function") __tsn2_js_not_callable(callbackfn);
    for (let k = 0; k < len; k++) {
      if (__tsn2_js_has(O, k) && !__tsn2_call3(callbackfn, thisArg, O[k], k, O)) return false;
    }
    return true;
  },
  // 23.1.3.14 (FlattenIntoArray with depth 1 and a mapper)
  flatMap(this: unknown, mapperFunction: unknown, thisArg: unknown): unknown {
    const O = __tsn2_js_this(this, "flatMap");
    const len = __tsn2_js_len(O);
    if (typeof mapperFunction !== "function") __tsn2_js_not_callable(mapperFunction);
    const A = __tsn2_js_species_create(O, 0);
    let to = 0;
    for (let k = 0; k < len; k++) {
      if (!__tsn2_js_has(O, k)) continue;
      const e = __tsn2_call3(mapperFunction, thisArg, O[k], k, O);
      if (__tsn2_js_is_array(e)) {
        const n = __tsn2_js_len(e);
        for (let j = 0; j < n; j++) {
          if (__tsn2_js_has(e, j)) {
            __tsn2_js_define(A, to, e[j]);
            to++;
          }
        }
      } else {
        __tsn2_js_define(A, to, e);
        to++;
      }
    }
    return A;
  },
};
__tsn2_js_install_array(methods, {
  map: 1, filter: 1, forEach: 1, reduce: 1, reduceRight: 1, find: 1, findIndex: 1, findLast: 1, findLastIndex: 1, some: 1, every: 1, flatMap: 1,
});
