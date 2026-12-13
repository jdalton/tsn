export {};
// Round 5 (w173): a program that replaces a Math function: the solve must not assume a number (NK::Inh "intact").
const r1 = Math.sqrt(16);
console.log(r1 + 1);
(Math as unknown as Record<string, unknown>).sqrt = (x: number) => "root of " + x;
const r2 = Math.sqrt(16) as unknown as string;
console.log(r2 + 1, typeof r2);
