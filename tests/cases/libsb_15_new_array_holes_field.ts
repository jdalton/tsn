// new Array(n) stored in an object field and filled later by position (msgpack StackArrayState.array).
type State = { size: number; array: Array<unknown>; position: number };
function make(size: number): State {
  return { size, array: new Array(size), position: 0 };
}
const s = make(3);
console.log(s.array.length, s.array[1] === undefined, JSON.stringify(s.array));
while (s.position < s.size) {
  s.array[s.position] = s.position === 1 ? "two" : s.position * 10;
  s.position++;
}
console.log(JSON.stringify(s.array));
const t = make(2);
t.array[0] = 1;
console.log(t.array.length, Object.keys(t.array).join("|"), JSON.stringify(t.array));
