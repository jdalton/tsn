import { late } from "./b.ts";
export function callLate(): string { return late(); }
console.log("d init");
