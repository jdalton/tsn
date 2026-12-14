// The rx8 subset of src/regex_parse.rs. Keep full code points until ranges and
// case equivalence are resolved. Only the resulting byte set reaches the emitter.
export type Ranges = number[]; // sorted, disjoint inclusive [lo, hi] pairs
export const word: Ranges = [48, 57, 65, 90, 95, 95, 97, 122];
export const lines: Ranges = [10, 10, 13, 13];
export const all: Ranges = [0, 255];

export function union(a: Ranges, b: Ranges): Ranges {
  const out: Ranges = [];
  let i = 0, j = 0;
  while (i < a.length || j < b.length) {
    const takeA = j === b.length || (i < a.length && a[i] <= b[j]);
    const lo = takeA ? a[i] : b[j];
    const hi = takeA ? a[i + 1] : b[j + 1];
    if (takeA) i += 2;
    else j += 2;
    const k = out.length - 1;
    if (k >= 0 && lo <= out[k] + 1) out[k] = Math.max(out[k], hi);
    else out.push(lo, hi);
  }
  return out;
}

export function complement(s: Ranges): Ranges {
  const out: Ranges = [];
  let next = 0;
  for (let i = 0; i < s.length; i += 2) {
    if (s[i] > next) out.push(next, s[i] - 1);
    next = s[i + 1] + 1;
  }
  if (next <= 255) out.push(next, 255);
  return out;
}

export function disjoint(a: Ranges, b: Ranges): boolean {
  let i = 0, j = 0;
  while (i < a.length && j < b.length) {
    if (a[i + 1] < b[j]) i += 2;
    else if (b[j + 1] < a[i]) j += 2;
    else return false;
  }
  return true;
}

// The only non-Latin-1 members of case classes intersecting rx8. Non-u
// Canonicalize excludes folds down to ASCII and multi-character uppercase.
function byteRange(lo: number, hi: number, icase: boolean, unicode: boolean): Ranges {
  let s = lo <= 255 ? [lo, Math.min(hi, 255)] : [];
  if (!icase) return s;
  if (lo <= 0x178 && hi >= 0x178) s = union(s, [255, 255]);
  if ((lo <= 0x39c && hi >= 0x39c) || (lo <= 0x3bc && hi >= 0x3bc)) s = union(s, [181, 181]);
  if (unicode) {
    if (lo <= 0x17f && hi >= 0x17f) s = union(s, [83, 83, 115, 115]);
    if (lo <= 0x212a && hi >= 0x212a) s = union(s, [75, 75, 107, 107]);
    if (lo <= 0x212b && hi >= 0x212b) s = union(s, [197, 197, 229, 229]);
    if (lo <= 0x1e9e && hi >= 0x1e9e) s = union(s, [223, 223]);
  }
  for (const upper of [65, 192, 216]) {
    const end = upper === 65 ? 90 : upper === 192 ? 214 : 222;
    if (lo <= end && hi >= upper) s = union(s, [Math.max(upper, lo) + 32, Math.min(end, hi) + 32]);
    if (lo <= end + 32 && hi >= upper + 32) s = union(s, [Math.max(upper, lo - 32), Math.min(end, hi - 32)]);
  }
  return s;
}

export interface Caps { start: number; end: number }
export interface Repeat {
  kind: "rep";
  min: number;
  max: number; // -1 for unbounded
  greedy: boolean;
  body: Ast;
  caps: Caps;
}

export type Ast =
  | { kind: "empty" | "bol" | "eol" | "boundary" | "nonboundary" }
  | { kind: "set"; set: Ranges }
  | { kind: "seq" | "alt"; items: Ast[] }
  | { kind: "group"; index: number; body: Ast }
  | { kind: "ref"; index: number }
  | { kind: "look"; neg: boolean; behind: boolean; body: Ast; caps: Caps }
  | Repeat;

export interface Regex {
  ast: Ast;
  multiline: boolean;
  sticky: boolean;
  icase: boolean;
  unicode: boolean;
  ncap: number;
  names: [string, number][];
}

function digit(c: string): boolean {
  return c >= "0" && c <= "9";
}

function letter(c: string): boolean {
  return (c >= "A" && c <= "Z") || (c >= "a" && c <= "z");
}

function charSet(set: Ranges): Ast {
  return { kind: "set", set };
}

export function sequence(items: Ast[]): Ast {
  if (items.length === 0) return { kind: "empty" };
  if (items.length === 1) return items[0];
  return { kind: "seq", items };
}

class Parser {
  p: string;
  i = 0;
  unicode: boolean;
  icase: boolean;
  dotall: boolean;
  groups = 0;
  named = false;
  ncap = 0;
  names: [string, number][] = [];
  refs: { name: string; node: { kind: "ref"; index: number } }[] = [];

  constructor(pattern: string, flags: string) {
    this.p = pattern;
    this.unicode = flags.includes("u");
    this.icase = flags.includes("i");
    this.dotall = flags.includes("s");
    // A decimal escape can reference a later group.
    let inClass = false;
    for (let i = 0; i < pattern.length; i++) {
      const c = pattern[i];
      if (c === "\\") i++;
      else if (c === "[") inClass = true;
      else if (c === "]") inClass = false;
      else if (c === "(" && !inClass) {
        if (pattern[i + 1] !== "?") this.groups++;
        else if (pattern[i + 2] === "<" && pattern[i + 3] !== "=" && pattern[i + 3] !== "!") {
          this.named = true;
          this.groups++;
        }
      }
    }
  }

  eat(c: string): boolean {
    if (this.p[this.i] !== c) return false;
    this.i++;
    return true;
  }

  number(): number {
    const start = this.i;
    let v = 0;
    while (digit(this.p[this.i])) {
      v = Math.min(0xffffffff, v * 10 + this.p.charCodeAt(this.i) - 48);
      this.i++;
    }
    return this.i === start ? -1 : v;
  }

  // A malformed braced quantifier is literal text in non-unicode mode.
  braced(): number[] | undefined {
    const start = this.i;
    if (!this.eat("{")) return;
    const min = this.number();
    let max = min;
    if (this.eat(",")) max = this.p[this.i] === "}" ? -1 : this.number();
    if (min >= 0 && (max >= 0 || this.p[this.i - 1] === ",") && this.eat("}")) return [min, max];
    this.i = start;
    return;
  }

  disjunction(depth: number): Ast | undefined {
    if (depth > 100) return;
    const alts: Ast[] = [];
    do {
      const items: Ast[] = [];
      while (this.i < this.p.length && this.p[this.i] !== "|" && this.p[this.i] !== ")") {
        const first = this.ncap + 1;
        const start = this.i;
        const atom = this.atom(depth);
        if (!atom) return;
        let min = 0, max = -1;
        if (this.eat("?")) max = 1;
        else if (this.eat("+")) min = 1;
        else if (!this.eat("*")) {
          const bounds = this.braced();
          if (!bounds) {
            items.push(atom);
            continue;
          }
          min = bounds[0];
          max = bounds[1];
        }
        const wrapped = this.p.startsWith("(?:", start);
        if (!wrapped && (atom.kind === "bol" || atom.kind === "eol" || atom.kind === "look"
          || atom.kind === "boundary" || atom.kind === "nonboundary")) return;
        if ((max >= 0 && min > max) || min > 1 << 20 || max > 1 << 20) return;
        const caps = { start: first, end: this.ncap + 1 };
        items.push({ kind: "rep", min, max, greedy: !this.eat("?"), body: atom, caps });
      }
      alts.push(sequence(items));
    } while (this.eat("|"));
    if (alts.length === 1) return alts[0];
    return { kind: "alt", items: alts };
  }

  atom(depth: number): Ast | undefined {
    const c = this.p[this.i++];
    if (c === "^") return { kind: "bol" };
    if (c === "$") return { kind: "eol" };
    if (c === ".") return charSet(this.dotall ? all : complement(lines));
    if (c === "(") return this.group(depth);
    if (c === "[") return this.characterClass();
    if (c === "*" || c === "+" || c === "?") return;
    if (c === "{") {
      this.i--;
      if (this.unicode || this.braced()) return;
      this.i++;
    }
    if ((c === "}" || c === "]") && this.unicode) return;
    let code = this.p.charCodeAt(this.i - 1);
    if (c === "\\") {
      const e = this.p[this.i++];
      if (!e) return;
      if (e === "b") return { kind: "boundary" };
      if (e === "B") return { kind: "nonboundary" };
      if (e === "k" && (this.named || this.unicode)) {
        const name = this.name();
        if (!name) return;
        const node: { kind: "ref"; index: number } = { kind: "ref", index: 0 };
        this.refs.push({ name, node });
        return node;
      }
      if (e !== "0" && digit(e)) {
        this.i--;
        const index = this.number();
        if (index > this.groups) return;
        return { kind: "ref", index };
      }
      const set = this.classEscape(e);
      if (set) return charSet(set);
      code = this.escape(e, false);
      if (code < 0) return;
    } else if (this.unicode && code >= 0xd800 && code < 0xdc00) {
      // Neither unit nor the pair matches a byte. Bind a quantifier to
      // the pair under /u, to the second unit alone otherwise.
      this.i++;
    }
    return charSet(byteRange(code, code, this.icase, this.unicode));
  }

  name(): string | undefined {
    if (!this.eat("<") || digit(this.p[this.i])) return;
    const start = this.i;
    while (this.i < this.p.length) {
      const c = this.p[this.i];
      if (!digit(c) && !letter(c) && c !== "_" && c !== "$") break;
      this.i++;
    }
    const name = this.p.slice(start, this.i);
    if (name && this.eat(">")) return name;
    return;
  }

  group(depth: number): Ast | undefined {
    const index = this.ncap + 1;
    if (this.eat("?")) {
      if (this.eat(":")) {
        const body = this.disjunction(depth + 1);
        return this.eat(")") ? body : undefined;
      }
      const behind = this.p[this.i] === "<" && (this.p[this.i + 1] === "=" || this.p[this.i + 1] === "!");
      if (behind) this.i++;
      const neg = this.eat("!");
      if (neg || this.eat("=")) {
        const body = this.disjunction(depth + 1);
        if (!body || !this.eat(")")) return;
        return { kind: "look", neg, behind, body, caps: { start: index, end: this.ncap + 1 } };
      }
      const name = this.name();
      if (!name) return;
      for (const entry of this.names) if (entry[0] === name) return;
      this.names.push([name, index]);
    }
    this.ncap++;
    const body = this.disjunction(depth + 1);
    if (!body || !this.eat(")")) return;
    return { kind: "group", body, index };
  }

  hex(n: number): number {
    let v = 0;
    for (let j = 0; j < n; j++) {
      const c = this.p[this.i + j];
      if (!c) return -1;
      const d = "0123456789abcdefABCDEF".indexOf(c);
      if (d < 0) return -1;
      v = v * 16 + (d >= 16 ? d - 6 : d);
    }
    this.i += n;
    return v;
  }

  escape(c: string, inClass: boolean): number {
    if (c === "n") return 10;
    if (c === "r") return 13;
    if (c === "t") return 9;
    if (c === "v") return 11;
    if (c === "f") return 12;
    if (c === "b" && inClass) return 8;
    if (c === "0" && !digit(this.p[this.i])) return 0;
    if (c === "c") {
      const l = this.p[this.i++];
      if (letter(l) || (inClass && !this.unicode && (digit(l) || l === "_"))) return l.charCodeAt(0) % 32;
      return -1;
    }
    if (c === "u" && this.unicode && this.eat("{")) {
      const start = this.i;
      let v = 0;
      while (this.i < this.p.length && this.p[this.i] !== "}") {
        const d = this.hex(1);
        if (d < 0) return -1;
        v = v * 16 + d;
        if (v > 0x10ffff) return -1;
      }
      return this.i > start && this.eat("}") ? v : -1;
    }
    if (c === "x" || c === "u") {
      const v = this.hex(c === "x" ? 2 : 4);
      if (v < 0) return this.unicode ? -1 : c.charCodeAt(0);
      if (this.unicode && v >= 0xd800 && v < 0xdc00 && this.p.startsWith("\\u", this.i)) {
        const save = this.i;
        this.i += 2;
        const lo = this.hex(4);
        if (lo >= 0xdc00 && lo < 0xe000) return 0x10000 + (v - 0xd800) * 1024 + lo - 0xdc00;
        this.i = save;
      }
      return v;
    }
    if ((c === "-" && inClass) || "^$\\.*+?()[]{}|/".includes(c)) return c.charCodeAt(0);
    if (this.unicode || digit(c) || (c === "k" && this.named) || c.charCodeAt(0) >= 0xd800 && c.charCodeAt(0) < 0xdc00) return -1;
    return c.charCodeAt(0);
  }

  classEscape(c: string): Ranges | undefined {
    const space = [9, 13, 32, 32, 160, 160];
    switch (c) {
      case "d": return [48, 57];
      case "D": return [0, 47, 58, 255];
      case "s": return space;
      case "S": return complement(space);
      case "w": return word;
      case "W": return complement(word);
      default: return;
    }
  }

  classAtom(): number | Ranges {
    if (this.i >= this.p.length) return -1;
    if (this.eat("\\")) {
      const c = this.p[this.i++];
      if (!c) return -1;
      return this.classEscape(c) ?? this.escape(c, true);
    }
    const v = this.p.codePointAt(this.i)!;
    this.i += v > 0xffff ? 2 : 1;
    return !this.unicode && v > 0xffff ? -1 : v;
  }

  asSet(value: number | Ranges): Ranges {
    return typeof value === "number" ? byteRange(value, value, this.icase, this.unicode) : value;
  }

  characterClass(): Ast | undefined {
    const neg = this.eat("^");
    let s: Ranges = [];
    while (!this.eat("]")) {
      const a = this.classAtom();
      if (a === -1) return;
      if (this.p[this.i] !== "-" || this.p[this.i + 1] === "]") {
        s = union(s, this.asSet(a));
        continue;
      }
      this.i++;
      const b = this.classAtom();
      if (b === -1) return;
      if (typeof a === "number" && typeof b === "number") {
        if (a > b) return;
        s = union(s, byteRange(a, b, this.icase, this.unicode));
      } else {
        if (this.unicode) return;
        s = union(s, union([45, 45], union(this.asSet(a), this.asSet(b))));
      }
    }
    return charSet(neg ? complement(s) : s);
  }
}

export function parseRegex(pattern: string, flags: string): Regex | undefined {
  for (const c of flags) if (!"imsuygd".includes(c)) return;
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern.charCodeAt(i);
    if (c >= 0xd800 && c < 0xe000) {
      const low = pattern.charCodeAt(++i);
      if (c >= 0xdc00 || !(low >= 0xdc00 && low < 0xe000)) return;
    }
  }
  const p = new Parser(pattern, flags);
  if (p.groups > 200) return;
  const ast = p.disjunction(1);
  if (!ast || p.i !== pattern.length || p.ncap !== p.groups) return;
  for (const ref of p.refs) {
    for (const pair of p.names) if (pair[0] === ref.name) ref.node.index = pair[1];
    if (!ref.node.index) return;
  }
  return { ast, ncap: p.groups + 1, names: p.names, icase: p.icase, unicode: p.unicode,
    sticky: flags.includes("y"), multiline: flags.includes("m") };
}
