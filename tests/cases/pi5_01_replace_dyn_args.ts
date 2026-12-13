// Replace callback: the number of regex groups is not visible at compile time (the regex is assembled and stored in an object),
// or the untyped parameters are used as more than strings (positional parameters used in arithmetic and as indices).
// The parameters, in order by the runtime group count, are: the whole match, each group (undefined for those not participating), position, and the original string.
function edit(src: string, flags: string): RegExp {
  return new RegExp(src.replace("NAME", "[a-z]+"), flags);
}
const rules = { skip: edit("(NAME)|<(\\d+)>", "g"), pipe: /\|/g };

const masked = "ab<12>cd xy<3>".replace(rules.skip, (match0, _link, context) => {
  const offset = context ? context.length : 0;
  return match0.slice(0, offset) + "[" + "a".repeat(match0.length - offset) + "]";
});
console.log(masked);

function splitCells(row: string): string[] {
  const r = row.replace(rules.pipe, (match, offset, str) => {
    let escaped = false;
    let curr = offset;
    while (--curr >= 0 && str[curr] === "\\") escaped = !escaped;
    return escaped ? "|" : " |";
  });
  return r.split(/ \|/);
}
console.log(JSON.stringify(splitCells("a|b\\|c|d")));

// The group count is not visible, and the callback declares types
const re2 = edit("(NAME)-(NAME)?", "g");
console.log("ab-cd ef-".replace(re2, (m: string, a: string, b: string | undefined, pos: number) => `${a}/${b ?? "?"}@${pos}`));
// More parameters than at runtime: the extra ones are undefined
console.log("q1".replace(new RegExp("\\d", "g"), (m, a, b, c) => `${m}:${a}:${typeof b}:${typeof c}`));
// A dynamic-value string read by index
const anyS: any = "héllo";
console.log(anyS[1], anyS[4], anyS[5], anyS[1.5]);
