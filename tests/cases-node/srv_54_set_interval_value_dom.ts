/// <reference lib="dom" />
// the global setInterval then has the DOM overload first (`(handler: TimerHandler, timeout?: number, ...arguments: any[]) => number`),
// so the identifier's own type is not the one the function value is used as; the value takes the wanted function type instead.
async function startLoop(
	work: () => Promise<void>,
	schedule: (callback: () => void, intervalMs: number) => { unref(): unknown } = setInterval,
): Promise<void> {
	await work();
	schedule(() => void work(), 5).unref();
}

let n = 0;
const keep = setTimeout(() => {
	console.log("ticks seen", n >= 2);
}, 60);
startLoop(async () => {
	n++;
}).then(() => console.log("started", n));
const later: (cb: () => void, ms: number) => unknown = setTimeout;
later(() => console.log("later ran"), 10);
void keep;
