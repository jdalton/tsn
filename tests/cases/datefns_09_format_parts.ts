// Several patterns in date-fns format:
// - the map callback returns { isToken: false, … } / { isToken: true, … }, used as FormatPart[] (a union of objects with the same field representation)
// - `pattern.match(/(P+)(p+)?/) || []`, a group that did not participate in the match is undefined
// - e.constructor.name inside catch (e: any)
// - `a === "x" && obj.field` used only as a truthiness check
interface FormatPart {
  isToken: boolean;
  value: string;
}
function split(fmt: string): FormatPart[] {
  return fmt.match(/(\w)\1*|''|'(''|[^'])+('|$)|./g)!.map((s) => {
    if (s === "''") return { isToken: false, value: "'" };
    if (s[0] === "'") return { isToken: false, value: s.slice(1, -1) };
    if (/^[a-z]/i.test(s)) return { isToken: true, value: s };
    return { isToken: false, value: s };
  });
}
for (const p of split("yyyy-MM 'at' HH''mm")) console.log(p.isToken, JSON.stringify(p.value));

function longFmt(pattern: string): string {
  const m = pattern.match(/(P+)(p+)?/) || [];
  const datePart = m[1];
  const timePart = m[2];
  if (!timePart) return "date:" + datePart;
  return "date:" + datePart + " time:" + timePart;
}
console.log(longFmt("PP"), longFmt("PPpp"), longFmt("ppP"));

class MyError extends Error {}
function attempt(f: () => unknown) {
  try {
    console.log("ok", JSON.stringify(f()));
  } catch (e: any) {
    console.log("THROW", e.constructor.name, e.message);
  }
}
attempt(() => { throw new RangeError("bad range"); });
attempt(() => { throw new MyError("mine"); });
attempt(() => 5);

interface Ctx { formatting?: { wide: string }; plain: { wide: string } }
function pick(ctx: Ctx, kind: string): string {
  if (kind === "formatting" && ctx.formatting) return ctx.formatting.wide;
  return ctx.plain.wide;
}
console.log(pick({ plain: { wide: "P" } }, "formatting"), pick({ formatting: { wide: "F" }, plain: { wide: "P" } }, "formatting"));
