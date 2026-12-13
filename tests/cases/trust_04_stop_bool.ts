// tsn-expect-stop: `nm.get("q") as boolean`: the value is undefined, which boolean cannot hold here
// A lying `as boolean` stored where only a boolean fits: Node keeps undefined (prints "undefined"); tsn stops explicitly at the
// assertion instead of reading it as false (what it did before)
const nm = new Map<string, boolean>([["t", true]]);
const a = nm.get("t") as boolean;
console.log(a);
const b = nm.get("q") as boolean;
console.log(b);
