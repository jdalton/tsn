// os: totalmem / freemem / uptime / loadavg / getPriority / setPriority, and util.isDeepStrictEqual.
// The memory, uptime and load numbers change between the two runs, so what is printed about them is their shape and what
// relates them (total memory is the machine's, free memory is at most that, the load average has three numbers).
// isDeepStrictEqual is the comparison assert.deepStrictEqual uses; the interesting cases are the ones where strict deep
// equality differs from === and from a structural JSON comparison (prototypes, boxed values, NaN, -0, Map/Set/Date/RegExp/Error).
import { totalmem, freemem, uptime, loadavg, getPriority, setPriority } from "node:os";
import { isDeepStrictEqual } from "node:util";

function errText(f: () => unknown): string {
  try {
    f();
    return "<no throw>";
  } catch (e) {
    const err = e as Error & { code?: string };
    return String(err) + " | name=" + err.name + " | code=" + String(err.code);
  }
}

// ---- memory and time ----
const total = totalmem();
const free = freemem();
console.log("totalmem:", typeof total, Number.isInteger(total), total > 0);
console.log("freemem:", typeof free, Number.isInteger(free), free > 0, free <= total);
console.log("same call twice is stable:", totalmem() === total);
const up = uptime();
console.log("uptime:", typeof up, up > 0, Number.isFinite(up));
const load = loadavg();
console.log("loadavg:", load.length, load.every((v) => typeof v === "number" && v >= 0 && Number.isFinite(v)));

// ---- priority ----
const prio = getPriority();
console.log("getPriority:", typeof prio, Number.isInteger(prio), prio >= -20 && prio <= 19);
setPriority(prio);
console.log("setPriority to the same value ok:", getPriority() === prio);
console.log("getPriority(pid):", getPriority(process.pid) === prio);
console.log("getPriority(0):", getPriority(0) === prio);
console.log("bad priority:", errText(() => setPriority(100)));
console.log("bad priority negative:", errText(() => setPriority(-21)));
console.log("fractional priority:", errText(() => setPriority(1.5)));
console.log("priority as pid:", errText(() => getPriority(2 ** 22 + 12345)));
console.log("setPriority(pid, prio):", errText(() => { setPriority(2 ** 22 + 12345, prio); }));

// ---- util.isDeepStrictEqual ----
const eq = (a: unknown, b: unknown): string => (isDeepStrictEqual(a, b) ? "same" : "different");
console.log("primitives:", eq(1, 1), eq(1, "1"), eq("a", "a"), eq(null, null), eq(null, undefined), eq(true, true));
console.log("NaN:", eq(NaN, NaN), "zero:", eq(0, -0), "Infinity:", eq(Infinity, Infinity));
console.log("arrays:", eq([1, 2, 3], [1, 2, 3]), eq([1, 2], [1, 2, 3]), eq([1, [2, [3]]], [1, [2, [3]]]));
console.log("objects:", eq({ a: 1, b: { c: 2 } }, { a: 1, b: { c: 2 } }), eq({ a: 1 }, { a: 2 }), eq({ a: 1 }, { a: 1, b: 2 }));
console.log("key order:", eq({ a: 1, b: 2 }, { b: 2, a: 1 }));
// (an instance of a class defined in this program cannot be handed to isDeepStrictEqual: the parameter is `unknown`, and a class
// instance has no dynamic-value representation — that stop is listed in docs/REPORT-nodeapi2.md)
const buf = Buffer.from("abc");
console.log("buffers:", eq(buf, Buffer.from("abc")), eq(buf, Buffer.from("abd")), eq(new Uint8Array([1, 2]), new Uint8Array([1, 2])));
console.log("uint8 vs buffer:", eq(new Uint8Array([97, 98, 99]), Buffer.from("abc")));
console.log("maps:", eq(new Map([["a", 1]]), new Map([["a", 1]])), eq(new Map([["a", 1]]), new Map([["b", 1]])));
const key1 = { k: 1 };
console.log("map object keys:", eq(new Map([[key1, "v"]]), new Map([[key1, "v"]])), eq(new Map([[key1, "v"]]), eq(new Map([[key1, "v"]]), new Map([[key1, "v"]])) ? new Map([[key1, "v"]]) : new Map()));
console.log("sets:", eq(new Set([1, 2]), new Set([2, 1])), eq(new Set([1, 2]), new Set([1, 2, 3])));
console.log("dates:", eq(new Date(1000), new Date(1000)), eq(new Date(1000), new Date(2000)));
console.log("regexps:", eq(/ab/g, /ab/g), eq(/ab/g, /ab/i));
console.log("errors:", eq(new Error("x"), new Error("x")), eq(new TypeError("x"), new Error("x")));
const fn = (): number => 1;
console.log("functions:", eq(fn, fn), eq(fn, (): number => 1));
console.log("undefined args:", eq(undefined, undefined), eq({}, undefined));
