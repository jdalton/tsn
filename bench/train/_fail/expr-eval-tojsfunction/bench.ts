// expr-eval Expression.toJSFunction: builds the function with `new Function`, which v2 does not support (EvalError).
import { Parser } from "expr-eval";

const f = new Parser().parse("x * 2 + max(y, 3)").toJSFunction("x,y");
console.log(f(2, 5), f(1, 1));
