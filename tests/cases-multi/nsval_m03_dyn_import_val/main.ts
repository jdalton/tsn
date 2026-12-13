// A namespace object small enough to be stored by value (pi's register-builtins.ts, api/*.lazy.ts):
// import("...") then cast to an interface, or awaited and used field by field, never compared by identity.
import type { generateImages as GenFn } from "./impl.ts";

interface ImplModule {
	generateImages: typeof GenFn;
}

let modPromise: Promise<ImplModule> | undefined;

function load(): Promise<ImplModule> {
	modPromise ||= import("./impl.ts").then((module) => module as ImplModule);
	return modPromise;
}

async function main(): Promise<void> {
	const m = await load();
	console.log(m.generateImages(3));
	const m2 = await load();
	console.log(m2.generateImages(4));
	const l = await import("./lazy.ts");
	console.log(l.stream(1), l.streamSimple(2));
	const pick = (await import("./lazy.ts")).stream;
	console.log(pick(5));
}
main();
