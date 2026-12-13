// Tests writing URLSearchParams: append adds, set replaces all of the same name, delete removes all of the same name.
const p = new URLSearchParams();
p.append("item", "apple");
p.append("item", "pear");
p.append("qty", "2");
console.log(p.toString(), p.size);

p.set("qty", "5");
console.log(p.toString());
p.set("item", "plum");
console.log(p.toString(), p.getAll("item").length);
p.set("new", "yes");
console.log(p.toString());

p.append("item", "fig");
p.append("item", "kiwi");
console.log(p.toString());
p.set("item", "one");
console.log(p.toString());

p.delete("qty");
console.log(p.toString(), p.has("qty"));
p.delete("not-there");
console.log(p.toString(), p.size);

// delete and has with a value: only concern entries whose name and value both match.
const q = new URLSearchParams("c=red&c=blue&c=red&d=red");
console.log(q.has("c", "blue"), q.has("c", "green"), q.has("d", "red"), q.has("e", "red"));
q.delete("c", "red");
console.log(q.toString());
q.delete("c", "nope");
console.log(q.toString(), q.size);

// Toggle a filter condition.
function toggle(query: string, name: string, value: string): string {
  const params = new URLSearchParams(query);
  if (params.has(name, value)) params.delete(name, value);
  else params.append(name, value);
  return params.toString();
}
let state = "color=red";
state = toggle(state, "color", "blue");
console.log(state);
state = toggle(state, "color", "red");
console.log(state);
state = toggle(state, "size", "xl");
console.log(state);
state = toggle(state, "color", "blue");
state = toggle(state, "size", "xl");
console.log("[" + state + "]");
