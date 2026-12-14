/**
 * Node's glob matcher for v2: a faithful pure-TypeScript port of Node 24's bundled minimatch 10.0.3
 * (lib/internal/deps/minimatch) and its dependencies (balanced-match, @isaacs/brace-expansion), used by
 * path.matchesGlob (through matchGlobPattern) and fs.glob / fs.globSync / fs.promises.glob (through the Minimatch
 * class, whose `.set` / `.globParts` / `.match` the filesystem walk in fs.ts consumes). Results are byte-for-byte
 * those of Node 24 for the options Node passes (nocase by host, windowsPathsNoEscape, nonegate, nocomment,
 * optimizationLevel 2).
 *
 * Ported for tsn: primordials are plain methods, the AST's two static private parsers are module-level functions,
 * and SafeMap / SafeSet are plain Map / Set (the walks here never put untrusted keys into them).
 *
 * Copyright (c) Isaac Z. Schlueter and Contributors (minimatch 10.0.3, ISC).
 */
import { validateString } from "./validators.ts";

declare function __tsn2_uname(): string[];
// tsn runs on POSIX hosts only (the win32 half of path is a reimplementation, not a native Windows runtime)
const isWindows = false;
const isMacOS = __tsn2_uname()[0] === "Darwin";

// ---- assert-valid-pattern.js ----
const MAX_PATTERN_LENGTH = 1024 * 64;
function assertValidPattern(pattern: unknown): void {
  if (typeof pattern !== "string") throw new TypeError("invalid pattern");
  if (pattern.length > MAX_PATTERN_LENGTH) throw new TypeError("pattern is too long");
}

// ---- @isaacs/balanced-match (balanced() only; brace expansion always calls it with the strings "{" and "}") ----
function balanced(a: string, b: string, str: string): { start: number; end: number; pre: string; body: string; post: string } | null {
  // range(a, b, str)
  let beg: number[] = [];
  let left = 0;
  let right: number | undefined = undefined;
  let result: [number, number] | undefined = undefined;
  let ai = str.indexOf(a);
  let bi = str.indexOf(b, ai + 1);
  let i = ai;
  if (ai >= 0 && bi > 0) {
    if (a === b) {
      result = [ai, bi];
    } else {
      left = str.length;
      while (i >= 0 && !result) {
        if (i === ai) {
          beg.push(i);
          ai = str.indexOf(a, i + 1);
        } else if (beg.length === 1) {
          const r = beg.pop() as number;
          result = [r, bi];
        } else {
          const bg = beg.pop() as number;
          if (bg < left) {
            left = bg;
            right = bi;
          }
          bi = str.indexOf(b, i + 1);
        }
        i = ai < bi && ai >= 0 ? ai : bi;
      }
      if (beg.length && right !== undefined) {
        result = [left, right];
      }
    }
  }
  if (!result) return null;
  return {
    start: result[0],
    end: result[1],
    pre: str.slice(0, result[0]),
    body: str.slice(result[0] + a.length, result[1]),
    post: str.slice(result[1] + b.length),
  };
}

// ---- @isaacs/brace-expansion (expand) ----
const escSlash = "\0SLASH" + Math.random() + "\0";
const escOpen = "\0OPEN" + Math.random() + "\0";
const escClose = "\0CLOSE" + Math.random() + "\0";
const escComma = "\0COMMA" + Math.random() + "\0";
const escPeriod = "\0PERIOD" + Math.random() + "\0";
const escSlashPattern = new RegExp(escSlash, "g");
const escOpenPattern = new RegExp(escOpen, "g");
const escClosePattern = new RegExp(escClose, "g");
const escCommaPattern = new RegExp(escComma, "g");
const escPeriodPattern = new RegExp(escPeriod, "g");
const slashPattern = /\\\\/g;
const openPattern = /\\{/g;
const closePattern = /\\}/g;
const commaPattern = /\\,/g;
const periodPattern = /\\./g;
const EXPANSION_MAX = 100000;

function numeric(str: string): number {
  return !isNaN(str as unknown as number) ? parseInt(str, 10) : str.charCodeAt(0);
}
function escapeBraces(str: string): string {
  return str
    .replace(slashPattern, escSlash)
    .replace(openPattern, escOpen)
    .replace(closePattern, escClose)
    .replace(commaPattern, escComma)
    .replace(periodPattern, escPeriod);
}
function unescapeBraces(str: string): string {
  return str
    .replace(escSlashPattern, "\\")
    .replace(escOpenPattern, "{")
    .replace(escClosePattern, "}")
    .replace(escCommaPattern, ",")
    .replace(escPeriodPattern, ".");
}
function parseCommaParts(str: string): string[] {
  if (!str) return [""];
  const parts: string[] = [];
  const m = balanced("{", "}", str);
  if (!m) return str.split(",");
  const pre = m.pre;
  const body = m.body;
  const post = m.post;
  const p = pre.split(",");
  p[p.length - 1] += "{" + body + "}";
  const postParts = parseCommaParts(post);
  if (post.length) {
    p[p.length - 1] += postParts.shift() as string;
    for (const pp of postParts) p.push(pp);
  }
  for (const pp of p) parts.push(pp);
  return parts;
}
function embrace(str: string): string {
  return "{" + str + "}";
}
function isPadded(el: string): boolean {
  return /^-?0\d/.test(el);
}
function lte(i: number, y: number): boolean {
  return i <= y;
}
function gte(i: number, y: number): boolean {
  return i >= y;
}
function expand_(str: string, max: number, isTop: boolean): string[] {
  const expansions: string[] = [];
  const m = balanced("{", "}", str);
  if (!m) return [str];
  const pre = m.pre;
  const post = m.post.length ? expand_(m.post, max, false) : [""];
  if (/\$$/.test(m.pre)) {
    for (let k = 0; k < post.length && k < max; k++) {
      expansions.push(pre + "{" + m.body + "}" + post[k]);
    }
  } else {
    const isNumericSequence = /^-?\d+\.\.-?\d+(?:\.\.-?\d+)?$/.test(m.body);
    const isAlphaSequence = /^[a-zA-Z]\.\.[a-zA-Z](?:\.\.-?\d+)?$/.test(m.body);
    const isSequence = isNumericSequence || isAlphaSequence;
    const isOptions = m.body.indexOf(",") >= 0;
    if (!isSequence && !isOptions) {
      if (m.post.match(/,(?!,).*\}/)) {
        const str2 = m.pre + "{" + m.body + escClose + m.post;
        return expand_(str2, max, true);
      }
      return [str];
    }
    let n: string[];
    if (isSequence) {
      n = m.body.split(/\.\./);
    } else {
      n = parseCommaParts(m.body);
      if (n.length === 1 && n[0] !== undefined) {
        n = expand_(n[0], max, false).map(embrace);
        if (n.length === 1) {
          return post.map((p) => m.pre + n[0] + p);
        }
      }
    }
    let N: string[];
    if (isSequence && n[0] !== undefined && n[1] !== undefined) {
      const x = numeric(n[0]);
      const y = numeric(n[1]);
      const width = Math.max(n[0].length, n[1].length);
      let incr = n.length === 3 && n[2] !== undefined ? Math.abs(numeric(n[2])) : 1;
      let test = lte;
      const reverse = y < x;
      if (reverse) {
        incr *= -1;
        test = gte;
      }
      const pad = n.some(isPadded);
      N = [];
      for (let i = x; test(i, y); i += incr) {
        let c: string;
        if (isAlphaSequence) {
          c = String.fromCharCode(i);
          if (c === "\\") c = "";
        } else {
          c = String(i);
          if (pad) {
            const need = width - c.length;
            if (need > 0) {
              const z = new Array(need + 1).join("0");
              if (i < 0) {
                c = "-" + z + c.slice(1);
              } else {
                c = z + c;
              }
            }
          }
        }
        N.push(c);
      }
    } else {
      N = [];
      for (let j = 0; j < n.length; j++) {
        for (const e of expand_(n[j], max, false)) N.push(e);
      }
    }
    for (let j = 0; j < N.length; j++) {
      for (let k = 0; k < post.length && expansions.length < max; k++) {
        const expansion = pre + N[j] + post[k];
        if (!isTop || isSequence || expansion) {
          expansions.push(expansion);
        }
      }
    }
  }
  return expansions;
}
function expand(str: string): string[] {
  if (!str) return [];
  if (str.slice(0, 2) === "{}") {
    str = "\\{\\}" + str.slice(2);
  }
  return expand_(escapeBraces(str), EXPANSION_MAX, true).map(unescapeBraces);
}

// ---- unescape.js ----
function unescape(s: string, windowsPathsNoEscape: boolean = false): string {
  return windowsPathsNoEscape
    ? s.replace(/\[([^\/\\])\]/g, "$1")
    : s.replace(/((?!\\).|^)\[([^\/\\])\]/g, "$1$2").replace(/\\([^\/])/g, "$1");
}

// ---- brace-expressions.js: parseClass ----
const posixClasses: Record<string, [string, boolean, boolean?]> = {
  "[:alnum:]": ["\\p{L}\\p{Nl}\\p{Nd}", true],
  "[:alpha:]": ["\\p{L}\\p{Nl}", true],
  "[:ascii:]": ["\\x00-\\x7f", false],
  "[:blank:]": ["\\p{Zs}\\t", true],
  "[:cntrl:]": ["\\p{Cc}", true],
  "[:digit:]": ["\\p{Nd}", true],
  "[:graph:]": ["\\p{Z}\\p{C}", true, true],
  "[:lower:]": ["\\p{Ll}", true],
  "[:print:]": ["\\p{C}", true],
  "[:punct:]": ["\\p{P}", true],
  "[:space:]": ["\\p{Z}\\t\\r\\n\\v\\f", true],
  "[:upper:]": ["\\p{Lu}", true],
  "[:word:]": ["\\p{L}\\p{Nl}\\p{Nd}\\p{Pc}", true],
  "[:xdigit:]": ["A-Fa-f0-9", false],
};
const braceEscape = (s: string): string => s.replace(/[[\]\\-]/g, "\\$&");
const regexpEscape = (s: string): string => s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
const rangesToString = (ranges: string[]): string => ranges.join("");

function parseClass(glob: string, position: number): [string, boolean, number, boolean] {
  const pos = position;
  const ranges: string[] = [];
  const negs: string[] = [];
  let i = pos + 1;
  let sawStart = false;
  let uflag = false;
  let escaping = false;
  let negate = false;
  let endPos = pos;
  let rangeStart = "";
  WHILE: while (i < glob.length) {
    const c = glob.charAt(i);
    if ((c === "!" || c === "^") && i === pos + 1) {
      negate = true;
      i++;
      continue;
    }
    if (c === "]" && sawStart && !escaping) {
      endPos = i + 1;
      break;
    }
    sawStart = true;
    if (c === "\\") {
      if (!escaping) {
        escaping = true;
        i++;
        continue;
      }
    }
    if (c === "[" && !escaping) {
      const entries = Object.entries(posixClasses);
      for (let e = 0; e < entries.length; e++) {
        const cls = entries[e][0];
        const v = entries[e][1];
        const unip = v[0];
        const u = v[1];
        const neg = v[2];
        if (glob.startsWith(cls, i)) {
          if (rangeStart) {
            return ["$.", false, glob.length - pos, true];
          }
          i += cls.length;
          if (neg) negs.push(unip);
          else ranges.push(unip);
          uflag = uflag || u;
          continue WHILE;
        }
      }
    }
    escaping = false;
    if (rangeStart) {
      if (c > rangeStart) {
        ranges.push(braceEscape(rangeStart) + "-" + braceEscape(c));
      } else if (c === rangeStart) {
        ranges.push(braceEscape(c));
      }
      rangeStart = "";
      i++;
      continue;
    }
    if (glob.startsWith("-]", i + 1)) {
      ranges.push(braceEscape(c + "-"));
      i += 2;
      continue;
    }
    if (glob.startsWith("-", i + 1)) {
      rangeStart = c;
      i += 2;
      continue;
    }
    ranges.push(braceEscape(c));
    i++;
  }
  if (endPos < i) {
    return ["", false, 0, false];
  }
  if (!ranges.length && !negs.length) {
    return ["$.", false, glob.length - pos, true];
  }
  if (negs.length === 0 && ranges.length === 1 && /^\\?.$/.test(ranges[0]) && !negate) {
    const r = ranges[0].length === 2 ? ranges[0].slice(-1) : ranges[0];
    return [regexpEscape(r), false, endPos - pos, false];
  }
  const sranges = "[" + (negate ? "^" : "") + rangesToString(ranges) + "]";
  const snegs = "[" + (negate ? "" : "^") + rangesToString(negs) + "]";
  const comb = ranges.length && negs.length
    ? "(" + sranges + "|" + snegs + ")"
    : ranges.length
      ? sranges
      : snegs;
  return [comb, uflag, endPos - pos, true];
}

// ---- ast.js: AST ----
const extglobTypes = new Set(["!", "?", "+", "*", "@"]);
function isExtglobType(c: string): boolean {
  return extglobTypes.has(c);
}
const startNoTraversal = "(?!(?:^|/)\\.\\.?(?:$|/))";
const startNoDot = "(?!\\.)";
const addPatternStart = new Set(["[", "."]);
const justDots = new Set(["..", "."]);
const reSpecials = new Set("().*{}+?[]^$\\!");
const regExpEscape = (s: string): string => s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");
const qmark = "[^/]";
const star = qmark + "*?";
const starNoEmpty = qmark + "+?";

class AST {
  type: string | null;
  #root: AST;
  #hasMagic: boolean | undefined;
  #uflag = false;
  #parts: (string | AST)[] = [];
  #parent: AST | undefined;
  #parentIndex: number;
  #negs: AST[];
  #filledNegs = false;
  #options: Record<string, unknown>;
  #toString: string | undefined;
  #emptyExt = false;

  constructor(type: string | null, parent: AST | undefined, options: Record<string, unknown> = {}) {
    this.type = type;
    if (type) this.#hasMagic = true;
    this.#parent = parent;
    this.#root = this.#parent ? this.#parent.#root : this;
    this.#options = this.#root === this ? options : this.#root.#options;
    this.#negs = this.#root === this ? [] : this.#root.#negs;
    if (type === "!" && !this.#root.#filledNegs) this.#negs.push(this);
    this.#parentIndex = this.#parent ? this.#parent.#parts.length : 0;
  }

  get hasMagic(): boolean {
    if (this.#hasMagic !== undefined) return this.#hasMagic;
    for (const p of this.#parts) {
      if (typeof p === "string") continue;
      if (p.type || p.hasMagic) return (this.#hasMagic = true);
    }
    return this.#hasMagic as boolean;
  }

  toString(): string {
    if (this.#toString !== undefined) return this.#toString;
    if (!this.type) {
      return (this.#toString = this.#parts.map((p) => String(p)).join(""));
    }
    return (this.#toString = this.type + "(" + this.#parts.map((p) => String(p)).join("|") + ")");
  }

  #fillNegs(): AST {
    if (this !== this.#root) throw new Error("should only call on root");
    if (this.#filledNegs) return this;
    this.toString();
    this.#filledNegs = true;
    let n: AST | undefined;
    while ((n = this.#negs.pop())) {
      if (n.type !== "!") continue;
      let p: AST = n;
      let pp = p.#parent;
      while (pp) {
        for (let i = p.#parentIndex + 1; !pp.type && i < pp.#parts.length; i++) {
          for (const part of n.#parts) {
            if (typeof part === "string") throw new Error("string part in extglob AST??");
            part.copyIn(pp.#parts[i]);
          }
        }
        p = pp;
        pp = p.#parent;
      }
    }
    return this;
  }

  push(...parts: (string | AST)[]): void {
    for (const p of parts) {
      if (p === "") continue;
      if (typeof p !== "string" && !(p instanceof AST && p.#parent === this)) {
        throw new Error("invalid part: " + String(p));
      }
      this.#parts.push(p);
    }
  }

  isStart(): boolean {
    if (this.#root === this) return true;
    if (!this.#parent || !this.#parent.isStart()) return false;
    if (this.#parentIndex === 0) return true;
    const p = this.#parent;
    for (let i = 0; i < this.#parentIndex; i++) {
      const pp = p.#parts[i];
      if (!(pp instanceof AST && pp.type === "!")) return false;
    }
    return true;
  }

  isEnd(): boolean {
    if (this.#root === this) return true;
    if (this.#parent && this.#parent.type === "!") return true;
    if (!this.#parent || !this.#parent.isEnd()) return false;
    if (!this.type) return this.#parent.isEnd();
    const pl = this.#parent.#parts.length;
    return this.#parentIndex === pl - 1;
  }

  copyIn(part: string | AST): void {
    if (typeof part === "string") this.push(part);
    else this.push(part.clone(this));
  }

  clone(parent: AST): AST {
    const c = new AST(this.type, parent);
    for (const p of this.#parts) c.copyIn(p);
    return c;
  }

  static fromGlob(pattern: string, options: Record<string, unknown> = {}): AST {
    const ast = new AST(null, undefined, options);
    AST.parseAST(pattern, ast, 0, options);
    return ast;
  }

  static parseAST(str: string, ast: AST, pos: number, opt: Record<string, unknown>): number {
    let escaping = false;
    let inBrace = false;
    let braceStart = -1;
    let braceNeg = false;
    if (ast.type === null) {
      let i = pos;
      let acc = "";
      while (i < str.length) {
        const c = str.charAt(i++);
        if (escaping || c === "\\") {
          escaping = !escaping;
          acc += c;
          continue;
        }
        if (inBrace) {
          if (i === braceStart + 1) {
            if (c === "^" || c === "!") braceNeg = true;
          } else if (c === "]" && !(i === braceStart + 2 && braceNeg)) {
            inBrace = false;
          }
          acc += c;
          continue;
        } else if (c === "[") {
          inBrace = true;
          braceStart = i;
          braceNeg = false;
          acc += c;
          continue;
        }
        if (!opt.noext && isExtglobType(c) && str.charAt(i) === "(") {
          ast.push(acc);
          acc = "";
          const ext = new AST(c, ast);
          i = AST.parseAST(str, ext, i, opt);
          ast.push(ext);
          continue;
        }
        acc += c;
      }
      ast.push(acc);
      return i;
    }
    let i = pos + 1;
    let part = new AST(null, ast);
    const parts: AST[] = [];
    let acc = "";
    while (i < str.length) {
      const c = str.charAt(i++);
      if (escaping || c === "\\") {
        escaping = !escaping;
        acc += c;
        continue;
      }
      if (inBrace) {
        if (i === braceStart + 1) {
          if (c === "^" || c === "!") braceNeg = true;
        } else if (c === "]" && !(i === braceStart + 2 && braceNeg)) {
          inBrace = false;
        }
        acc += c;
        continue;
      } else if (c === "[") {
        inBrace = true;
        braceStart = i;
        braceNeg = false;
        acc += c;
        continue;
      }
      if (isExtglobType(c) && str.charAt(i) === "(") {
        part.push(acc);
        acc = "";
        const ext = new AST(c, part);
        part.push(ext);
        i = AST.parseAST(str, ext, i, opt);
        continue;
      }
      if (c === "|") {
        part.push(acc);
        acc = "";
        parts.push(part);
        part = new AST(null, ast);
        continue;
      }
      if (c === ")") {
        if (acc === "" && ast.#parts.length === 0) {
          ast.#emptyExt = true;
        }
        part.push(acc);
        acc = "";
        ast.push(...parts, part);
        return i;
      }
      acc += c;
    }
    ast.type = null;
    ast.#hasMagic = undefined;
    ast.#parts = [str.substring(pos - 1)];
    return i;
  }

  toMMPattern(): string | RegExp {
    if (this !== this.#root) return this.#root.toMMPattern();
    const glob = this.toString();
    const [re, body, hasMagic, uflag] = this.toRegExpSource();
    const anyMagic = hasMagic ||
      this.#hasMagic ||
      ((this.#options.nocase as boolean) &&
        !(this.#options.nocaseMagicOnly as boolean) &&
        glob.toUpperCase() !== glob.toLowerCase());
    if (!anyMagic) {
      return body;
    }
    const flags = ((this.#options.nocase as boolean) ? "i" : "") + (uflag ? "u" : "");
    return Object.assign(new RegExp(`^${re}$`, flags), {
      _src: re,
      _glob: glob,
    });
  }

  get options(): Record<string, unknown> {
    return this.#options;
  }

  toRegExpSource(allowDot?: boolean): [string, string, boolean, boolean] {
    const dot = allowDot ?? !!this.#options.dot;
    if (this.#root === this) this.#fillNegs();
    if (!this.type) {
      const noEmpty = this.isStart() && this.isEnd();
      const src = this.#parts
        .map((p) => {
          const r = typeof p === "string"
            ? parseGlob(p, this.#hasMagic as boolean, noEmpty)
            : p.toRegExpSource(allowDot);
          const re = r[0];
          const hasMagic = r[2];
          const uflag = r[3];
          this.#hasMagic = (this.#hasMagic as boolean) || hasMagic;
          this.#uflag = this.#uflag || uflag;
          return re;
        })
        .join("");
      let start = "";
      if (this.isStart()) {
        if (typeof this.#parts[0] === "string") {
          const dotTravAllowed = this.#parts.length === 1 && justDots.has(this.#parts[0] as string);
          if (!dotTravAllowed) {
            const aps = addPatternStart;
            const needNoTrav =
              (dot && aps.has(src.charAt(0))) ||
              (src.startsWith("\\.") && aps.has(src.charAt(2))) ||
              (src.startsWith("\\.\\.") && aps.has(src.charAt(4)));
            const needNoDot = !dot && !allowDot && aps.has(src.charAt(0));
            start = needNoTrav ? startNoTraversal : needNoDot ? startNoDot : "";
          }
        }
      }
      let end = "";
      if (this.isEnd() && this.#root.#filledNegs && this.#parent && this.#parent.type === "!") {
        end = "(?:$|\\/)";
      }
      const final = start + src + end;
      return [final, unescape(src), (this.#hasMagic = !!(this.#hasMagic as boolean)), this.#uflag];
    }
    const repeated = this.type === "*" || this.type === "+";
    const start = this.type === "!" ? "(?:(?!(?:" : "(?:";
    let body = this.#partsToRegExp(dot);
    if (this.isStart() && this.isEnd() && !body && this.type !== "!") {
      const s = this.toString();
      this.#parts = [s];
      this.type = null;
      this.#hasMagic = undefined;
      return [s, unescape(this.toString()), false, false];
    }
    let bodyDotAllowed = !repeated || allowDot || dot || !startNoDot
      ? ""
      : this.#partsToRegExp(true);
    if (bodyDotAllowed === body) {
      bodyDotAllowed = "";
    }
    if (bodyDotAllowed) {
      body = `(?:${body})(?:${bodyDotAllowed})*?`;
    }
    let final = "";
    if (this.type === "!" && this.#emptyExt) {
      final = (this.isStart() && !dot ? startNoDot : "") + starNoEmpty;
    } else {
      const close = this.type === "!"
        ? "))" +
          (this.isStart() && !dot && !allowDot ? startNoDot : "") +
          star +
          ")"
        : this.type === "@"
          ? ")"
          : this.type === "?"
            ? ")?"
            : this.type === "+" && bodyDotAllowed
              ? ")"
              : this.type === "*" && bodyDotAllowed
                ? ")?"
                : `)${this.type}`;
      final = start + body + close;
    }
    return [final, unescape(body), (this.#hasMagic = !!(this.#hasMagic as boolean)), this.#uflag];
  }

  #partsToRegExp(dot: boolean): string {
    return this.#parts
      .map((p) => {
        if (typeof p === "string") throw new Error("string type in extglob ast??");
        const [re, , _hasMagic, uflag] = p.toRegExpSource(dot);
        this.#uflag = this.#uflag || uflag;
        return re;
      })
      .filter((p) => !(this.isStart() && this.isEnd()) || !!p)
      .join("|");
  }
}

function parseGlob(glob: string, hasMagic: boolean, noEmpty: boolean = false): [string, string, boolean, boolean] {
  let escaping = false;
  let re = "";
  let uflag = false;
  for (let i = 0; i < glob.length; i++) {
    const c = glob.charAt(i);
    if (escaping) {
      escaping = false;
      re += (reSpecials.has(c) ? "\\" : "") + c;
      continue;
    }
    if (c === "\\") {
      if (i === glob.length - 1) {
        re += "\\\\";
      } else {
        escaping = true;
      }
      continue;
    }
    if (c === "[") {
      const [src, needUflag, consumed, magic] = parseClass(glob, i);
      if (consumed) {
        re += src;
        uflag = uflag || needUflag;
        i += consumed - 1;
        hasMagic = hasMagic || magic;
        continue;
      }
    }
    if (c === "*") {
      if (noEmpty && glob === "*") re += starNoEmpty;
      else re += star;
      hasMagic = true;
      continue;
    }
    if (c === "?") {
      re += qmark;
      hasMagic = true;
      continue;
    }
    re += regExpEscape(c);
  }
  return [re, unescape(glob), !!hasMagic, uflag];
}

// ---- index.js: minimatch() + Minimatch ----
export const GLOBSTAR = Symbol("globstar **");

const defaultPlatform = "posix";

const globMagic = /[?*]|[+@!]\(.*?\)|\[|\]/;
const regExpEscapeRe = (s: string): string => s.replace(/[-[\]{}()*+?.,\\^$|#\s]/g, "\\$&");

function braceExpand(pattern: string, options: Record<string, unknown> = {}): string[] {
  assertValidPattern(pattern);
  if (options.nobrace || !/\{(?:(?!\{).)*\}/.test(pattern)) {
    return [pattern];
  }
  return expand(pattern);
}

export function minimatch(p: unknown, pattern: unknown, options: Record<string, unknown> = {}): boolean {
  assertValidPattern(pattern);
  if (!options.nocomment && (pattern as string).charAt(0) === "#") {
    return false;
  }
  return new Minimatch(pattern as string, options).match(p as string);
}

// Optimized checking for the most common glob patterns.
const starDotExtRE = /^\*+([^+@!?\*\[\(]*)$/;
const starDotExtTest = (ext: string): ((f: string) => boolean) => (f: string) => !f.startsWith(".") && f.endsWith(ext);
const starDotExtTestDot = (ext: string): ((f: string) => boolean) => (f: string) => f.endsWith(ext);
const starDotExtTestNocase = (ext: string): ((f: string) => boolean) => {
  ext = ext.toLowerCase();
  return (f: string) => !f.startsWith(".") && f.toLowerCase().endsWith(ext);
};
const starDotExtTestNocaseDot = (ext: string): ((f: string) => boolean) => {
  ext = ext.toLowerCase();
  return (f: string) => f.toLowerCase().endsWith(ext);
};
const starDotStarRE = /^\*+\.\*+$/;
const starDotStarTest = (f: string): boolean => !f.startsWith(".") && f.includes(".");
const starDotStarTestDot = (f: string): boolean => f !== "." && f !== ".." && f.includes(".");
const dotStarRE = /^\.\*+$/;
const dotStarTest = (f: string): boolean => f !== "." && f !== ".." && f.startsWith(".");
const starRE = /^\*+$/;
const starTest = (f: string): boolean => f.length !== 0 && !f.startsWith(".");
const starTestDot = (f: string): boolean => f.length !== 0 && f !== "." && f !== "..";
const qmarksRE = /^\?+([^+@!?\*\[\(]*)?$/;
const qmarksTestNocase = (m: RegExpMatchArray): ((f: string) => boolean) => {
  const $0 = m[0];
  const ext = m[1] ?? "";
  const noext = qmarksTestNoExt([$0]);
  if (!ext) return noext;
  const e = ext.toLowerCase();
  return (f: string) => noext(f) && f.toLowerCase().endsWith(e);
};
const qmarksTestNocaseDot = (m: RegExpMatchArray): ((f: string) => boolean) => {
  const $0 = m[0];
  const ext = m[1] ?? "";
  const noext = qmarksTestNoExtDot([$0]);
  if (!ext) return noext;
  const e = ext.toLowerCase();
  return (f: string) => noext(f) && f.toLowerCase().endsWith(e);
};
const qmarksTestDot = (m: RegExpMatchArray): ((f: string) => boolean) => {
  const $0 = m[0];
  const ext = m[1] ?? "";
  const noext = qmarksTestNoExtDot([$0]);
  return !ext ? noext : (f: string) => noext(f) && f.endsWith(ext);
};
const qmarksTest = (m: RegExpMatchArray): ((f: string) => boolean) => {
  const $0 = m[0];
  const ext = m[1] ?? "";
  const noext = qmarksTestNoExt([$0]);
  return !ext ? noext : (f: string) => noext(f) && f.endsWith(ext);
};
const qmarksTestNoExt = (m: string[]): ((f: string) => boolean) => {
  const len = m[0].length;
  return (f: string) => f.length === len && !f.startsWith(".");
};
const qmarksTestNoExtDot = (m: string[]): ((f: string) => boolean) => {
  const len = m[0].length;
  return (f: string) => f.length === len && f !== "." && f !== "..";
};

export class Minimatch {
  options: Record<string, unknown>;
  set: (string | RegExp | typeof GLOBSTAR | false)[][];
  pattern: string;
  windowsPathsNoEscape: boolean;
  nonegate: boolean;
  negate: boolean;
  comment: boolean;
  empty: boolean;
  preserveMultipleSlashes: boolean;
  partial: boolean;
  globSet: string[];
  globParts: string[][];
  nocase: boolean;
  isWindows: boolean;
  platform: string;
  windowsNoMagicRoot: boolean;
  regexp: RegExp | false | null;

  constructor(pattern: string, options: Record<string, unknown> = {}) {
    assertValidPattern(pattern);
    options = options || {};
    this.options = options;
    this.pattern = pattern;
    this.platform = (options.platform as string) || defaultPlatform;
    this.isWindows = this.platform === "win32";
    this.windowsPathsNoEscape =
      !!options.windowsPathsNoEscape || options.allowWindowsEscape === false;
    if (this.windowsPathsNoEscape) {
      this.pattern = this.pattern.replace(/\\/g, "/");
    }
    this.preserveMultipleSlashes = !!options.preserveMultipleSlashes;
    this.regexp = null;
    this.negate = false;
    this.nonegate = !!options.nonegate;
    this.comment = false;
    this.empty = false;
    this.partial = !!options.partial;
    this.nocase = !!this.options.nocase;
    this.windowsNoMagicRoot =
      options.windowsNoMagicRoot !== undefined
        ? (options.windowsNoMagicRoot as boolean)
        : !!(this.isWindows && this.nocase);
    this.globSet = [];
    this.globParts = [];
    this.set = [];
    this.make();
  }

  hasMagic(): boolean {
    if (this.options.magicalBraces && this.set.length > 1) {
      return true;
    }
    for (const pattern of this.set) {
      for (const part of pattern) {
        if (typeof part !== "string") return true;
      }
    }
    return false;
  }

  make(): void {
    const pattern = this.pattern;
    const options = this.options;
    if (!options.nocomment && pattern.charAt(0) === "#") {
      this.comment = true;
      return;
    }
    if (!pattern) {
      this.empty = true;
      return;
    }
    this.parseNegate();
    this.globSet = [...new Set(this.braceExpand())];
    const rawGlobParts = this.globSet.map((s) => this.slashSplit(s));
    this.globParts = this.preprocess(rawGlobParts);
    let set = this.globParts.map((s) => {
      if (this.isWindows && this.windowsNoMagicRoot) {
        const isUNC = s[0] === "" &&
          s[1] === "" &&
          (s[2] === "?" || !globMagic.test(s[2])) &&
          !globMagic.test(s[3]);
        const isDrive = /^[a-z]:/i.test(s[0]);
        if (isUNC) {
          return [...s.slice(0, 4), ...s.slice(4).map((ss) => this.parse(ss))];
        } else if (isDrive) {
          return [s[0], ...s.slice(1).map((ss) => this.parse(ss))];
        }
      }
      return s.map((ss) => this.parse(ss));
    });
    this.set = set.filter((s) => s.indexOf(false) === -1);
    if (this.isWindows) {
      for (let i = 0; i < this.set.length; i++) {
        const p = this.set[i];
        if (p[0] === "" &&
          p[1] === "" &&
          this.globParts[i][2] === "?" &&
          typeof p[3] === "string" &&
          /^[a-z]:$/i.test(p[3])) {
          p[2] = "?";
        }
      }
    }
  }

  preprocess(globParts: string[][]): string[][] {
    if (this.options.noglobstar) {
      for (let i = 0; i < globParts.length; i++) {
        for (let j = 0; j < globParts[i].length; j++) {
          if (globParts[i][j] === "**") {
            globParts[i][j] = "*";
          }
        }
      }
    }
    const optimizationLevel = (this.options.optimizationLevel as number) ?? 1;
    if (optimizationLevel >= 2) {
      globParts = this.firstPhasePreProcess(globParts);
      globParts = this.secondPhasePreProcess(globParts);
    } else if (optimizationLevel >= 1) {
      globParts = this.levelOneOptimize(globParts);
    } else {
      globParts = this.adjascentGlobstarOptimize(globParts);
    }
    return globParts;
  }

  adjascentGlobstarOptimize(globParts: string[][]): string[][] {
    return globParts.map((parts) => {
      let gs = -1;
      while (-1 !== (gs = parts.indexOf("**", gs + 1))) {
        let i = gs;
        while (parts[i + 1] === "**") i++;
        if (i !== gs) parts.splice(gs, i - gs);
      }
      return parts;
    });
  }

  levelOneOptimize(globParts: string[][]): string[][] {
    return globParts.map((parts) => {
      parts = parts.reduce((set: string[], part) => {
        const prev = set[set.length - 1];
        if (part === "**" && prev === "**") return set;
        if (part === "..") {
          if (prev && prev !== ".." && prev !== "." && prev !== "**") {
            set.pop();
            return set;
          }
        }
        set.push(part);
        return set;
      }, []);
      return parts.length === 0 ? [""] : parts;
    });
  }

  levelTwoFileOptimize(parts: string[] | string): string[] {
    if (!Array.isArray(parts)) {
      parts = this.slashSplit(parts);
    }
    let didSomething = false;
    do {
      didSomething = false;
      if (!this.preserveMultipleSlashes) {
        for (let i = 1; i < parts.length - 1; i++) {
          const p = parts[i];
          if (i === 1 && p === "" && parts[0] === "") continue;
          if (p === "." || p === "") {
            didSomething = true;
            parts.splice(i, 1);
            i--;
          }
        }
        if (parts[0] === "." && parts.length === 2 && (parts[1] === "." || parts[1] === "")) {
          didSomething = true;
          parts.pop();
        }
      }
      let dd = 0;
      while (-1 !== (dd = parts.indexOf("..", dd + 1))) {
        const p = parts[dd - 1];
        if (p && p !== "." && p !== ".." && p !== "**") {
          didSomething = true;
          parts.splice(dd - 1, 2);
          dd -= 2;
        }
      }
    } while (didSomething);
    return parts.length === 0 ? [""] : parts;
  }

  firstPhasePreProcess(globParts: string[][]): string[][] {
    let didSomething = false;
    do {
      didSomething = false;
      for (let parts of globParts) {
        let gs = -1;
        while (-1 !== (gs = parts.indexOf("**", gs + 1))) {
          let gss = gs;
          while (parts[gss + 1] === "**") gss++;
          if (gss > gs) {
            parts.splice(gs + 1, gss - gs);
          }
          let next = parts[gs + 1];
          const p = parts[gs + 2];
          const p2 = parts[gs + 3];
          if (next !== "..") continue;
          if (!p || p === "." || p === ".." || !p2 || p2 === "." || p2 === "..") continue;
          didSomething = true;
          parts.splice(gs, 1);
          const other = parts.slice(0);
          other[gs] = "**";
          globParts.push(other);
          gs--;
        }
        if (!this.preserveMultipleSlashes) {
          for (let i = 1; i < parts.length - 1; i++) {
            const p = parts[i];
            if (i === 1 && p === "" && parts[0] === "") continue;
            if (p === "." || p === "") {
              didSomething = true;
              parts.splice(i, 1);
              i--;
            }
          }
          if (parts[0] === "." && parts.length === 2 && (parts[1] === "." || parts[1] === "")) {
            didSomething = true;
            parts.pop();
          }
        }
        let dd = 0;
        while (-1 !== (dd = parts.indexOf("..", dd + 1))) {
          const p = parts[dd - 1];
          if (p && p !== "." && p !== ".." && p !== "**") {
            didSomething = true;
            const needDot = dd === 1 && parts[dd + 1] === "**";
            const splin = needDot ? ["."] : [];
            parts.splice(dd - 1, 2, ...splin);
            if (parts.length === 0) parts.push("");
            dd -= 2;
          }
        }
      }
    } while (didSomething);
    return globParts;
  }

  secondPhasePreProcess(globParts: string[][]): string[][] {
    for (let i = 0; i < globParts.length - 1; i++) {
      for (let j = i + 1; j < globParts.length; j++) {
        const matched = this.partsMatch(globParts[i], globParts[j], !this.preserveMultipleSlashes);
        if (matched) {
          globParts[i] = [];
          globParts[j] = matched;
          break;
        }
      }
    }
    return globParts.filter((gs) => gs.length);
  }

  partsMatch(a: string[], b: string[], emptyGSMatch: boolean = false): string[] | false {
    let ai = 0;
    let bi = 0;
    let result: string[] = [];
    let which = "";
    while (ai < a.length && bi < b.length) {
      if (a[ai] === b[bi]) {
        result.push(which === "b" ? b[bi] : a[ai]);
        ai++;
        bi++;
      } else if (emptyGSMatch && a[ai] === "**" && b[bi] === a[ai + 1]) {
        result.push(a[ai]);
        ai++;
      } else if (emptyGSMatch && b[bi] === "**" && a[ai] === b[bi + 1]) {
        result.push(b[bi]);
        bi++;
      } else if (a[ai] === "*" &&
        b[bi] &&
        (this.options.dot || !b[bi].startsWith(".")) &&
        b[bi] !== "**") {
        if (which === "b") return false;
        which = "a";
        result.push(a[ai]);
        ai++;
        bi++;
      } else if (b[bi] === "*" &&
        a[ai] &&
        (this.options.dot || !a[ai].startsWith(".")) &&
        a[ai] !== "**") {
        if (which === "a") return false;
        which = "b";
        result.push(b[bi]);
        ai++;
        bi++;
      } else {
        return false;
      }
    }
    return a.length === b.length && result;
  }

  parseNegate(): void {
    if (this.nonegate) return;
    const pattern = this.pattern;
    let negate = false;
    let negateOffset = 0;
    for (let i = 0; i < pattern.length && pattern.charAt(i) === "!"; i++) {
      negate = !negate;
      negateOffset++;
    }
    if (negateOffset) this.pattern = pattern.slice(negateOffset);
    this.negate = negate;
  }

  matchOne(file: string[], pattern: (string | RegExp | typeof GLOBSTAR | false)[], partial: boolean = false): boolean {
    const options = this.options;
    if (this.isWindows) {
      const fileDrive = typeof file[0] === "string" && /^[a-z]:$/i.test(file[0] as string);
      const fileUNC = !fileDrive &&
        file[0] === "" &&
        file[1] === "" &&
        file[2] === "?" &&
        /^[a-z]:$/i.test(file[3] as string);
      const patternDrive = typeof pattern[0] === "string" && /^[a-z]:$/i.test(pattern[0] as string);
      const patternUNC = !patternDrive &&
        pattern[0] === "" &&
        pattern[1] === "" &&
        pattern[2] === "?" &&
        typeof pattern[3] === "string" &&
        /^[a-z]:$/i.test(pattern[3]);
      const fdi = fileUNC ? 3 : fileDrive ? 0 : undefined;
      const pdi = patternUNC ? 3 : patternDrive ? 0 : undefined;
      if (typeof fdi === "number" && typeof pdi === "number") {
        const fd = file[fdi] as string;
        const pd = pattern[pdi] as string;
        if (fd.toLowerCase() === pd.toLowerCase()) {
          pattern[pdi] = fd;
          if (pdi > fdi) {
            pattern = pattern.slice(pdi);
          } else if (fdi > pdi) {
            file = file.slice(fdi);
          }
        }
      }
    }
    const optimizationLevel = (this.options.optimizationLevel as number) ?? 1;
    if (optimizationLevel >= 2) {
      file = this.levelTwoFileOptimize(file);
    }
    for (var fi = 0, pi = 0, fl = file.length, pl = pattern.length; fi < fl && pi < pl; fi++, pi++) {
      var p = pattern[pi];
      var f = file[fi];
      if (p === false) {
        return false;
      }
      if (p === GLOBSTAR) {
        let fr = fi;
        let pr = pi + 1;
        if (pr === pl) {
          for (; fi < fl; fi++) {
            if (file[fi] === "." ||
              file[fi] === ".." ||
              (!options.dot && (file[fi] as string).charAt(0) === "."))
              return false;
          }
          return true;
        }
        while (fr < fl) {
          let swallowee = file[fr];
          if (this.matchOne(file.slice(fr), pattern.slice(pr), partial)) {
            return true;
          } else {
            if (swallowee === "." ||
              swallowee === ".." ||
              (!options.dot && (swallowee as string).charAt(0) === ".")) {
              break;
            }
            fr++;
          }
        }
        if (partial) {
          if (fr === fl) {
            return true;
          }
        }
        return false;
      }
      let hit: boolean;
      if (typeof p === "string") {
        hit = f === p;
      } else {
        hit = (p as RegExp).test(f as string);
      }
      if (!hit) return false;
    }
    if (fi === fl && pi === pl) {
      return true;
    } else if (fi === fl) {
      return partial;
    } else if (pi === pl) {
      return fi === fl - 1 && file[fi] === "";
    } else {
      throw new Error("wtf?");
    }
  }

  braceExpand(): string[] {
    return braceExpand(this.pattern, this.options);
  }

  parse(pattern: string): string | RegExp | typeof GLOBSTAR | false {
    assertValidPattern(pattern);
    const options = this.options;
    if (pattern === "**") return GLOBSTAR;
    if (pattern === "") return "";
    let m: RegExpMatchArray | null;
    let fastTest: ((f: string) => boolean) | null = null;
    if ((m = pattern.match(starRE))) {
      fastTest = options.dot ? starTestDot : starTest;
    } else if ((m = pattern.match(starDotExtRE))) {
      fastTest = (options.nocase
        ? options.dot
          ? starDotExtTestNocaseDot
          : starDotExtTestNocase
        : options.dot
          ? starDotExtTestDot
          : starDotExtTest)(m[1]);
    } else if ((m = pattern.match(qmarksRE))) {
      fastTest = (options.nocase
        ? options.dot
          ? qmarksTestNocaseDot
          : qmarksTestNocase
        : options.dot
          ? qmarksTestDot
          : qmarksTest)(m);
    } else if ((m = pattern.match(starDotStarRE))) {
      fastTest = options.dot ? starDotStarTestDot : starDotStarTest;
    } else if ((m = pattern.match(dotStarRE))) {
      fastTest = dotStarTest;
    }
    const re = AST.fromGlob(pattern, this.options).toMMPattern();
    if (fastTest && typeof re === "object") {
      Reflect.defineProperty(re, "test", { value: fastTest });
    }
    return re;
  }

  slashSplit(p: string): string[] {
    if (this.preserveMultipleSlashes) {
      return p.split("/");
    } else if (this.isWindows && /^\/\/[^\/]+/.test(p)) {
      return ["", ...p.split(/\/+/)];
    } else {
      return p.split(/\/+/);
    }
  }

  match(f: string, partial: boolean = this.partial): boolean {
    if (this.comment) {
      return false;
    }
    if (this.empty) {
      return f === "";
    }
    if (f === "/" && partial) {
      return true;
    }
    const options = this.options;
    if (this.isWindows) {
      f = f.split("\\").join("/");
    }
    const ff = this.slashSplit(f);
    const set = this.set;
    let filename = ff[ff.length - 1];
    if (!filename) {
      for (let i = ff.length - 2; !filename && i >= 0; i--) {
        filename = ff[i];
      }
    }
    for (let i = 0; i < set.length; i++) {
      const pattern = set[i];
      let file = ff;
      if (options.matchBase && pattern.length === 1) {
        file = [filename];
      }
      const hit = this.matchOne(file, pattern, partial);
      if (hit) {
        if (options.flipNegate) {
          return true;
        }
        return !this.negate;
      }
    }
    if (options.flipNegate) {
      return false;
    }
    return this.negate;
  }
}

// ---- internal/fs/glob.js: matchGlobPattern ----
export function matchGlobPattern(path: unknown, pattern: unknown, windows: boolean = false): boolean {
  validateString(path, "path");
  validateString(pattern, "pattern");
  return minimatch(path, pattern, {
    nocase: isMacOS || isWindows,
    windowsPathsNoEscape: true,
    nonegate: true,
    nocomment: true,
    optimizationLevel: 2,
    platform: windows ? "win32" : "posix",
    nocaseMagicOnly: true,
  });
}
