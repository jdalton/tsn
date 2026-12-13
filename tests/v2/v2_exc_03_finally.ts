export {};
// finally: completions (normal, throw, return, break, continue) and finally's own completion replacing them
function ret(): string {
  try {
    return "from try";
  } finally {
    console.log("finally runs before return");
  }
}
console.log(ret());
function override(): string {
  try {
    throw new Error("lost");
  } finally {
    return "finally wins";
  }
}
console.log(override());
function retOverride(): number {
  try {
    return 1;
  } finally {
    return 2;
  }
}
console.log(retOverride());
function order(): string[] {
  const log: string[] = [];
  for (let i = 0; i < 5; i++) {
    try {
      if (i === 1) continue;
      if (i === 3) break;
      log.push("body " + i);
    } finally {
      log.push("fin " + i);
    }
  }
  return log;
}
console.log(order().join(", "));
function nested(): string {
  let s = "";
  try {
    try {
      s += "a";
      throw new Error("inner");
    } finally {
      s += "b";
    }
  } catch (e: any) {
    s += "c(" + e.message + ")";
  } finally {
    s += "d";
  }
  return s;
}
console.log(nested());
function deep(n: number): number {
  let count = 0;
  while (true) {
    try {
      try {
        count++;
        if (count > n) return count * 10;
      } finally {
        count += 100;
      }
    } finally {
      if (count > 1000) break;
    }
  }
  return -count;
}
console.log(deep(2), deep(20));
function catchThenFinally(): string {
  let r = "";
  try {
    throw new Error("x");
  } catch (e: any) {
    r += "catch;";
    try {
      throw new Error("y");
    } finally {
      r += "inner finally;";
    }
  } finally {
    r += "outer finally;";
  }
  return r;
}
try {
  catchThenFinally();
} catch (e: any) {
  console.log("escaped:", e.message);
}
let k = 0;
while (k < 3) {
  k++;
  try {
    if (k === 2) continue;
    console.log("k", k);
  } finally {
    console.log("fin k", k);
  }
}
