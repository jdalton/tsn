import { counter, bump, label, type Point } from "./a.ts";
import { twice as tw } from "./b.ts";
import type { Shape } from "./types.ts";
import "./side.ts";
export {};

console.log("main start", counter);
bump();
bump();
console.log("after bumps", counter); // live binding
console.log(label("x"), tw(21));
const s: Shape = { kind: "sq", size: 3 };
console.log(s.kind, s.size);
const p: Point = { x: 1, y: 2 };
console.log(p);
const fs = [bump, tw];
console.log(typeof fs[0], fs[1](5));
import { double, counter as c2, pong } from "./c.ts";
console.log(double(4), c2, pong(4));
