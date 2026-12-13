// fuse.js's Fuse.search: `const { limit = -1 } = options || {}`; options may be omitted
interface SearchOpts { limit?: number }
function search(q: string, options?: SearchOpts): string {
  const { limit = -1 } = options || {};
  return `${q}:${limit}`;
}
class S {
  run(q: string, options?: SearchOpts): number {
    const { limit = -1 } = options || {};
    return limit;
  }
}
console.log(search("a"), search("b", { limit: 3 }), search("c", {}), new S().run("x"), new S().run("y", { limit: 0 }));
