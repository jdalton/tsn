// pi's env-api-keys.ts loads node:os through a computed import() and reads one export off the namespace:
// `(m as typeof import("node:os")).homedir`. Only the exports read are needed, not a struct of all of @types/node's os.
let _homedir: typeof import("node:os").homedir | null = null;

type DynamicImport = (specifier: string) => Promise<unknown>;

const dynamicImport: DynamicImport = (specifier) => import(specifier);
const NODE_OS_SPECIFIER = "node:" + "os";

dynamicImport(NODE_OS_SPECIFIER).then((m) => {
	_homedir = (m as typeof import("node:os")).homedir;
});

setTimeout(() => {
	console.log(_homedir !== null, _homedir ? typeof _homedir() : "none", _homedir ? _homedir().length > 0 : false);
}, 20);
