// A method in an interface has two overloads (different parameter counts and representations), and the implementation is one method in an object literal:
// The slot representation is the one synthesized from all overloads; the call site computes the argument from the overload it resolved and then converts it to the slot.
type Events = { foo: number; bar: string };
interface Emitter {
	on(type: "foo", h: (n: number) => void): void;
	on(type: "*", h: (t: string, e: unknown) => void): void;
	emit(type: "foo", n: number): void;
}
function make(): Emitter {
	const m = new Map<string, Array<unknown>>();
	return {
		on(type: string, h: unknown) {
			const l = m.get(type);
			if (l) l.push(h);
			else m.set(type, [h]);
		},
		emit(type: string, n: number) {
			const l = m.get(type);
			if (l) for (const h of l.slice()) (h as (n: number, e: unknown) => void)(n, undefined);
			const w = m.get("*");
			if (w) for (const h of w.slice()) (h as (t: string, e: unknown) => void)(type, n);
		}
	};
}
const e = make();
const log: string[] = [];
e.on("foo", (n) => log.push("foo:" + n));
e.on("*", (t, ev) => log.push("star:" + t + ":" + String(ev)));
e.emit("foo", 7);
console.log(JSON.stringify(log));
