// Prototype of regex_c::compile with want16=false, small=false and C16=0.
// A successful fragment falls through. Failure jumps to fail, and a failure
// downstream jumps to resume to ask for a different match or undo captures.
import { complement, disjoint, lines, parseRegex, word } from "./regex_parse.ts";
import type { Ast, Caps, Ranges, Regex, Repeat } from "./regex_parse.ts";
import { anchored, captures, either, end, first, follow, following, hasRef, keeps,
  lengthOf, prefix, simplify, singleton, size } from "./regex_tree.ts";
import type { Follow } from "./regex_tree.ts";

interface Code { text: string; resume: string; det: boolean }
interface Item { set: Ranges; count: number }

function deterministic(text: string, fail: string): Code {
  return { text, resume: fail, det: true };
}

function clear(caps: Caps): string {
  let text = "";
  for (let k = caps.start; k < caps.end; k++) text += `s${k} = e${k} = -1; `;
  return text;
}

function cBytes(bytes: number[]): string {
  let text = "";
  for (const c of bytes) {
    if (c === 34 || c === 92 || c === 63) text += "\\";
    if (c >= 32 && c <= 126) text += String.fromCharCode(c);
    else text += "\\" + c.toString(8).padStart(3, "0");
  }
  return text;
}

function ranges(s: Ranges, limit: number): string | undefined {
  if (s.length === 4) {
    const [a, b, x, y] = s;
    const bit = x ^ a;
    if ((bit & (bit - 1)) === 0 && (b ^ y) === bit && (a & bit) === 0 && b - a < bit) {
      return x === y ? `(c | ${bit}) == ${x}` : `(c | ${bit}) - ${x}u <= ${y - x}u`;
    }
  }
  if (s.length > limit * 2) return;
  const checks: string[] = [];
  for (let i = 0; i < s.length; i += 2) {
    const a = s[i], b = s[i + 1];
    if (a === b) checks.push(`c == ${a}`);
    else if (a === 0) checks.push(`c <= ${b}u`);
    else if (b === 255) checks.push(`c >= ${a}u`);
    else checks.push(`c - ${a}u <= ${b - a}u`);
  }
  return checks.join(" || ");
}

class Emitter {
  re: Regex;
  later = "";
  labels = 0;
  regs = 0;
  state: number[] = []; // registers that survive backtracking
  pushes = 0;
  tables = new Map<string, string>();

  constructor(re: Regex) {
    this.re = re;
  }

  label(): string {
    return "L" + (++this.labels);
  }

  reg(): number {
    const r = this.regs++;
    this.state.push(r);
    return r;
  }

  test(s: Ranges): string {
    if (!s.length) return "0";
    const co = complement(s);
    if (!co.length) return "1";
    for (let limit = 1; limit <= 2; limit++) {
      const positive = ranges(s, limit);
      if (positive) return positive;
      const negative = ranges(co, limit);
      if (negative) return `!(${negative})`;
    }
    if (s.join(",") === word.join(",")) return "tsn2_rx_w[c]";
    const bits = [0, 0, 0, 0, 0, 0, 0, 0];
    for (let i = 0; i < s.length; i += 2) {
      for (let c = s[i]; c <= s[i + 1]; c++) bits[c >> 5] |= 1 << (c & 31);
    }
    const hex = bits.map(x => (x >>> 0).toString(16));
    const name = "rxt_" + hex.map(x => x.padStart(8, "0")).join("");
    this.tables.set(name, `static const uint32_t ${name}[8] = {0x${hex.join(", 0x")}};`);
    return `(${name}[c >> 5] >> (c & 31) & 1)`;
  }

  one(s: Ranges, back: boolean, fail: string): string {
    const t = this.test(s);
    const bound = back ? "pos <= 0" : "pos >= len";
    const index = back ? "pos - 1" : "pos";
    const check = t === "1" ? "" : ` || (c = s[${index}], !(${t}))`;
    return `if (${bound}${check}) goto ${fail}; pos${back ? "--" : "++"};\n`;
  }

  // Forward runs share a bounds check. Compare literals up to 8 bytes at
  // a time and lower larger fixed counts to loops.
  run(items: Item[], total: number, fail: string): string {
    let checks = [`len - pos < ${total}`];
    let text = "";
    let i = 0, at = 0;
    while (i < items.length) {
      const literal: number[] = [];
      while (literal.length < 8 && i + literal.length < items.length) {
        const x = items[i + literal.length];
        const c = singleton(x.set);
        if (x.count !== 1 || c < 0) break;
        literal.push(c);
      }
      if (literal.length >= 2) {
        checks.push(`memcmp(s + pos + ${at}, "${cBytes(literal)}", ${literal.length})`);
        i += literal.length;
        at += literal.length;
        continue;
      }
      const x = items[i++];
      const t = this.test(x.set);
      if (t !== "1") {
        if (x.count <= 3) {
          for (let k = 0; k < x.count; k++) checks.push(`(c = s[pos + ${at + k}], !(${t}))`);
        } else {
          if (checks.length) text += `if (${checks.join(" || ")}) goto ${fail};\n`;
          checks = [];
          text += `for (t = 0; t < ${x.count}; t++) if (c = s[pos + ${at} + t], !(${t})) goto ${fail};\n`;
        }
      }
      at += x.count;
    }
    if (checks.length) text += `if (${checks.join(" || ")}) goto ${fail};\n`;
    return text + `pos += ${total};\n`;
  }

  undo(caps: Caps, to: string): string {
    if (to === "NEXT" || caps.start >= caps.end) return to;
    const label = this.label();
    this.later += `${label}: ${clear(caps)}goto ${to};\n`;
    return label;
  }

  emit(n: Ast, back: boolean, fail: string, f: Follow): Code {
    const code = this.node(n, back, fail, f);
    if (f?.end) {
      const caps = { start: 0, end: 0 };
      captures(n, caps);
      code.resume = this.undo(caps, fail);
      code.det = true;
    }
    return code;
  }

  node(n: Ast, back: boolean, fail: string, f: Follow): Code {
    switch (n.kind) {
      case "empty": return deterministic("", fail);
      case "set": return deterministic(this.one(n.set, back, fail), fail);
      case "seq": return this.seq(n.items, back, fail, f);
      case "alt": return this.alt(n.items, back, fail, f);
      case "rep": return this.rep(n, back, fail, f);
      case "group": {
        const r = this.regs++;
        const b = this.emit(n.body, back, fail, f);
        if (!b.det) this.state.push(r);
        const k = n.index;
        const x = back ? "pos" : `r${r}`, y = back ? `r${r}` : "pos";
        const resume = this.undo({ start: k, end: k + 1 }, b.resume);
        return { text: `r${r} = pos;\n${b.text}s${k} = ${x}; e${k} = ${y};\n`, resume, det: b.det };
      }
      case "ref": {
        const k = n.index;
        const pos = back ? "pos - t" : "pos";
        const eq = this.re.icase
          ? `tsn2_rx_ieq8(s + s${k}, s + ${pos}, t, ${this.re.unicode ? 1 : 0})`
          : `!memcmp(s + s${k}, s + ${pos}, (size_t)t * sizeof *s)`;
        const left = back ? "pos" : "len - pos";
        return deterministic(`if (s${k} >= 0) { t = e${k} - s${k}; if (${left} < t || !(${eq})) goto ${fail}; pos ${back ? "-" : "+"}= t; }\n`, fail);
      }
      case "bol": case "eol": {
        const bol = n.kind === "bol";
        const test = this.re.multiline ? ` && (c = s[${bol ? "pos - 1" : "pos"}], !(${this.test(lines)}))` : "";
        return deterministic(`if (pos != ${bol ? "0" : "len"}${test}) goto ${fail};\n`, fail);
      }
      case "boundary": case "nonboundary": {
        const op = n.kind === "boundary" ? "==" : "!=";
        return deterministic(`if ((pos > 0 && (c = s[pos - 1], tsn2_rx_w[c])) ${op} (pos < len && (c = s[pos], tsn2_rx_w[c]))) goto ${fail};\n`, fail);
      }
      case "look": {
        const p = this.regs++;
        const pushes = this.pushes;
        const lf = n.neg ? this.label() : fail;
        const b = this.emit(n.body, n.behind, lf, n.behind ? undefined : end);
        let save = "", drop = "";
        if (this.pushes > pushes) {
          const q = this.regs++;
          save = `r${q} = sp; `;
          drop = `sp = r${q}; `;
        }
        const start = `r${p} = pos; ${save}\n${b.text}`;
        if (n.neg) return deterministic(start + `${drop}${clear(n.caps)}goto ${fail};\n${lf}: pos = r${p};\n`, fail);
        return deterministic(start + `pos = r${p}; ${drop}\n`, this.undo(n.caps, fail));
      }
    }
  }

  seq(items: Ast[], back: boolean, fail: string, f: Follow): Code {
    const result = deterministic("", fail);
    for (let i = 0; i < items.length;) {
      const run: Item[] = [];
      let total = 0;
      while (!back && i + run.length < items.length) {
        const x = items[i + run.length];
        if (x.kind === "set") {
          run.push({ set: x.set, count: 1 });
          total++;
        } else if (x.kind === "rep" && x.min === x.max && x.min <= 64 && x.body.kind === "set") {
          run.push({ set: x.body.set, count: x.min });
          total += x.min;
        } else break;
      }
      if (total >= 2) {
        result.text += this.run(run, total, result.resume);
        i += run.length;
        continue;
      }
      const fx = back ? undefined : following(items, i + 1, f, this.re.multiline);
      const code = this.emit(items[back ? items.length - 1 - i : i], back, result.resume, fx);
      result.text += code.text;
      result.resume = code.resume;
      result.det = result.det && code.det;
      i++;
    }
    return result;
  }

  alt(items: Ast[], back: boolean, fail: string, f: Follow): Code {
    const firsts = items.map(first);
    const exclusive: boolean[] = [];
    let det = true;
    for (let i = 0; i < items.length; i++) {
      let only = !back && !firsts[i].nullable && i + 1 < items.length;
      for (let j = i + 1; only && j < items.length; j++) {
        only = !firsts[j].nullable && disjoint(firsts[i].set, firsts[j].set);
      }
      exclusive.push(only);
      if (!only && i + 1 < items.length) det = false;
    }
    const p = det ? this.regs++ : this.reg();
    const done = this.label();
    let text = det ? "" : `r${p} = pos;\n`;
    const codes: Code[] = [];
    const nexts: string[] = [];
    for (let i = 0; i < items.length; i++) {
      const x = items[i];
      const next = i + 1 < items.length ? this.label() : fail;
      if (!exclusive[i]) codes.push(this.emit(x, back, next, f));
      else if (x.kind === "set") codes.push(deterministic(this.one(x.set, back, next), fail));
      else {
        const test = this.test(firsts[i].set);
        const c = this.emit(x, back, fail, f);
        c.text = `if (pos >= len || (c = s[pos], !(${test}))) goto ${next};\n` + c.text;
        codes.push(c);
      }
      nexts.push(next);
    }
    let resume = codes[0].resume;
    const w = codes.every(c => c.resume === resume) ? -1 : this.reg();
    for (let i = 0; i < codes.length; i++) {
      text += codes[i].text;
      det = det && codes[i].det;
      if (w >= 0) text += `r${w} = ${i};\n`;
      if (i + 1 < codes.length) text += `goto ${done};\n${nexts[i]}: ${exclusive[i] ? ";" : "pos = r" + p + ";"}\n`;
    }
    text += `${done}:;\n`;
    if (w >= 0) {
      resume = this.label();
      this.later += `${resume}: switch (r${w}) { `;
      for (let i = 1; i < codes.length; i++) this.later += `case ${i}: goto ${codes[i].resume}; `;
      this.later += `default: goto ${codes[0].resume}; }\n`;
    }
    return { text, resume, det };
  }

  rep(n: Repeat, back: boolean, fail: string, f: Follow): Code {
    const { min, max, body, caps, greedy } = n;
    if (body.kind === "set") return this.repSet(n, body.set, back, fail, f);
    const nullable = lengthOf(body) === 0;
    if (min === 0 && max === 1) return this.optional(n, nullable, back, fail, f);
    const noCaptures = caps.start === caps.end;
    if (min === max && noCaptures && !nullable && min * size(body) <= 24) {
      return this.seq(new Array<Ast>(min).fill(body), back, fail, f);
    }

    // Another iteration or the rest of the pattern follows the body.
    const bf = f && !back && !nullable ? either(follow(first(body).set), f) : undefined;
    if (bf && min > 1) bf.end = false;
    const itf = this.label(), st0 = this.state.length, push0 = this.pushes;
    const cnt = this.reg(), ip = this.reg();
    const st1 = this.state.length;
    const b = this.emit(body, back, itf, bf);
    const pushed = this.pushes > push0;
    const done = this.label(), loop = this.label();
    const over = (to: string) => max < 0 ? "" : `if (r${cnt} >= ${max}) goto ${to};\n`;
    const counted = min > 0 || max >= 0;
    const init = counted ? `r${cnt} = 0;\n` : "";
    const inc = counted ? `r${cnt}++; ` : "";
    const cv: string[] = [];
    for (let k = caps.start; k < caps.end; k++) cv.push(`s${k}`, `e${k}`);

    // Greedy loop with no need to give back an iteration.
    if (greedy && !back && !nullable && f && (f.end ? min <= 1 : b.det && disjoint(first(body).set, f.set))) {
      this.state.length = st0;
      let keep = "", restore = "", save = "", drop = "";
      for (const v of cv) {
        const r = this.regs++;
        keep += `r${r} = ${v}; `;
        restore += `${v} = r${r}; `;
      }
      if (pushed) {
        const q = this.regs++;
        save = `r${q} = sp; `;
        drop = `sp = r${q}; `;
      }
      let text = init + `${loop}:;\n${over(done)}r${ip} = pos; ${keep}${clear(caps)}${save}\n`;
      text += `${b.text}${drop}${inc}goto ${loop};\n${itf}: pos = r${ip}; ${restore}\n`;
      if (min > 0) text += `if (r${cnt} < ${min}) { ${clear(caps)}goto ${fail}; }\n`;
      return deterministic(text + `${done}:;\n`, this.undo(caps, fail));
    }

    // Fixed width and no state to restore. Resume by subtracting one width.
    if (greedy && !back && b.det && noCaptures && !nullable && !pushed) {
      const len = lengthOf(body, true);
      if (len >= 0) {
        this.state.length = st1;
        const t = this.regs++;
        const bound = max < 0 ? "" : `if (pos - r${ip} >= ${(max - min) * len}) goto ${itf};\n`;
        const text = `r${ip} = pos + ${min * len};\n${loop}: r${t} = pos;\n${bound}${b.text}goto ${loop};\n`
          + `${itf}: pos = r${t};\nif (pos < r${ip}) goto ${fail};\nr${cnt} = pos;\n${done}:;\n`;
        const resume = this.label();
        this.later += `${resume}: if (r${cnt} <= r${ip}) goto ${fail}; r${cnt} -= ${len}; pos = r${cnt}; goto ${done};\n`;
        return { text, resume, det: false };
      }
    }

    const same = (r: number, to: string) => nullable
      ? `if (pos == r${r}${min > 0 ? " && r" + cnt + " >= " + min : ""}) goto ${to};\n` : "";
    if (!greedy && b.det) {
      // No alternative remains once a lazy, deterministic iteration fails.
      this.state.splice(st0, 1);
      if (counted) this.state.push(cnt);
      const quit = this.undo(caps, fail);
      const it = this.regs++;
      const resume = this.label(), more = this.label();
      let text = init + (min > 0 ? `${loop}: if (r${cnt} < ${min}) goto ${more};\n` : `${loop}:;\n`);
      text += `r${ip} = pos; goto ${done};\n${resume}: pos = r${ip};\n${more}:;\n${over(quit)}r${it} = pos; ${clear(caps)}\n`;
      text += `${b.text}${same(it, quit)}${inc}goto ${loop};\n${itf}: goto ${quit};\n${done}:;\n`;
      return { text, resume, det: false };
    }

    // General loop. Push the previous iteration's state and captures.
    const frame = [`r${ip}`];
    for (let i = st1; i < this.state.length; i++) frame.push(`r${this.state[i]}`);
    frame.push(...cv);
    this.pushes++;
    const count = frame.length;
    let push = `if (sp + ${count} > cap) k = tsn2_rx_grow(sp + ${count}, &cap); `;
    let pop = `sp -= ${count}; `;
    for (let i = 0; i < count; i++) {
      push += `k[sp + ${i}] = ${frame[i]}; `;
      pop += `${frame[i]} = k[sp + ${i}]; `;
    }
    push += `sp += ${count};\nr${ip} = pos; ${clear(caps)}\n${b.text}${same(ip, b.resume)}r${cnt}++; goto ${loop};\n`;
    const resume = this.label();
    let text = `r${cnt} = 0;\n${loop}:;\n`;
    let quit = resume;
    if (greedy) {
      text += `${over(done)}${push}${itf}: pos = r${ip}; ${pop}\n`;
      if (min > 0) text += `if (r${cnt} < ${min}) goto ${resume};\n`;
    } else {
      const ep = this.reg(), more = this.label();
      quit = this.label();
      if (min > 0) text += `if (r${cnt} < ${min}) goto ${more};\n`;
      text += `r${ep} = pos; goto ${done};\n${resume}: pos = r${ep};\n${more}:;\n${over(quit)}${push}${itf}: ${pop}goto ${quit};\n`;
    }
    this.later += `${quit}: if (r${cnt} == 0) goto ${fail}; r${cnt}--; goto ${b.resume};\n`;
    return { text: text + `${done}:;\n`, resume, det: false };
  }

  optional(n: Repeat, nullable: boolean, back: boolean, fail: string, f: Follow): Code {
    const done = this.label();
    const bf = nullable ? undefined : f;
    const same = (r: number, to: string) => nullable ? `if (pos == r${r}) goto ${to};\n` : "";
    if (!n.greedy) {
      const p = this.reg(), t = this.reg();
      const b = this.emit(n.body, back, fail, bf);
      const resume = this.label();
      const text = `r${p} = pos; r${t} = 0; goto ${done};\n${resume}: if (r${t}) goto ${b.resume}; r${t} = 1; pos = r${p};\n`
        + `${b.text}${same(p, b.resume)}${done}:;\n`;
      return { text, resume, det: false };
    }
    const skip = this.label(), p = this.regs++, st = this.state.length;
    const excl = !back && !nullable && f && (f.end || disjoint(first(n.body).set, f.set));
    const b = this.emit(n.body, back, skip, bf);
    if (excl && b.det) {
      return deterministic(`r${p} = pos;\n${b.text}goto ${done};\n${skip}: pos = r${p};\n${done}:;\n`, this.undo(n.caps, fail));
    }
    this.state.splice(st, 0, p);
    const t = this.reg(), resume = this.label();
    this.later += `${resume}: if (r${t}) goto ${b.resume}; goto ${fail};\n`;
    const text = `r${p} = pos;\n${b.text}${same(p, b.resume)}r${t} = 1; goto ${done};\n${skip}: pos = r${p}; r${t} = 0;\n${done}:;\n`;
    return { text, resume, det: false };
  }

  repSet(n: Repeat, s: Ranges, back: boolean, fail: string, f: Follow): Code {
    const { min, max } = n;
    const test = this.test(s);
    if (n.greedy) {
      let limit = back ? "0" : "len";
      if (max >= 0) limit = back ? `(pos > ${max} ? pos - ${max} : 0)` : `(len - pos > ${max} ? pos + ${max} : len)`;
      let scan = `pos = ${limit};\n`;
      if (test !== "1") {
        const bound = max < 0 ? limit : "t";
        scan = max < 0 ? "" : `t = ${limit}; `;
        scan += back ? `while (pos > ${bound} && (c = s[pos - 1], ${test})) pos--;\n`
          : `while (pos < ${bound} && (c = s[pos], ${test})) pos++;\n`;
      }
      const det = min === max || (!back && keeps(s, min, f));
      if (det && !min) return deterministic(scan, fail);
      const lo = det ? this.regs++ : this.reg();
      let text = `r${lo} = pos ${back ? "-" : "+"} ${min};\n${scan}if (pos ${back ? ">" : "<"} r${lo}) goto ${fail};\n`;
      if (det) return deterministic(text, fail);
      const cur = this.reg(), done = this.label(), resume = this.label();
      text += `r${cur} = pos;\n${done}:;\n`;
      this.later += `${resume}: if (r${cur} ${back ? ">=" : "<="} r${lo}) goto ${fail}; pos = ${back ? "++" : "--"}r${cur}; goto ${done};\n`;
      return { text, resume, det: false };
    }
    const one = this.one(s, back, fail);
    let text = "";
    if (min > 0) {
      const m = this.regs++;
      text = `for (r${m} = 0; r${m} < ${min}; r${m}++) { ${one} }\n`;
    }
    const ep = this.reg(), done = this.label(), resume = this.label();
    let full = "";
    if (max >= 0) {
      const b = this.reg();
      text += `r${b} = pos; `;
      const diff = back ? `r${b} - r${ep}` : `r${ep} - r${b}`;
      full = `if (${diff} >= ${max - min}) goto ${fail}; `;
    }
    text += `r${ep} = pos;\n${done}:;\n`;
    this.later += `${resume}: ${full}pos = r${ep};\n${one}r${ep} = pos; goto ${done};\n`;
    return { text, resume, det: false };
  }

  scan(ast: Ast): string {
    const pre: number[] = [];
    prefix(ast, pre);
    if (pre.length >= 2) {
      return `start = tsn2_rx_find8(s, start, len, "${cBytes(pre)}", ${pre.length}); if (start < 0) return 0;\n`;
    }
    const a = first(ast);
    let count = 0;
    for (let i = 0; i < a.set.length; i += 2) count += a.set[i + 1] - a.set[i] + 1;
    if (a.nullable || count >= 250) return "";
    const c = singleton(a.set);
    if (c >= 0) {
      return `{ const void *q = start < len ? memchr(s + start, ${c}, (size_t)(len - start)) : 0; if (!q) return 0; start = (int)((const uint8_t *)q - s); }\n`;
    }
    return `while (start < len && (c = s[start], !(${this.test(a.set)}))) start++;\n`;
  }

  matcher(hash: string): string {
    const ast = simplify(this.re.ast);
    const anch = !this.re.multiline && anchored(ast);
    const fixedStart = anch || this.re.sticky;
    let lead = -1;
    let body = "";
    // When the pattern starts with a greedy scan, skip positions inside
    // the failed run on the next search.
    if (!fixedStart && ast.kind === "seq" && !hasRef(ast)) {
      const head = ast.items[0];
      if (head.kind === "rep" && head.max < 0 && head.greedy && head.body.kind === "set") {
        lead = this.regs++;
        const t = this.test(head.body.set);
        const f = following(ast.items, 1, end, this.re.multiline);
        const c = this.emit(head, false, "NEXT", f);
        body = t === "1" ? `r${lead} = len;\n`
          : `r${lead} = start; while (r${lead} < len && (c = s[r${lead}], ${t})) r${lead}++;\n`;
        body += c.text + this.emit({ kind: "seq", items: ast.items.slice(1) }, false, c.resume, end).text;
      }
    }
    if (lead < 0) body = this.emit(ast, false, "NEXT", end).text;
    const scan = fixedStart ? "" : this.scan(ast);
    let text = `static int rx8_${hash}(const uint8_t *s, int from, int len, int *off) {\nint pos, t, start = from; unsigned c;`;
    for (let r = 0; r < this.regs; r++) text += ` int r${r};`;
    let init = clear({ start: 1, end: this.re.ncap });
    for (let k = 1; k < this.re.ncap; k++) text += ` int s${k}, e${k};`;
    if (this.pushes > 0) {
      text += " int *k = tsn2_rx_stk, sp, cap = tsn2_rx_cap;";
      init += "sp = 0; ";
    }
    text += "\n";
    if (anch) text += "if (from != 0) return 0;\n";
    text += `for (;; start++) {\n${scan}if (start > len - ${lengthOf(ast)}) return 0;\npos = start; ${init}\n`;
    text += body + "off[0] = start; off[1] = pos;";
    for (let k = 1; k < this.re.ncap; k++) text += ` off[${2 * k}] = s${k}; off[${2 * k + 1}] = e${k};`;
    text += ` return 1;\n${this.later}NEXT: ${fixedStart ? "return 0;" : ";"}\n`;
    if (lead >= 0) text += `if (r${lead} > start) start = r${lead};\n`;
    return text + "}\n}\n";
  }
}

export type Matcher =
  | { kind: "fallback"; reason: "parse" | "size" | "input" }
  | { kind: "compiled"; text: string; ncap: number; names: [string, number][] };

// The caller supplies the same symbol suffix as Rust. A fallback is a request
// to leave the pattern to the existing pipeline, never partial C.
export function compileRegex8(hash: string, pattern: string, flags: string): Matcher {
  if (!hash || pattern.length > 1024) return { kind: "fallback", reason: "input" };
  for (const c of hash) {
    if (!"abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789_".includes(c)) return { kind: "fallback", reason: "input" };
  }
  const re = parseRegex(pattern, flags);
  if (!re) return { kind: "fallback", reason: "parse" };
  const emitter = new Emitter(re);
  const text = emitter.matcher(hash);
  if (text.length > 24 << 10) return { kind: "fallback", reason: "size" };
  let tables = "";
  for (const name of Array.from(emitter.tables.keys()).sort()) {
    tables += `#ifndef ${name}\n#define ${name} ${name}\n${emitter.tables.get(name)}\n#endif\n`;
  }
  return { kind: "compiled", text: tables + text, ncap: re.ncap, names: re.names };
}
