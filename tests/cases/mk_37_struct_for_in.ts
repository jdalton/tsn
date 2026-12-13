// for (const k in a fixed-size object): iterates in field enumeration order; optional fields not given are skipped
interface RO { heading?: (t: string) => string; code?: (t: string) => string; strong?: (t: string) => string }
function names(r: RO): string[] {
  const out: string[] = [];
  for (const k in r) {
    if (k === "code") continue;
    out.push(k);
  }
  return out;
}
console.log(names({ heading: (t) => t, strong: (t) => t }).join(","));
console.log(names({ code: (t) => t }).length);
const p = { a: 1, b: "x", c: true };
let s = "";
for (const k in p) s += k + ";";
console.log(s);
