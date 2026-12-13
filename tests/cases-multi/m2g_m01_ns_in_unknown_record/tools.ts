export const version = "1.2";
export const limit = 3;
export function double(x: number): number { return x * 2; }
export class Box { readonly v: number; constructor(v: number) { this.v = v; } get twice(): number { return this.v * 2; } }
export const zebra = { name: "z" };
