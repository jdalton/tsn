export function greet(name: string): string {
  return "hello, " + name;
}

export function total(xs: number[]): number {
  let s = 0;
  for (const x of xs) s += x;
  return s;
}
