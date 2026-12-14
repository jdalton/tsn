import "./local.ts";
import { A } from "./a.ts";
import { B } from "./b.ts";
const a = new A(), b = new B(), x = a.check(b), y = b.check(a);
console.log(x(), y(), A.test(a), B.test(a), B.test(b), A.test(b));
