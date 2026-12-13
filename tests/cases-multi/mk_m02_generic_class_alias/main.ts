// A generic static method of a generic class, called after being renamed and exported via export { _X as X }
import { Lexer } from "./index.ts";
console.log(Lexer.lexInline("a").join(","), Lexer.lex("b").join(","));
console.log(new Lexer().lex("c").join(","));
