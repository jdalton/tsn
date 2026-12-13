// Testing operations directly on the parse result (any): arithmetic, concatenation, comparison, ==, ??, ||, &&, ?., -x, Number(), for-of, switch.
const o = JSON.parse('{"x":3,"y":4,"s":"str","b":true,"n":null,"z":[1,2,3],"k":{"m":7},"three":"3","zero":0,"e":"","f":1.5,"neg":"-2.5e1","hex":"0x1F","sp":" 12 "}');

console.log(o.x + o.y, o.x + 1, 1 + o.x, o.x * 2, o.x - o.y, o.y / o.x, o.y % o.x, o.x ** 2, o.f + o.f);
console.log(o.s + "!", "a" + o.s, o.s + o.x, o.x + o.s, o.s + o.b, o.s + o.n, o.s + o.q, o.b + o.x, o.n + o.x, o.q + 1, o.three + 3, o.three * 3, o.three - 1);
console.log(o.x > 2, o.x < o.y, o.x >= 3, o.x <= 2, o.s < "t", o.s > o.three, o.three < 10, o.q < 1, o.n >= 0, o.b > 0);
console.log(o.x === 3, o.s === "str", o.b === true, o.n === null, o.q === undefined, o.x !== o.y, o.x === o.x, o.three === 3);
console.log(o.three == 3, o.zero == false, o.e == 0, o.b == 1, o.x == "3", o.n == 0, o.q == 0, o.sp == 12, o.hex == 31, o.neg == -25, o.s == 0, o.e == false);
console.log(o.n == undefined, o.q == null, o.x != 4, o.n != null, o.z == o.z, o.k != o.k);
console.log(o.x ?? 5, o.q ?? 5, o.n ?? "dflt", o.zero ?? 9, o.e ?? "x", o.zero || o.x, o.e || "empty", o.x && o.y, o.zero && o.y, o.q || o.n);
console.log(o.q?.r, o.k?.m, o.n?.m, o.z?.[0], o.q?.[1], o.k?.["m"]);
console.log(-o.x, +o.three, -o.neg, +o.b, +o.n, +o.q, +o.e, +o.s);
console.log(Number(o.three), Number(o.s), Number(o.b), Number(o.n), Number(o.q), Number(o.hex), parseInt(o.three), parseFloat(o.f), isNaN(o.s), isNaN(o.x), String(o.x), Math.max(o.x, o.y), Math.floor(o.f));
console.log(o.b ? "T" : "F", o.zero ? "T" : "F", o.e ? "T" : "F", o.z ? "T" : "F", o.n ? "T" : "F", !o.q, !!o.k);
console.log(typeof o.x, typeof o.s, typeof o.b, typeof o.n, typeof o.q, typeof o.z, typeof o.k, typeof o);
console.log(`${o.x} ${o.s} ${o.b} ${o.n} ${o.q} ${o.f} ${o.z.length}`);

let t = 0;
t += o.x;
t -= o.f;
t *= o.y;
let u = "a";
u += o.s;
u += o.x;
console.log(t, u);

switch (o.s) {
  case "other": console.log("other"); break;
  case "str": console.log("matched str"); break;
  default: console.log("default");
}
switch (o.x) {
  case 1: console.log("one"); break;
  case 3: console.log("three"); break;
}

let c = 0;
for (const e of o.z) c += e;
for (const e of o.z) console.log(e, typeof e, e * 2);
console.log(c, o.z.length, o.z[0] + o.z[2], o.z[5] === undefined);

const n: number = o.x;
const s: string = o.s;
const flag: boolean = o.b;
const arr: number[] = o.z;
console.log(n + 1, s.length, flag, arr.map((v) => v * v).join(","));

function price(item: any): number {
  return item.qty * item.unit + (item.fee ?? 0);
}
const cart = JSON.parse('[{"qty":2,"unit":1.5},{"qty":1,"unit":10,"fee":0.25},{"qty":0,"unit":99}]');
let sum = 0;
for (const item of cart) sum += price(item);
console.log(sum, cart.length, cart[1].fee, cart[0].fee === undefined);
