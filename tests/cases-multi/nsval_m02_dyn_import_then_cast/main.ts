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
	console.log(m2.generateImages(4), m === m2);
}
main();
