// Intl.Segmenter: loaded when a program's text names `Segmenter` (src/nodelib.rs ON_DEMAND), because its natives
// (rt/tsn2_icuseg.h, v1's rules and tables) link icu's word dictionaries. Ported from v1's lib/classes/segmenter.ts.
// Supported: granularity "grapheme" (default) and "word" (isWordLike); segment(s) is iterable (for...of, spread,
// Array.from) and has containing(i); resolvedOptions. Refused: "sentence"; locales other than en / en-US (ICU tailors
// words for a few languages).
import { Intl, resolveLocale, optionsOf, stringOption } from "./intl.ts";

declare function __tsn2_unsupported(what: string): never;
declare function __tsn2_icuseg_marks(s: string, mode: number): number[];

const SG = "Intl.Segmenter";

class Segmenter {
  __locale: string;
  __word: boolean;
  constructor(locales?: unknown, options?: unknown) {
    this.__locale = resolveLocale(locales, SG);
    const o = optionsOf(options);
    stringOption(o, "localeMatcher", ["lookup", "best fit"], "best fit", SG);
    const g = stringOption(o, "granularity", ["grapheme", "word", "sentence"], "grapheme", SG);
    if (g === "sentence") __tsn2_unsupported(SG + ' with granularity "sentence"');
    this.__word = g === "word";
  }
  segment(input: unknown): Segments {
    return new Segments(String(input), this.__word);
  }
  resolvedOptions(): Record<string, unknown> {
    return { locale: this.__locale, granularity: this.__word ? "word" : "grapheme" };
  }
}

// marks: each segment's start (code units) * 2, + 1 when word-like; the last is the length * 2
function marksOf(input: string, word: boolean): number[] {
  const m = __tsn2_icuseg_marks(input, word ? 1 : 0);
  if (m.length === 1 && m[0] === -1) __tsn2_unsupported(SG + ": a dictionary engine for this text in word mode");
  return m;
}
function dataAt(input: string, word: boolean, m: number[], k: number): Record<string, unknown> {
  const a = Math.floor(m[k] / 2);
  const b = Math.floor(m[k + 1] / 2);
  if (word) return { segment: input.slice(a, b), index: a, input: input, isWordLike: m[k] % 2 === 1 };
  return { segment: input.slice(a, b), index: a, input: input };
}

class Segments {
  __input: string;
  __word: boolean;
  __m: number[];
  constructor(input: string, word: boolean) {
    this.__input = input;
    this.__word = word;
    this.__m = marksOf(input, word);
  }
  containing(codeUnitIndex?: unknown): Record<string, unknown> | undefined {
    const n = codeUnitIndex === undefined ? 0 : Math.trunc(Number(codeUnitIndex));
    const i = n !== n ? 0 : n;
    if (!(i >= 0 && i < this.__input.length)) return undefined;
    const m = this.__m;
    let lo = 0;
    let hi = m.length - 1; // m[lo] / 2 <= i < m[hi] / 2
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (Math.floor(m[mid] / 2) <= i) lo = mid;
      else hi = mid;
    }
    return dataAt(this.__input, this.__word, m, lo);
  }
  [Symbol.iterator](): SegmentIterator {
    return new SegmentIterator(this.__input, this.__word, this.__m);
  }
}

class SegmentIterator {
  __input: string;
  __word: boolean;
  __m: number[];
  __k: number;
  constructor(input: string, word: boolean, m: number[]) {
    this.__input = input;
    this.__word = word;
    this.__m = m;
    this.__k = 0;
  }
  next(): IteratorResult<Record<string, unknown>, undefined> {
    if (this.__k + 1 >= this.__m.length) return { value: undefined, done: true };
    const d = dataAt(this.__input, this.__word, this.__m, this.__k);
    this.__k++;
    return { value: d, done: false };
  }
  [Symbol.iterator](): SegmentIterator {
    return this;
  }
}

Object.defineProperty(Segmenter, "name", { value: "Segmenter" });
Object.defineProperty(Segmenter.prototype, Symbol.toStringTag, { value: SG, writable: false, enumerable: false, configurable: true });
Object.defineProperty(SegmentIterator.prototype, Symbol.toStringTag, { value: "Segmenter String Iterator", writable: false, enumerable: false, configurable: true });
Object.defineProperty(Intl, "Segmenter", { value: Segmenter, writable: true, enumerable: false, configurable: true });
