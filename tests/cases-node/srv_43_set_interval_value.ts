// serviceReconcileLoop.ts `schedule = setInterval`).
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
const once = (cb: () => void, ms: number): { unref(): unknown } => setTimeout(cb, ms);
startLoop(async () => console.log("custom"), once);
void keep;
