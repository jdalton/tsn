// Converting typed arrays to strings: String(), templates, concatenation, toString, join
const u = new Uint8Array([1, 2, 3]);
const f = new Float32Array([0.5, 1.1]);
const e = new Uint8Array(0);
console.log(String(u), String(f), String(e) === "", u.toString(), f.toString());
console.log(`bytes: ${u}!`, `[${e}]`, `${new Int8Array([-1, 0])}`);
console.log("a" + u + "b", u + "", "" + f, u + "|" + f);
let s = "";
s += u;
s += new Uint16Array([65535]);
console.log(s, s.length);
console.log(u.join() === String(u), u.toString() === u.join(","), String(new Float64Array([NaN, -0, 1e21, 1e-7, 123456789.125])));
console.log(String(new ArrayBuffer(3)), `${new DataView(new ArrayBuffer(1))}`, String(new Uint32Array([4294967295])), String(new BigInt64Array([-5n, 5n])));
// Assembling various formats by hand
function formatList(data: Uint8Array): string {
  return "[" + [...data].map((b) => "0x" + b.toString(16).toUpperCase().padStart(2, "0")).join(", ") + "]";
}
function binary(data: Uint8Array): string {
  return [...data].map((b) => b.toString(2).padStart(8, "0")).join(" ");
}
function dotted(data: Uint8Array): string {
  return data.join(".");
}
const ip = new Uint8Array([192, 168, 1, 254]);
console.log(formatList(ip), binary(ip), dotted(ip));
// MAC address, UUID styles
function mac(data: Uint8Array): string {
  return [...data].map((b) => b.toString(16).padStart(2, "0")).join(":");
}
function uuid(bytes: Uint8Array): string {
  const h = [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}
console.log(mac(new Uint8Array([0, 0x1a, 0x2b, 0x3c, 0x4d, 0xff])));
const id = new Uint8Array(16);
for (let i = 0; i < 16; i++) id[i] = i * 17;
console.log(uuid(id));
// Parsing numeric strings into bytes
function parseIp(text: string): Uint8Array {
  return new Uint8Array(text.split(".").map((p) => Number(p)));
}
console.log(parseIp("10.0.300.1").join("."), parseIp("1.2.3.4").reduce((n, b) => n * 256 + b, 0));
