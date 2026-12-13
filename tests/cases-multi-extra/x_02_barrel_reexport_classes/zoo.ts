import { total } from "./state.ts";
export interface Named { name: string }
export interface Speaker { speak(): string }
export class Animal implements Speaker { name: string; constructor(name: string) { this.name = name; } speak(): string { return "..."; } }
export class Dog extends Animal { speak(): string { return this.name + " woof"; } }
export function describe(a: Animal): string { if (a.name === "bad") throw new Error("bad animal " + total); return a.name + ":" + a.speak(); }
export function firstOf<T>(xs: T[]): T | undefined { return xs.length > 0 ? xs[0] : undefined; }
export type ShapeU = { kind: "circle"; r: number } | { kind: "rect"; w: number; h: number };
export function area(s: ShapeU): number { return s.kind === "circle" ? 3 * s.r * s.r : s.w * s.h; }
console.log("zoo");
