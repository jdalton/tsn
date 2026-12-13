// A formerly rejected test case (cases-reject/mk_r01_open_member_write): Generic with an any index signature that also declares fields is now stored as a dictionary (open_dict),
// writing by arbitrary string index, identity, and JSON all match Node
interface Generic { [index: string]: any; type: string; raw: string }
interface Text { type: "text"; raw: string; text: string }
type Token = Text | Generic;
const t: Token[] = [{ type: "text", raw: "a", text: "A" }];
const g = t[0] as Generic;
g["extra"] = 1;
console.log(g.type);
console.log((t[0] as Generic)["extra"], g === t[0], JSON.stringify(t));
