// Previously unsupported: break / continue inside a try with finally (now works in sync functions, executing the nested finally blocks being exited before jumping).
function msg(e: unknown): string { return e instanceof Error ? e.message : "?"; }
const log: string[] = [];
// 1. continue / break crossing one finally.
for (let i = 0; i < 5; i++) {
  try {
    if (i === 1) continue;
    if (i === 3) break;
    log.push("body" + i);
  } finally {
    log.push("fin" + i);
  }
}
console.log(log.join(" "));
// 2. Two finally blocks with a catch in between.
function scan(items: number[]): string {
  const out: string[] = [];
  for (const it of items) {
    try {
      try {
        if (it === 0) continue;
        if (it < 0) throw new Error("neg");
        if (it > 100) break;
        out.push("v" + it);
      } catch (e) {
        out.push("caught " + msg(e));
        continue;
      } finally {
        out.push("inner" + it);
      }
      out.push("after" + it);
    } finally {
      out.push("outer" + it);
    }
  }
  return out.join(" ");
}
console.log(scan([1, 0, -1, 2, 500, 3]));
// 3. The whole loop inside a try: break does not leave the try, and finally runs only once at the end.
function inside(): string {
  const out: string[] = [];
  try {
    for (let i = 0; i < 10; i++) {
      if (i === 2) continue;
      if (i === 4) break;
      out.push("i" + i);
    }
    out.push("end");
  } finally {
    out.push("fin");
  }
  return out.join(" ");
}
console.log(inside());
// 4. break in while, do-while, and switch.
function mixed(): string {
  const out: string[] = [];
  let n = 0;
  while (true) {
    n += 1;
    try {
      switch (n) {
        case 1: out.push("one"); break;
        case 2: out.push("two"); continue;
        default: out.push("other");
      }
      if (n >= 3) break;
      out.push("tail" + n);
    } finally {
      out.push("f" + n);
    }
  }
  do {
    try { n += 10; if (n > 20) break; } finally { out.push("d" + n); }
  } while (true);
  return out.join(" ");
}
console.log(mixed());
// 5. Labeled break / continue crossing two loops and two finally blocks.
function labeled(): string {
  const out: string[] = [];
  outer: for (let i = 0; i < 3; i++) {
    try {
      for (let j = 0; j < 3; j++) {
        try {
          if (j === 1 && i === 0) continue outer;
          if (i === 2) break outer;
          out.push(i + "" + j);
        } finally {
          out.push("in");
        }
      }
    } finally {
      out.push("out" + i);
    }
  }
  return out.join(" ");
}
console.log(labeled());
// 6. A break inside the finally block itself: discards the exception / return that was on its way out.
function swallow(): string {
  const out: string[] = [];
  for (let i = 0; i < 3; i++) {
    try {
      if (i === 1) throw new Error("lost");
      out.push("ok" + i);
    } finally {
      if (i === 1) { out.push("drop"); continue; }
      out.push("fin" + i);
    }
  }
  return out.join(" ");
}
console.log(swallow());
function cancelReturn(): string {
  let r = "start";
  for (let i = 0; i < 2; i++) {
    try {
      try { return "returned" + i; } finally { if (i === 0) break; }
    } finally {
      r += " outer" + i;
    }
  }
  return r;
}
console.log(cancelReturn());
// 7. A throw in finally: the break is voided and the exception propagates outward.
function throwing(): string {
  try {
    for (let i = 0; i < 3; i++) {
      try { if (i === 1) break; } finally { if (i === 1) throw new Error("fin threw"); }
    }
    return "no";
  } catch (e) { return "caught " + msg(e); }
}
console.log(throwing());
