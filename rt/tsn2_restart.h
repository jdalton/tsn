// Where a match of compiled bytecode can start (included after libregexp.c: it reads the bytecode with its helpers).
// libregexp's own search tries every position, each with a saved backtracking state and the pattern's first steps; most
// positions fail on the first character. (rt/tsn_regex.h reads the same facts off the pattern's text.)
#ifndef TSN2_RESTART_H
#define TSN2_RESTART_H
#if TSN2_RT_UNIT
// every path from pos starts with a `^` that only holds at the start of the input
TSN2_FN bool tsn2_lre_anchored(const uint8_t *bc, int len, int pos, int *steps) {
  for (;;) {
    if (pos < 0 || pos >= len || ++*steps > 256) return false;
    switch (bc[pos]) {
    case REOP_line_start: return true;
    case REOP_save_start: case REOP_save_end: case REOP_set_char_pos: case REOP_check_advance: pos += 2; break;
    case REOP_save_reset: pos += 3; break;
    case REOP_goto: pos += 5 + (int)get_u32(bc + pos + 1); break;
    case REOP_split_goto_first: case REOP_split_next_first:
      if (!tsn2_lre_anchored(bc, len, pos + 5, steps)) return false;
      pos += 5 + (int)get_u32(bc + pos + 1);
      break;
    default: return false;
    }
  }
}
// of bytecode compiled sticky (it starts with the pattern): 1 a match starts only at position 0; 3 that, and with a character
// of *fs (fs->at_end: or at the end of the input); 2 it starts with a character of *fs (or at the end); 0 not known
int tsn2_lre_start(const uint8_t *bc_buf, LREFirstSet *fs) {
  const uint8_t *bc = bc_buf + RE_HEADER_LEN;
  int len = (int)get_u32(bc_buf + RE_HEADER_BYTECODE_LEN), steps = 0, r;
  if (len <= 0) return 0;
  bool anch = tsn2_lre_anchored(bc, len, 0, &steps);
  memset(fs, 0, sizeof *fs);
  uint8_t *seen = (uint8_t *)malloc((size_t)len); int *work = (int *)malloc(sizeof(int) * ((size_t)len + 2));
  r = seen && work ? lre_fs_walk(bc, len, 0, fs, seen, work) : -1;
  free(seen); free(work);
  return anch ? (r < 0 ? 1 : 3) : r < 0 ? 0 : 2;
}
// the characters every path from pos starts with (zero-width steps skipped; at a split, what both branches start with), at
// most max; bit i of *ic: pre[i] compared by canonical form. Only BMP characters that are not surrogates.
TSN2_FN int tsn2_lre_pre_at(const uint8_t *bc, int len, int pos, uint16_t *pre, uint32_t *ic, int max, int depth) {
  int n = 0; *ic = 0;
  while (pos >= 0 && pos < len && n < max) {
    int op = bc[pos];
    if (op == REOP_char || op == REOP_char_i) {
      uint32_t v = get_u16(bc + pos + 1);
      if (v >= 0xD800 && v <= 0xDFFF) break;
      if (op == REOP_char_i) *ic |= 1u << n;
      pre[n++] = (uint16_t)v; pos += 3;
    } else if (op == REOP_save_start || op == REOP_save_end || op == REOP_set_char_pos || op == REOP_check_advance) pos += 2;
    else if (op == REOP_save_reset) pos += 3;
    else if (op == REOP_line_start || op == REOP_line_start_m || op == REOP_word_boundary || op == REOP_word_boundary_i ||
             op == REOP_not_word_boundary || op == REOP_not_word_boundary_i) pos += 1;
    else if (op == REOP_goto) pos += 5 + (int)get_u32(bc + pos + 1);
    else if ((op == REOP_split_goto_first || op == REOP_split_next_first || op == REOP_split_goto_first_f || op == REOP_split_next_first_f ||
              op == REOP_star_f || op == REOP_plus_f || op == REOP_lazy_f || op == REOP_lazyp_f) && depth < 6) {   // (after lre_make_filters / loops)
      uint16_t a[32], b[32]; uint32_t ia, ib; int k;
      int na = tsn2_lre_pre_at(bc, len, pos + 5, a, &ia, max - n, depth + 1);
      int nb = tsn2_lre_pre_at(bc, len, pos + 5 + (int)get_u32(bc + pos + 1), b, &ib, max - n, depth + 1);
      for (k = 0; k < na && k < nb && a[k] == b[k] && ((ia >> k) & 1) == ((ib >> k) & 1); k++) {
        pre[n] = a[k]; if ((ia >> k) & 1) *ic |= 1u << n; n++;
      }
      break;
    } else break;
  }
  return n;
}
// of bytecode compiled sticky: the straight run it starts with — characters (the first ones tsn2_lre_prefix finds, at most
// max), capture saves between them (at most 4) and, when a match only starts at 0 (anch), the `^` in front. The run ends
// behind its last character; sk->n == 0: none.
void tsn2_lre_skip(const uint8_t *bc_buf, int max, bool anch, LRESkip *sk) {
  const uint8_t *bc = bc_buf + RE_HEADER_LEN; int len = (int)get_u32(bc_buf + RE_HEADER_BYTECODE_LEN), pos = 0, n = 0, k = 0;
  uint8_t sv[8] = {0};
  memset(sk, 0, sizeof *sk);
  while (pos < len && pos < 60000) {
    int op = bc[pos];
    if (op == REOP_char || op == REOP_char_i) {
      uint32_t v = get_u16(bc + pos + 1);
      if (n == max || (v >= 0xD800 && v <= 0xDFFF)) break;
      n++; pos += 3;
      sk->pc = (uint16_t)pos; sk->n = (uint8_t)n; sk->nsave = (uint8_t)k; memcpy(sk->save, sv, sizeof sv);
    } else if (op == REOP_save_start || op == REOP_save_end) {
      if (k == 4 || bc[pos + 1] > 127) break;
      sv[2 * k] = (uint8_t)(2 * bc[pos + 1] + (op - REOP_save_start)); sv[2 * k + 1] = (uint8_t)n; k++; pos += 2;
    } else if (op == REOP_line_start && anch && n == 0) pos += 1;
    else break;
  }
}
// of bytecode compiled sticky: the characters every match starts with (tsn2_lre_pre_at), at most max (<= 32)
int tsn2_lre_prefix(const uint8_t *bc_buf, uint16_t *pre, uint32_t *ic, int max) {
  return tsn2_lre_pre_at(bc_buf + RE_HEADER_LEN, (int)get_u32(bc_buf + RE_HEADER_BYTECODE_LEN), 0, pre, ic, max, 0);
}
#endif
#endif
