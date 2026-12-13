// global match / replace loops: lastIndex kept in a local while nothing can see it; what can be seen must not change
const out: string[] = [];
const subj = ["a-b--c", "", "xyz", "héllo wörld", "😀a😀", "aaa", "/user/12/posts"];
const pats = [/-/g, /-*/g, /a*/g, /(?:)/g, /(.)/g, /😀/gu, /(?:)/gu, /\w+/g, /[^\/]+/g, /a/gy, /x|/g];
for (const p of pats) for (const s of subj) {
  p.lastIndex = 3;
  const m = s.match(p);
  out.push(JSON.stringify(m) + ":" + p.lastIndex);
  p.lastIndex = 2;
  out.push(s.replace(p, "<>") + ":" + p.lastIndex);
  p.lastIndex = 1;
  out.push(s.replace(p, "[$&]") + ":" + p.lastIndex);
  p.lastIndex = 5;
  let seen = "";
  out.push(s.replace(p, (x: string, ...r: unknown[]) => { seen += p.lastIndex + ","; return "{" + x + "}"; }) + ":" + seen + p.lastIndex);
  out.push(s.replaceAll(p, "_") + ":" + p.lastIndex);
}
// a frozen lastIndex: the writes throw
const fr = /a/g; Object.defineProperty(fr, "lastIndex", { writable: false, value: 0 });
try { "aXa".replace(fr, "b"); out.push("no throw"); } catch (e) { out.push((e as Error).constructor.name); }
try { "aXa".match(fr); out.push("no throw"); } catch (e) { out.push((e as Error).constructor.name); }
console.log(out.join("\n"));
