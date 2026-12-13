// tsn-node-flags: --experimental-transform-types
const enum Q { NoValue, Unquoted, Single, Double }
interface Cbs { onattribute?(name: string, value: string, quote?: string | null): void }
const cbs: Cbs = { onattribute: (n, v, q) => console.log(n, v, q === undefined ? "U" : q === null ? "N" : q) };
function f(quote: Q) {
  cbs.onattribute?.("a", "b", quote === Q.Double ? '"' : quote === Q.Single ? "'" : quote === Q.NoValue ? undefined : null);
}
f(Q.Double); f(Q.Single); f(Q.NoValue); f(Q.Unquoted);
