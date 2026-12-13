// String append and concatenation: when appending in place, must not disturb old values still held elsewhere.

// 1. Storing intermediate values during appends: every old value must remain unchanged
let s = "";
const snaps: string[] = [];
for (let i = 0; i < 40; i++) {
  s += "item" + i + ",";
  if (i % 7 === 0) snaps.push(s);
}
let snapLens = "";
for (let i = 0; i < snaps.length; i++) snapLens += snaps[i].length + ":" + snaps[i].charCodeAt(snaps[i].length - 2) + " ";
console.log("snaps", s.length, snapLens, snaps[0], snaps[1]);

// 2. Two variables start from the same string and each append on their own
let base = "0123456789abcdefghij";
base += "KLMNOPQRST";
let left = base;
let right = base;
left += "<left>";
right += "<right-side>";
left += "!";
right = right + "?" + 1 + true;
base += "#";
console.log("fork", base, left, right, base.length, left.length, right.length);

// 3. Appending to itself, and the right-hand side modifying it during the append
let d = "abcdefghijklmnop";
d += d;
d = d + d;
d += d.length;
let e = "seed-seed-seed-seed";
function grow(): string {
  e += "<inner>";
  return "R";
}
e = e + grow() + "|" + e.length;
let f = "x".repeat(20);
function reset(): number {
  f = "fresh";
  return 7;
}
f += reset();
f += "-" + reset() + f;
console.log("self", d.length, d.slice(60), e, f);

// 4. Segments of various types: integers, non-integers, negatives, NaN, -0, very large numbers, booleans, parentheses and templates
const n1 = 42;
const n2 = -7.25;
let z = 0;
z = z * -1;
const big = 1e21;
const tiny = 1.5e-7;
let nan = 0;
nan = nan / nan;
const yes = true;
let mix = "v=";
mix += n1;
mix += n2;
mix = mix + z + "," + big + "," + tiny + "," + nan + "," + yes + "," + !yes;
const chain = "a" + n1 + "b" + n2 + "c" + (n1 + 1) + ("d" + ("e" + n1 * 2)) + (1 + 2) + "f" + 1 + 2;
const tpl = `${n1}-${n2}/${yes}[${mix.length}]${"lit"}${n1 * 2 + 1}.`;
const tpl2 = `only${n1}`;
const i64 = 9007199254740991;
const ints = "" + i64 + "|" + -i64 + "|" + (n1 % 5) + "|" + (i64 - 1) % 1000 + "|" + 0 + "|" + (n1 - 42);
console.log("kinds", mix, chain, tpl, tpl2, ints);

// 5. Crossing the short-string (within 12 bytes) boundary, empty strings, very long strings
let short = "";
let lens = "";
for (let i = 0; i < 30; i++) {
  short += "ab";
  lens += short.length + (short === "ab".repeat(i + 1) ? "" : "!") + ",";
}
let empty = "";
empty += "";
empty = empty + "" + "";
let long = "";
for (let i = 0; i < 20000; i++) long += "0123456789";
let check = 0;
for (let i = 0; i < long.length; i += 997) check = (check * 31 + long.charCodeAt(i)) % 1000003;
console.log("sizes", lens, "[" + empty + "]", empty.length, long.length, check, long.slice(199990), long.indexOf("90123456789012345678901234567890", 150000));

// 6. += on a field: class fields, object fields
class Builder {
  buf: string = "";
  count: number = 0;
  add(part: string): void {
    this.buf += part;
    this.buf += ";";
    this.count++;
  }
}
const bld = new Builder();
for (let i = 0; i < 25; i++) bld.add("p" + i);
interface Box {
  text: string;
  n: number;
}
const box: Box = { text: "start", n: 0 };
for (let i = 0; i < 12; i++) {
  box.text += "-" + i;
  box.n = box.text.length;
}
console.log("fields", bld.buf.length, bld.count, bld.buf.slice(0, 30), box.text, box.n);

// 7. join and replace
const words: string[] = ["alpha", "", "gamma", "δelta", "e"];
const nums: number[] = [1, -2.5, 0, 1e21, 3];
const none: string[] = [];
console.log("join", words.join(","), words.join(""), words.join(" -- "), nums.join(";"), nums.join(), none.join(","), ["one"].join("+"));
const text = "the cat sat on the mat with the hat";
console.log("replace", text.replace("the", "THE"), text.replaceAll("the", "a"), text.replaceAll("at", ""), text.replace("zzz", "y"), text.replaceAll(" ", "  ").length);

// 8. Non-ASCII: multi-byte characters are appended, length is counted in UTF-16 units
let zh = "";
for (let i = 0; i < 10; i++) zh += "中文" + i + "é😀";
let acc = "前缀";
acc += zh;
acc = acc + "后缀" + zh.length;
console.log("utf8", zh.length, acc.length, zh === "中文0é😀中文1é😀中文2é😀中文3é😀中文4é😀中文5é😀中文6é😀中文7é😀中文8é😀中文9é😀");
