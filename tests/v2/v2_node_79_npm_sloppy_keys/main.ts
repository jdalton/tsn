// Ordinary functions of sloppy code have own `arguments` and `caller`.
import { list } from "sloppykeys";
for (const f of list) console.log(f.name, Object.getOwnPropertyNames(f));
const f = list[0] as any;
console.log(f.arguments, f.caller, Object.getOwnPropertyDescriptor(f, "arguments"), Object.prototype.hasOwnProperty.call(f, "caller"));
