// Timer handles are objects (Node's Timeout): ref / unref / hasRef / refresh / close, identity through structural types,
// clearTimeout of the object, of undefined, of a dynamic value.
const t = setTimeout(() => console.log("never 1"), 3000);
console.log(typeof t);
console.log(t.hasRef());
console.log(t.unref() === t, t.hasRef());
console.log(t.ref() === t, t.hasRef());
clearTimeout(t);

const byNum = setTimeout(() => console.log("never 6"), 3000);
console.log(typeof +byNum, +byNum > 0);
clearTimeout(+byNum);

const c = setTimeout(() => console.log("never 2"), 3000);
console.log(c.close() === c);

let count = 0;
const iv = setInterval(() => {
	count++;
	if (count === 3) {
		clearInterval(iv);
		console.log("interval done", count);
	}
}, 60);

// refresh restarts the countdown: fires after the marker, not before. The gaps are wide (>= 80 ms) so that the order holds on a
// loaded test machine (the 5/10/20/30/40 ms version failed full gates under load, 12-09).
const r = setTimeout(() => console.log("refreshed fires"), 600);
setTimeout(() => {
	r.refresh();
	console.log("refresh at 20");
}, 400);
setTimeout(() => console.log("marker 40"), 800);

interface Unrefable {
	unref(): unknown;
}
const u = setTimeout(() => console.log("unref'd one runs too"), 100);
const view: Unrefable = u;
console.log((view as unknown) === (u as unknown));
view.unref();
console.log(u.hasRef());

let h: ReturnType<typeof setTimeout> | undefined;
h = setTimeout(() => console.log("never 3"), 1500);
clearTimeout(h);
h = undefined;
clearTimeout(h);

const d: unknown = setTimeout(() => console.log("never 4"), 1500);
clearTimeout(d as NodeJS.Timeout);

const holder: { timer: NodeJS.Timeout | null } = { timer: null };
holder.timer = setInterval(() => console.log("never 5"), 3000);
if (holder.timer) clearInterval(holder.timer);
console.log("sync end");
