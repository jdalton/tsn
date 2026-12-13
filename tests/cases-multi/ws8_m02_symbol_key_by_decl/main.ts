// WS8: a symbol-keyed member is identified by the symbol constant's declaration, not the local name it is written with:
// a renamed import is the same key, a same-named constant of another module is a different key.
import { A, kState as kA } from "./a.ts";
import { B, kState } from "./b.ts";
const a = new A();
const b = new B();
console.log(a[kA], b[kState]);
console.log(kA in a, kState in a, kA in b, kState in b);
const ua: any = a;
const ub: any = b;
console.log(ua[kA], ub[kState]);
