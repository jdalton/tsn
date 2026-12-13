export {};
// `var` is function scoped wherever its text is: one binding (one cell when captured) for the whole function
function loopVar() {
  const fns: (() => number)[] = [];
  for (let i = 0; i < 3; i++) {
    var x = i * 10;
    fns.push(() => x);
  }
  return fns.map((g) => g());
}
console.log(loopVar());

function redeclared(c: boolean) {
  if (c) var copy: any = { z: 1 };
  else var copy: any = { w: 2 };
  const keys = ["a", "b"];
  keys.forEach(function (k) { copy[k] = k.length; });
  return JSON.stringify(copy);
}
console.log(redeclared(true), redeclared(false));

function plainRedeclared(c: boolean) {
  if (c) var y = 1;
  else var y = 2;
  return y;
}
console.log(plainRedeclared(true), plainRedeclared(false));

function inSwitch(k: number) {
  const out: (() => string)[] = [];
  switch (k) {
    case 1:
      var s = "one";
      out.push(() => s);
    // falls through
    case 2:
      s = "two";
      out.push(() => s);
  }
  return out.map((f) => f());
}
console.log(inSwitch(1), inSwitch(2));

function labeledAndTry() {
  const got: (() => number)[] = [];
  outer: {
    var a = 1;
    got.push(() => a);
    if (a) break outer;
  }
  try {
    var b = 2;
    throw new Error("x");
  } catch (e) {
    var c = 3;
    got.push(() => b + c);
  } finally {
    var d = 4;
  }
  a = 10;
  b = 20;
  got.push(() => d);
  return got.map((f) => f());
}
console.log(labeledAndTry());

function forInHeads() {
  const fs: (() => string)[] = [];
  for (var k in { p: 1, q: 2 }) fs.push(() => k);
  const first = fs.map((f) => f());
  for (var k in { r: 3 }) fs.push(() => k);
  for (var v of ["m", "n"]) fs.push(() => v);
  return [first, fs.map((f) => f())];
}
console.log(JSON.stringify(forInHeads()));

function paramRedeclared(p: number) {
  const get = () => p;
  var p = p + 1;
  return [get(), p];
}
console.log(paramRedeclared(5));

if (Math.random() < 2) var top1 = "first";
else var top1 = "second";
var top1 = top1 + "!";
console.log(top1);
