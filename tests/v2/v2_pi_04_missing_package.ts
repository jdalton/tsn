// import() of a package that is not installed (an optional dependency): a rejection at run time, as in Node
// (ERR_MODULE_NOT_FOUND "Cannot find package"), not a compile-time refusal; only when the import runs.
export {};
const dir = new URL(".", import.meta.url).pathname;
const show = (what: string) => (err: any) => {
  console.log(what, err instanceof Error, err.name, err.code, Object.keys(err).join(","), err.url === undefined);
  console.log(String(err.message).split(dir).join("<dir>/"));
};
async function optional(): Promise<unknown> {
  try {
    // @ts-ignore
    return await import("tsn-no-such-package-x1");
  } catch (e) {
    show("caught")(e);
    return null;
  }
}
// @ts-ignore
import("@tsn-no-such-scope/pkg/sub/path.js").then(() => console.log("loaded?"), show("scoped"));
optional().then((m) => console.log("optional:", m));
let never = false;
// never runs: nothing happens
// @ts-ignore
if (never) import("tsn-no-such-package-x2");
console.log("sync end");
