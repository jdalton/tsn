export {};
// depd (http-errors, body-parser, express …) reads call sites through Error.prepareStackTrace.
function getStack(): any[] {
  const E: any = Error, limit = E.stackTraceLimit, obj: any = {}, prep = E.prepareStackTrace;
  E.prepareStackTrace = (_o: any, stack: any) => stack; E.stackTraceLimit = Math.max(10, limit);
  E.captureStackTrace(obj); const stack = obj.stack.slice(1);
  E.prepareStackTrace = prep; E.stackTraceLimit = limit; return stack;
}
function outer(): any[] { return getStack(); }
const st = outer();
console.log(Array.isArray(st), st.length >= 1, typeof st[0].getFileName(), typeof st[0].getLineNumber(), typeof st[0].getColumnNumber());
console.log(st[0].getFunctionName(), st[0].isNative(), st[0].isEval(), st[0].isConstructor(), st[0].getThis(), typeof st[0].toString());
console.log(String(st[0].getFileName()).endsWith("main.ts") || String(st[0].getFileName()).endsWith(".ts"), st[0].getLineNumber() > 0);
// on an Error: the function's result is the stack; unset again, the text
const E: any = Error;
E.prepareStackTrace = (err: Error, sites: any[]) => err.message + ":" + sites.length + ":" + typeof sites[0].getLineNumber();
function thrower(): string { return new Error("boom").stack as string; }
const got = thrower();
E.prepareStackTrace = undefined;
console.log(got.startsWith("boom:"), got.endsWith(":number"), (new Error("plain").stack as string).split("\n")[0]);
class K { constructor() { (this as any).sites = (() => { const p = E.prepareStackTrace; E.prepareStackTrace = (_: any, s: any) => s; const s = new Error().stack as any; E.prepareStackTrace = p; return s; })(); } }
const ks = (new K() as any).sites;
console.log(ks.some((s: any) => s.isConstructor()), ks.some((s: any) => s.getFunctionName() === "K"));
