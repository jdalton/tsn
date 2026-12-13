import { lazyApi, run } from "./lazy.ts";

// In Node, the import() promise resolves only after the module finishes loading (its timing relative to other promises is undefined), so here we wait for them one by one in order.
async function direct(): Promise<void> {
	const m = await import("./impl.ts");
	console.log(m.NAME, m.answer, m.stream(3), m.streamSimple(4));
	const again = await import("./impl.ts");
	console.log(m === again);
}

async function main(): Promise<void> {
	const api = lazyApi(() => import("./impl.ts"));
	console.log(api.stream(5));
	console.log(await run(() => import("./impl.ts")));
	await direct();
}
main();
