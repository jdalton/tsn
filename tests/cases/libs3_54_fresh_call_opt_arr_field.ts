function keys() { return ["a", "b"]; }
interface Opts { keys?: (string | { name: string } | undefined)[] }
function count(o: Opts): number { return o.keys ? o.keys.length : -1; }
console.log(count({ keys: keys() }));
