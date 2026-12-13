// Test the s flag and lazy quantifiers: extract tag contents from HTML fragments, and remove comments and tags.
const html = `<div class="post">
  <h1>Regex   notes</h1>
  <!-- draft:
       not ready -->
  <p>First <b>bold</b> paragraph.</p>
  <p>Second
     paragraph, two lines.</p>
</div>`;

const noComments = html.replace(/<!--.*?-->/gs, "");
console.log(noComments.includes("draft"), html.replace(/<!--.*?-->/g, "").includes("draft"));

const paras: string[] = [];
for (const m of noComments.matchAll(/<p>(.*?)<\/p>/gs)) {
  paras.push(m[1].replace(/<[^>]+>/g, "").replace(/\s+/g, " "));
}
console.log(paras.length);
for (const p of paras) {
  console.log("-", p);
}

// The difference between greedy and lazy.
const s = "<a><b><c>";
console.log(s.match(/<.+>/)![0], s.match(/<.+?>/)![0], s.match(/<.*>/)![0].length, s.match(/<.??>/) === null);
console.log("aaaa".match(/a{2,3}/)![0], "aaaa".match(/a{2,3}?/)![0], "aaaa".match(/a{2,}/)![0], "aaaa".replace(/a{2}/g, "x"));

const title = /<h1>\s*(.*?)\s*<\/h1>/s.exec(html);
console.log(title ? title[1].replace(/\s+/g, " ") : "none");
const attrs = /<div\s+class="([^"]*)"/.exec(html);
console.log(attrs?.[1], attrs?.index, /./s.dotAll, /./.dotAll, /./.test("\n"), /./s.test("\n"));
console.log(noComments.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim());
