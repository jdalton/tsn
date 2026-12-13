// Test Set's add/has/dedup and size: normalize tags from multiple articles and deduplicate them.
const rawTags: string[] = [
  "TypeScript", "api", "typescript", "backend", "API", "testing",
  "TypeScript", "http", "backend", "runtime", "Testing", "native",
  "api", "http", "cache",
];

const unique = new Set<string>();
let duplicates = 0;
for (const raw of rawTags) {
  const tag = raw.toLowerCase();
  if (unique.has(tag)) {
    duplicates++;
    continue;
  }
  unique.add(tag);
}

console.log("raw " + rawTags.length + " unique " + unique.size + " duplicates " + duplicates);

const ordered: string[] = [];
for (const tag of unique) {
  ordered.push(tag);
}
console.log("tags " + ordered.join("|"));
console.log("has api " + unique.has("api") + " has rust " + unique.has("rust"));

unique.add("api");
unique.add("typescript");
console.log("after re-add " + unique.size);

const articleA = new Set<string>();
for (const tag of ["api", "native", "edge", "api"]) articleA.add(tag);
const articleB = new Set<string>();
for (const tag of ["http", "native", "wasm", "runtime", "http"]) articleB.add(tag);
const shared: string[] = [];
for (const tag of articleA) {
  if (articleB.has(tag)) shared.push(tag);
}
console.log("articleA " + articleA.size + " articleB " + articleB.size);
console.log("shared " + shared.join(",") + " count " + shared.length);

const allTags = new Set<string>();
for (const tag of unique) allTags.add(tag);
for (const tag of articleA) allTags.add(tag);
for (const tag of articleB) allTags.add(tag);
console.log("all " + allTags.size + " unique " + unique.size + " new " + (allTags.size - unique.size));
