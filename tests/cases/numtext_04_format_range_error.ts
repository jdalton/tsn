// Out-of-range arguments to number formatting methods: throws RangeError like Node (message text copied from Node), and can be caught with try/catch.
function show(what: string, f: () => string): void {
  try {
    console.log(what + " => " + f());
  } catch (e) {
    if (e instanceof RangeError) console.log(what + " => RangeError " + e.name + " | " + e.message);
    else if (e instanceof Error) console.log(what + " => " + e.name + " | " + e.message);
    else console.log(what + " => 不是 Error");
  }
}

const n = 12.345;
show("toFixed(101)", () => n.toFixed(101));
show("toFixed(-1)", () => n.toFixed(-1));
show("toFixed(0)", () => n.toFixed(0));
show("toFixed(100)", () => n.toFixed(100).length.toString());
show("toFixed(-1.5)", () => n.toFixed(-1.5));
show("toPrecision(0)", () => n.toPrecision(0));
show("toPrecision(101)", () => n.toPrecision(101));
show("toPrecision(-3)", () => n.toPrecision(-3));
show("toPrecision(1)", () => n.toPrecision(1));
show("toPrecision(100)", () => n.toPrecision(100));
show("toExponential(-1)", () => n.toExponential(-1));
show("toExponential(101)", () => n.toExponential(101));
show("toExponential(0)", () => n.toExponential(0));
show("toExponential(100)", () => n.toExponential(100).length.toString());

// toString's radix: outside 2..36 throws RangeError (fractional values are rounded first, and only checked after rounding)
show("toString(1)", () => n.toString(1));
show("toString(37)", () => n.toString(37));
show("toString(0)", () => n.toString(0));
show("toString(-2)", () => n.toString(-2));
show("toString(2.9)", () => n.toString(2.9));
show("toString(36.9)", () => n.toString(36.9));
show("toString(NaN)", () => n.toString(NaN));
show("toString(Infinity)", () => n.toString(Infinity));

// The digit count of -0: ToIntegerOrInfinity(-0) is 0, so toFixed(-0) is fine while toPrecision(-0) and toString(-0) are out of range
show("toFixed(-0)", () => n.toFixed(-0));
show("toPrecision(-0)", () => n.toPrecision(-0));
show("toString(-0)", () => n.toString(-0));

// After catching, the program keeps running with no corrupted state
let total = 0;
for (const v of [1.5, 2.5, 3.5]) {
  try {
    total += v.toFixed(200).length;
  } catch (e) {
    total += 1;
  }
}
console.log("total " + total);

// An uncaught out-of-range must end with a non-zero exit code like Node, only the output format differs: here only the catchable cases are tested.
try {
  const s = (1.005).toFixed(2);
  console.log("1.005 -> " + s + " " + (0).toFixed(3) + " " + (-1.5).toFixed(0));
} catch (e) {
  console.log("不该到这里");
}
