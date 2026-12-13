export const delay = (ms: number, v: string) => new Promise<string>((res) => setTimeout(() => res(v), ms));
export let ready = "util-loaded";
console.log("util top");
