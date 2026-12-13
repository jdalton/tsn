// An implementation module loaded on demand via import("./impl.ts") (pi's api/*.lazy.ts → api/*.ts): the top level has only declarations.
export const NAME = "impl";

export const stream = (x: number): string => `stream ${x}`;

export function streamSimple(x: number): string {
	return `simple ${x * 2}`;
}

function helper(): number {
	return 42;
}
export const answer = helper();

// Top-level statements: in Node they run only on the first import() (after main's first line of output).
console.log("impl loaded");
