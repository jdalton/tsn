// import() whose module name is not written as a literal (pi's env-api-keys.ts): a wrapper `(specifier) => import(specifier)`
// called with constants built by `+` / templates. Constant specifiers are static imports of a known module; the wrapper's own
// import(specifier) is speculated over the constants its call sites pass (other names would stop explicitly at runtime).
type DynamicImport = (specifier: string) => Promise<unknown>;

const dynamicImport: DynamicImport = (specifier) => import(specifier);
const DIR = "./";
const A_SPECIFIER = DIR + "a" + ".ts";
const B_SPECIFIER = `${DIR}b.ts`;

async function main(): Promise<void> {
	console.log("main: start");
	const a = (await dynamicImport(A_SPECIFIER)) as typeof import("./a.ts");
	console.log(a.NAME, a.twice(21));
	const b = (await dynamicImport(B_SPECIFIER)) as typeof import("./b.ts");
	console.log(b.label);
	const direct = await import("./" + "a.ts");
	console.log(direct.NAME, direct === a);
	const again = (await dynamicImport(A_SPECIFIER)) as typeof import("./a.ts");
	console.log(again === a, again.twice(5));
}
main();
