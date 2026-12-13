// pi's env-api-keys.ts: Node built-in modules loaded through a wrapper `(specifier) => import(specifier)` with specifiers built by `+`.
// The constants are folded at compile time; the wrapper's import(specifier) is speculated over the modules its call sites name.
// (node:os is left out: converting its whole namespace for `(m as typeof import("node:os")).homedir` checks fields lib/node/os.ts lacks —
// module namespaces as values belong to the nsval work.)
let _existsSync: typeof import("node:fs").existsSync | null = null;
let _join: typeof import("node:path").join | null = null;

type DynamicImport = (specifier: string) => Promise<unknown>;

const dynamicImport: DynamicImport = (specifier) => import(specifier);
const NODE_FS_SPECIFIER = "node:" + "fs";
const NODE_PATH_SPECIFIER = "node:" + "path";

if (typeof process !== "undefined" && (process.versions?.node || process.versions?.bun)) {
	dynamicImport(NODE_FS_SPECIFIER).then((m) => {
		_existsSync = (m as typeof import("node:fs")).existsSync;
	});
	dynamicImport(NODE_PATH_SPECIFIER).then((m) => {
		_join = (m as typeof import("node:path")).join;
	});
}

function check(): boolean {
	if (!_existsSync || !_join) {
		const isNode = typeof process !== "undefined" && (process.versions?.node || process.versions?.bun);
		if (!isNode) {
			return false;
		}
		console.log("not loaded yet");
		return false;
	}
	console.log(_existsSync("/definitely-missing-dir-xyz"), _existsSync("/tmp"), typeof _join);
	return true;
}

console.log("sync:", check());
setTimeout(() => {
	console.log("later:", check());
}, 20);
