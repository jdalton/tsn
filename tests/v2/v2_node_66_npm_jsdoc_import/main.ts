export {};
import { parse, probe, setLate } from "css";
console.log(parse('url("a.css")'), parse("none"));
console.log(probe());
try { setLate(); } catch (e) { console.log(String(e)); }
(globalThis as any).late = 0;
setLate();
console.log((globalThis as any).late);
