// tsn-rxp-pct: 400
// patterns a small parser puts together when the module starts (route texts → RegExp): the build predicts them by running
// the module init (src/re_eval.rs: string spread, /…\p{…}/u.test on ASCII, array length, branches that throw, loops
// over values the build does not know). Whatever was predicted, nothing may differ from Node.
const out: string[] = [];
const j = (v: unknown) => JSON.stringify(v);
class RouteError extends TypeError {
  route: string;
  constructor(message: string, route: string) { super(message + ": " + route); this.route = route; }
}
const START = /^[$_\p{ID_Start}]$/u, CONT = /^[$‌‍\p{ID_Continue}]$/u;
type Tok = { kind: "text"; value: string } | { kind: "param" | "rest"; name: string } | { kind: "opt"; toks: Tok[] };
const esc = (s: string) => s.replace(/[.+*?^${}()[\]|/\\]/g, "\\$&");
function parse(route: string): Tok[] {
  const chars = [...route];
  let at = 0;
  function until(end: string): Tok[] {
    const toks: Tok[] = [];
    let text = "";
    const flush = () => { if (text) toks.push({ kind: "text", value: text }); text = ""; };
    while (at < chars.length) {
      const c = chars[at++];
      if (c === end) { flush(); return toks; }
      if (c === "\\") { if (at === chars.length) throw new RouteError("ends in \\", route); text += chars[at++]; continue; }
      if (c === ":" || c === "*") {
        let name = "";
        if (START.test(chars[at])) { do { name += chars[at++]; } while (CONT.test(chars[at])); }
        if (!name) throw new RouteError(`no name at ${at}`, route);
        flush();
        toks.push({ kind: c === ":" ? "param" : "rest", name });
        continue;
      }
      if (c === "{") { flush(); toks.push({ kind: "opt", toks: until("}") }); continue; }
      if ("}()[]+?!".includes(c)) throw new RouteError(`unexpected ${c} at ${at - 1}`, route);
      text += c;
    }
    if (end) throw new RouteError(`no ${end}`, route);
    flush();
    return toks;
  }
  return until("");
}
function ways(toks: readonly Tok[], i: number, acc: Tok[], done: (seq: Tok[]) => void): void {
  while (i < toks.length) {
    const t = toks[i++];
    if (t.kind === "opt") {
      const len = acc.length;
      ways(t.toks, 0, acc, seq => ways(toks, i, seq, done));
      acc.length = len;
      continue;
    }
    acc.push(t);
  }
  done(acc);
}
function compile(route: string, opts: { exact?: boolean; cased?: boolean } = {}) {
  const { exact = true, cased = false } = opts;
  const names: string[] = [];
  let src = "", n = 0;
  ways(parse(route), 0, [], seq => {
    if (n++ > 0) src += "|";
    for (const t of seq) {
      if (t.kind === "text") src += esc(t.value);
      else if (t.kind === "param") { names.push(t.name); src += "([^\\/]+)"; }
      else if (t.kind === "rest") { names.push(t.name); src += "([^]+)"; }
    }
    src += "(?:\\/$)?";
  });
  let pattern = `^(?:${src})`;
  pattern += exact ? "$" : "(?=\\/|$)";
  return { re: new RegExp(pattern, cased ? "" : "i"), names };
}
const routes = ["/user/:id", "/user/:id/posts/:post", "/files/*rest", "/a{/:b}/c", "/shop/:cat/:item{.:ext}", "/v1/:x/:y/:z", "/café/:näme", "/q\\:r/:$s_1"];
const urls = ["/user/42", "/USER/42/", "/user/42/posts/7", "/files/a/b/c.txt", "/a/c", "/a/b/c", "/shop/toys/car.json", "/shop/toys/car", "/v1/p/q/r", "/nope", "/api/2/x", "/Api/3", "/api/", "/café/x", "/q:r/9", "", "/"];
const table = routes.map(r => compile(r));
const loose = compile("/api/:v", { exact: false }), cased = compile("/Api/:v", { cased: true });
// what the build cannot know: a route chosen at run time, and one that does not parse
const late = compile(Date.now() < 0 ? "/never" : "/late/:x{/:y}");
for (const bad of ["/a/:", "/a{/b", "/a)", "/a\\"]) {
  try { compile(bad); out.push("no error"); } catch (e) { out.push((e instanceof RouteError ? "RouteError " + e.route + " " : "") + (e as Error).message); }
}
for (const u of urls) {
  for (const { re, names } of [...table, loose, cased, late]) {
    const m = re.exec(u);
    if (m) out.push(u + " ~ " + re.source + " " + j(names.map((k, i) => [k, m[i + 1]])) + m.index);
    else if (re.test(u)) out.push("test differs from exec");
  }
  out.push(u.replace(table[0].re, "<$1>"), j(u.match(loose.re)), j("/api/2/x /Api/3".split(cased.re)));
}
// a builder class: private field, getter, static, methods returning this
class Rx {
  #parts: string[] = [];
  static count = 0;
  flags = "";
  static of(...xs: string[]) { const r = new Rx(); for (const x of xs) r.lit(x); return r; }
  lit(x: string) { this.#parts.push(esc(x)); return this; }
  any(set: string) { this.#parts.push("[" + set + "]+"); return this; }
  opt(x: Rx) { this.#parts.push("(?:" + x.source + ")?"); return this; }
  with(f: string) { this.flags = f; return this; }
  get source() { return this.#parts.join(""); }
  build() { Rx.count++; return new RegExp("^" + this.source + "$", this.flags); }
}
const ver = Rx.of("v").any("0-9").opt(Rx.of(".").any("0-9")).opt(Rx.of("-").any("a-z")).with("i").build();
const key = new Rx().any("A-Z_").lit("=").any("^;").build();
for (const x of ["v1", "V12.30", "v1.2-beta", "v.", "KEY_1=a", "KEY=a b", "key=a", "K=;"]) out.push(x + " " + ver.test(x) + " " + j(key.exec(x)) + " " + Rx.count);
out.push(ver.source + "/" + ver.flags, key.source);
out.push(...table.map(t => t.re.source + "/" + t.re.flags), loose.re.source, cased.re.flags, late.re.source);
let h = 0; for (const s of out) for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0;
console.log(out.length, h);
console.log(out.join("\n"));
