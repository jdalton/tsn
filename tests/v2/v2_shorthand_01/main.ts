// shorthand properties `{ x }`: x read like the identifier x (function declarations, imports, captured variables, globals)
import { imported, counter, bump } from "./m.ts";

function local(): string { return "local"; }
const o = { local, imported };
console.log(typeof o.local, o.local(), typeof o.imported, o.imported());
bump();
const c = { counter };
console.log(c.counter);
function make(): () => { out: string; err: string; code: number } {
  let out = "";
  let err = "";
  const add = (s: string): void => { out += s; err += s.length; };
  add("ab");
  add("c");
  return () => {
    const code = out.length;
    return { code, out, err };
  };
}
console.log(JSON.stringify(make()()));
const nested = (): unknown => { const x = [1, 2]; return () => ({ x, undefined, NaN }); };
console.log(JSON.stringify((nested() as () => unknown)()));
