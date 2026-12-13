// fuse.js's ExtendedSearch.fromMatchers: a default-exported class; `Object.create(ExtendedSearch.prototype)` does not run the constructor
import Search from "./es.ts";
const a = new Search("Old Man");
const b = Search.fromQuery([["lock"], ["art", "the"]]);
console.log(a.run("old man's war"), a.run("old school"), b.run("the lock"), b.run("the art"), b.run("art"), JSON.stringify(b.pattern), b instanceof Search);
