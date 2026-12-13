const sha = async (s: string): Promise<string | null> => s.toUpperCase();
const eq = async (a: string, b: string, h?: (s: string) => Promise<string | null>): Promise<boolean> => {
  if (!h) h = sha;
  const [sa, sb] = await Promise.all([h(a), h(b)]);
  if (sa == null || sb == null || typeof sa !== "string" || typeof sb !== "string") return false;
  return sa === sb;
};
async function joinAll(buffer: Promise<string>[]): Promise<string> {
  let str = "";
  const resolved = await Promise.all(buffer);
  for (let i = resolved.length - 1; i >= 0; i--) str += resolved[i];
  return str;
}
const routes: [[string, number], string][] = [[["h", 1], "a"], [["g", 2], "b"]];
const firsts = routes.map(([[name]]) => name);
const seconds = routes.map(([[, n]]) => n);
const groups = (path: string) => path.replace(/\{[^}]+\}/g, (match, index) => `@${index}${match.length}`);
async function main() {
  console.log(await eq("a", "A"), await eq("a", "b"));
  console.log(await joinAll([Promise.resolve("x"), Promise.resolve("y")]));
  console.log(firsts.join(","), seconds.join(","), groups("/a/{x}/{yy}"));
}
main();
