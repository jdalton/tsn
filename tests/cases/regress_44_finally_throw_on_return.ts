// Bug: when the return value has been computed and the nested finally blocks are running, if one finally throws, the outer catch / finally is skipped (the generated C returns directly).
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }
function boom(tag: string): void { throw new Error(tag); }
const log: string[] = [];

// 1. The minimal repro from the report: the inner finally throws, but the outer finally must still run.
function work1(): string {
  try {
    try {
      return "v";
    } finally {
      throw new Error("inner");
    }
  } finally {
    console.log("outer finally 1");
  }
}
try { console.log(work1()); } catch (e) { console.log("caught " + msg(e)); }

// 2. The throw in the finally is from a call (not a direct throw); three levels.
function release(name: string, broken: boolean): void {
  if (broken) { log.push(name + "(broken)"); throw new Error("release " + name); }
  log.push(name);
  console.log("close " + name);
}
function work2(mode: number): string {
  try {
    try {
      try {
        return "result" + mode;
      } finally {
        release("lock", mode === 1);
      }
    } finally {
      release("file", mode === 2);
    }
  } finally {
    release("db", mode === 3);
  }
}
for (let mode = 0; mode <= 3; mode++) {
  log.length = 0;
  try { console.log("got " + work2(mode)); } catch (e) { console.log("caught " + msg(e)); }
  console.log("scope " + mode + " closed=" + log.join(","));
}

// 3. The inner finally throws, caught by an outer catch in the same function, and the function returns another value as usual.
function work3(): string {
  try {
    try {
      return "first";
    } finally {
      boom("in finally");
    }
  } catch (e) {
    console.log("outer catch " + msg(e));
    return "recovered";
  } finally {
    console.log("outer finally 3");
  }
}
console.log(work3());

// 4. return in catch, throw in finally.
function work4(): number {
  try {
    try {
      boom("first");
      return 1;
    } catch (e) {
      console.log("inner catch " + msg(e));
      return 2;
    } finally {
      boom("from finally");
    }
  } finally {
    console.log("outer finally 4");
  }
}
try { console.log(work4()); } catch (e) { console.log("caught " + msg(e)); }

// 5. Functions with no return value; in a loop.
function work5(n: number): void {
  for (let i = 0; i < n; i++) {
    try {
      try {
        if (i === 1) return;
        console.log("body " + i);
      } finally {
        if (i === 1) boom("cleanup " + i);
        console.log("cleanup " + i);
      }
    } finally {
      console.log("outer cleanup " + i);
    }
  }
}
try { work5(3); } catch (e) { console.log("caught " + msg(e)); }

// 6. A return in the outer finally overrides the exception thrown by the inner finally.
function work6(): string {
  try {
    try {
      return "a";
    } finally {
      boom("lost");
    }
  } finally {
    return "override";
  }
}
console.log(work6());

// 7. On the exception path (not the return path) the inner finally throws again: the outer one must still run, and the last one thrown is the one observed.
function work7(): void {
  try {
    try {
      boom("original");
    } finally {
      boom("replacement");
    }
  } finally {
    console.log("outer finally 7");
  }
}
try { work7(); } catch (e) { console.log("caught " + msg(e)); }

// 8. In methods, returning objects.
class Res {
  closed: string[] = [];
  close(name: string, bad: boolean): void {
    this.closed.push(name);
    if (bad) throw new Error("close " + name);
  }
  run(bad: boolean): number[] {
    try {
      try {
        return [1, 2, 3];
      } finally {
        this.close("a", bad);
      }
    } finally {
      this.close("b", false);
    }
  }
}
const res = new Res();
try { console.log(res.run(false).length); console.log(res.run(true).length); } catch (e) { console.log("caught " + msg(e)); }
console.log(res.closed.join(","));
