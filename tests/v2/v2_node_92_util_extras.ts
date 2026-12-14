// node:util's additions in v2: util.styleText's options.stream (isTTY / getColorDepth / FORCE_COLOR), MIMEType and
// MIMEParams, util.aborted. The output must match Node 24 byte for byte, including the microtask order of aborted's
// promise; the color answers are compared against the always-styled form, so they do not depend on the terminal running
// the test (FORCE_COLOR is process-wide in both).
import util, { styleText, MIMEType, MIMEParams, aborted, inspect } from "node:util";
import { PassThrough } from "node:stream";

const j = (s: string): string => JSON.stringify(s);

// ---- styleText: format names, hex colors, nesting, "none" ----
const RED = "\u001b[31m";
const RED_END = "\u001b[39m";
const colored = styleText("red", "x", { validateStream: false });
console.log("styled", j(colored), colored === RED + "x" + RED_END);
console.log("names", j(styleText("none", "x", { validateStream: false })), j(styleText("grey", "g", { validateStream: false })),
  j(styleText("faint" as "dim", "f", { validateStream: false })), j(styleText(["bold", "red"], "x", { validateStream: false })),
  j(styleText(["red", "bold"], "x", { validateStream: false })), j(styleText(["none", "red", "none"], "x", { validateStream: false })));
// Node 24 accepts hex colors, but its declarations still list only named styles.
console.log("hex", j(styleText("#f00" as "red", "x", { validateStream: false })), j(styleText("#ff0000" as "red", "x", { validateStream: false })),
  j(styleText("#AbCdEf" as "red", "x", { validateStream: false })), j(styleText(["#0f0" as "green", "bold"], "x", { validateStream: false })));
// a close code inside the text must not end the style; dim and bold keep their shared close code
console.log("nesting", j(styleText("red", "a" + RED_END + "b", { validateStream: false })),
  j(styleText("dim", "a\u001b[22mb\u001b[2mc", { validateStream: false })),
  j(styleText("bold", "a\u001b[22mb", { validateStream: false })),
  j(styleText("red", "\u001b[0m", { validateStream: false })));

// ---- the stream option: a real stream carries isTTY (and getColorDepth when it has one) ----
function styledOn(stream: any): boolean {
  return styleText("red", "x", { stream: stream }) === colored;
}
function plainOn(stream: any): boolean {
  return styleText("red", "x", { stream: stream }) === "x";
}
const tty: any = new PassThrough();
tty.isTTY = true;
const notTty: any = new PassThrough();
notTty.isTTY = false;
const noFlag: any = new PassThrough();
const depth1: any = new PassThrough();
depth1.isTTY = true;
depth1.getColorDepth = () => 1;
const depth2: any = new PassThrough();
depth2.isTTY = true;
depth2.getColorDepth = () => 2;
const depth8: any = new PassThrough();
depth8.isTTY = true;
depth8.getColorDepth = () => 8;
const depth24: any = new PassThrough();
depth24.isTTY = true;
depth24.getColorDepth = () => 24;
console.log("stream-tty", styledOn(tty), plainOn(tty));
console.log("stream-not-tty", styledOn(notTty), plainOn(notTty), styledOn(noFlag), plainOn(noFlag));
console.log("stream-depth", styledOn(depth1), styledOn(depth2), styledOn(depth8), styledOn(depth24));
console.log("stream-stdout", styledOn(process.stdout), plainOn(process.stdout), !!process.stdout.isTTY);
console.log("stream-null", styledOn(null) === styledOn(process.stdout), plainOn(null) === plainOn(process.stdout));
console.log("stream-validateStream-false", j(styleText("red", "x", { validateStream: false, stream: 5 as any })) === j(colored),
  j(styleText("red", "x", { validateStream: true, stream: null as any })) === j(styleText("red", "x")));

// ---- styleText: the arguments it refuses ----
function caught(fn: () => unknown): string {
  try {
    fn();
    return "no throw";
  } catch (e) {
    const err = e as Error & { code?: string };
    return err.name + " " + String(err.code) + " " + JSON.stringify(err.message);
  }
}
console.log("bad-format", caught(() => styleText("nope" as "red", "x", { validateStream: false })));
console.log("bad-hex", caught(() => styleText("#ff00000" as "red", "x", { validateStream: false })));
console.log("bad-formats", caught(() => styleText(["bold", 5] as any, "x", { validateStream: false })));
console.log("bad-text", caught(() => styleText("red", 5 as any)));
console.log("bad-options", caught(() => styleText("red", "x", "opts" as any)));
console.log("bad-validateStream", caught(() => styleText("red", "x", { validateStream: "yes" as any })));
console.log("bad-stream", caught(() => styleText("red", "x", { stream: 5 as any })));
console.log("bad-stream-object", caught(() => styleText("red", "x", { stream: { isTTY: true } as any })));

// ---- MIMEType / MIMEParams ----
const mime = new MIMEType("Text/HTML; Charset=UTF-8;  boundary=\"a b\"");
console.log("mime", mime.type, mime.subtype, mime.essence, mime.toString(), JSON.stringify(mime));
console.log("mime-params", String(mime.params), JSON.stringify(mime.params), mime.params.get("charset"),
  mime.params.get("CHARSET"), mime.params.has("CHARSET"), mime.params.get("nope"), mime.params.has("nope"));
console.log("mime-iter", JSON.stringify([...mime.params]), JSON.stringify([...mime.params.keys()]),
  JSON.stringify([...mime.params.values()]), (mime.params as any)[Symbol.iterator] === (mime.params as any).entries,
  typeof (mime.params as any).forEach, typeof (mime.params as any).toJSON);
mime.params.set("zz", "a b;c");
mime.params.set("charset", "latin1");
mime.params.delete("boundary");
console.log("mime-mutated", mime.toString(), String(mime.params), JSON.stringify(mime.params));
const quoted = new MIMEType("text/plain;q=\"a\\\"b\";r=\"\\\\\";s=\"\"");
console.log("mime-quoted", quoted.toString(), quoted.params.get("q"), quoted.params.get("r"), JSON.stringify(quoted.params.get("s")));
const simple = new MIMEType("text/plain");
simple.type = "Application";
simple.subtype = "JSON";
console.log("mime-setters", simple.toString(), simple.essence, simple.type, simple.subtype);
for (const text of ["text/plain;", "text/plain;;a=b", "text/plain;a", "text/plain; a = b ; c=d", "text/plain;a=1;a=2",
  "  text/plain  ", "text/plain ; a=b", "multipart/form-data; boundary=----WebKitFormBoundaryABC123", "text/plain;a=b;c=\"d;e\""]) {
  console.log("mime-case", j(text), j(new MIMEType(text).toString()), j(String(new MIMEType(text).params)));
}
console.log("mime-coerce", String(new MIMEType({ toString: () => "text/x" }).type),
  caught(() => new MIMEType(5 as any)), caught(() => new MIMEType(null as any)), caught(() => new MIMEType(undefined as any)));
const parsedOk = (MIMEType as any).parse("text/plain");
console.log("mime-parse", parsedOk === null ? "null" : String(parsedOk), (MIMEType as any).parse("bogus"),
  (MIMEType as any).parse(""), (MIMEType as any).parse("text/"));
console.log("mime-bad", caught(() => new MIMEType("")), caught(() => new MIMEType("text")), caught(() => new MIMEType("text/")),
  caught(() => new MIMEType("te xt/plain")), caught(() => new MIMEType("/plain")), caught(() => new MIMEType("text/pl ain")));
console.log("mime-bad-set", caught(() => { new MIMEType("text/plain").type = "a b"; }),
  caught(() => { new MIMEType("text/plain").subtype = ""; }),
  caught(() => { new MIMEType("text/plain").params.set("a b", "c"); }),
  caught(() => { new MIMEType("text/plain").params.set("a", "\u0001"); }));
const emptyParams = new MIMEParams();
console.log("mime-empty-params", j(String(emptyParams)), emptyParams.get("a"), emptyParams.has("a"), String((emptyParams as any).toJSON()));
emptyParams.set("a", "1 2");
console.log("mime-empty-params-set", j(String(emptyParams)), JSON.stringify(emptyParams), j((emptyParams as any).toJSON()));
console.log("mime-shape", util.MIMEType === MIMEType, util.MIMEParams === MIMEParams, typeof util.MIMEType, typeof util.MIMEParams);

// ---- aborted: already aborted, the abort event, the value it resolves with ----
const done = new AbortController();
done.abort();
console.log("aborted-already", await aborted(done.signal, {}));

const ac = new AbortController();
const pending = aborted(ac.signal, {});
ac.abort();
const event: any = await pending;
console.log("aborted-event", typeof event, event && event.type, event instanceof Event);

const order: string[] = [];
const ac2 = new AbortController();
const chained = aborted(ac2.signal, {}).then(() => order.push("then"));
order.push("sync");
ac2.abort();
await chained;
order.push("after");
console.log("aborted-order", order.join(","));

const reason = new AbortController();
const withReason = aborted(reason.signal, {});
reason.abort(new Error("stop"));
console.log("aborted-reason", (await withReason) !== undefined, (await aborted(reason.signal, {})) === undefined);

async function rejection(fn: () => Promise<unknown>): Promise<string> {
  try {
    await fn();
    return "no throw";
  } catch (e) {
    const err = e as Error & { code?: string };
    return err.name + " " + String(err.code) + " " + JSON.stringify(err.message);
  }
}
console.log("aborted-bad-signal", await rejection(() => aborted(5 as any, {})), await rejection(() => aborted({} as any, {})));
console.log("aborted-bad-resource", await rejection(() => aborted(new AbortController().signal, 5 as any)),
  await rejection(() => aborted(new AbortController().signal, null as any)),
  await rejection(() => aborted(new AbortController().signal, undefined as any)));
console.log("aborted-shape", typeof aborted, util.aborted === aborted, util.styleText === styleText,
  j(styleText("red", "x", { validateStream: false })) === j(colored));
