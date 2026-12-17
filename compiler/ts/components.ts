/**
 * Dense topological ranks of the strongly connected components. Each edge
 * points from an importer to a dependency, so ranks never decrease along it.
 * Both passes of Kosaraju's algorithm use explicit stacks for deep graphs.
 */
export function componentRanks(deps: number[][]): number[] {
  if (!Array.isArray(deps)) throw new Error("Expected an array of module dependencies");
  const n = deps.length;
  const importers: number[][] = [];
  for (let i = 0; i < n; i++) importers.push([]);
  for (let u = 0; u < n; u++) {
    const row = deps[u];
    if (!Array.isArray(row)) throw new Error("Expected a dependency list for module " + u);
    for (let j = 0; j < row.length; j++) {
      const v = row[j];
      if (!Number.isInteger(v) || v < 0 || v >= n) {
        throw new Error("Invalid dependency index for module " + u);
      }
      importers[v].push(u);
    }
  }

  // A cursor of -1 means undiscovered. Suspend each parent at its next edge
  // until its child finishes, just as a recursive DFS would.
  const next = new Array<number>(n).fill(-1);
  const stack: number[] = [];
  const order: number[] = [];
  for (let root = 0; root < n; root++) {
    if (next[root] !== -1) continue;
    next[root] = 0;
    stack.push(root);
    while (stack.length > 0) {
      const u = stack[stack.length - 1];
      const j = next[u];
      if (j === deps[u].length) {
        stack.pop();
        order.push(u);
      } else {
        next[u] = j + 1;
        const v = deps[u][j];
        if (next[v] === -1) {
          next[v] = 0;
          stack.push(v);
        }
      }
    }
  }

  // In decreasing finish order, each reverse search reaches precisely one
  // unranked component. Any importer outside it already has a smaller rank.
  const ranks = new Array<number>(n).fill(-1);
  let rank = 0;
  for (let i = order.length - 1; i >= 0; i--) {
    const root = order[i];
    if (ranks[root] !== -1) continue;
    ranks[root] = rank;
    stack.push(root);
    while (stack.length > 0) {
      const u = stack.pop()!;
      for (const v of importers[u]) {
        if (ranks[v] !== -1) continue;
        ranks[v] = rank;
        stack.push(v);
      }
    }
    rank++;
  }
  return ranks;
}
