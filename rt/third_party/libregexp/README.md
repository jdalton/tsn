# This is QuickJS's regex engine libregexp, taken from https://github.com/bellard/quickjs
# (commit 1febd3c32a91a246a452428b33020a4a5ebc2c21, VERSION 2026-06-04), MIT licensed, see LICENSE.

libunicode.c/.h, libunicode-table.h, cutils.c/.h are byte-for-byte unchanged.
libregexp.c/.h, libregexp-opcode.h were modified in a few places for performance (regex takes up over half the time in the marked benchmark); each modification is marked with "tsn:":
- The static part of the match stack, 32 → 1024 entries: lazy loops like `[\s\S]*?` exceed 32 entries every time; previously each match had to malloc/free.
- The backtracking interpreter is compiled once per width of the matched string (8-bit / 16-bit / 16-bit by code point), so the character-reading macros no longer test the width for every character.
- Branch filtering (lre_make_filters, lre_exec_f, new opcodes split_goto_first_f / split_next_first_f):
  After compilation, look at which characters the first-tried arm of each branch can only start from; if the next character is not among them, go directly to the other arm without pushing the stack or backtracking.
  The analysis is conservative (what it can't understand it leaves alone); it only rewrites opcodes, never the match result.
- Alternative-branch filtering (same opcodes): the filter also records the first-character set of the branch a split pushes for backtracking.
  When the next character cannot start that branch, no state is pushed (it would fail on its first step). Alternations compile
  left-nested (a|b|c is split(split(a, b), c)), so without this a 74-arm alternation (highlight.js's per-mode matchers) pushed and
  popped a state for nearly every later arm at each position. Case tests/cases/regex_fuzz_alt.ts (random patterns vs Node).
- Lookahead filtering (lookahead_f / negative_lookahead_f): when the assertion body cannot start from the current character, the result is determined directly; `$` is recorded in the first-character set's at_end.
- Threaded dispatch: the backtracking interpreter's function body is moved to libregexp-exec.h and included once per width; the `break` at the end of each opcode is changed to LRE_NEXT() (fetch the next opcode and goto through the lre_disp table), saving the jump back to the switch.
- Read the WTF-8 subject string directly (cbuf_type 3 / 4, lre_u8_get / lre_u8_prev): tsn's strings are already WTF-8, but previously every match converted the whole subject string to UTF-16.
  3 reads by UTF-16 code unit (no u / v flag): a four-byte character is read as two code units, and the position between the two halves is the address of its third byte; 4 reads by code point.
  Positions are all byte positions; the conversion to/from code-unit positions is done in rt/tsn_regex.h.
- TSN_RE_NO_TIMEOUT: tsn's lre_check_timeout always returns 0, so the per-step timeout counting in the loop is dropped.
- lre_check_syntax: parses a pattern without computing its character classes' sets, so a RegExp can be created (with its SyntaxError) and compiled at its first match (v2: rt/tsn2_regex.h tsn2_re_force). Case tests/v2/v2_mod_06_regex_lazy.ts.
- One-character loops (lre_make_loops, v2 only; new opcodes star_f / plus_f / lazy_f / lazyp_f, same size as the split they replace): a greedy or lazy `*` / `+` whose body is one character test (char, dot, any, space, range, range32 and their _i / _f forms) runs in C, characters below 256 by a bitmap. Greedy: match as many as there are, then try the rest from the last place back, only where the rest's first set allows, with one backtracking state (RE_EXEC_STATE_STAR: the loop's offset and the place in one word, the loop's start in the next) per place instead of one per character; possessive (no state) when the rest cannot start with any of the loop's characters. Lazy: skip ahead to the first place where the rest can start, a state (RE_EXEC_STATE_LAZY) for one more character. Random patterns against the unmodified engine: tests/v2/v2_rt_29_regexloops.ts (and 90k patterns in a standalone harness, 0 differences).
Tests are in tests/cases/mk_53_re_anchored.ts, mk_54_re_first_char.ts and the existing regex test cases.

Usage is in rt/tsn_regex.h: it directly #includes these three .c files, so the generated C program doesn't need to link anything extra.
