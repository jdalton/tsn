import type { Options } from "./api.ts";

function apply(o: Options, v: number): number {
	return o.handler ? o.handler.run(v) : v * o.scale;
}

const opts: Options = { scale: 3 };
console.log(apply(opts, 7));
