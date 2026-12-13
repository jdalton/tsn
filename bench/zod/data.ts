// Data shared by both sides: deterministically generate the JSON text of N records (both tsn and Node import this file).
export const N = 20000;
export function makeJson(n: number): string {
  const parts: string[] = [];
  let seed = 12345;
  const rnd = (): number => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed;
  };
  for (let i = 0; i < n; i++) {
    const tags: string[] = [];
    const k = rnd() % 4;
    for (let j = 0; j < k; j++) tags.push("t" + (rnd() % 1000));
    const role = ["admin", "user", "guest"][rnd() % 3];
    const pos = rnd() % 2 === 0 ? '{"kind":"point","x":' + (rnd() % 100) + ',"y":' + (rnd() % 100) + "}" : '{"kind":"none"}';
    parts.push(
      '{"id":' + i + ',"name":"user' + i + '","email":"u' + i + '@example.com","age":' + (rnd() % 100) +
        ',"score":' + (rnd() % 10000) / 100 + ',"active":' + (rnd() % 2 === 0) + ',"role":"' + role +
        '","tags":' + JSON.stringify(tags) + ',"pos":' + pos + "}",
    );
  }
  return "[" + parts.join(",") + "]";
}
