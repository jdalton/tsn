// A property read / write whose receiver is predicted to be an object literal's class, on a value that is no object, before
// that literal ever ran (fast-xml-parser's validator: `i = readPI(xml, i); if (i.err) return i;` — a position, or an error
// object that no valid document makes): the read is the primitive's (undefined), not the literal's slot.
export {};
function err(c: any): any { return { err: { code: c }, n: 0 }; }
function step(i: any): any { if (i > 1000) return err("x"); return i + 1; }
function text(i: any): any { if (i > 1000) return err("y"); return "t" + i; }
function flag(i: any): any { if (i > 1000) return err("z"); return i % 2 === 0; }
function nothing(i: any): any { if (i > 1000) return err("w"); return i % 2 === 0 ? null : undefined; }
console.log(step(5).err, text(5).err, flag(5).err, step(5).n, text(5).n);
function scan(s: any): any {
  let n = 0;
  for (let i: any = 0; i < s.length; i++) {
    if (s[i] === "<") { i = step(i); if (i.err) return i; } else n++;
  }
  return n;
}
console.log(scan("<a><b>text</b></a>"));
for (const f of [step, text, flag, nothing]) {
  try { const r = f(7); r.n = 3; console.log("stored", typeof r, r.n); } catch (e: any) { console.log(e instanceof TypeError ? "TypeError" : String(e)); }
  try { console.log(f(8).err); } catch (e: any) { console.log(e instanceof TypeError ? "TypeError" : String(e)); }
}
// and once the literal ran
console.log(JSON.stringify(step(2000)), JSON.stringify(scan("<" + "x".repeat(10))), step(2000).err.code, text(3).err);
const o = step(5000); o.n = 9; console.log(o.n, step(1).n);
