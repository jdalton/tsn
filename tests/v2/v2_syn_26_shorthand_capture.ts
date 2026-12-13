export {};
// a shorthand property ({ x }) inside a closure captures the variable x
function make3<T>(x: T, status: string) { return async () => { const data = await Promise.resolve(x); return { data, status }; }; }
function make4<T>(x: T, status: string) { const o = { f: async () => ({ x, status }) }; o.f = async () => { const data = await Promise.resolve(x); return { x: data, status }; }; return o; }
function make5(tag: string) { return () => ({ tag }); }
make3("a", "s3")().then(v => console.log(v)); make4("b", "s4").f().then(v => console.log(v)); console.log(make5("t")());
