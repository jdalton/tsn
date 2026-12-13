export {};
// require.resolve("lit"), require.main and require.extensions written in a CommonJS file (handlebars, uglify-js,
// jsonpath, lzutf8, liquidjs, nunjucks): values as under Node with an ES module entry; nothing is loaded.
import rq from "rq";
const r: any = rq;
console.log(r.isMain, r.mainType, r.registered, r.extKeys);
console.log(r.resolved, r.same, r.self, r.builtin);
console.log(r.missing, typeof r.later);
