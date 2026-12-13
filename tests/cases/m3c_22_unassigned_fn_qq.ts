// Variables declared with a function / object type and no initial value, filled on first use by `v ?? (v = …)` / `v ??= …` (openai's
// internal/utils/bytes.ts decodeUTF8, detect-platform.ts getPlatformHeaders): undefined until the first assignment.
let fmt_: (n: number) => string;
let calls = 0;

function fmt(n: number): string {
  return (fmt_ ?? (calls++, (fmt_ = (x: number) => "#" + x)))(n);
}

let cache: Map<string, number>;
function getCache(): Map<string, number> {
  return cache ?? (cache = new Map([["a", 1]]));
}

type Props = { lang: string; version: string };
let props_: Props;
let made = 0;
const getProps = () => (props_ ??= (made++, { lang: "js", version: "1.0" }));

console.log(fmt(1), fmt(2), calls);
console.log(JSON.stringify({ ...getProps() }), getProps() === getProps(), made);
console.log(getCache().get("a"), getCache() === getCache());
