export {};
// RegExp and Symbol errors are catchable TypeError/SyntaxError (no process exit)
function t(name: string, f: () => unknown): void {
  try { const r = f(); console.log(name, "ok", r); }
  catch (e) { const x = e as Error; console.log(name, x instanceof Error ? x.constructor.name : typeof x, x.message); }
}
t("ctor-paren", () => new RegExp("("));
t("ctor-flags", () => new RegExp("a", "zz"));
t("match-str", () => "a".match("("));
t("search-str", () => "a".search("[") );
t("matchAll-str", () => [..."a".matchAll("(" as any)]);
t("matchAll-nonglobal", () => [..."a".matchAll(/a/)]);
t("replaceAll-nonglobal", () => "aa".replaceAll(/a/, "b"));
t("exec-recv", () => RegExp.prototype.exec.call({} as any, "x"));
t("test-recv", () => RegExp.prototype.test.call({} as any, "x"));
t("tostring-recv", () => RegExp.prototype.toString.call(5 as any));
t("source-recv", () => Object.getOwnPropertyDescriptor(RegExp.prototype, "source")!.get!.call(5));
t("global-recv", () => Object.getOwnPropertyDescriptor(RegExp.prototype, "global")!.get!.call({}));
t("keyFor", () => Symbol.keyFor("x" as any));
t("keyFor-obj", () => Symbol.keyFor({} as any));
t("sym-tostring", () => Symbol.prototype.toString.call(1 as any));
t("sym-valueof", () => Symbol.prototype.valueOf.call("s" as any));
t("getOwnSyms-null", () => Object.getOwnPropertySymbols(null as any));
t("after", () => /b+/.exec("abbc")![0]);
