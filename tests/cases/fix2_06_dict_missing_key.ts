// Reading a missing key in a dictionary / reading [0] of an empty array: Node gives undefined, and this must give it faithfully (see the original at cases-bug2/bug2_01,
// cases-bug7/bug7_18, cases-bug5/bug5_36). The same applies when the value is a small object (a read-only struct stored by value).
interface OpInfo {
  prec: number;
  rightAssoc: boolean;
}
const ops: Record<string, OpInfo> = {
  "+": { prec: 1, rightAssoc: false },
  "*": { prec: 2, rightAssoc: true },
};
const keys: string[] = ["+", "1", "*", "（"];
for (const k of keys) {
  const info = ops[k];
  if (info === undefined) {
    console.log("none", k);
    continue;
  }
  console.log("hit", k, info.prec, info.rightAssoc);
}

// Taking [0] after filtering an array: undefined when empty
interface Hit {
  at: number;
  word: string;
}
const hits: Hit[] = [{ at: 1, word: "a" }, { at: 3, word: "b" }];
for (const at of [1, 2, 3]) {
  const hit = hits.filter((h) => h.at === at)[0];
  if (hit === undefined) {
    console.log("no hit", at);
    continue;
  }
  console.log("hit at", hit.at, hit.word);
}

// The same when a closure captures such a variable
const pick = (k: string) => {
  const info = ops[k];
  return info === undefined ? "?" : String(info.prec);
};
console.log(keys.map(pick).join(","));
