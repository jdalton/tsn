// Object.assign(any-or-{}, fixed-field object): present fields copied in key order (src/codegen/assignstruct.rs);
// an optional field holding null is a present key (Object.keys / Object.assign list it), only undefined is absent.
interface RuleOpts { rule?: Record<string, any>; type: string; position?: number; note?: string | null }
const table: Record<number, RuleOpts> = {};
table[1] = { rule: { name: "r1" }, type: "begin", position: 0 };
table[2] = { type: "end" };
table[3] = { type: "illegal", position: 4, note: null };
function enhance(i: number, text: string): any {
  const data = table[i];
  const result: any = {};
  Object.assign(result, data);
  result[0] = text;
  result.index = i * 10;
  return result;
}
for (const i of [1, 2, 3]) {
  const m = enhance(i, "t" + i);
  console.log(Object.keys(m).join(","), JSON.stringify(m), m.rule ? m.rule.name : "-", m.type, m.position);
}
const fresh = Object.assign({}, table[3]) as any;
console.log(JSON.stringify(fresh), Object.keys(fresh).length);
const o3: RuleOpts = table[3];
console.log(Object.keys(o3).join(","), Object.keys(table[2]).join(","));
