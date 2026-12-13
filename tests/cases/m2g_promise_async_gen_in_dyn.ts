// An async function returning an async generator object (`Promise<AsyncGenerator<…>>`) held in a dynamic value: the function's
// dynamic-call adapter views the Promise as Promise<unknown>, whose value converter had no async-generator form (a TSN2011 without a
// source position in pi's cli.ts). Typed calls are unchanged; the value read through the dynamic value is a view of the generator (codegen/agendyn.rs, cases/m3c_28).
async function* lines(n: number): AsyncGenerator<string> { for (let i = 0; i < n; i++) yield `l${i}`; }
async function open(n: number): Promise<AsyncGenerator<string>> { return lines(n); }
const holder: Record<string, unknown> = { open, k: 1 };
async function main(): Promise<void> {
  console.log(Object.keys(holder).join(","), typeof holder.open);
  for await (const l of await open(2)) console.log(l);
}
main();
