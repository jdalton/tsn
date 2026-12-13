type Buf = (string | Promise<string | number | boolean>)[];
const toStr = async (buffer: Buf, cbs: string[] | undefined): Promise<string> => {
  let str = "";
  cbs ||= [];
  const resolved = await Promise.all(buffer);
  for (let i = resolved.length - 1; ; i--) {
    str += resolved[i];
    i--;
    if (i < 0) break;
    let r: unknown = resolved[i];
    if (r == null || typeof r === "boolean") continue;
    if (typeof r === "number") { str += r; continue; }
    r = await (typeof r === "object" ? String(r) : r);
    str += "<" + r + ">";
  }
  return str + cbs.length;
};
type HF = (s: string) => string | null | Promise<string | null>;
const sha: HF = async (s) => s.toUpperCase();
const eq = async (a: string, b: string, h?: HF): Promise<boolean> => {
  if (!h) h = sha;
  const [sa, sb] = await Promise.all([h(a), h(b)]);
  if (sa == null || sb == null || typeof sa !== "string" || typeof sb !== "string") return false;
  return sa === sb;
};
async function main() {
  console.log(await toStr(["a", Promise.resolve("b"), "c", Promise.resolve(3), "d"], undefined));
  console.log(await eq("a", "A"), await eq("a", "b"));
}
main();
