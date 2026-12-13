export interface Rgb { r: number; g: number; b: number }
export type Hex = string;
export const black: Rgb = { r: 0, g: 0, b: 0 };
export function toHex(c: Rgb): Hex {
  const h = (n: number) => n.toString(16).padStart(2, "0");
  return "#" + h(c.r) + h(c.g) + h(c.b);
}
