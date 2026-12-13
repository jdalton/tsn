// expect-error: have a class that can be instantiated
// The web stream types are dynamic values only because no compiled value of them can exist (src/codegen/novalue.rs): constructing
// one stays refused.
const w = new WritableStream<string>({ write(chunk) { console.log(chunk); } });
console.log(typeof w);
