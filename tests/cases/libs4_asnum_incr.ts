// (a[i] as number)++, where a's elements are string | number (in jsonc-parser's visit: `(_jsonPath[_jsonPath.length - 1] as number)++`)
const p: (string | number)[] = ["a", 0];
(p[p.length - 1] as number)++;
(p[1] as number)++;
++(p[1] as number);
(p[1] as number) += 10;
console.log(JSON.stringify(p));
const q: { k: string | number } = { k: 1 };
(q.k as number)++;
console.log(q.k);
