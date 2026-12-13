// a program that replaces parseInt / isNaN / Number.isInteger / String.fromCharCode by name: the calls follow the replacement
function f(s: string): number { let t = 0; for (let i = 0; i < 3; i++) t += parseInt(s) + i; return t; }
function g(x: any): string { return (isNaN(x) ? "nan" : "ok") + (Number.isInteger(x) ? "int" : "frac") + String.fromCharCode(65, 66); }
console.log(f("21"), g(1.5), g("q"));
(globalThis as any).parseInt = (s: string) => s + "!";
console.log(f("21"), parseInt("4"));
(globalThis as any).isNaN = (x: any) => "maybe";
(Number as any).isInteger = (x: any) => 0;
console.log(g(3), typeof isNaN(1));
(String as any).fromCharCode = (...a: number[]) => a.length;
console.log(g(3), String.fromCharCode(1, 2, 3) + 1);
