export {};
// cases-npm/npm_30_commander: a module with top-level await
const v = await Promise.resolve(41);
console.log(v + 1);
