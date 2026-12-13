// Tests lastIndexOf: searches backward, positions are in code units, and various boundaries of the start argument.
const s = "山🗻水💧山🗻水💧山";
console.log(s.length);
console.log(s.lastIndexOf("山"), s.lastIndexOf("水"), s.lastIndexOf("🗻"), s.lastIndexOf("💧"), s.lastIndexOf("火"));
console.log(s.lastIndexOf("山", 11), s.lastIndexOf("山", 6), s.lastIndexOf("山", 5), s.lastIndexOf("山", 0), s.lastIndexOf("山", -3));
console.log(s.lastIndexOf("🗻", 7), s.lastIndexOf("🗻", 6), s.lastIndexOf("🗻", 1), s.lastIndexOf("🗻", 0));
console.log(s.lastIndexOf(""), s.lastIndexOf("", 4), s.lastIndexOf("", -1), s.lastIndexOf("", 100));
console.log(s.lastIndexOf("山", NaN), s.lastIndexOf("山", 6.9), s.lastIndexOf("水💧"), s.lastIndexOf("水💧", 8));
console.log(s.lastIndexOf("\uD83D"), s.lastIndexOf("\uDCA7"), s.lastIndexOf("\uD83D", 9), s.lastIndexOf("\uDDFB"));
const path = "/用户/文档/报告/2024年度总结.docx";
const slash = path.lastIndexOf("/");
const dot = path.lastIndexOf(".");
console.log(slash, dot, path.slice(slash + 1, dot), path.slice(dot + 1), path.slice(0, slash));
const ascii = "a-b-c-d";
console.log(ascii.lastIndexOf("-"), ascii.lastIndexOf("-", 4), ascii.lastIndexOf("-", 0), ascii.lastIndexOf("a", -1), ascii.lastIndexOf("e"));
