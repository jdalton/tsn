// Node built-in functions used as values in other shapes: object fields, generic rest callbacks, posix.join, a non-rest overload (basename).
import * as path from "node:path";
import { homedir } from "node:os";
import { resolve, basename } from "path";
type Fns = { j: typeof path.join; h: () => string };
const fns: Fns = { j: path.join, h: homedir };
console.log(fns.j("a", "b", "..", "c"), fns.h() === homedir());
const r: typeof resolve = resolve;
console.log(r("/x", "y", "../z"));
const b = basename;
console.log(b("/a/b.txt"), b("/a/b.txt", ".txt"));
function apply(f: (...ps: string[]) => string, xs: string[]): string { return f(...xs) + "|" + f("q", ...xs); }
console.log(apply(path.join, ["m", "n"]), apply(path.posix.join, ["o"]));
const log: (...args: unknown[]) => void = (...args) => console.log(args.length, ...args);
log(); log(1, "a"); log(...[true, null]);
