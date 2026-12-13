// Two mutually-calling function declarations in a function (jsonc-parser's visit: scanNext calls handleError, and handleError calls scanNext).
// The latter is used before its declaration and is hoisted to the block start; the former it captures is also not yet built then - the former must be hoisted to the block start too (it must not capture by value a variable that is not yet declared).
function run(text: string): string {
  let pos = 0;
  let errors = 0;
  function next(): number {
    if (pos >= text.length) return -1;
    const c = text.charCodeAt(pos++);
    if (c === 33) fail(c);
    return c;
  }
  function fail(code: number, skip: number[] = []): void {
    errors++;
    if (code === 33 && skip.length === 0) {
      const n = next(); // Swallow the next one
      if (n === 33) errors += 100;
    }
  }
  function all(): number {
    let sum = 0;
    for (let c = next(); c >= 0; c = next()) sum += c;
    return sum;
  }
  const s = all();
  return s + "/" + errors;
}
console.log(run("a!bc!"), run("!!"), run(""));
