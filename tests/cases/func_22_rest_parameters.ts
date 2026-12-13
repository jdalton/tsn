// Test variadic parameters (...rest): summing, building logs, event dispatch, constructors, methods, arrow functions, and spreading an array into them.
function sum(...nums: number[]): number {
  let total = 0;
  for (const n of nums) total += n;
  return total;
}
function label(prefix: string, sep: string, ...parts: string[]): string {
  return prefix + parts.join(sep) + "(" + parts.length + ")";
}
const maxOf = (first: number, ...rest: number[]): number => {
  let m = first;
  for (const r of rest) if (r > m) m = r;
  return m;
};
class Logger {
  lines: string[] = [];
  name: string;
  constructor(name: string, ...initial: string[]) {
    this.name = name;
    for (const s of initial) this.lines.push(name + ":" + s);
  }
  log(level: string, ...msg: string[]): number {
    this.lines.push("[" + level + "] " + msg.join(" "));
    return msg.length;
  }
}
type Handler = (...args: number[]) => string;
const handlers = new Map<string, Handler>();
handlers.set("count", (...args) => "n=" + args.length);
handlers.set("total", (...args) => "t=" + sum(...args));
function emit(event: string, ...args: number[]): string {
  const h = handlers.get(event);
  return h === undefined ? "none" : h(...args);
}
function tail<T>(first: T, ...others: T[]): T[] {
  return others;
}

let calls = 0;
function next(): number {
  calls++;
  return calls * 10;
}
console.log(sum(), sum(5), sum(1, 2, 3, 4), sum(next(), next(), next()), calls);
const more = [7, 8, 9];
console.log(sum(...more), sum(1, ...more, 2), sum(...more, ...more), label("p:", "-"), label("q:", "+", "a", "b", "c"));
console.log(maxOf(3), maxOf(3, 9, 4), maxOf(-1, ...more));
const lg = new Logger("app", "boot", "ready");
console.log(lg.log("info", "hello", "world"), lg.log("warn"), lg.lines.join(" | "), new Logger("x").lines.length);
console.log(emit("count", 1, 2, 3), emit("total", 4, 5), emit("count"), emit("missing", 1));
console.log(tail("a", "b", "c").join(""), tail(1).length, tail(1, 2, 3)[1]);
