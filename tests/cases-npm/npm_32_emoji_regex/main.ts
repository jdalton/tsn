// emoji-regex 11.0.0 (the real package from node_modules, no stub): its single export builds a RegExp whose pattern is a
// long alternation over emoji sequences. Checks that the compiled regexp cuts strings exactly like Node (ZWJ families,
// regional-indicator flags, keycap sequences).
import emojiRegex from "emoji-regex";

const re = emojiRegex();
const text = "ok \u{1F600} fam \u{1F468}\u200D\u{1F469}\u200D\u{1F467} flag \u{1F1EF}\u{1F1F5} 1\uFE0F\u20E3 end";
const m = text.match(re) || [];
console.log(m.length, m.map((x) => [...x].length).join(","));
console.log([...("a\u{1F600}b".replace(emojiRegex(), "#"))].join("|"));
console.log(emojiRegex().test("\u{1F44D}\u{1F3FD}"), emojiRegex().test("plain"));
