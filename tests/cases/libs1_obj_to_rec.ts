// An object whose fields are never written (a struct stored by pointer) handed to a function that takes a dictionary: copied into a read-only dictionary
type PD = Partial<Record<string, string | string[]>>;
function mk(): (d: PD, missing: string[]) => string {
  return (d: PD, missing: string[]) => {
    let out = "";
    for (const k of ["id", "x", "seg"]) {
      const v = d[k];
      if (v === undefined) missing.push(k);
      else out += "/" + (Array.isArray(v) ? v.join("|") : v);
    }
    return out + " keys=" + Object.keys(d).join(",");
  };
}
function compile<P extends PD = PD>() {
  const fn = mk();
  return function path(params: P = {} as P) {
    const missing: string[] = [];
    const r = fn(params, missing);
    return r + " missing=" + missing.join(",");
  };
}
const a = { id: "42", seg: ["a", "b"] };
console.log(compile<{ id: string; seg: string[] }>()(a));
console.log(compile<{ id?: string }>()({}));
console.log(a.id, a.seg.length);
