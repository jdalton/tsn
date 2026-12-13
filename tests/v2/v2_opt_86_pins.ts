export {};
// Pins (src/pins.rs, rt/tsn2_gwatch.h): after a write the solve cannot follow (a computed key on a value read with an
// unknown key: it may be a built-in prototype), String.prototype's natives, Math's functions and the global bindings stay
// known because main pins them. What a pin must not change: objects that inherit a pinned method may still give
// themselves their own; the descriptor still says writable; writes the solve sees by name are not pinned and take effect.
const keys = JSON.parse('["a", "b", "c"]') as string[];
const src: any = JSON.parse('{"a": {"b": 1}}');
// a computed-key read of an unknown object, then a computed-key write to what it gave: the built-in facts are lost
const t: any = src[keys[0]] ?? {};
t[keys[1]] = 2;
t[keys[2]] = 3;
console.log(JSON.stringify(src));

// strings: the natives, called on proven strings
function scan(s: string): number {
  let n = 0;
  for (let i = 0; i < s.length; i++) if (s.charCodeAt(i) === 0x61) n++;
  return n + s.indexOf("c") + (s.startsWith("ab") ? 100 : 0) + (s.includes("zz") ? 1000 : 0);
}
const word = "ab" + "cabc".repeat(2);
console.log(scan(word), word.slice(1, 4), word.substring(2), word.toUpperCase(), word.charAt(3), word.at(-1));
console.log(word.split("c").length, word.replace("a", "A"), word.padStart(12, "-"), word.trim().endsWith("c"), word.lastIndexOf("a"));

// Math and the global bindings
const xs = [1.5, -2.5, 3.25];
let m = 0;
for (const x of xs) m += Math.floor(x) + Math.max(x, 0) + Math.abs(x) + Math.trunc(x);
console.log(m, Math.round(2.5), parseInt("42px"), parseFloat("1.5e1"), Number("7") + 1, String(12).length, isNaN(Number("x")), Array.isArray(xs));
console.log(JSON.stringify({ k: Object.keys({ p: 1, q: 2 }) }), isFinite(1 / 0), Math.pow(2, 10), Math.pow(1, Infinity), Math.round(-0.5));
console.log(String.fromCharCode(72, 105), Number.isInteger(2.0), typeof Date.now(), JSON.parse("[1, 2]").length, Boolean(""), Object.values({ a: 3 }).join());
console.log(String({ toString() { return "via toString"; } }), Number({ valueOf() { return 5; } }) + 1, parseInt("ff", 16));

// an object that inherits a pinned method gives itself its own (OrdinarySet: the pin is read-only only for String.prototype;
// computed keys, so that the solve does not see these names written and keeps them pinned)
const kTrim = ["tr", "im"].join(""), kSlice = ["sl", "ice"].join(""), kSplit = ["sp", "lit"].join("");
const w: any = new String(" abc ");
w[kTrim] = () => "own trim";
console.log(w.trim(), " abc ".trim());
const o: any = Object.create(String.prototype);
o[kSlice] = function () { return "own slice"; };
console.log(o.slice(), Object.prototype.hasOwnProperty.call(o, kSlice), "abc".slice(1));
const r = Reflect.set(Object.create(String.prototype), kSplit, 5);
console.log(r, "a,b".split(",").length);

// the descriptor of a pinned method is the built-in one
const d = Object.getOwnPropertyDescriptor(String.prototype, kTrim)!;
console.log(d.writable, d.enumerable, d.configurable, typeof d.value);
const gd = Object.getOwnPropertyDescriptor(globalThis, "Math")!;
console.log(gd.writable, gd.enumerable, gd.configurable);

// writes by name: the solve sees them, those keys are not pinned
(String.prototype as any).padEnd = function () { return "padEnd replaced"; };
console.log("x".padEnd(4));
(globalThis as any).isFinite = () => "isFinite replaced";
console.log(isFinite(1));
(Math as any).ceil = () => "ceil replaced";
console.log(Math.ceil(1.2));
