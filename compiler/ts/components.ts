/**
 * Postorder over validated, ordered dependencies. The first walk defines
 * startup. Each later walk is independent: import() skips startup, while
 * require(ESM) keeps it because the caller may itself run during startup.
 */
export class EvaluationOrder {
  private deps: number[][];
  private startup: boolean[];
  private seen: number[];
  private next: number[];
  private walk = 0;

  constructor(deps: number[][]) {
    this.deps = deps;
    this.startup = new Array<boolean>(deps.length).fill(false);
    this.seen = new Array<number>(deps.length).fill(0);
    this.next = new Array<number>(deps.length).fill(0);
  }

  plan(roots: number[], skipStartup: boolean): number[] {
    const { deps, seen, startup, next } = this;
    if (!Array.isArray(roots) || typeof skipStartup !== "boolean" || (this.walk === 0 && skipStartup)) {
      throw new Error("Invalid evaluation plan");
    }
    for (const root of roots) {
      if (!Number.isInteger(root) || root < 0 || root >= deps.length) {
        throw new Error("Invalid evaluation root");
      }
    }
    // A walk number avoids clearing a graph-sized array on every lazy load.
    // The startup closure has no outgoing edge, so skipping it on entry is
    // equivalent to removing its vertices from the completed postorder.
    const walk = ++this.walk;
    const stack: number[] = [];
    const order: number[] = [];
    for (const root of roots) {
      if (seen[root] === walk || (skipStartup && startup[root])) continue;
      seen[root] = walk;
      next[root] = 0;
      stack.push(root);
      while (stack.length > 0) {
        const u = stack[stack.length - 1];
        const j = next[u];
        if (j === deps[u].length) {
          stack.pop();
          order.push(u);
          if (walk === 1) startup[u] = true;
        } else {
          next[u] = j + 1;
          const v = deps[u][j];
          if (seen[v] === walk || (skipStartup && startup[v])) continue;
          seen[v] = walk;
          next[v] = 0;
          stack.push(v);
        }
      }
    }
    return order;
  }
}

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

  const roots: number[] = [];
  for (let u = 0; u < n; u++) roots.push(u);
  const order = new EvaluationOrder(deps).plan(roots, false);

  // In decreasing finish order, each reverse search reaches precisely one
  // unranked component. Any importer outside it already has a smaller rank.
  const stack: number[] = [];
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
