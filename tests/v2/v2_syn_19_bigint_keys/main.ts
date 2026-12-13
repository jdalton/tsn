export {};
import { o, K } from "bigkeys";
console.log(o, Object.keys(o));
console.log(o["16"], o[5], o["123456789012345678901234567890"]);
console.log(new K()[7]());
