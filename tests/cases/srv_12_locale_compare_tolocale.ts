// and number.toLocaleString("en-US") (shared/src/agentReadPage.ts, agentText/artifacts.ts).
const paths = ["src/b.ts", "src/a-b.ts", "src/a_b.ts", "src/A.ts", "README.md", "src/a.ts", "lib/x.js", "src/ab.ts", ".git/HEAD", "src/a b.ts", "z", "Z", "é", "e", "f", "10", "9", "a10", "a9"];
console.log([...paths].sort((a, b) => a.localeCompare(b)).join(" | "));
const apps = [{ name: "Linear" }, { name: "linear" }, { name: "GitHub Issues" }, { name: "github" }, { name: "Émoji Bot" }, { name: "emoji bot" }, { name: "Zed" }, { name: "ärzte" }];
apps.sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base" }) || a.name.localeCompare(b.name, "en"));
console.log(apps.map((a) => a.name).join(" | "));
console.log("a".localeCompare("A", "en", { sensitivity: "base" }), "a".localeCompare("á", "en", { sensitivity: "base" }), "a".localeCompare("á", "en", { sensitivity: "accent" }), "a".localeCompare("A", "en-US", { sensitivity: "accent" }));
console.log("abc".localeCompare("abd"), "abc".localeCompare("ABC"), "x-y".localeCompare("x_y"), "".localeCompare("a"), "a".localeCompare(""), "same".localeCompare("same"));
const ids = ["item-10", "item-9", "item_1", "Item-2"];
console.log(ids.sort((a, b) => a.localeCompare(b, undefined)).join(","));
console.log((2340).toLocaleString("en-US"), (1234567.891).toLocaleString("en-US"), (0).toLocaleString("en"), Math.round(1999.6).toLocaleString("en-US"));
