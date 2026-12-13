// var is function-scoped: the i in for (var i …) survives the loop, and a closure captures the same variable (see the original at cases-bug7/bug7_16, bug7_17).
// node: 4 / 4 ,3 ,2 ,1 , / 7 / 2 / 9 9 9
const tasks: string[] = ["a", "b", "c", "d"];
function makeHandlers(): (() => string)[] {
  const out: (() => string)[] = [];
  for (var i = 0; i < tasks.length; i++) {
    out.push(() => "task#" + i + ":" + String(tasks[i]));
  }
  return out;
}
const hs = makeHandlers();
console.log(i_after());
function i_after(): string {
  return hs.map((h) => h()).join(" , ");
}

function last(): number {
  for (var k = 0; k < tasks.length; k++) {
    if (tasks[k] === "c") break;
  }
  return k;
}
console.log(last());

function blockVar(): number {
  var total = 0;
  for (var m = 0; m < 3; m++) {
    var doubled = m * 2;
    total += doubled;
  }
  // The loop variable still exists after the loop (TS accepts this: a var in the for header is definitely assigned)
  return total + m;
}
console.log(blockVar());

function accum(): string {
  const out: (() => number)[] = [];
  for (var j = 0; j < 3; j++) out.push(() => j);
  return out.map((f) => String(f())).join(" ");
}
console.log(accum());
