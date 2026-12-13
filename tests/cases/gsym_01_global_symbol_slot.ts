// globalThis[KEY] with KEY = Symbol.for("...") (pi's theme.ts shares the current theme across module loaders this way):
// a typed slot on the global object, absent (undefined) until written; two Symbol.for consts with the same string are the same key.
class Box {
  readonly name: string;
  constructor(name: string) {
    this.name = name;
  }
}

const KEY = Symbol.for("tsn-test:box");
const SAME = Symbol.for("tsn-test:box");
const OTHER = Symbol.for("tsn-test:other");
const COUNT = Symbol("count");

function getBox(): Box | undefined {
  return (globalThis as Record<symbol, Box | undefined>)[KEY];
}

function setBox(b: Box): void {
  (globalThis as Record<symbol, Box>)[KEY] = b;
}

function need(): string {
  const b = (globalThis as Record<symbol, Box>)[KEY];
  if (!b) return "missing";
  return b.name;
}

console.log(getBox() === undefined, need());
setBox(new Box("first"));
console.log(getBox()?.name, need(), (globalThis as Record<symbol, Box>)[SAME].name);
console.log((globalThis as Record<symbol, Box | undefined>)[OTHER] === undefined);
(globalThis as Record<symbol, Box>)[SAME] = new Box("second");
console.log(need());
(globalThis as Record<symbol, number>)[COUNT] = 1;
(globalThis as Record<symbol, number>)[COUNT] = (globalThis as Record<symbol, number>)[COUNT] + 41;
console.log((globalThis as Record<symbol, number>)[COUNT]);
