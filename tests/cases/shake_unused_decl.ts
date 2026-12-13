// Top-level declarations that nobody uses are not generated: even an uncompilable construct inside them (a function's source text) does not block the program.
function work(x: number) { return x * 2; }
const viaSource = () => 'return ' + work.toString();
function unusedToo() { return viaSource(); }
class Unused { m() { return unusedToo(); } }
const table = [1, 2, 3];
let counter = 0;
const used = (n: number) => { counter++; return work(n) + table[0]; };
console.log(used(20), counter);
