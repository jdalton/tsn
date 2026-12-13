// dynamic import(): a module only import() loads (evaluated once, in a later job, not during the call), a module the
// static graph already ran, a built-in module, an ES and a CommonJS package, an unknown built-in (rejection)
import { s } from "./static.ts";

console.log("start", s);
const p = import("./lazy.ts");
console.log("after call");

async function main(): Promise<void> {
  const lazy = await p;
  console.log(lazy.value, lazy.bump(), lazy.value);
  const again = await import("./lazy.ts");
  console.log(again === lazy, Object.keys(again));
  console.log(again);
  const st = await import("./static.ts");
  console.log(st.s, st);
  const proc = await import("node:process");
  console.log(proc.default === process, typeof proc.argv, Object.prototype.toString.call(proc));
  const esm = await import("dynpkg");
  console.log(esm.default(), esm.named);
  const cjs = await import("dyncjs");
  console.log((cjs as any).default.x, cjs.x, cjs.a(), cjs.b, cjs.s, cjs.after, Object.keys(cjs));
  try {
    await import("node:does-not-exist" as string);
  } catch (e) {
    console.log((e as { code?: string }).code, (e as Error).message);
  }
  console.log("end");
}
main();
