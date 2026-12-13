// An optional field of type unknown in an options object: when the object literal omits it, it is undefined (previously reported "object literal is missing a field")
class H {
  tag: string;
  constructor(t: string) {
    this.tag = t;
  }
}
interface Init {
  method?: string;
  headers?: unknown;
  body?: unknown;
}
function norm(h: unknown): string {
  if (h === undefined || h === null) return "none";
  if (h instanceof H) return "H:" + (h as H).tag;
  if (Array.isArray(h)) {
    const out: string[] = [];
    for (const p of h as unknown[]) {
      const pair = p as unknown[];
      out.push(String(pair[0]) + "=" + String(pair[1]));
    }
    return "pairs:" + out.join(",");
  }
  if (typeof h === "object") {
    const out: string[] = [];
    for (const [k, v] of Object.entries(h as Record<string, unknown>)) out.push(k + "=" + String(v));
    return "rec:" + out.join(",");
  }
  return "other";
}
function go(i: Init): void {
  console.log(i.method ?? "GET", norm(i.headers), typeof i.body, i.body === undefined);
}
const a: Init = { method: "POST", headers: { "Content-Type": "x", b: "y" }, body: "s" };
go(a);
go({ headers: [["a", "1"], ["b", "2"]] });
go({ headers: new H("t"), body: new Uint8Array(3) });
go({});
