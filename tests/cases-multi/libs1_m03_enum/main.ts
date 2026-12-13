// enum: members are values fixed at compile time (smol-toml's const enum Type); Node's strip-types does not recognize enum; the reference output runs with tsx
import { Color, Dir, Flag } from "./kinds";
const enum Type { DOTTED, EXPLICIT, ARRAY, ARRAY_DOTTED }
type Meta = { t: Type; name: string };
function kind(t: Type): string {
  switch (t) {
    case Type.DOTTED: return "dotted";
    case Type.EXPLICIT: return "explicit";
    case Type.ARRAY: return "array";
    default: return "array-dotted";
  }
}
const ms: Meta[] = [{ t: Type.ARRAY, name: "a" }, { t: Type.DOTTED, name: "b" }];
for (const m of ms) console.log(m.name, m.t, kind(m.t), m.t === Type.ARRAY ? Type.ARRAY_DOTTED : m.t);
const c: Color = Color.Blue;
console.log(Color.Red, Color.Green, c, Color["Green"], c > Color.Green);
let d = Dir.Up;
if (ms.length > 1) d = Dir.Down;
console.log(d, d === Dir.Down, JSON.stringify({ d, t: Type.EXPLICIT }));
console.log(Flag.AB, (Flag.AB & Flag.B) !== 0, Flag.None);
