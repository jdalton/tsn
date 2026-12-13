// Game of Life: a 2D grid with two Uint8Array swapped back and forth
const W = 12;
const H = 8;
function at(g: Uint8Array, x: number, y: number): number {
  return g[((y + H) % H) * W + ((x + W) % W)];
}
function step(cur: Uint8Array, next: Uint8Array): void {
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      let n = 0;
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if (dx !== 0 || dy !== 0) n += at(cur, x + dx, y + dy);
      const alive = cur[y * W + x] === 1;
      next[y * W + x] = n === 3 || (alive && n === 2) ? 1 : 0;
    }
  }
}
function draw(g: Uint8Array): void {
  for (let y = 0; y < H; y++) {
    let line = "";
    for (let x = 0; x < W; x++) line += g[y * W + x] ? "#" : ".";
    console.log(line);
  }
}
let a = new Uint8Array(W * H);
let b = new Uint8Array(W * H);
// Glider
for (const [x, y] of [[1, 0], [2, 1], [0, 2], [1, 2], [2, 2]]) a[y * W + x] = 1;
draw(a);
for (let gen = 1; gen <= 8; gen++) {
  step(a, b);
  const t = a;
  a = b;
  b = t;
}
console.log("after 8:");
draw(a);
console.log(a.reduce((s, c) => s + c, 0), a.indexOf(1), a.lastIndexOf(1));
// Row and column totals
const rowSums = new Uint8Array(H);
const colSums = new Uint8Array(W);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
  rowSums[y] += a[y * W + x];
  colSums[x] += a[y * W + x];
}
console.log(rowSums.join(""), colSums.join(""));
// Flood fill: count connected components
function regions(g: Uint8Array): number {
  const seen = new Uint8Array(g.length);
  let count = 0;
  const stack = new Int32Array(g.length);
  for (let start = 0; start < g.length; start++) {
    if (!g[start] || seen[start]) continue;
    count++;
    let top = 0;
    stack[top++] = start;
    seen[start] = 1;
    while (top > 0) {
      const p = stack[--top];
      const px = p % W;
      const py = (p - px) / W;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const nx = px + dx;
        const ny = py + dy;
        if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
        const q = ny * W + nx;
        if (g[q] && !seen[q]) {
          seen[q] = 1;
          stack[top++] = q;
        }
      }
    }
  }
  return count;
}
const map = new Uint8Array(W * H);
map.fill(1, 0, 3);
map.fill(1, W * 2 + 5, W * 2 + 8);
map[W * 3 + 6] = 1;
map[W * 7 + 11] = 1;
console.log(regions(map), regions(a), regions(new Uint8Array(W * H)));
