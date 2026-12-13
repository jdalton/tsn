// An object literal in a union group: the discriminant field's value is one of several string literals (path-to-regexp's output.push({ type, name }))
type Token = { type: "text"; value: string } | { type: "param"; name: string } | { type: "wildcard"; name: string };
const output: Token[] = [];
function add(star: boolean, name: string) {
  const type = star ? "wildcard" : "param";
  output.push({ type, name });
}
add(false, "id");
add(true, "rest");
output.push({ type: "text", value: "/" });
const k: "param" | "wildcard" = output.length > 5 ? "param" : "wildcard";
output.push({ type: k, name: "z" });
for (const t of output) {
  if (t.type === "text") console.log("text", t.value);
  else console.log(t.type, t.name);
}
console.log(JSON.stringify(output));
