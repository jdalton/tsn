// Test s.matchAll: extract all links from a Markdown document and separate internal from external ones.
const doc = [
  "# Notes",
  "See [the guide](https://example.com/guide) and [API](/docs/api#auth).",
  "Images like ![logo](img/logo.png) are not links, but [this one](http://test.org/a?b=1&c=2) is.",
  "Broken [link]( and [empty]() stay as text.",
].join("\n");

const linkRe = /(!?)\[([^\]]*)\]\(([^)\s]*)\)/g;
let external = 0;
let internal = 0;
let images = 0;
for (const m of doc.matchAll(linkRe)) {
  const isImage = m[1] === "!";
  const label = m[2];
  const url = m[3];
  if (isImage) {
    images++;
    console.log(`image at ${m.index}: ${url}`);
  } else if (/^https?:\/\//.test(url)) {
    external++;
    console.log(`external at ${m.index}: ${label} -> ${url}`);
  } else {
    internal++;
    console.log(`internal at ${m.index}: ${label} -> ${url === "" ? "(empty)" : url}`);
  }
}
console.log(external, internal, images);
console.log("lastIndex untouched", linkRe.lastIndex);

const all = [...doc.matchAll(/\[([^\]]*)\]/g)];
console.log(all.length, all[0][1], all[all.length - 1][1], all[1].index);
const labels = Array.from(doc.matchAll(/\[([^\]]*)\]/g)).map((m) => m[1].toUpperCase());
console.log(labels.join(","));
