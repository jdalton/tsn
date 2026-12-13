// tsn-node-flags: --experimental-transform-types
enum Color { Red, Green = 5, Blue }
enum Dir { Up = "UP", Down = "DOWN" }
const enum Flag { A = 1 << 0, B = 1 << 1, AB = A | B }
function name(c: Color): string {
  switch (c) {
    case Color.Red: return "r";
    case Color.Green: return "g";
    default: return "other";
  }
}
let c: Color = Color.Blue;
console.log(c, Color.Red, Color.Green, name(c), name(Color.Red), name(Color.Green));
console.log(Color[c], Color[Color.Green], Color[0]);
const d: Dir = Dir.Down;
console.log(d, Dir.Up, d === Dir.Down);
console.log(Flag.AB, (Flag.A | Flag.B) === Flag.AB);
const arr: Color[] = [Color.Red, Color.Blue];
console.log(arr.map((x) => Color[x]).join(","));
interface S { kind: Dir; n: Color }
const s: S = { kind: Dir.Up, n: Color.Green };
console.log(JSON.stringify(s));
