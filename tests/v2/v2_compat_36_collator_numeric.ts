// Intl.Collator / localeCompare with numeric: true (natural ordering: digit runs compare by their value): fast-sort's
// documented natural sort, i18n sorting of file names and versions. Was "not supported yet".
const words = ["a10", "a2", "A1", "b1", "a01", "a001", "a1", "file10.txt", "file9.txt", "file09.txt", "file 2.txt", "v1.10.0", "v1.9.3",
  "v1.10", "2", "10", "-3", "-20", "1.5", "1.10", "x99999999999999999999", "x100000000000000000000", "Ä10", "a 3", "été2", "ete10", "",
  "0", "00", "007", "７", "٣", "item-12b", "item-12a", "item-2", "Z1", "z10"];
for (const sensitivity of ["base", "accent", "variant"] as const) {
  const c = new Intl.Collator("en", { numeric: true, sensitivity });
  console.log(sensitivity, words.slice().sort(c.compare).join("|"));
  console.log(JSON.stringify(c.resolvedOptions()));
}
console.log(["a10", "a2", "A1", "b1", "a01"].sort(new Intl.Collator("en", { numeric: true, sensitivity: "base" }).compare).join());
console.log(["a10", "a2", "a1"].sort(new Intl.Collator(undefined, { numeric: false }).compare).join());
console.log("a2".localeCompare("a10", undefined, { numeric: true }), "a2".localeCompare("a10"), "a02".localeCompare("a2", "en", { numeric: true }),
  "a02".localeCompare("a2", "en", { numeric: true, sensitivity: "base" }));
const pairs: [string, string][] = [["1", "01"], ["10", "9"], ["a9b", "a10a"], ["0.5", "0.15"], ["x1y2", "x1y10"], ["", "0"]];
const nc = new Intl.Collator("en-US", { numeric: true });
console.log(pairs.map(([a, b]) => nc.compare(a, b)).join(" "));
