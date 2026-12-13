// RegExp.$1 … $9, lastMatch, leftContext, rightContext, lastParen, input: the last match of any RegExp (roughjs's path
// tokenizer reads RegExp.$1 after String.prototype.match). A failed match leaves them; a group that took no part is "".
// Read as written on the global `RegExp` (not through an alias of it: those reads stay undefined).
export {};
console.log(JSON.stringify([RegExp.$1, RegExp.lastMatch, RegExp.leftContext, RegExp.rightContext, RegExp.lastParen, RegExp.input]));
function show(tag: string): void {
  console.log(tag, JSON.stringify([RegExp.$1, RegExp.$2, RegExp.$3, RegExp.$9, RegExp.lastMatch, RegExp.leftContext, RegExp.rightContext, RegExp.lastParen, RegExp.input, RegExp.$_]));
}
// (a literal's first match, before anything else forced its code)
const first: any = "Q7"; if (first.match(/^([a-zA-Z])/)) console.log("first", JSON.stringify(RegExp.$1), RegExp.$1.length);
"M10 20L30,40z".match(/^([aAcChHlLmMqQsStTvVzZ])/); show("match");
/(\d+)-(\d+)/.test("tel 555-1234 ext"); show("test");
/nothing here/.test("tel 555-1234 ext"); show("failed");
/(a)|(b)/.exec("xxb"); show("alt");
"k1=v1;k2=v2".replace(/(\w+)=(\w+)/g, "$2=$1"); show("replace");
"a, b;c".split(/\s*([,;])\s*/); show("split");
"日本語 key: 値".search(/(\w+): (.)/); show("search");
console.log([..."x1y22z333".matchAll(/([a-z])(\d+)/g)].length);
show("matchAll");
/(1)(2)(3)(4)(5)(6)(7)(8)(9)(0)(a)/.exec("--1234567890a--"); show("eleven");
console.log(RegExp.$4, RegExp.$5, RegExp.$6, RegExp.$7, RegExp.$8);
// the tokenizer shape: consume the head of the string by what RegExp.$1 held
function tokens(d: string): string[] {
  const out: string[] = [];
  while (d !== "") {
    if (d.match(/^([ \t\r\n,]+)/)) d = d.substr(RegExp.$1.length);
    else if (d.match(/^([aAcChHlLmMqQsStTvVzZ])/)) { out.push("C:" + RegExp.$1); d = d.substr(RegExp.$1.length); }
    else if (d.match(/^(([-+]?[0-9]+(\.[0-9]*)?|[-+]?\.[0-9]+)([eE][-+]?[0-9]+)?)/)) { out.push("N:" + parseFloat(RegExp.$1)); d = d.substr(RegExp.$1.length); }
    else return out.concat("?");
  }
  return out;
}
console.log(tokens("M10 20.5L-3e2,40 c.5-.25 1 1 2 2z").join(" "));
let n = 0;
for (let i = 0; i < 20000; i++) { if (/(\d)(\d)$/.test("item" + i)) n += RegExp.$1.length + Number(RegExp.$2); }
console.log(n);
