interface Ext { renderers: { [name: string]: (t: string) => string }; childTokens: { [name: string]: string[] } }
interface Opts { extensions?: Ext | null }
const o: Opts = { extensions: { renderers: { x: (t) => t + "!" }, childTokens: { y: ["a"] } } };
const o2: Opts = {};
for (const k of ["x", "y"]) {
  console.log(k, !!o.extensions?.renderers?.[k], o.extensions?.childTokens?.[k]?.length, !!o2.extensions?.renderers?.[k]);
  if (o.extensions?.renderers?.[k]) console.log(o.extensions.renderers[k]("q"));
}
