// Copied from the library directory; timing output moved from stdout to stderr so stdout is deterministic.
// 性能和 node --experimental-strip-types 比：大量 on / emit / off。三个轮次（node 从第二轮起是 JIT 之后的速度）。
import mitt from "./src/index.ts";

const EMIT_N = 6000; // 每轮 emit 多少次
const REG_N = 20000; // 每轮注册多少个处理函数
const KEYS = 64; // 分成多少种事件名（每种 300 多个处理函数）
const key = (i: number) => "k" + (i % KEYS);
type Events = { [k: string]: number };
let acc = 0;
const hs: Array<(n: number) => void> = [];
for (let i = 0; i < REG_N; i++) {
	hs.push((n) => {
		acc += n + i;
	});
}

for (let round = 0; round < 3; round++) {
	const e = mitt<Events>();
	const t0 = Date.now();
	for (let i = 0; i < REG_N; i++) e.on(key(i), hs[i]);
	const on_ms = Date.now() - t0;

	const t1 = Date.now();
	for (let i = 0; i < EMIT_N; i++) e.emit(key(i), 1);
	const emit_ms = Date.now() - t1;

	const t2 = Date.now();
	for (let i = 0; i < REG_N; i++) e.off(key(i), hs[i]);
	const off_ms = Date.now() - t2;

	console.log("round", round, "calls", EMIT_N * (REG_N / KEYS));
	console.error("round", round, "on", on_ms, "emit", emit_ms, "off", off_ms);
}
console.log("acc", acc);
