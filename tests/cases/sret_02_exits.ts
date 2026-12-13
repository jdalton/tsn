// The leftover exits as tree nodes: return through nested finally blocks, break / continue across finally, labeled jumps, return of never.
function fail(msg: string): never {
  throw new Error(msg);
}
function nested(n: number): number {
  let log = "";
  try {
    try {
      if (n === 1) return 10;
      log += "a";
    } finally {
      log += "f1";
      console.log("inner", log);
    }
    if (n === 2) return 20;
  } finally {
    console.log("outer", log);
  }
  return 30;
}
function jumps(): string {
  let out = "";
  outer: for (let i = 0; i < 4; i++) {
    for (let j = 0; j < 4; j++) {
      try {
        if (j === 1) continue;
        if (j === 3) continue outer;
        if (i === 2) break outer;
        out += `${i}${j} `;
      } finally {
        out += "f ";
      }
    }
  }
  return out;
}
function pick(k: number): string {
  if (k > 0) return "pos";
  return fail("neg " + k);
}
console.log(nested(1), nested(2), nested(3));
console.log(jumps());
console.log(pick(1));
try {
  console.log(pick(-1));
} catch (e) {
  console.log((e as Error).message);
}
