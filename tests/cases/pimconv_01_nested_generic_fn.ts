// A generic function declared inside a function (pi rpc-mode.ts: `function output<T>(obj: T) {...}` inside runRpcMode)
interface Resp { id: string; ok: boolean }

function run(prefix: string): string[] {
  const lines: string[] = [];
  function emit<T>(obj: T): T {
    lines.push(prefix + JSON.stringify(obj));
    return obj;
  }
  function first<T>(xs: T[]): T | undefined {
    return xs.length > 0 ? xs[0] : undefined;
  }
  const r: Resp = emit({ id: "a", ok: true });
  emit(42);
  emit("s");
  const n = first([3, 4]);
  const s = first(["x"]);
  lines.push(String(r.ok) + " " + String(n) + " " + String(s) + " " + String(first<number>([])));
  // used before its declaration (hoisted)
  lines.push(String(later([1, 2, 3])));
  function later<U>(xs: U[]): number { return xs.length; }
  return lines;
}

for (const l of run("> ")) console.log(l);
