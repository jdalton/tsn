// Test function overloads and tuples with differently-typed elements: the same function takes different branches by argument shape; parse results are returned as tuples like [name, count, valid].
function describe(value: number): string;
function describe(value: string): string;
function describe(value: boolean, label: string): string;
function describe(value: number | string | boolean, label?: string): string {
  if (typeof value === "number") return "num(" + (value * 2) + ")";
  if (typeof value === "string") return "str(" + value.length + ")";
  return (label ?? "flag") + "=" + (value ? "on" : "off");
}

function pad(text: string, width: number): string;
function pad(text: string, width: number, fill: string): string;
function pad(text: string, width: number, fill: string = "."): string {
  let out = text;
  while (out.length < width) out += fill;
  return out;
}

type Entry = [string, number, boolean];

function parseEntry(line: string): Entry {
  const eq = line.indexOf("=");
  if (eq < 0) return [line, 0, false];
  const name = line.slice(0, eq);
  const count = Number(line.slice(eq + 1));
  return [name, count, count > 0];
}

function summarize(entries: Entry[]): [number, string] {
  let total = 0;
  let names = "";
  for (const e of entries) {
    if (e[2]) {
      total += e[1];
      names += e[0] + ";";
    }
  }
  return [total, names];
}

console.log(describe(21), describe("hello"), describe(true, "debug"), describe(false, "cache"));
console.log(pad("ab", 5), pad("ab", 5, "-"), pad("toolong", 3));

const entries: Entry[] = [];
for (const line of ["apples=3", "pears=0", "broken", "plums=12"]) entries.push(parseEntry(line));
for (const [name, count, ok] of entries) console.log(name, count, ok);
const [total, names] = summarize(entries);
console.log("total", total, "names", names, "first", entries[0][0].toUpperCase(), entries[3][1] + 1);
const pair: [string, number] = ["k", 7];
pair[1] = pair[1] + 3;
console.log(pair[0] + pair[1], pair.length);
