export {};
// Key order after delete and re-add, `in`, JSON and spread must match Node.
const versions: Record<string, string> = { codex: "1", claude: "2", pi: "3" };
delete versions["claude"];
versions.claude = "4";
console.log(Object.keys(versions).join(","), JSON.stringify(versions), "claude" in versions);

type Msg = { type: string; requestId: string; apiKey?: string; runtime: string };
const msg = JSON.parse('{"type":"connect","apiKey":"secret","requestId":"r1","runtime":"pi"}') as Msg;
console.log(Reflect.deleteProperty(msg, "apiKey"), JSON.stringify(msg), msg.apiKey === undefined, Object.keys(msg).length);

function field(data: unknown, key: string): unknown {
  return typeof data === "object" && data !== null ? Reflect.get(data, key) : undefined;
}
console.log(field({ a: 1 }, "a"), field([5, 6], "length"), field("s", "length"), field(new Map(), "size"));

const opts: { signal?: string; timeout?: number; name: string } = { signal: "s", timeout: 3, name: "n" };
const { signal, ...rest } = opts;
delete opts.timeout;
console.log(signal, JSON.stringify(rest), JSON.stringify(opts));
