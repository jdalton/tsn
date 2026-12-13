// A global built-in function used as a value
type Encode = (value: string) => string;
interface Opts { encode?: Encode | false; decode?: Encode | false }
function pick(o: Opts) {
  const { encode = encodeURIComponent, decode = decodeURIComponent } = o;
  return [encode ? encode("a b/ü") : "-", decode ? decode("%E2%82%AC%20x") : "-"];
}
console.log(pick({}).join(" "), pick({ encode: false }).join(" "), pick({ decode: (s) => s.toUpperCase() }).join(" "));
const enc: (s: string) => string = encodeURI;
console.log(enc("http://x/a b?q=ü"), [decodeURI][0]("%41%20b"));
console.log(["1.5", "x", " 2e3 "].map(parseFloat).join(","));
console.log([1, NaN, Infinity].map(isNaN).join(","), [1, NaN, Infinity].map(isFinite).join(","));
try {
  const d: Encode = decodeURIComponent;
  d("%E0%A4%A");
} catch (e) {
  console.log((e as Error).name);
}
