// A computed key in object destructuring (remeda's const { [pivot]: currentValue, ...remaining } = data)
const data: Record<string, number> = { a: 1, b: 2, c: 3 };
function split(d: Record<string, number>, pivot: string) {
  const { [pivot]: cur, ...rest } = d;
  return [cur, JSON.stringify(rest)];
}
console.log(split(data, "a").join(" "), split(data, "c").join(" "));
const k = "b";
const { [k]: fixed } = data;
console.log(fixed);
let i = 0;
const keys = ["x", "y"];
const src: Record<string, string> = { x: "X", y: "Y", z: "Z" };
const { [keys[i++]]: first, [keys[i++]]: second = "dflt", ...others } = src;
console.log(first, second, i, Object.keys(others).join(","));
const { [`mi${"ss"}`]: missing = "none" } = src as Record<string, string>;
console.log(missing);
const anyv: any = { p: 1, q: [2] };
const name = "q";
const { [name]: got } = anyv;
console.log(JSON.stringify(got));
