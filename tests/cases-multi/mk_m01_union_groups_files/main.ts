import { Tokenizer, render } from "./tokenizer.ts";
import type { Token } from "./tokens.ts";
const tk = new Tokenizer();
const toks: Token[] = [];
let token: Token | undefined;
if (token = tk.table("a")) toks.push(token);
if (token = tk.space(" ")) toks.push(token);
if (token = tk.space("z")) toks.push(token);
console.log(render(toks), tk.last ? tk.last.raw : "");
