// Loops over arrays and typed arrays in generator / async bodies while other code changes the array during the
// suspension: what a loop computed before it suspended (length, element buffer, "all numbers", the index range) is not
// what it resumes with.
export {};
const out: string[] = [];
const L = (s: string) => { out.push(s); };

function* each(xs: number[]): Generator<number, number> {
  let s = 0;
  for (let i = 0; i < xs.length; i++) {
    s += xs[i];
    yield xs[i] * 2;
    s += xs[i];               // the element may have changed, or be gone
  }
  return s;
}
function* window(xs: number[], w: number): Generator<number, string> {
  let best = -Infinity, n = 0;
  for (let i = 0; i + w <= xs.length; i++) {
    let t = 0;
    for (let j = 0; j < w; j++) t += xs[i + j];       // a loop with no suspension inside a loop with one
    if (t > best) best = t;
    n++;
    yield t;
  }
  return best + "/" + n;
}
function* typed(ta: Float64Array, ia: Int32Array): Generator<number, number> {
  let s = 0;
  for (let i = 0; i < ta.length; i++) {
    ta[i] = ta[i] * 2 + ia[i];
    const got: number | undefined = yield ta[i];
    if (got !== undefined) ia[(i + 1) % ia.length] = got;
    s += ta[i] - ia[i];
  }
  return s;
}
function* matrix(rows: number[][]): Generator<number, number> {
  let s = 0;
  for (let r = 0; r < rows.length; r++) {
    const row = rows[r];
    for (let c = 0; c < row.length; c++) {
      s += row[c] * (r + 1);
      if (c % 2 === 1) yield s;
    }
  }
  return s;
}
async function drain(xs: number[], hook: (i: number) => void): Promise<string> {
  let s = 0, k = 0;
  for (let i = 0; i < xs.length; i++) {
    s += xs[i];
    hook(i);
    await null;
    s += xs.length > i ? xs[i] * 0.5 : -1;
    k++;
  }
  let t = 0;
  for (const x of xs) { t += x; if (t > 1e6) break; await null; }
  return s + " " + k + " " + t;
}

function main1() {
  // grow, shrink, and replace elements between resumptions
  const a = [1, 2, 3, 4];
  const g = each(a); const seen: number[] = [];
  let r = g.next(); let step = 0;
  while (!r.done) {
    seen.push(r.value);
    if (step === 0) a.push(10, 20);
    if (step === 1) a[1] = 100;
    if (step === 2) a.length = 4;
    if (step === 3) (a as any[])[3] = 0.5;
    step++;
    r = g.next();
  }
  L("each " + seen.join(" ") + " -> " + r.value + " [" + a.join() + "]");
  // an element that stops being a number, and a hole
  const b: any[] = [1.5, 2.5, 3.5, 4.5, 5.5];
  const g2 = each(b as number[]); const s2: any[] = [];
  let r2 = g2.next(); step = 0;
  while (!r2.done) {
    s2.push(r2.value);
    if (step === 0) b[0] = "x";
    if (step === 1) delete b[2];
    if (step === 2) b[3] = { valueOf() { return 7; } };
    step++;
    r2 = g2.next();
  }
  L("each2 " + s2.join(" ") + " -> " + r2.value);
  const c = [5, 1, 4, 2, 8, 3, 9];
  const g3 = window(c, 3); const s3: number[] = [];
  let r3 = g3.next(); step = 0;
  while (!r3.done) { s3.push(r3.value); if (step === 1) c.splice(0, 2); if (step === 2) c.push(50, 60); step++; r3 = g3.next(); }
  L("window " + s3.join(" ") + " -> " + r3.value);
  const ta = new Float64Array([0.5, 1.5, 2.5, 3.5]), ia = new Int32Array([1, 2, 3, 4]);
  const g4 = typed(ta, ia); const s4: number[] = [];
  let r4 = g4.next(); step = 0;
  while (!r4.done) { s4.push(r4.value); ta[(step + 1) % 4] += 0.25; r4 = g4.next(step % 2 ? step * 3 : undefined); step++; }
  L("typed " + s4.join(" ") + " -> " + r4.value + " [" + Array.from(ta).join() + "] [" + Array.from(ia).join() + "]");
  const m = [[1, 2, 3], [4, 5], [6, 7, 8, 9]];
  const g5 = matrix(m); const s5: number[] = [];
  let r5 = g5.next(); step = 0;
  while (!r5.done) { s5.push(r5.value); if (step === 0) m[0].push(30, 40); if (step === 2) m.push([100, 200]); if (step === 3) m[2].length = 2; step++; r5 = g5.next(); }
  L("matrix " + s5.join(" ") + " -> " + r5.value);
}
async function main() {
  main1();
  const d = [1, 2, 3];
  L("drain " + (await drain(d, (i) => { if (i === 0) d.push(4, 5); if (i === 3) d.pop(); if (i === 1) d[2] = 30; })));
  const e = [1, 2, 3, 4, 5, 6];
  L("drain2 " + (await drain(e, (i) => { if (i === 2) e.length = 3; })));
  console.log(out.join("\n"));
}
main();
