// a program that replaces Math functions and global conversion functions by name: the calls follow the replacement
function g(x: number): number { let r = 0; for (let i = 0; i < 3; i++) r += Math.floor(x + i) + Math.abs(x - i); return r; }
function h(x: any): number { return Number(x) + Math.trunc(x); }
console.log(g(1.5), h("7.9"));
(Math as any).floor = (x: number) => 42;
console.log(g(1.5), Math.floor(7.9), h("7.9"));
(Math as any).trunc = function (x: number) { return "t" + x; };
console.log(h("7.9"), typeof Math.trunc(1));
(globalThis as any).Number = (x: any) => "n:" + x;
console.log(h(3), Number(5));
const saved = Math.abs;
(Math as any).abs = (x: number) => saved(x) + 1000;
console.log(g(1.5), Math.abs(-2));
