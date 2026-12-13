// A field stored as a dynamic value in a union group (one member has an any index signature): after narrowing, x.text += "..." must write back to that field
interface P { type: "paragraph"; raw: string; text: string }
interface T { type: "text"; raw: string; text: string }
interface G { type: string; raw: string; [k: string]: any }
type Tok = P | T | G;
const toks: Tok[] = [{ type: "paragraph", raw: "a", text: "a" }];
const last = toks.at(-1);
if (last?.type === "paragraph" || last?.type === "text") {
  last.raw += "\n" + "b";
  last.text += "\n" + "b";
}
console.log(JSON.stringify(toks));
