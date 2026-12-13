// WS8: generic classes are looked up by declaration (default exports, renamed imports, same-named classes in other modules).
import Crate from "./box.ts";
import { Box, Pair as Couple } from "./other.ts";
const c = new Crate<string>("s");
const d = new Crate(42);
console.log(c.get(), d.get() + 1);
const b = new Box();
console.log(b.twice(), b instanceof Box, c instanceof Crate);
const p = new Couple(1, "x").swap();
console.log(p.a, p.b, p instanceof Couple);
const mk = (k: typeof Box) => new k().n;
console.log(mk(Box));
