// Array.from(array), Array.from(match result ?? []): shallow copies (es-toolkit's words).
const P = /[a-z]+/g;
function words(str: string): string[] {
  return Array.from(str.match(P) ?? []);
}
console.log(JSON.stringify(words("ab cd ef")), JSON.stringify(words("12")));
const a: number[] = [1, 2, 3];
const b = Array.from(a);
b.push(4);
console.log(a.length, b.length, b.join(","));
const objs = [{ x: 1 }, { x: 2 }];
const c = Array.from(objs);
c[0].x = 9;
console.log(objs[0].x, c === objs);
