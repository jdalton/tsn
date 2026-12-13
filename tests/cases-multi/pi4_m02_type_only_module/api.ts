// A module brought in only via import type: not a single statement runs — the classes inside, the object literals used as interfaces.
// Uses a type the compiler does not support yet (WebSocket), which should not block the whole program.
export interface Handler {
	name: string;
	run(x: number): number;
	sock?: WebSocket;
}

export class Holder {
	sock: WebSocket | undefined;
	constructor(public label: string) {}
}

export const defaultHandler: Handler = {
	name: "default",
	run(x) {
		return x * 2;
	},
	sock: undefined,
};

export type Options = { scale: number; handler?: Handler };
