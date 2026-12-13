// each member keeps its own signature (calls go by it), not the dictionary value type.
interface Hint { cli: readonly string[]; op?: { name: string; args: Record<string, unknown>; partial?: true }; fill?: readonly string[] }
function hint(cli: readonly string[], op?: { name: string; args: Record<string, unknown> }, fill?: readonly string[]): Hint {
  if (!op) return { cli };
  const args = Object.fromEntries(Object.entries(op.args).filter(([, value]) => value !== undefined));
  return fill && fill.length > 0 ? { cli, op: { name: op.name, args, partial: true }, fill } : { cli, op: { name: op.name, args } };
}
const HINTS = {
  list: (): Hint => hint(["task", "list", "--mine"], { name: "tasks.list", args: { mine: true } }),
  reply: ({ target }: { target: string }): Hint => hint(["message", "send", "--target", target], { name: "messages.send", args: { target } }, ["content"]),
  name: (): Hint => hint(["message", "send"], { name: "messages.send", args: {} }, ["target", "content"]),
} satisfies Record<string, (...args: never[]) => Hint>;
console.log(JSON.stringify(HINTS.list()));
console.log(JSON.stringify(HINTS.reply({ target: "#x" })));
console.log(JSON.stringify(HINTS.name()));
const H2 = { a: (): number => 1, b: (x: { t: string }): number => x.t.length } satisfies Record<string, (...args: never[]) => number>;
console.log(H2.a(), H2.b({ t: "abc" }));
const G2 = { a: (): number => 1 } satisfies Record<string, () => number>;
console.log(G2.a());
