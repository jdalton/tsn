// A module namespace object used where an interface with methods is expected (pi's api/*.lazy.ts:
// `lazyApi(() => import("./x.ts"))` with `load: () => Promise<ProviderStreams>`), and a static `import * as` passed as that interface.
import * as Impl from "./impl.ts";

interface Streams {
	stream(n: number): string;
	streamSimple(n: number): string;
	fetchDeferred?(n: number): string;
}

function lazy(load: () => Promise<Streams>): Promise<void> {
	return load().then((s) => console.log(s.stream(1), s.streamSimple(2), s.fetchDeferred === undefined));
}

function use(s: Streams): string {
	return `${s.stream(3)} / ${s.streamSimple(4)}`;
}

async function main(): Promise<void> {
	await lazy(() => import("./impl.ts"));
	console.log(use(Impl));
	const s: Streams = Impl;
	console.log(s.stream(5), Impl.NAME);
}
main();
