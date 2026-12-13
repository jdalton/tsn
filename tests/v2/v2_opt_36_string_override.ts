export {};
// Round 5 (w173): a program that replaces String.prototype.charCodeAt: the inline read must not be used (NK::Inh).
const s = "hello".repeat(2);
let a = 0;
for (let i = 0; i < s.length; i++) a += s.charCodeAt(i);
console.log(a);
(String.prototype as unknown as Record<string, unknown>).charCodeAt = function (this: string, i: number) { return i * 2; };
let b = 0;
for (let i = 0; i < s.length; i++) b += s.charCodeAt(i);
console.log(b, s.charCodeAt(3));
