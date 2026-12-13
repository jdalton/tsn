export {};
// short-lived objects that never leave the function (scalar replacement)
function run(n: number): number {
  let acc = 0;
  for (let i = 0; i < n; i++) {
    const p = { x: i % 100, y: (i * 3) % 100 };
    const q = { x: p.y + 1, y: p.x - 1 };
    q.x = q.x * 2;
    acc += p.x * q.x + p.y * q.y;
  }
  return acc;
}
console.log("scalar", run(30000000));
