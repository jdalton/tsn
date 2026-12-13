// expect-error: replacer
console.log(JSON.stringify({ a: 1, b: 2 }, ["a"]));
