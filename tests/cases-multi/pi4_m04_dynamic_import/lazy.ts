export interface Streams {
	stream: (x: number) => string;
	streamSimple: (x: number) => string;
	fetchDeferred?: (x: number) => string;
}

export function lazyApi(load: () => Promise<Streams>): Streams {
	return {
		stream: (x) => `lazy:${x}`,
		streamSimple: (x) => `lazy-simple:${x}`,
	};
}

export async function run(load: () => Promise<Streams>): Promise<string> {
	const impl = await load();
	return `${impl.stream(1)} | ${impl.streamSimple(2)} | ${impl.fetchDeferred === undefined}`;
}
