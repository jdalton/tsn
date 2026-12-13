export {};
// charCodeAt / String.fromCharCode at sites of unknown receiver: flat strings, ropes (flattened or not), substrings, indexes out
// of range or not integers, a method that is replaced later, a getter, String.fromCharCode replaced
function scan(text: any) {
  let pos = 0, sum = 0, out = "";
  const next = () => text.charCodeAt(pos++);
  while (pos < text.length) { const c = next(); sum = (sum * 31 + c) | 0; if (c < 128 && pos % 7 === 0) out += String.fromCharCode(c); }
  return [sum, out.length, out.slice(0, 20)];
}
const parts: string[] = [];
for (let i = 0; i < 200; i++) parts.push("line " + i + " {\"k\": [1, 2, 3]} ā");
const rope: any = parts.join("\n");
const flat = "plain ascii text, nothing else";
console.log(scan(flat), scan(rope), scan(rope), scan(rope.slice(100, 3000)), scan(("x".repeat(600) + "y".repeat(600)).substring(5, 1100)));
let r2: any = "a".repeat(300); r2 = r2 + "b".repeat(300); r2 = r2 + "Ω";
console.log(scan(r2), r2.charCodeAt(599), r2.charCodeAt(600));
const s: any = "héllo";
for (const i of [0, 1, 4, 5, -1, 1.7, -0.5, NaN, Infinity, "2", null, undefined, true, {}, [3]] as any[]) console.log(String(i), s.charCodeAt(i), rope.charCodeAt(i));
const F: any = String;
for (const v of [65, 0x10041, -1, 65.9, NaN, "66", true, null, 0xD83D, 1e10] as any[]) console.log(JSON.stringify(F.fromCharCode(v)), F.fromCharCode(v).length);
console.log(F.fromCharCode(), F.fromCharCode(72, 105), F.fromCharCode({ valueOf() { return 0x263A; } }));
function cc(x: any, i: any) { return x.charCodeAt(i); }
const tc = (f: () => any) => { try { return f(); } catch (e: any) { return e.name + ": " + e.message; } };
console.log(cc("abc", 1), tc(() => cc(["q"], 0)), tc(() => cc({ charCodeAt: (i: number) => i * 2 }, 21)), tc(() => cc(5, 0)), tc(() => cc(null, 0)));
const orig = String.prototype.charCodeAt;
(String.prototype as any).charCodeAt = function (this: string, i: number) { return -orig.call(this, i); };
console.log(scan(flat)[0], cc("abc", 1));
Object.defineProperty(String.prototype, "charCodeAt", { get() { console.log("getter"); return orig; }, configurable: true });
console.log(cc("abc", 2));
Object.defineProperty(String.prototype, "charCodeAt", { value: orig, writable: true, configurable: true });
console.log(cc("abc", 0), scan(flat)[0]);
const ofc = String.fromCharCode;
(String as any).fromCharCode = (c: number) => "<" + c + ">";
console.log(scan(flat)[2]);
(String as any).fromCharCode = ofc;
console.log(scan(flat)[2]);
// substring / slice of two arguments at sites of unknown receiver
function sub(x: any, a: any, b: any) { return [x.substring(a, b), x.slice(a, b)]; }
let pi = 0;
function sl(x: any, a: any, b: any) { return x.slice(a, b); }
function sub2(x: any) { const r = x.substring(pi, pi + 3); pi++; return r; }
for (const [a, b] of [[1, 3], [3, 1], [-2, 2], [2, -2], [NaN, 2], [1.9, 4.2], [0, Infinity], [-Infinity, 5], ["1", "3"], [undefined, 2], [1, undefined], [null, 2]] as any[])
  console.log(JSON.stringify([a, b]), sub("hello world", a, b), sub(rope, a, b)[1].length, sl([1, 2, 3, 4, 5], a, b));
console.log(sub2(rope), sub2(rope), sub2("abcdef"), tc(() => sub(null, 1, 2)), tc(() => sub({ substring: () => "own", slice: () => "own2" }, 1, 2)));
const os = String.prototype.substring;
(String.prototype as any).substring = function (this: string, a: number, b: number) { return "[" + os.call(this, a, b) + "]"; };
console.log(sub("hello", 1, 3), sub2("abcdef"));
(String.prototype as any).substring = os;
console.log(sub("hello", 1, 3));
