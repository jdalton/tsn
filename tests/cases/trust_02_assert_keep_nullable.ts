// `x as T` / `x!` that only drops "no value", where T's representation cannot hold it (boolean): a destination that can hold the
// nullable value keeps it, like JS (it used to be silently read as false)
function show(b?: boolean): void { console.log(b); }
const nm = new Map<string, boolean>([["t", true], ["f", false]]);
show(nm.get("q") as boolean);
show(nm.get("t") as boolean);
show(nm.get("f")!);
show(nm.get("q")!);
const x: boolean | undefined = nm.get("q") as boolean;
console.log(x);
const d: unknown = nm.get("q") as boolean;
console.log(d, typeof d);
console.log(nm.get("q") as boolean, nm.get("f") as boolean);
const flags: (boolean | undefined)[] = [nm.get("t") as boolean, nm.get("zz") as boolean];
console.log(flags.length, flags[0], flags[1]);
