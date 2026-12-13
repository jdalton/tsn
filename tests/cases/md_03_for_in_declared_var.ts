// for-in over an already declared variable (micromark-util-combine-extensions: `let hook; for (hook in extension)`).
interface Ext { flow?: Record<string, number[]>; text?: Record<string, number[]>; document?: Record<string, number[]> }
function merge(all: Record<string, Record<string, number[]>>, ext: Ext): void {
  let hook: keyof Ext;
  for (hook in ext) {
    const left = all[hook] || (all[hook] = {});
    const right = ext[hook];
    let code: string;
    if (right) {
      for (code in right) {
        if (!(code in left)) left[code] = [];
        left[code].push(...right[code]);
      }
    }
  }
}
const all: Record<string, Record<string, number[]>> = {};
merge(all, { text: { "42": [1], "95": [2] }, flow: { "96": [3] } });
merge(all, { text: { "42": [4] } });
console.log(JSON.stringify(all));
const keys: string[] = [];
let k: string;
for (k in [10, 20, 30]) keys.push(k);
console.log(keys.join(","), k!);
