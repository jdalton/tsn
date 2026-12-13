/*
 * Regular Expression Engine
 *
 * Copyright (c) 2017-2018 Fabrice Bellard
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in
 * all copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL
 * THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN
 * THE SOFTWARE.
 */
#ifndef LIBREGEXP_H
#define LIBREGEXP_H

#include <stddef.h>
#include <stdint.h>

#define LRE_FLAG_GLOBAL     (1 << 0)
#define LRE_FLAG_IGNORECASE (1 << 1)
#define LRE_FLAG_MULTILINE  (1 << 2)
#define LRE_FLAG_DOTALL     (1 << 3)
#define LRE_FLAG_UNICODE    (1 << 4)
#define LRE_FLAG_STICKY     (1 << 5)
#define LRE_FLAG_INDICES    (1 << 6) /* Unused by libregexp, just recorded. */
#define LRE_FLAG_NAMED_GROUPS (1 << 7) /* named groups are present in the regexp */
#define LRE_FLAG_UNICODE_SETS (1 << 8)

#define LRE_RET_MEMORY_ERROR (-1)
#define LRE_RET_TIMEOUT      (-2)

/* trailer length after the group name including the trailing '\0' */
#define LRE_GROUP_NAME_TRAILER_LEN 2 

uint8_t *lre_compile(int *plen, char *error_msg, int error_msg_size,
                     const char *buf, size_t buf_len, int re_flags,
                     void *opaque);
/* tsn: 0 when the pattern compiles (no character-class sets computed), else -1 with error_msg */
int lre_check_syntax(char *error_msg, int error_msg_size, const char *buf, size_t buf_len, int re_flags, void *opaque);
int lre_get_alloc_count(const uint8_t *bc_buf);
int lre_get_capture_count(const uint8_t *bc_buf);
int lre_get_flags(const uint8_t *bc_buf);
const char *lre_get_groupnames(const uint8_t *bc_buf);
/* tsn: first-character filters for split opcodes (see libregexp.c) */
/* tsn: for split_*_f, pref_ok says bits/hi/at_end (the branch tried first) are known; alt_ok says abits/ahi/aat_end
   (the branch tried after backtracking) are known. range_f / lookahead_f use only the first set. */
typedef struct LREFirstSet { uint64_t bits[2]; uint8_t hi; uint8_t at_end; uint8_t pref_ok; uint8_t alt_ok; uint8_t ahi; uint8_t aat_end; uint64_t abits[2];
  uint64_t lbits[4]; uint8_t poss;   /* tsn: star_f / plus_f: the atom's characters below 256; poss: no giving back */
  const int32_t *skip; } LREFirstSet;   /* tsn: head of a chain of alternatives: by ASCII character, the split to go on at */
typedef struct LREFilters { int n; LREFirstSet *sets; const LREFirstSet **at; int32_t *skips; } LREFilters; /* at[pc offset] */
LREFilters *lre_make_filters(uint8_t *bc_buf);
void lre_make_loops(uint8_t *bc_buf, LREFilters *f);   /* tsn: split_*_f loops over one character test -> star_f / plus_f */
/* tsn: the straight run a bytecode starts with (rt/tsn2_restart.h tsn2_lre_skip): n characters, the bytecode offset
   behind them, the capture slots saved in between (slot, offset in characters) */
typedef struct LRESkip { uint16_t pc; uint8_t n, nsave; uint8_t save[8]; } LRESkip;
int lre_exec_f2(uint8_t **capture,
                const uint8_t *bc_buf, const uint8_t *cbuf, int cindex, int clen,
                int cbuf_type, void *opaque, const LREFilters *filters, const LRESkip *skip);
int lre_exec_f(uint8_t **capture,
               const uint8_t *bc_buf, const uint8_t *cbuf, int cindex, int clen,
               int cbuf_type, void *opaque, const LREFilters *filters);
int lre_exec(uint8_t **capture,
             const uint8_t *bc_buf, const uint8_t *cbuf, int cindex, int clen,
             int cbuf_type, void *opaque);

int lre_parse_escape(const uint8_t **pp, int allow_utf16);

/* must be provided by the user, return non zero if overflow */
int lre_check_stack_overflow(void *opaque, size_t alloca_size);
/* must be provided by the user, return non zero if time out */
int lre_check_timeout(void *opaque);
void *lre_realloc(void *opaque, void *ptr, size_t size);

#endif /* LIBREGEXP_H */
