// Tests printing a string containing lone surrogate code units: it outputs the bytes of the replacement character (U+FFFD); paired ones output normally.
const hi = "\uD83D";
const lo = "\uDE00";
console.log(hi);
console.log(lo);
console.log(hi + lo);
console.log(lo + hi);
console.log("a" + hi + "b" + lo + "c");
console.log("前" + hi, lo + "后", "[" + hi + hi + "]", "[" + lo + lo + "]");
console.log("😀".slice(0, 1), "😀".slice(1), "😀".charAt(0) + "😀".charAt(1));
console.log(`模板${hi}串`, `${lo}`, `${hi}${lo}`);
console.log("😀😀".split("").join("|"));
console.log(["x", hi, "y", lo].join(""), [hi, lo].join(""), [lo, hi].join("-"));
console.log("퟿", "\ud800", "\udbff", "\udc00", "\udfff", "𐏿");
console.log(("中文😀".slice(0, 3)), ("中文😀".slice(3)), "中文😀".slice(0, 3).length);
const long = "这是一段比较长的文字，里面夹着半个表情" + hi + "，后面还有内容，以及另外半个" + lo + "。完。";
console.log(long, long.length);
console.log(hi.length, lo.length, (hi + lo).length);
