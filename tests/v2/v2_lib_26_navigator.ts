export {};
// the navigator global (Node >= 21)
console.log(typeof navigator, typeof Navigator, navigator instanceof Navigator);
console.log(navigator);
console.log(/^Node\.js\/\d+$/.test(navigator.userAgent));
console.log(navigator.language, navigator.languages, navigator.platform);
console.log(typeof navigator.hardwareConcurrency, navigator.hardwareConcurrency >= 1);
console.log(Object.keys(navigator), Object.getOwnPropertyNames(Navigator.prototype).filter(k => k !== "locks").sort());
const ks: string[] = []; for (const k in navigator) if (k !== "locks") ks.push(k); console.log(ks.sort());
console.log(Object.prototype.toString.call(navigator));
try { new (Navigator as any)(); } catch (e) { console.log((e as any).code, (e as Error).message); }
const isCf = typeof navigator !== "undefined" && navigator?.userAgent?.includes("Cloudflare");
console.log(isCf);
