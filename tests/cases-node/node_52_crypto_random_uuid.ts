// randomUUID: check the shape (8-4-4-4-12, version 4, variant bits, all hex), then check that two calls differ.
import { randomUUID } from "crypto";

const HEX = "0123456789abcdef";

function isHex(c: string): boolean {
  return HEX.indexOf(c) >= 0;
}

function shapeOk(u: string): boolean {
  if (u.length !== 36) return false;
  if (u.slice(8, 9) !== "-" || u.slice(13, 14) !== "-" || u.slice(18, 19) !== "-" || u.slice(23, 24) !== "-") return false;
  if (u.slice(14, 15) !== "4") return false;
  const variant = u.slice(19, 20);
  if (variant !== "8" && variant !== "9" && variant !== "a" && variant !== "b") return false;
  for (let i = 0; i < u.length; i++) {
    const c = u.slice(i, i + 1);
    if (c !== "-" && !isHex(c)) return false;
  }
  return true;
}

const made: string[] = [];
let ok = 0;
for (let i = 0; i < 200; i++) {
  const u = randomUUID();
  if (shapeOk(u)) ok++;
  made.push(u);
}
console.log("生成 " + made.length + " 个，形状对的 " + ok);
let repeats = 0;
for (let i = 0; i < made.length; i++) {
  for (let j = 0; j < i; j++) {
    if (made[i] === made[j]) repeats++;
  }
}
console.log("重复的 " + repeats, repeats === 0);
const first = made[0];
const second = made[1];
console.log(first !== second, first.length, second.length);
console.log(shapeOk(first), shapeOk(second));
// UUIDs with the same prefix are still distinguishable (the first 8 characters may or may not collide, but the whole must differ)
console.log(first.slice(19) !== second.slice(19) || first.slice(0, 18) !== second.slice(0, 18));
