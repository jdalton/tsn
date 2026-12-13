// Every compound / step form on a fixed-field object picked by a literal-union key: `-=`, `*=`, `/=`, prefix / postfix `++` / `--`
// and their values.
type K = "a" | "b";
const o: Record<K, number> = { a: 1, b: 10 };
function bump(k: K, by: number): number {
  o[k] -= by;
  o[k] *= 2;
  return (o[k] /= 4);
}
console.log(bump("a", 3), bump("b", 2), JSON.stringify(o));
let k: K = "b";
console.log(o[k]++, o[k], ++o[k], o[k]--, --o[k], JSON.stringify(o));
