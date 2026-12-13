// Tests positions when regexes and string methods are mixed: index and lastIndex are in code units and can be passed directly to slice / charAt / indexOf.
const text = "价格：苹果🍎 12 元，香蕉🍌 8 元，葡萄🍇 105 元。";
const re = /(\d+) 元/g;
let m = re.exec(text);
let total = 0;
while (m !== null) {
  const before = text.slice(m.index - 3, m.index);
  console.log(m.index, re.lastIndex, m[0], m[1], before, text.charAt(m.index), text.charCodeAt(re.lastIndex));
  total += Number(m[1]);
  m = re.exec(text);
}
console.log(total);
const first = text.search(/🍌/);
console.log(first, text.indexOf("🍌"), text.slice(first, first + 2), text.search(/\d/), text.indexOf("1"));
const fruit = /(苹果|香蕉|葡萄)(.)/u;
const fm = text.match(fruit);
if (fm !== null) console.log(fm.index, fm[1], fm[2], fm[2].length, text.slice((fm.index ?? 0) + fm[0].length).slice(0, 3));
const all = text.match(/\p{Extended_Pictographic}/gu);
console.log(all === null ? 0 : all.length, all === null ? "" : all.join(""));
console.log(text.replace(/(\d+)/g, "<$1>"), text.replace(/元/g, "￥").length, text.split(/，|。/).length);
const sticky = /😀/y;
const smile = "a😀😀b";
sticky.lastIndex = 1;
console.log(sticky.test(smile), sticky.lastIndex, sticky.test(smile), sticky.lastIndex, sticky.test(smile), sticky.lastIndex);
const dot = "😀".match(/./);
const dotU = "😀".match(/./u);
console.log(dot === null ? -1 : dot[0].length, dotU === null ? -1 : dotU[0].length, "😀".replace(/^./, "x").length, "😀".replace(/^./u, "x").length);
const words = "naïve café—résumé".match(/[\p{L}]+/gu);
console.log(words === null ? "" : words.join("|"), "naïve café".search(/é/), "naïve café".slice("naïve café".search(/c/)));
const tag = /#(\S+)/g;
const post = "今天去了 #上海 和 #東京🗼，明天去 #Zürich";
const tags: string[] = [];
let tm = tag.exec(post);
while (tm !== null) {
  tags.push(tm[1] + "@" + tm.index + "-" + tag.lastIndex + ":" + post.substring(tm.index + 1, tag.lastIndex));
  tm = tag.exec(post);
}
console.log(tags.join(" "));
