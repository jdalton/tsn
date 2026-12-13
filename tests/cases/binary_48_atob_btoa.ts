// atob / btoa, plus String.fromCharCode(...bytes), and converting between bytes and a "one byte per character" string
console.log(btoa("hello"), btoa(""), btoa("a"), btoa("ab"), btoa("abc"), btoa("héllo"), btoa("\u0000ÿ"));
console.log(atob("aGVsbG8="), atob("aGVsbG8"), atob(""), atob("YQ=="), atob("YWI="), atob(" aGVs\nbG8\t= "), atob("aOlsbG8=") === "héllo");
console.log(atob(btoa("round trip ÿ")) === "round trip ÿ", atob("/+8=").length, atob("/+8=").charCodeAt(0), atob("/+8=").charCodeAt(1));
// bytes → string → base64 (a common pattern in browsers)
function bytesToBase64(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}
function base64ToBytes(text: string): Uint8Array {
  const bin = atob(text);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}
const data = new Uint8Array([0, 1, 2, 250, 251, 252, 253, 254, 255]);
const b64 = bytesToBase64(data);
console.log(b64, base64ToBytes(b64).join(","), bytesToBase64(new Uint8Array(0)) === "", base64ToBytes("").length);
// UTF-8 text through base64
function encodeText(text: string): string {
  return bytesToBase64(new TextEncoder().encode(text));
}
function decodeText(b: string): string {
  return new TextDecoder().decode(base64ToBytes(b));
}
console.log(encodeText("héllo wörld ✓ 日本"), decodeText(encodeText("héllo wörld ✓ 日本")), decodeText(encodeText("")) === "");
// fromCharCode spreading a typed array
const ascii = new Uint8Array([72, 105, 33]);
console.log(String.fromCharCode(...ascii), String.fromCharCode(...ascii.subarray(1)), String.fromCharCode(...new Uint16Array([0x4f60, 0x597d])), String.fromCharCode(...new Uint8Array(0)) === "");
// base64url: swap the alphabet, drop the padding
function toUrlSafe(b: string): string {
  return b.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
}
function fromUrlSafe(u: string): string {
  let b = u.replaceAll("-", "+").replaceAll("_", "/");
  while (b.length % 4 !== 0) b += "=";
  return b;
}
const tricky = new Uint8Array([0xfb, 0xff, 0xfe, 0x3e, 0x3f]);
const url = toUrlSafe(bytesToBase64(tricky));
console.log(bytesToBase64(tricky), url, base64ToBytes(fromUrlSafe(url)).join(","));
