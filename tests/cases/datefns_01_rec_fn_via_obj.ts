interface Loc {
  name: string;
  fr: FR;
}
type FR = <D extends Date>(token: string, d: D, opts?: Opts) => string;
interface Opts { locale?: Pick<Loc, "name" | "fr"> }
const l: Loc = { name: "en", fr: (t, d, o) => t + d.getTime() + (o?.locale?.name ?? "-") };
console.log(l.fr("x", new Date(5), { locale: l }));
console.log(l.fr("y", new Date(6)));
