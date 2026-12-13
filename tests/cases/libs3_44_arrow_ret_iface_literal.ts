// fuse.js's matchers: MatcherDef's create is an arrow function that returns an object literal with methods (used as the interface Matcher)
interface Result { isMatch: boolean; score: number }
interface Matcher {
  type: string;
  search(text: string): Result;
}
interface MatcherDef {
  type: string;
  re: RegExp;
  create(pattern: string, options?: any): Matcher;
}
const defs: MatcherDef[] = [
  {
    type: "exact",
    re: /^=(.*)$/,
    create: (pattern) => ({
      type: "exact",
      search(text) {
        const isMatch = text === pattern;
        return { isMatch, score: isMatch ? 0 : 1 };
      },
    }),
  },
  {
    type: "prefix",
    re: /^\^(.*)$/,
    create: (pattern, options) => ({
      type: "prefix",
      search(text) {
        const t = options && options.lower ? text.toLowerCase() : text;
        const isMatch = t.startsWith(pattern);
        return { isMatch, score: isMatch ? 0 : 0.5 };
      },
    }),
  },
];
for (const q of ["=abc", "^ab"]) {
  for (const d of defs) {
    const m = q.match(d.re);
    if (!m) continue;
    const matcher = d.create(m[1], { lower: true });
    console.log(matcher.type, JSON.stringify(matcher.search("abc")), JSON.stringify(matcher.search("ABx")));
  }
}
