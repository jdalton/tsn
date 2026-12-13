// Test replace's replacement string: the expansion of $1 $2, $&, $`, $', $$, used to rewrite dates and tag amounts.
const dates = "due 2024-03-09, shipped 2023-12-25, returned 2024-01-02";
console.log(dates.replace(/(\d{4})-(\d{2})-(\d{2})/, "$3.$2.$1"));
console.log(dates.replace(/(\d{4})-(\d{2})-(\d{2})/g, "$2/$3/$1"));
console.log(dates.replace(/\d{4}/g, "<$&>"));
console.log("price: 30".replace(/\d+/, "$$$&.00"));
console.log("a-b-c".replace(/-/, "[$`|$']"));
console.log("a-b-c".replace(/-/g, "[$`|$']"));
console.log("john smith".replace(/(\w+)\s(\w+)/, "$2, $1"));
// Non-existent groups are left as-is; two-digit group numbers.
console.log("abc".replace(/(b)/, "[$1][$2][$0][$01][$10]"));
console.log("abcdefghijkl".replace(/(a)(b)(c)(d)(e)(f)(g)(h)(i)(j)(k)(l)/, "$12-$11-$10-$9-$1"));
console.log("x".replace(/x/, "$"), "x".replace(/x/, "a$"), "x".replace(/x/, "$z"));
// Groups that did not participate in the match become empty strings.
console.log("b".replace(/(a)|(b)/, "[$1][$2]"));
// No match: returned as-is.
console.log("nothing here".replace(/\d+/g, "#"));
// Empty match.
console.log("abc".replace(/x*/g, "-"));
console.log("abc".replace(/(?:)/g, "."));
console.log("  lots   of   space  ".replace(/\s+/g, " ").replace(/^ | $/g, ""));
