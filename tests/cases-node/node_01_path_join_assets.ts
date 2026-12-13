// Tests path.join: join the site's resource directory and file names into paths, and check the results of the various forms.
import * as path from "path";

const root = "/srv/site";
const assets = ["css/main.css", "js/app.js", "../shared/logo.png", "./img//icon.svg", ""];
let total = 0;
for (const a of assets) {
  const full = path.join(root, "public", a);
  total += full.length;
  console.log(full);
}
console.log("total chars " + total);
console.log(path.join("a", "b", "c"));
console.log(path.join("a/", "/b/", "/c"));
console.log(path.join("", ""));
console.log(path.join());
console.log(path.join(".", "x"));
console.log(path.join("..", "..", "x"));
console.log(path.join("/", "..", "etc"));
console.log(path.join("a", "..", ".."));
console.log(path.join("a/b/", ""));
console.log(path.join("./a", "./b/"));
console.log(path.join("a", "", "b", "", "c.txt"));
