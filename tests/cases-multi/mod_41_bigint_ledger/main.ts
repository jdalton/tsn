import { Ledger } from "./ledger.ts";
import { LIMIT, SCALE, format, parseAmount, total } from "./money.ts";

const l = new Ledger();
l.post("ann", "12.50");
l.post("bob", "-3.07");
l.post("ann", "184467440737095516.16");
l.post("cy", "99999999999999999999999999.99");
l.post("bob", "0.5");
console.log(format(l.balance("ann")), format(l.balance("bob")), format(l.balance("cy")), format(l.balance("dee")));
console.log(l.overLimit().join(" "));
console.log(l.largest().who, l.largest().cents);
console.log(total, format(total), total / SCALE, LIMIT, typeof total);
console.log(parseAmount("-0.99"), parseAmount("7"), format(-1n), format(parseAmount("-12.3")));
