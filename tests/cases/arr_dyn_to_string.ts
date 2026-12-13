// An array of dynamic values converted to a string (template string, String(xs)): same as join(","), undefined / null are empty strings.
const rest: unknown[] = ["a", 1, null, undefined, true, [2, 3], { k: 1 }];
console.log(`Remaining path: ${rest}`);
console.log(String(rest), String([] as unknown[]), "" + ([7] as unknown[]));
