export let total = 0;
export function add(n: number): number { total += n; return total; }
export function makeAdder(k: number): (n: number) => number { return (n) => { total += k + n; return total; }; }
const items: string[] = ["a", "b"];
const [first, second = "dflt"] = items;
const cfg = { depth: 2, label: "L" };
export { items, first, second as second, cfg };
export default 42;
console.log("state");
