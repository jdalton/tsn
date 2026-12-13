// Only an uncalled function contains `class extends WebSocket` (inheriting a class not in this program): this code never runs and should not block the whole program.
export type SockOptions = { url: string; retries: number };

export function openSocket(o: SockOptions): unknown {
	const Sock = class extends WebSocket {
		tag = "s";
	};
	return new Sock(o.url);
}

export function describe(o: SockOptions): string {
	return `${o.url} x${o.retries}`;
}
