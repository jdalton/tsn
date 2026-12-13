// Tests method calls on nullable objects (a?.m()): the results for collections, arrays, strings, and class instances when empty or non-empty, and that arguments are not evaluated when empty.
class Counter {
  n = 0;
  bump(by: number): number {
    this.n += by;
    return this.n;
  }
  reset(): void {
    this.n = 0;
  }
}

interface State { seen?: Set<string>; tags?: string[]; name?: string; counter?: Counter; table?: Map<string, number> }

let evaluated = 0;
function arg(v: number): number {
  evaluated++;
  return v;
}

function report(s: State, key: string): string {
  const has = s.seen?.has(key) ?? false;
  const count = s.tags?.length ?? -1;
  const joined = s.tags?.join("+") ?? "(no tags)";
  const upper = s.name?.toUpperCase() ?? "(anon)";
  const bumped = s.counter?.bump(arg(2));
  const looked = s.table?.get(key);
  return [has, count, joined, upper, bumped === undefined ? "none" : "" + bumped, looked === undefined ? "none" : "" + looked].join(" ");
}

const empty: State = {};
const full: State = { seen: new Set(["a", "b"]), tags: ["x", "y"], name: "node", counter: new Counter(), table: new Map([["a", 1]]) };
console.log(report(empty, "a"), "| evaluated", evaluated);
console.log(report(full, "a"), "| evaluated", evaluated);
console.log(report(full, "z"), "| evaluated", evaluated);
full.counter?.reset();
empty.counter?.reset();
empty.seen?.add("never");
full.seen?.add("c");
console.log(full.counter?.n, full.seen?.size, empty.seen?.size === undefined, full.tags?.includes("y"), empty.tags?.includes("y") === undefined);
