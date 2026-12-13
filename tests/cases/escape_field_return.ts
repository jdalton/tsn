// Returning a field (or element) of an object returned by another function back out: the whole object must live until it reaches the caller.
interface Box { name: string; rows: string[]; }
function makeBox(n: number): Box {
  const rows: string[] = [];
  for (let i = 0; i < n; i++) rows.push("r" + i);
  return { name: "a" + n, rows: rows };
}
function getRows(n: number): string[] { const box = makeBox(n); return box.rows; }
function getRowsDirect(n: number): string[] { return makeBox(n).rows; }
function rowsOf(b: Box): string[] { return b.rows; }
function viaParam(n: number): string[] { return rowsOf(makeBox(n)); }
function makeBoxes(n: number): Box[] { const out: Box[] = []; for (let i = 0; i < n; i++) out.push(makeBox(i + 1)); return out; }
function lastBox(n: number): Box { const bs = makeBoxes(n); return bs[bs.length - 1]; }
function popped(n: number): Box { return makeBoxes(n).pop()!; }
function deep(n: number): string[] { const bs = makeBoxes(n); const b = bs[0]; return b.rows; }
function churn(): number { let t = 0; for (let i = 0; i < 2000; i++) { const junk = [i, i + 1, i + 2]; t += junk.length; } return t; }
const a = getRows(3), b = getRowsDirect(4), c = viaParam(2), d = lastBox(3), e = popped(4), f = deep(5);
console.log(churn());
console.log(a.join("|"), b.join("|"), c.join("|"));
console.log(d.name, d.rows.join("|"), e.name, e.rows.join("|"), f.join("|"));
