// obj[key] where both sides are dynamic values (a JSON.parse / config result read with a computed key). Three fixes meet here:
//  - out.c only includes tsn_map.h, and the dynamic read-by-key helper lived in tsn_json.h: a program that read obj[k] without
//    using JSON at all did not compile (the C called a function with no declaration).
//  - a string key that is an array index reads the element: arr["1"] is arr[1], s["0"] is s[0].
//  - any other key goes through ToPropertyKey first: a[undefined] is a["undefined"], a[null] a["null"], a[true] a["true"].
function idx(o: any, k: any): any {
  return o[k];
}
const cfg: any = { undefined: "u", null: "n", true: "t", "1": "one", x: 1 };
const arr: any = [10, 20, 30];
const str: any = "abc";
console.log(idx(cfg, "x"), idx(cfg, undefined), idx(cfg, null), idx(cfg, true), idx(cfg, "1"), idx(cfg, 5));
console.log(idx(arr, 0), idx(arr, "1"), idx(arr, 2), idx(arr, 9), idx(arr, "length"));
console.log(idx(str, 0), idx(str, "1"), idx(str, 9));
const nested: any = { a: [1, { b: 7 }] };
console.log(idx(idx(idx(nested, "a"), "1"), "b"), JSON.stringify(idx(idx(nested, "a"), 1)));
