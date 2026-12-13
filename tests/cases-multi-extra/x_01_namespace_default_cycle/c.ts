export interface Pt { x: number; y: number }
const name = "c-private";
export function helper(n: number): number { return n + name.length; }
export default function (n: number): number { return n * n; }
console.log("c init");
