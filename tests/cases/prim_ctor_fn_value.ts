// String / Number / Boolean passed as function values to array methods (yaml's replacer.filter(keyToStr).map(String))
const keys: unknown[] = [1, "a", 2.5, null, true];
const keyToStr = (v: unknown) => typeof v === "number" || v instanceof String || v instanceof Number;
console.log(keys.filter(keyToStr).map(String).join("|"));
console.log([3, 0, 7].map(String).join(","), ["1", "x", " 2 "].map(Number).join(","), [0, 1, "", "q"].map(Boolean).join(","));
console.log(["a", "", "b"].filter(Boolean).length, typeof String);
const conv: (x: number) => string = String;
console.log(conv(42) + "!");
// A ready-made function value with an unknown parameter, passed to a number[] / string[] array method: arguments are converted one by one
const f = (x: unknown, i: unknown) => typeof x + String(x) + typeof i;
console.log([1, 2].map(f).join(), ["a"].map(f).join(), [1, 2].filter(f).length, [3].reduce((acc: unknown, x: unknown) => String(acc) + String(x), "r"));
