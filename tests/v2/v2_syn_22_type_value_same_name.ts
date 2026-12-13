export {};
// a type alias and a value with the same name: the value is the binding
class ErrClass extends Error { code: string; constructor(code: string) { super("e:" + code); this.code = code; } }
type ChordError = ErrClass & { readonly code: "a" | "b" };
const ChordError = ErrClass as new (code: "a" | "b") => ChordError;
function make(c: "a" | "b"): ChordError { return new ChordError(c); }
const e = make("a");
console.log(e.code, e.message, e instanceof ErrClass);
interface Point { x: number; y: number }
const Point = (x: number, y: number): Point => ({ x, y });
const f = () => Point(1, 2);
console.log(f());
