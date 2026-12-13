export {};
// Object.prototype.toString of generator, async generator and promise objects
function* g() {}
async function* ag() {}
const t = (v: unknown) => Object.prototype.toString.call(v);
console.log(t(g()), t(ag()), t(Promise.resolve(1)), t(new Promise(() => {})));
