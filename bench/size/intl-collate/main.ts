// String.prototype.localeCompare (size reference: collation data only).
const xs = ["résumé", "resume", "Zebra", "apple", "Äpfel", "zebra", "co-op", "coop"];
console.log([...xs].sort((a, b) => a.localeCompare(b)).join(" "));
console.log([...xs].sort((a, b) => a.localeCompare(b, undefined, { sensitivity: "base" })).join(" "));
