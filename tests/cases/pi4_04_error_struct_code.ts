// Reading fields by name after a structural cast on an instance of Error (and subclasses): own fields, side-table fields (runtime errors carrying code); missing ones are undefined
class HttpError extends Error {
  code: string;
  status: number;
  constructor(msg: string, code: string, status: number) {
    super(msg);
    this.code = code;
    this.status = status;
  }
}
class Plain extends Error {}

function codeOf(error: unknown): string {
  const code = (error as { readonly code?: unknown }).code;
  return typeof code === "string" ? code : code === undefined ? "undefined" : "other:" + String(code);
}
function statusOf(error: Error): unknown {
  return (error as { status?: unknown }).status;
}

function run(f: () => void): unknown {
  try {
    f();
  } catch (e) {
    return e;
  }
  return undefined;
}

const errs: unknown[] = [
  new HttpError("boom", "E_HTTP", 503),
  new Plain("plain"),
  new Error("base"),
  new TypeError("tt"),
  run(() => new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array([0xff]))),
  run(() => { throw new HttpError("thrown", "E_THROWN", 418); }),
];
for (const e of errs) console.log(codeOf(e));
console.log(statusOf(new HttpError("x", "c", 404)), statusOf(new Plain("p")));
const e0 = errs[0] as { code?: unknown; missing?: unknown };
console.log(e0.code, e0.missing);
