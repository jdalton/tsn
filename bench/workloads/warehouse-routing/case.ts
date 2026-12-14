import { MinQueue } from './upstream/src/heapify.ts';

const width = 162;
const height = 130;
const cells = width * height;

export function run(): string {
  let seed = 814729;
  function random(n: number): number {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return (seed >>> 8) % n;
  }

  // Zero marks a rack or the outer wall. Positive values are traversal times.
  const cost = new Uint8Array(cells);
  const distance = new Int32Array(cells);
  const previous = new Int32Array(cells);
  const closed = new Uint8Array(cells);
  const offsets = [-1, 1, -width, width];
  const queue = new MinQueue(cells);
  let hash = 0;
  let steps = 0;
  let totalCost = 0;
  let routes = 0;

  for (let shift = 0; shift < 4; shift++) {
    // Two-cell aisles between racks, with cross aisles every sixteen rows.
    const spacing = 5 + shift;
    for (let y = 1; y < height - 1; y++) {
      for (let x = 1; x < width - 1; x++) {
        cost[y * width + x] = (x - 1) % spacing < 2 || (y - 1) % 16 < 3 ? 1 : 0;
      }
    }
    // Congested patches of floor near active picking stations.
    for (let i = 0; i < 80; i++) {
      const corner = (1 + random(height - 10)) * width + 1 + random(width - 13);
      const delay = 2 + random(5);
      for (let y = 0; y < 9; y++) {
        for (let x = 0; x < 12; x++) {
          const cell = corner + y * width + x;
          if (cost[cell]) cost[cell] = delay;
        }
      }
    }

    for (let job = 0; job < 224; job++) {
      let start = random(cells);
      while (!cost[start]) start = random(cells);
      let goal = random(cells);
      while (!cost[goal] || start === goal) goal = random(cells);
      const gx = goal % width;
      const gy = Math.floor(goal / width);
      distance.fill(0x7fffffff);
      closed.fill(0);
      distance[start] = 0;
      queue.clear();
      queue.push(start, 0);

      // Manhattan distance is consistent since every move costs at least one.
      // An improved route leaves a stale entry in the queue, skipped on pop.
      while (queue.size > 0) {
        const here = queue.pop()!;
        if (closed[here]) continue;
        closed[here] = 1;
        if (here === goal) break;
        for (let i = 0; i < 4; i++) {
          const next = here + offsets[i];
          if (!cost[next] || closed[next]) continue;
          const time = distance[here] + cost[next];
          if (time >= distance[next]) continue;
          distance[next] = time;
          previous[next] = here;
          const h = Math.abs(next % width - gx) + Math.abs(Math.floor(next / width) - gy);
          queue.push(next, time + h);
        }
      }

      if (!closed[goal]) throw new Error('Unreachable pick location');
      let remaining = distance[goal];
      totalCost += remaining;
      hash = (hash * 31 + remaining) >>> 0;
      for (let cell = goal; cell !== start; cell = previous[cell]) {
        const gap = Math.abs(cell - previous[cell]);
        remaining -= cost[cell];
        if (!cost[cell] || remaining < 0 || (gap !== 1 && gap !== width)) {
          throw new Error('Invalid route');
        }
        hash = (hash * 31 + cell) >>> 0;
        steps++;
      }
      if (remaining !== 0) throw new Error('Route cost mismatch');
      hash = (hash * 31 + start) >>> 0;
      routes++;
    }
  }
  if (routes !== 896 || steps < 50000 || totalCost <= steps) throw new Error('Incomplete routes');
  return routes + '/' + steps + '/' + totalCost + '/' + hash;
}
