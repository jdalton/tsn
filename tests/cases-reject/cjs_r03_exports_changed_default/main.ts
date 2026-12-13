// expect-error: default import of a CommonJS module whose exports change after it loads
import c from "./c.js";
c.bump();
console.log(c.n);
