// Normalization and match properties for src/regex_c.rs's one-byte matcher.
import { all, complement, disjoint, lines, sequence, union, word } from "./regex_parse.ts";
import type { Ast, Caps, Ranges } from "./regex_parse.ts";

export function singleton(s: Ranges): number {
  return s.length === 2 && s[0] === s[1] ? s[0] : -1;
}

function shared(a: Ast, b: Ast): boolean {
  if (a.kind === "set" && b.kind === "set") return a.set.join(",") === b.set.join(",");
  return a.kind === b.kind && (a.kind === "bol" || a.kind === "eol" || a.kind === "boundary" || a.kind === "nonboundary");
}

// Combine consecutive single-character choices and factor common prefixes
// without changing the order in which the alternatives are tried.
function alternate(items: Ast[]): Ast {
  const groups: { head: Ast; tails: Ast[] }[] = [];
  for (const item of items) {
    const head = item.kind === "seq" ? item.items[0] : item;
    const tail: Ast = item.kind === "seq" ? sequence(item.items.slice(1)) : { kind: "empty" };
    const last = groups[groups.length - 1];
    if (last && shared(last.head, head)) {
      last.tails.push(tail);
    } else if (last && head.kind === "set" && last.head.kind === "set" && tail.kind === "empty"
      && last.tails.every(t => t.kind === "empty")) {
      last.head = { kind: "set", set: union(last.head.set, head.set) };
      last.tails = [tail];
    } else {
      groups.push({ head, tails: [tail] });
    }
  }
  const alts: Ast[] = [];
  for (const group of groups) {
    const tail = group.tails.length === 1 ? group.tails[0] : alternate(group.tails);
    if (tail.kind === "empty") alts.push(group.head);
    else if (tail.kind === "seq") alts.push(sequence([group.head, ...tail.items]));
    else alts.push(sequence([group.head, tail]));
  }
  return alts.length === 1 ? alts[0] : { kind: "alt", items: alts };
}

export function simplify(n: Ast): Ast {
  switch (n.kind) {
    case "seq": {
      const items: Ast[] = [];
      for (const item of n.items) {
        const x = simplify(item);
        if (x.kind === "seq") items.push(...x.items);
        else if (x.kind !== "empty") items.push(x);
      }
      return sequence(items);
    }
    case "alt": return alternate(n.items.map(simplify));
    case "group": case "look":
      n.body = simplify(n.body);
      break;
    case "rep":
      if (n.max === 0) return { kind: "empty" };
      n.body = simplify(n.body);
      if (n.min === n.max) {
        if (n.min === 1) return n.body;
        n.greedy = true;
      }
      break;
  }
  return n;
}

// fixed=true asks for an exact match length, with -1 for variable length.
export function lengthOf(n: Ast, fixed = false): number {
  switch (n.kind) {
    case "set": return 1;
    case "group": return lengthOf(n.body, fixed);
    case "seq": case "alt": {
      let len = n.kind === "seq" ? 0 : -1;
      for (const x of n.items) {
        const k = lengthOf(x, fixed);
        if (k < 0) return -1;
        if (n.kind === "seq") len += k;
        else if (len < 0) len = k;
        else if (fixed && len !== k) return -1;
        else len = Math.min(len, k);
      }
      return len;
    }
    case "rep": {
      if (fixed && n.max !== n.min) return -1;
      const len = lengthOf(n.body, fixed);
      return len < 0 ? -1 : Math.min(n.min * len, 1 << 28);
    }
    case "ref": return fixed ? -1 : 0;
    default: return 0;
  }
}

export function size(n: Ast): number {
  switch (n.kind) {
    case "seq": case "alt": {
      let count = 1;
      for (const x of n.items) count += size(x);
      return count;
    }
    case "group": case "look": case "rep": return 1 + size(n.body);
    default: return 1;
  }
}

export function captures(n: Ast, caps: Caps): void {
  switch (n.kind) {
    case "group":
      if (!caps.start) caps.start = n.index;
      caps.end = n.index + 1;
      captures(n.body, caps);
      break;
    case "look": case "rep": captures(n.body, caps); break;
    case "seq": case "alt":
      for (const x of n.items) captures(x, caps);
      break;
  }
}

export function anchored(n: Ast): boolean {
  switch (n.kind) {
    case "bol": return true;
    case "seq": return anchored(n.items[0]);
    case "alt": return n.items.every(anchored);
    case "group": return anchored(n.body);
    default: return false;
  }
}

export function hasRef(n: Ast): boolean {
  switch (n.kind) {
    case "ref": return true;
    case "seq": case "alt": return n.items.some(hasRef);
    case "group": case "rep": case "look": return hasRef(n.body);
    default: return false;
  }
}

export function prefix(n: Ast, bytes: number[]): boolean {
  switch (n.kind) {
    case "set": {
      const c = singleton(n.set);
      if (c < 0) return false;
      bytes.push(c);
      return true;
    }
    case "group": return prefix(n.body, bytes);
    case "seq":
      for (const x of n.items) if (!prefix(x, bytes)) return false;
      return true;
    default: return false;
  }
}

interface First { set: Ranges; nullable: boolean }

export function first(n: Ast): First {
  switch (n.kind) {
    case "set": return { set: n.set, nullable: false };
    case "ref": return { set: all, nullable: true };
    case "group": return first(n.body);
    case "rep": {
      const b = first(n.body);
      return { set: b.set, nullable: b.nullable || n.min === 0 };
    }
    case "seq": case "alt": {
      let set: Ranges = [];
      let nullable = n.kind === "seq";
      for (const x of n.items) {
        const a = first(x);
        set = union(set, a.set);
        if (n.kind === "seq" && !a.nullable) return { set, nullable: false };
        if (a.nullable) nullable = true;
      }
      return { set, nullable };
    }
    default: return { set: [], nullable: true };
  }
}

// What can follow a match. Unknown, an unconditional end and an assertion
// that only admits end-of-input are three different states.
export type Follow = { set: Ranges; end: boolean; boundary: boolean } | undefined;
export const end = { set: [], end: true, boundary: false };

export function follow(set: Ranges): Follow {
  return { set, end: false, boundary: false };
}

export function either(a: Follow, b: Follow): Follow {
  if (!a || !b) return;
  return { set: union(a.set, b.set), end: a.end || b.end, boundary: a.boundary && b.boundary };
}

export function following(items: Ast[], i: number, rest: Follow, multiline: boolean,
    memo = new Map<Ast, Follow>()): Follow {
  if (i === items.length) return rest;
  const n = items[i];
  const tail = () => following(items, i + 1, rest, multiline, memo);
  const one = (x: Ast, f: Follow) => following([x], 0, f, multiline, memo);
  switch (n.kind) {
    case "empty": return tail();
    case "set": return follow(n.set);
    case "eol": return follow(multiline ? lines : []);
    case "boundary": {
      const f = tail();
      return { set: f && !f.end ? f.set : all, end: false, boundary: true };
    }
    case "seq": return following(n.items, 0, tail(), multiline, memo);
    case "group": return one(n.body, tail());
    case "alt": {
      const t = tail();
      let f = one(n.items[0], t);
      for (let j = 1; j < n.items.length; j++) f = either(f, one(n.items[j], t));
      return f;
    }
    case "rep": {
      // Nullable counted repetitions inspect their body twice. Cache the
      // context-independent result to avoid exponential work when nested.
      if (!memo.has(n.body)) memo.set(n.body, one(n.body, undefined));
      const b = memo.get(n.body);
      if (!b) return;
      if (!n.min) return either(b, tail());
      if (lengthOf(n.body)) return b;
      const f = one(n.body, tail());
      return either(b, f?.end ? undefined : f);
    }
    case "look": {
      if (n.behind) return;
      const a = first(n.body);
      if (!n.neg && !a.nullable) return follow(a.set);
      const f = tail();
      return f?.end ? undefined : f;
    }
    default: return;
  }
}

export function keeps(s: Ranges, min: number, f: Follow): boolean {
  if (!f) return false;
  return f.end || disjoint(s, f.set)
    || (f.boundary && min >= 1 && (disjoint(s, word) || disjoint(s, complement(word))));
}
