// Test chaining several replace calls: turn titles into URL slugs, and normalize filenames and whitespace.
function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/['’]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

const titles: string[] = ["Hello, World!", "  What's New in v2.0?  ", "C++ / Rust -- a comparison", "100% Pure", "---", "already-a-slug"];
for (const t of titles) {
  console.log(`[${slugify(t)}]`);
}

function tidyFilename(name: string): string {
  const m = /^(.*?)(\.[A-Za-z0-9]+)?$/.exec(name.trim());
  if (!m) {
    return name;
  }
  const base = m[1].replace(/\s+/g, "_").replace(/[^\w.-]/g, "").replace(/_+/g, "_");
  const ext = (m[2] ?? "").toLowerCase();
  return (base === "" ? "untitled" : base) + ext;
}
const files: string[] = ["My Report (final).DOCX", "  photo  001 .JPG", "noext", ".gitignore", "a/b\\c:d.txt", "???.png"];
for (const f of files) {
  console.log(tidyFilename(f));
}

function squeeze(s: string): string {
  return s.replace(/[ \t]+/g, " ").replace(/ ?\n ?/g, "\n").replace(/\n{3,}/g, "\n\n").trim();
}
const messy = "  line   one \n\n\n\n  line\ttwo  \n line three   ";
const tidy = squeeze(messy);
console.log(tidy.split("\n").length, tidy.replace(/\n/g, "\\n"));
console.log("CamelCaseString".replace(/([a-z])([A-Z])/g, "$1 $2"), "snake_case_here".replace(/_(\w)/g, (_, c) => " " + c.toUpperCase()));
console.log("  x  ".replace(/^\s+/, "") + "|", "  x  ".replace(/\s+$/, "") + "|", "007".replace(/^0+(?=\d)/, ""), "0".replace(/^0+(?=\d)/, ""));
