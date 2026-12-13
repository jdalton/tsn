// A union member's `test?: never` / `stringify?: never` fields (yaml's CollectionTag vs ScalarTag): only ever undefined, so
// JSON.stringify omits them in objects and writes null in arrays.
type ScalarTag = { tag: string; test?: RegExp; stringify?: (v: unknown) => string };
type CollectionTag = { tag: string; collection: "map" | "seq"; test?: never; stringify?: never };
const tags: CollectionTag[] = [{ tag: "tag:yaml.org,2002:map", collection: "map" }, { tag: "tag:yaml.org,2002:seq", collection: "seq" }];
console.log(JSON.stringify(tags));
const one: CollectionTag = { tag: "!x", collection: "seq" };
console.log(JSON.stringify(one), JSON.stringify([one.test, one.tag]));
const s: ScalarTag = { tag: "!s" };
console.log(s.tag, s.test === undefined);
