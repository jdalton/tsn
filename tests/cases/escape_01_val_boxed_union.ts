// docs/REPORT-escape.md: a never-written small object stays stored by value when it is boxed into a union / unknown place, as long
// as the program never observes a dynamic value's identity (facts_rep.rs prepare_dyn_identity). Mirrors colord's conversions.
interface Hsla { h: number; s: number; l: number; a: number }
interface Rgba { r: number; g: number; b: number; a: number }

type Input = string | Record<string, unknown>;

class Color {
  readonly rgba: Rgba;
  constructor(input: unknown) {
    this.rgba = parse(input as Input);
  }
  toHsla(): Hsla { return toHsla(this.rgba); }
  lighten(x: number): Color {
    const h = this.toHsla();
    return new Color({ h: h.h, s: h.s, l: Math.min(100, h.l + x), a: h.a });
  }
}

function toHsla({ r, g, b, a }: Rgba): Hsla {
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  return { h: (max - min) % 360, s: max === 0 ? 0 : ((max - min) / max) * 100, l: ((max + min) / 510) * 100, a };
}
function toRgba({ h, s, l, a }: Hsla): Rgba {
  const v = (l / 100) * 255;
  return { r: Math.round(v), g: Math.round(v * (1 - s / 100)), b: Math.round(h % 256), a };
}

function parse(input: Input): Rgba {
  if (typeof input === "string") return { r: input.length, g: 0, b: 0, a: 1 };
  const n = (k: string) => Number(input[k]);
  if (input.h !== undefined) return toRgba({ h: n("h"), s: n("s"), l: n("l"), a: n("a") });
  return { r: n("r"), g: n("g"), b: n("b"), a: n("a") };
}

function describe(x: unknown): string {
  const o = x as Record<string, number>;
  return Object.keys(o).map((k) => k + "=" + o[k].toFixed(2)).join(",");
}

let acc = 0;
let last = "";
for (let i = 0; i < 2000; i++) {
  const c = new Color({ r: i % 256, g: (i * 7) % 256, b: (i * 13) % 256, a: 1 });
  const d = c.lighten(5).lighten(3);
  const h = d.toHsla();
  acc += h.h + h.s + h.l + d.rgba.r;
  if (i % 500 === 0) last += describe(h) + ";" + describe(d.rgba) + "|";
}
console.log(acc.toFixed(3));
console.log(last);
const box: unknown = toHsla({ r: 1, g: 2, b: 3, a: 0.5 });
console.log(JSON.stringify(box), typeof box);
