// Pick<C, methods of C> is a method-bearing object type dispatched by member name: class instances and object literals of functions both fit
// (pi model-catalog-refresh `Pick<ModelRuntime, "refresh">` filled by a literal in tests, mermaid.ts `Pick<Theme, …>` by the theme)
class Theme {
  fg(color: string, text: string): string { return color + text; }
  bold(text: string): string { return "*" + text + "*"; }
}
type Mini = Pick<Theme, "fg">;
function use(t: Mini): string { return t.fg("red", "x"); }
console.log(use(new Theme()));
console.log(use({ fg: (c: string, s: string) => c + ":" + s }));
const views: Mini[] = [new Theme(), { fg: (c: string, s: string) => `[${c}]${s}` }];
for (const v of views) console.log(v.fg("blue", "y"));
const seen = new WeakMap<Mini, number>();
const t = new Theme();
seen.set(t, 1);
const asMini: Mini = t;
console.log(seen.get(asMini), asMini === t);
