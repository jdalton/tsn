// tsnhint source=fnv128:a27803e705cdd581f081eb72a3c30550
// colord (tools/ago.py record colord): the manipulations (lighten / saturate / rotate) rebuild a color from an HSLA object
// through parse(): parseRgba sees it first (r/g/b undefined, so no hint pays there), then parseHsla, whose bindings are numbers.
declare module "src/colorModels/hsl.ts" {
  function parseHsla(p: { h: number; s: number; l: number; a: number }): void;
}
