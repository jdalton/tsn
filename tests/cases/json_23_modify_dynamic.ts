// Testing modifying a parsed dynamic value: changing fields, adding fields, changing arrays by index, appending elements, then outputting; it modifies the same object.
const doc = JSON.parse('{"title":"draft","version":1,"tags":["a","b"],"author":{"name":"zed","langs":["en"]},"stats":{"views":0}}');

doc.title = "final";
doc.version = doc.version + 1;
doc.published = true;
doc.tags[0] = "alpha";
doc.tags[2] = "gamma";
doc.author.name = "ZED";
doc.author.langs[1] = "fr";
doc.stats.views = doc.stats.views + 10;
doc.stats["likes"] = 3;
doc["extra"] = { nested: [1, 2, { deep: null }] };
doc.nothing = null;
console.log(JSON.stringify(doc));
console.log(doc.title, doc.version, doc.published, doc.tags.length, doc.author.langs.length, doc.stats.views + doc.stats.likes);

const alias = doc.author;
alias.email = "z@z.z";
console.log(doc.author.email, JSON.stringify(doc.author));

const stats = doc.stats;
stats.views = 0;
console.log(doc.stats.views, JSON.stringify(stats));

const list = JSON.parse("[1,2,3]");
list[0] = 10;
list[3] = 4;
list[4] = [5];
list[4][1] = 6;
console.log(JSON.stringify(list), list.length, list[4].length);

const counts = JSON.parse("{}");
for (const word of ["a", "b", "a", "c", "a", "b"]) {
  counts[word] = (counts[word] ?? 0) + 1;
}
console.log(JSON.stringify(counts), counts.a, counts.z === undefined);

const table = JSON.parse('{"rows":[]}');
for (let i = 0; i < 3; i++) {
  table.rows[i] = { id: i, label: "row" + i, cells: [i, i * 2] };
}
table.rows[1].label = "changed";
table.rows[2].cells[0] = -1;
console.log(JSON.stringify(table));
console.log(JSON.stringify(table, null, 2).length, table.rows.length, table.rows[2].cells[0]);

const copy = JSON.parse(JSON.stringify(doc));
copy.title = "copy";
copy.tags[0] = "changed";
console.log(doc.title, copy.title, doc.tags[0], copy.tags[0]);

const numKeys = JSON.parse("{}");
numKeys[2] = "two";
numKeys[10] = "ten";
numKeys["1"] = "one";
numKeys.b = "bee";
console.log(JSON.stringify(numKeys));
