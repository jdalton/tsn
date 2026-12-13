// Section 3 of both reports' "new Array / Array.from not supported yet": common ways to build arrays by length.
// new Array(n).fill(v), Array(n).fill(v), Array.from({ length: n }, (_, i) => ...), and new Array<T>() without arguments.
const zeros: number[] = new Array(5).fill(0);
zeros[2] = 7;
console.log(zeros.length, zeros.join(","));
const blanks = new Array<string>(3).fill("-");
blanks[1] += "x";
console.log(blanks.join("|"));
const flags: boolean[] = Array(4).fill(false);
flags[3] = true;
console.log(flags.map((f) => (f ? "1" : "0")).join(""));
function makeDp(n: number): number[] { return new Array<number>(n + 1).fill(-1); }
const dp = makeDp(3);
dp[0] = 0;
console.log(dp.join(" "), makeDp(0).length);
// The filled value is the same object (as in JS).
const shared: number[][] = new Array<number[]>(2).fill([0]);
shared[0].push(9);
console.log(shared[1].join(","), shared[0] === shared[1]);
const maybe: (number | undefined)[] = new Array(3).fill(undefined);
maybe[1] = 4;
console.log(maybe.map((x) => String(x)).join(","));

const squares = Array.from({ length: 5 }, (_, i) => i * i);
console.log(squares.join(","));
const names: string[] = Array.from({ length: 3 }, (_, i) => "n" + i);
console.log(names.join(" "));
const w = 4, h = 3;
const grid: number[][] = Array.from({ length: h }, () => new Array<number>(w).fill(0));
grid[1][2] = 5;
grid[2][3] = grid[1][2] + 1;
console.log(grid.map((row) => row.join("")).join("/"));
const table = Array.from({ length: 3 }, (_, r) => Array.from({ length: 3 }, (_, c) => (r + 1) * (c + 1)));
console.log(table.map((row) => row.join(" ")).join(" | "));
interface Cell { id: number; tags: string[] }
const cells: Cell[] = Array.from({ length: 2 }, (_, i) => ({ id: i, tags: ["t" + i] }));
cells[0].tags.push("x");
console.log(cells.map((c) => c.id + ":" + c.tags.join("+")).join(" "));
console.log(Array.from({ length: 0 }, (_, i) => i).length, Array.from({ length: 2.7 }, (_, i) => i).length, Array.from({ length: -1 }, (_, i) => i).length);

const empty = new Array<number>();
empty.push(1);
empty[empty.length] = 2;
const emptyS: string[] = new Array();
emptyS.push("a");
console.log(empty.join(","), emptyS.length);
function build(n: number): number[] { const out: number[] = new Array(n).fill(1); for (let i = 1; i < n; i++) out[i] = out[i - 1] * 2; return out; }
console.log(build(6).join(","));
