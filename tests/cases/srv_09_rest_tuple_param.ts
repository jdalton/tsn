// (A = [items: Item[]]) and functions whose ...rest parameter has a fixed tuple type: the function takes the elements one by one, like its type says.
type Brand<T, B extends string> = T & { readonly __brand: B };
type ReplyText = Brand<string, "ReplyText">;
interface Example<A extends readonly unknown[]> { readonly title?: string; readonly args: A }
interface Options<A extends readonly unknown[]> { readonly examples: readonly [Example<A>, ...Example<A>[]] }
type Meta<A extends readonly unknown[]> = { readonly axDescription: string; readonly axExamples: readonly Example<A>[] };
function surface<A extends readonly unknown[]>(description: string, format: (...args: A) => string, options: Options<A>): ((...args: A) => ReplyText) & Meta<A>;
function surface<A extends readonly unknown[]>(description: string, format: (...args: A) => string | null, options: Options<A>): ((...args: A) => ReplyText | null) & Meta<A>;
function surface<A extends readonly unknown[]>(description: string, format: (...args: A) => string | null, options: Options<A>): ((...args: A) => ReplyText | null) & Meta<A> {
  const wrapped = (...args: A) => format(...args) as ReplyText | null;
  return Object.assign(wrapped, { axDescription: description, axExamples: options.examples });
}
interface Item { target: string; reason: string; doneAt: string | null }
const fmtList = surface("list", (items: Item[]): string => items.map((i) => `${i.target} ${i.reason}`).join("\n"), {
  examples: [{ args: [[{ target: "#a", reason: "mentioned", doneAt: null }]] }],
});
interface Profile { name: string; status?: string }
const fmtProfile = surface("profile", (p: Profile): string => `${p.name}:${p.status ?? "-"}`, {
  examples: [{ args: [{ name: "alice", status: "online" } as never] }],
});
const fmtTwo = surface("two", (a: string, n: number): string | null => n > 0 ? a.repeat(n) : null, { examples: [{ title: "t", args: ["x", 2] }] });
console.log(fmtList([{ target: "#b", reason: "r", doneAt: null }]));
console.log(fmtProfile({ name: "bob" }));
console.log(fmtTwo("ab", 2), fmtTwo("c", 0));
console.log(fmtList.axDescription, fmtList.axExamples.length);
for (const ex of fmtList.axExamples) console.log(fmtList(...ex.args));
for (const ex of fmtTwo.axExamples) console.log(ex.title, fmtTwo(...ex.args));
const f1 = (...args: [a: string, b: number]) => args[0].repeat(args[1]);
console.log(f1("ab", 3));
function g(...args: [x: { n: number }]) { return args[0].n + args.length; }
console.log(g({ n: 4 }));
const h1: (...a: [s: string]) => string = Math.random() < 2 ? (...a) => a[0] + "!" : (s) => s;
console.log(h1("q"));
function wrap<A extends readonly unknown[]>(fn: (...args: A) => string): (...args: A) => string {
  return (...args: A) => "<" + fn(...args) + ">";
}
const w1 = wrap((s: string, n: number) => s + n);
console.log(w1("z", 1));
class K { base = 10; add(...xs: [a: number, b: number]): number { return this.base + xs[0] + xs[1] + xs.length; } }
console.log(new K().add(1, 2));
const boxed = (...parts: [p: string, q: string]) => () => parts.join("+");
console.log(boxed("l", "r")());
// optional tuple elements (formatServerInfo's `(data: ServerData, now?: number)`): args is only spread / read by constant index
const fmtNow = surface("now", (d: { n: string }, now?: number, tag?: string): string => `${d.n}@${now ?? "none"}${tag === undefined ? "" : "#" + tag}`, {
  examples: [{ args: [{ n: "a" }] }, { args: [{ n: "b" }, 5] }, { args: [{ n: "c" }, undefined, "t"] }],
});
console.log(fmtNow({ n: "x" }), fmtNow({ n: "y" }, 1), fmtNow({ n: "z" }, undefined, "q"));
for (const ex of fmtNow.axExamples) console.log(fmtNow(...ex.args));
const firstOf = (...a: [x: number, y?: number]) => a[0] + (a[1] ?? 100);
console.log(firstOf(1), firstOf(1, 2));
