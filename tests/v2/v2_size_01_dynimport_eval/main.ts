// dynamic import() evaluation semantics: diamond deps evaluated once in order, cyclic dynamic import,
// cached error rethrow (Error object identity, undefined, true) without re-executing module body.
const log: string[] = [];
(globalThis as any).__evlog = log;

async function main(): Promise<void> {
  // 1. Diamond: d1 and d2 both import shared; shared runs once
  const m1 = await import("./d1.ts");
  const m2 = await import("./d2.ts");
  console.log("diamond:", m1.v1, m2.v2, m1.sharedRef === m2.sharedRef);

  // 2. Cyclic dynamic import: cyc_a <-> cyc_b
  const ca = await import("./cyc_a.ts");
  const cb = await import("./cyc_b.ts");
  console.log("cycle:", ca.aVal, ca.fromB(), cb.bVal, cb.fromA());

  // 3. Cached Error object identity (runs body once, rethrows same instance)
  let e1: unknown = null;
  let e2: unknown = null;
  try { await import("./throw_err.ts"); } catch (e) { e1 = e; }
  try { await import("./throw_err.ts"); } catch (e) { e2 = e; }
  console.log("err:", e1 instanceof Error, (e1 as Error).message, e1 === e2);

  // 4. Dependent of throwing module rethrows same error and never runs dependent body
  let e3: unknown = null;
  try { await import("./dep_on_throw.ts"); } catch (e) { e3 = e; }
  console.log("dep:", e3 === e1);

  // 5. Throwing sentinel values: undefined and true
  let u1: unknown = "not-caught", u2: unknown = "not-caught";
  try { await import("./throw_undef.ts"); } catch (e) { u1 = e; }
  try { await import("./throw_undef.ts"); } catch (e) { u2 = e; }
  console.log("undef:", u1 === undefined, u2 === undefined);

  let t1: unknown = "not-caught", t2: unknown = "not-caught";
  try { await import("./throw_true.ts"); } catch (e) { t1 = e; }
  try { await import("./throw_true.ts"); } catch (e) { t2 = e; }
  console.log("true:", t1 === true, t2 === true);

  console.log("log:", log.join(","));
}
main();
