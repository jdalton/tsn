// openai resources/chat/completions/completions.ts `resolveResourceRequestOptions`: `Promise.resolve(options).then(buildOptions)`
// where buildOptions returns `Opts | Promise<Opts>` and Opts is held as a dictionary: the promise's value goes from a dynamic value
// to the dictionary (the same dictionary when it is one), as `await` sees it in Node. (An async build, returning a promise inside the
// union, is not adopted yet: docs/bugs.md.)
type Opts = Record<string, string | number | undefined>;
function resolveOpts(options: Opts | undefined, build: (o: Opts | undefined) => Opts | Promise<Opts>): Promise<Opts> {
  return Promise.resolve(options).then(build);
}
const shared: Opts = { a: 1 };
async function main(): Promise<void> {
  const r1 = await resolveOpts(shared, (o) => o ?? {});
  console.log(JSON.stringify(r1), r1 === shared);
  const r3 = await resolveOpts({ k: 2 }, (o) => ({ ...o, m: 3 }));
  r3.z = 9;
  console.log(JSON.stringify(r3), Object.keys(r3).length);
}
main();
