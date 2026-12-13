// The dictionary view of a struct (codegen/recview.rs, rt/tsn_mview.h) answers optional fields by the struct's presence state
// (w68's ABSENT, codegen/shapekeys.rs) like the struct -> dictionary copies: null is a key, undefined is a key when it was written,
// and the side table's presence entries ("\x02" / "\x03" + field) are never listed as overflow keys.
type Opts = { a: number; b?: number; c?: string | null };

function show(r: Record<string, unknown>): string {
  const ks: string[] = [];
  for (const k in r) ks.push(k + (k in r ? "+" : "-"));
  return Object.keys(r).length + " " + ks.join(",") + " " + JSON.stringify(r) + " " + ("b" in r) + " " + ("c" in r);
}

function mk(i: number): Opts {
  if (i === 0) return { a: 1 };
  if (i === 1) return { a: 2, b: undefined };
  if (i === 2) return { a: 3, c: null };
  if (i === 3) return { a: 4, b: 5, c: i > 9 ? "y" : undefined };
  return { a: 5, b: i, c: "z" };
}

for (let i = 0; i < 5; i++) {
  const o = mk(i);
  const r: Record<string, unknown> = o;
  console.log(i, show(r));
  r.extra = i;
  console.log(i, Object.entries(r).map(([k, v]) => k + ":" + String(v)).join(" "));
}
