// marked's Instance.parse awaits values that are dynamic (its options became dynamic-shaped) and uses them as typed arrays; the same
// conversion happens for a Promise<T[]> holding a decoded JSON value. tsn refused it ("Promise 里的值要从一种表示（d）换成另一种（a…）").
interface Tok { type: string; raw: string }
async function run(toks: Tok[]): Promise<string> {
  const p: Promise<Tok[]> = Promise.resolve(JSON.parse(JSON.stringify(toks)));
  const a: Tok[] = await p;
  const q: Promise<string[] | undefined> = Promise.resolve(JSON.parse('["x","y"]'));
  const b = await q;
  return a.map((t) => t.type + "=" + t.raw).join(",") + "|" + (b ?? []).join("+") + "|" + a.length;
}
run([{ type: "p", raw: "P" }, { type: "h", raw: "H" }]).then((s) => console.log(s));
