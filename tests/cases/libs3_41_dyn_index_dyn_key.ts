// fuse.js's queryParser: `query[key]`, where query and key are both any
function leaf(query: any): string {
  const keys = Object.keys(query);
  const isPath = !!query["$path"];
  const key = isPath ? query["$path"] : keys[0];
  const value = isPath ? query["$val"] : query[key];
  return `${key}=${value}`;
}
console.log(leaf({ title: "old" }), leaf({ $path: "author.name", $val: "jo" }), leaf({ n: 3 }));
const arr: any = [10, 20, 30];
const idx: any = 1;
const nk: any = "length";
console.log(arr[idx], arr[nk], arr?.[idx]);
const none: any = undefined;
console.log(none?.[idx]);
