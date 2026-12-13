// @botiverse/oar/runtimes/*): the mapped type's own symbol is TypeScript's lib `Omit`, its members are the package's, so it is a
// method-bearing type of a bare package like an interface declared there (codegen/barepkg.rs): a dynamic value; loading the package
// compiles to TsnUnsupportedError where it runs. Was: "objects with methods are not supported yet: Omit<…>".
const LOADERS = {
  foo: async () => (await import("fake-runtimes/runtimes/foo")).fooRuntime,
};

async function load(id: keyof typeof LOADERS): Promise<string> {
  const rt = await LOADERS[id]();
  return rt.start("x");
}

console.log("loaders", Object.keys(LOADERS).join(","));
if (process.argv.includes("--load")) load("foo").then((s) => console.log(s));
