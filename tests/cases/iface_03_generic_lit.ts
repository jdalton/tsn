// Generic interface + object-literal implementation: the same literal has different field representations in different generic instantiations (keys are strings / keys include a symbol),
// each instantiation has its own class.
type Ev = { a: number; b: string };
const sym = Symbol("s");
type SymEv = { [sym]: number; b: string };
interface Store<E extends Record<string | symbol, unknown>> {
	get(key: keyof E): E[keyof E] | undefined;
	set(key: keyof E, v: E[keyof E]): void;
}
function store<E extends Record<string | symbol, unknown>>(): Store<E> {
	const m = new Map<keyof E, E[keyof E]>();
	return {
		get(key: keyof E) {
			return m.get(key);
		},
		set(key: keyof E, v: E[keyof E]) {
			m.set(key, v);
		}
	};
}
const s1 = store<Ev>();
s1.set("a", 1);
console.log("s1", s1.get("a") === 1);
const s2 = store<SymEv>();
s2.set(sym, 42);
console.log("s2", s2.get(sym) === 42);
