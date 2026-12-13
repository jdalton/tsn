// A dynamic import() of a module whose graph has top-level await, on a path the program does not take (satellite.js
// imports its emscripten builds so): the program builds and runs; v2 would stop, naming the module, if it ran.
import { plain } from "./plain.ts";

async function loadWasm(fast: boolean): Promise<number> {
	const m = fast ? await import("./tla.ts") : await import("./plain.ts");
	return m.value;
}

async function main(): Promise<void> {
	console.log(plain(2));
	console.log(await loadWasm(false));
	if (Date.now() < 0) console.log(await loadWasm(true));
	console.log("done");
}
main();
