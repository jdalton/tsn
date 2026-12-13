export {};
// A `let` / `const` captured by a function declaration that is hoisted above it: the cell's initial value is never read
// while the closure has not escaped, so loads see only the stored values (charCodeAt on a proven string).
function createScanner(text: string, ignoreTrivia: boolean = false) {
  const len = text.length;
  let pos = 0, value = "", token = 0;
  function scanNext(): number {
    value = "";
    if (pos >= len) return (token = 17);
    const code = text.charCodeAt(pos);
    if (code === 32) {
      pos++;
      return (token = 15);
    }
    const start = pos;
    while (pos < len && text.charCodeAt(pos) !== 32) pos++;
    value = text.substring(start, pos);
    return (token = 6);
  }
  return {
    setPosition: (p: number) => {
      pos = p;
      token = 16;
    },
    getPosition: () => pos,
    scan: ignoreTrivia ? scanNext : scanNext,
    getToken: () => token,
    getTokenValue: () => value,
  };
}
function parse(text: string): number {
  const s = createScanner(text, false);
  let n = 0;
  while (s.scan() !== 17) n += s.getTokenValue().length * 3 + s.getToken();
  s.setPosition(2);
  return n + s.scan() + s.getPosition();
}
const parts: string[] = [];
for (let i = 0; i < 100; i++) parts.push("abc def" + i);
const doc = parts.join("\n");
let t = 0;
for (let i = 0; i < 20; i++) t += parse(doc);
console.log(t);

// the closure escapes before the store (kept, called after it): the initial value counts
const kept: (() => number)[] = [];
function early(k: number): number {
  kept.push(read);
  const s = k > 0 ? "xyz" : "pq";
  function read(): number {
    return s.charCodeAt(1);
  }
  return read();
}
console.log(early(1), early(0), kept.map((f) => f()).join(","));

// a held closure stored into a cell made before the captured one: the store makes it reachable
function viaOld(): number {
  let box: (() => number) | null = null;
  function peek(): number {
    return box ? 1 : 0;
  }
  let w = 5;
  function getW(): number {
    return w;
  }
  box = getW;
  w = 7;
  return peek() + getW();
}
console.log(viaOld());
