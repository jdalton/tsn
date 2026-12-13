// ts-pattern: match generated events, shapes and expression trees against patterns: literals, wildcards, P.union / P.not /
// P.when / P.select / P.array / P.optional / P.string and number helpers, tuples, nested objects, isMatching and otherwise.
import { match, P, isMatching } from "ts-pattern";

let seed = 12345;
function rnd(n: number): number { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) % n; }
const words = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta", "eta", "theta", "iota", "kappa", "lambda", "mu", "server", "client", "timeout", "retry", "path", "name", "value", "enabled"];
function word(): string { return words[rnd(words.length)]; }
function hash(h: number, s: string): number { for (let i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0; return h; }
function ev(): any {
  switch (rnd(9)) {
    case 0: return { type: "click", x: rnd(800), y: rnd(600), button: ["left", "right", "middle"][rnd(3)] };
    case 1: return { type: "key", key: ["a", "Enter", "Escape", "ArrowUp"][rnd(4)], mods: { ctrl: rnd(2) == 0, shift: rnd(2) == 0 } };
    case 2: return { type: "fetch", state: "done", res: { status: [200, 201, 404, 500, 503][rnd(5)], body: rnd(2) ? { items: [rnd(9), rnd(9)], next: rnd(2) ? word() : undefined } : null } };
    case 3: return { type: "fetch", state: "error", err: { code: word(), retry: rnd(4) } };
    case 4: return { type: "msg", from: word() + "@" + word() + ".com", text: word() + " " + word(), tags: [word(), word()].slice(rnd(3)) };
    case 5: return ["move", rnd(100), rnd(100)];
    case 6: return ["say", word()];
    case 7: return rnd(2) ? rnd(1000) - 500 : word();
    default: return { type: "unknown" + rnd(3), payload: new Map([[word(), rnd(9)]]), when: new Set([rnd(4)]) };
  }
}
function expr(d: number): any { if (d > 4 || rnd(3) == 0) return rnd(2) ? { k: "num", v: rnd(50) } : { k: "var", name: ["x", "y", "z"][rnd(3)] }; const op = ["add", "mul", "neg", "if"][rnd(4)]; return op == "neg" ? { k: "neg", e: expr(d + 1) } : op == "if" ? { k: "if", c: expr(d + 1), t: expr(d + 1), f: expr(d + 1) } : { k: op, l: expr(d + 1), r: expr(d + 1) }; }
const envv: any = { x: 3, y: -2, z: 0 };
function evalE(e: any): number { return match(e).with({ k: "num", v: P.select() }, (v: number) => v).with({ k: "var", name: P.select() }, (n: string) => envv[n]).with({ k: "neg", e: P.select() }, (x: any) => -evalE(x)).with({ k: "add" }, ({ l, r }: any) => evalE(l) + evalE(r)).with({ k: "mul", l: { k: "num", v: 0 } }, () => 0).with({ k: "mul" }, ({ l, r }: any) => (evalE(l) * evalE(r)) % 100003).with({ k: "if" }, ({ c, t, f }: any) => (evalE(c) > 0 ? evalE(t) : evalE(f))).exhaustive(); }
const isClick = isMatching({ type: "click", button: P.union("left", "middle") });
let h = 95, acc = 0, clicks = 0;
for (let i = 0; i < 30000; i++) {
  const e = ev();
  const s: string = match(e)
    .with({ type: "click", button: "right" }, () => "context")
    .with({ type: "click", x: P.number.between(0, 100), y: P.number.lt(100) }, ({ x, y }: any) => "corner" + (x + y))
    .with({ type: "click" }, (c: any) => "click" + c.button[0])
    .with({ type: "key", key: P.union("Enter", "Escape"), mods: { ctrl: true } }, (k: any) => "ctrl+" + k.key)
    .with({ type: "key", key: P.string.length(1), mods: { shift: P.select() } }, (sh: boolean) => (sh ? "upper" : "lower"))
    .with({ type: "key" }, () => "key")
    .with({ type: "fetch", state: "done", res: { status: P.when((n: number) => n >= 200 && n < 300), body: { items: P.array(P.number), next: P.optional(P.string) } } }, (r: any) => "ok" + r.res.body.items.length + (r.res.body.next ?? ""))
    .with({ type: "fetch", state: "done", res: { status: P.select("st", P.number.gte(500)) } }, ({ st }: any) => "server" + st)
    .with({ type: "fetch", state: "done", res: { body: P.nullish } }, () => "empty")
    .with({ type: "fetch", err: { retry: P.not(0), code: P.select() } }, (c: string) => "retry:" + c)
    .with({ type: "fetch" }, () => "fetch")
    .with({ type: "msg", from: P.string.endsWith(".com").select("from"), tags: [P.string, ...P.array(P.string)] }, ({ from }: any) => "tagged:" + from.length)
    .with({ type: "msg", text: P.string.includes("a").regex(/^[a-z ]+$/) }, () => "msg-a")
    .with(["move", P.number, P.number], ([, x, y]: any) => "move" + (x > y ? ">" : "<="))
    .with(["say", P.string.startsWith("a")], () => "say-a")
    .with([P.string, ...P.array()], (t: any) => "tuple" + t.length)
    .with(P.number.int().positive(), (n: number) => "pos" + (n % 7))
    .with(P.number, () => "num")
    .with(P.string.minLength(5), (w: string) => "long:" + w)
    .with(P.string, () => "str")
    .with({ payload: P.map(P.string, P.number), when: P.set(P.number) }, (u: any) => "coll" + u.payload.size)
    .otherwise(() => "other");
  if (isClick(e)) clicks++;
  if (i % 4 == 0) h = hash(h, s);
  if (i % 16 == 0) acc += evalE(expr(0));
}
console.log("clicks", clicks, "acc", acc, "hash", h);
