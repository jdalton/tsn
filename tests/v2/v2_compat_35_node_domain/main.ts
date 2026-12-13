// require("domain") (asap, which q uses; nunjucks in a try): the build refused the program, as no implementation module
// existed. The module loads now; creating a domain says not supported.
// @ts-ignore
import * as lazy from "lazydom";
console.log(lazy.flush());
console.log(lazy.load());
