// "absent" vs "present, undefined" of optional fields kept in the object's presence word (codegen/shapekeys.rs pu_macro_defs):
// pointer, number and string fields, objects built in a loop (each its own state), delete, spread, Object.assign, `in`, JSON.
class Sig { aborted = false; }
type Opts = { priority?: number; id?: string; signal?: Sig; timeout?: number };

function mk(i: number, s: Sig | undefined): Opts {
  const t = i % 3 === 0 ? undefined : i * 10;
  if (i % 4 === 0) return { priority: i };
  if (i % 4 === 1) return { priority: undefined, id: String(i), signal: s, timeout: t };
  if (i % 4 === 2) return { id: i % 2 ? undefined : "x", timeout: t };
  return { signal: s, priority: i };
}

function show(o: Opts): string {
  return Object.keys(o).join(",") + " | " + ("signal" in o) + " " + ("timeout" in o) + " " + JSON.stringify(o);
}

const out: string[] = [];
for (let i = 0; i < 12; i++) {
  const o = mk(i, i % 5 === 0 ? new Sig() : undefined);
  out.push(i + " " + show(o));
  const c = { ...o };
  out.push("  spread " + show(c));
  if (i % 2 === 0) delete o.signal;
  out.push("  delete " + show(o));
  const a: Opts = Object.assign({}, o, { timeout: undefined });
  out.push("  assign " + show(a));
}
console.log(out.join("\n"));
