export {};
// String.prototype.normalize, FinalizationRegistry, Object.prototype.toString with Symbol.toStringTag
const s = "é é ﬁ ẛ̣ \u{1d400}";
for (const f of ["NFC", "NFD", "NFKC", "NFKD"] as const) {
  const n = s.normalize(f);
  console.log(f, n.length, Array.from(n).map((c) => c.codePointAt(0)!.toString(16)).join(" "));
}
console.log("café".normalize() === "café".normalize(), "abc".normalize("NFD"), "\ud800x".normalize().length);
try { "x".normalize("nfc" as any); } catch (e) { console.log((e as Error).name, (e as Error).message); }

const reg = new FinalizationRegistry<string>((held) => console.log("cleanup", held));
const token = {};
console.log(reg.register({}, "a", token), reg.unregister(token), reg.unregister(token), reg.register({}, "b"));
console.log(String(reg), Object.prototype.toString.call(reg), reg instanceof FinalizationRegistry, typeof FinalizationRegistry);
for (const f of [
  () => (FinalizationRegistry as any)(() => 1),
  () => new FinalizationRegistry(5 as any),
  () => reg.register(1 as any, "x"),
  () => { const o = {}; reg.register(o, o as any); },
  () => reg.register({}, "x", 5 as any),
  () => reg.unregister(5 as any),
  () => (FinalizationRegistry.prototype.register as any).call({}, {}, 1),
]) {
  try { f(); console.log("ok"); } catch (e) { console.log((e as Error).name, (e as Error).message); }
}

const tagged = { get [Symbol.toStringTag]() { return "Custom"; } };
console.log(Object.prototype.toString.call(tagged), String(tagged), `${{ [Symbol.toStringTag]: "Lit" }}`, String({ [Symbol.toStringTag]: 5 }));
console.log(Object.prototype.toString.call(Promise.resolve(1)), Object.prototype.toString.call(new WeakRef({})), Object.prototype.toString.call(Symbol("s")));
console.log(Object.prototype.toString.call([]), Object.prototype.toString.call(null), Object.prototype.toString.call(new Map()), Object.prototype.toString.call(10n));
console.log(reg, [reg]);
