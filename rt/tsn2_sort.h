// tsn2_sort.h — V8's TimSort (third_party/v8/builtins/array-sort.tq), ported from v1's rt/tsn_rt.h so that a comparison function
// that is not consistent (returns NaN, booleans, is not transitive) orders elements exactly as Node does. A NaN comparison
// result is +0 (V8's SortCompareUserFn). The sorted elements are plain data of `esize` bytes (v2 sorts uint32 indices into a
// value array registered with TSN2_TMP_ROOTS, so the scratch buffers here hold no heap pointers).
#ifndef TSN2_SORT_H
#define TSN2_SORT_H
TSN2_FN char *tsn2_sort_scratch(size_t n) { char *p = (char *)malloc(n ? n : 1); if (!p) { fputs("tsn: out of memory\n", stderr); abort(); } return p; }
TSN2_FN void tsn2_sort_scratch_free(char *p) { free(p); }
typedef double (*Tsn2SortCmp)(void *ctx, const void *a, const void *b);
#define TSN2_SORT_MAX_RUNS 85
typedef struct {
  char *w;            // working array
  size_t esize;
  Tsn2SortCmp cmp;
  void *ctx;
  long long runs;     // how many runs are on the stack
  long long base[TSN2_SORT_MAX_RUNS], len[TSN2_SORT_MAX_RUNS];
  long long minGallop;
  char *tmp;          // temporary array for merging
  long long tmpcap;
} Tsn2Sort;
static inline double tsn2_ts_cmp(Tsn2Sort *s, const char *a, const char *b) {
  double r = s->cmp(s->ctx, a, b);
  return r != r ? 0.0 : r; // a NaN comparison result is +0 (V8's rule)
}
static inline double tsn2_ts_cmp_at(Tsn2Sort *s, const char *arr, long long i, long long j) { return tsn2_ts_cmp(s, arr + i * (long long)s->esize, arr + j * (long long)s->esize); }
// Copy(source, srcPos, target, dstPos, length): may move in place (backwards when moving right)
TSN2_FN void tsn2_ts_copy(char *target, long long dstPos, const char *source, long long srcPos, long long length, size_t esize) {
  if (length <= 0) return;
  if (source == target && srcPos < dstPos) {
    for (long long k = length - 1; k >= 0; k--) memmove(target + (dstPos + k) * (long long)esize, source + (srcPos + k) * (long long)esize, esize);
  } else {
    memmove(target + dstPos * (long long)esize, source + srcPos * (long long)esize, (size_t)length * esize);
  }
}
// Binary insertion sort: within [low, high), [low, start) is already sorted. Stable (equal elements are placed after the existing ones).
TSN2_FN void tsn2_ts_binary_insertion(Tsn2Sort *s, long long low, long long startArg, long long high) {
  char *w = s->w; size_t es = s->esize;
  char stackbuf[256];
  char *pivot = es <= sizeof stackbuf ? stackbuf : tsn2_sort_scratch(es);
  long long start = low == startArg ? startArg + 1 : startArg;
  for (; start < high; ++start) {
    long long left = low, right = start;
    memcpy(pivot, w + right * (long long)es, es);
    while (left < right) {
      long long mid = left + ((right - left) >> 1);
      if (tsn2_ts_cmp(s, pivot, w + mid * (long long)es) < 0) right = mid; else left = mid + 1;
    }
    for (long long p = start; p > left; --p) memcpy(w + p * (long long)es, w + (p - 1) * (long long)es, es);
    memcpy(w + left * (long long)es, pivot, es);
  }
  if (pivot != stackbuf) tsn2_sort_scratch_free(pivot);
}
// key's position within arr[base, base+length): array[base+offset] < key <= array[base+offset+1] (on equality, the leftmost position)
TSN2_FN long long tsn2_ts_gallop_left(Tsn2Sort *s, const char *arr, const char *key, long long base, long long length, long long hint) {
  long long lastOfs = 0, offset = 1;
  double order = tsn2_ts_cmp(s, arr + (base + hint) * (long long)s->esize, key);
  if (order < 0) {
    long long maxOfs = length - hint;
    while (offset < maxOfs) {
      order = tsn2_ts_cmp(s, arr + (base + hint + offset) * (long long)s->esize, key);
      if (order >= 0) break;
      lastOfs = offset;
      offset = (offset << 1) + 1;
      if (offset <= 0) offset = maxOfs;
    }
    if (offset > maxOfs) offset = maxOfs;
    lastOfs += hint; offset += hint;
  } else {
    long long maxOfs = hint + 1;
    while (offset < maxOfs) {
      order = tsn2_ts_cmp(s, arr + (base + hint - offset) * (long long)s->esize, key);
      if (order < 0) break;
      lastOfs = offset;
      offset = (offset << 1) + 1;
      if (offset <= 0) offset = maxOfs;
    }
    if (offset > maxOfs) offset = maxOfs;
    { long long tmp = lastOfs; lastOfs = hint - offset; offset = hint - tmp; }
  }
  lastOfs++;
  while (lastOfs < offset) {
    long long m = lastOfs + ((offset - lastOfs) >> 1);
    order = tsn2_ts_cmp(s, arr + (base + m) * (long long)s->esize, key);
    if (order < 0) lastOfs = m + 1; else offset = m;
  }
  return offset;
}
// Same as above, but on equality gives after the rightmost position: array[base+offset-1] <= key < array[base+offset]
TSN2_FN long long tsn2_ts_gallop_right(Tsn2Sort *s, const char *arr, const char *key, long long base, long long length, long long hint) {
  long long lastOfs = 0, offset = 1;
  double order = tsn2_ts_cmp(s, key, arr + (base + hint) * (long long)s->esize);
  if (order < 0) {
    long long maxOfs = hint + 1;
    while (offset < maxOfs) {
      order = tsn2_ts_cmp(s, key, arr + (base + hint - offset) * (long long)s->esize);
      if (order >= 0) break;
      lastOfs = offset;
      offset = (offset << 1) + 1;
      if (offset <= 0) offset = maxOfs;
    }
    if (offset > maxOfs) offset = maxOfs;
    { long long tmp = lastOfs; lastOfs = hint - offset; offset = hint - tmp; }
  } else {
    long long maxOfs = length - hint;
    while (offset < maxOfs) {
      order = tsn2_ts_cmp(s, key, arr + (base + hint + offset) * (long long)s->esize);
      if (order < 0) break;
      lastOfs = offset;
      offset = (offset << 1) + 1;
      if (offset <= 0) offset = maxOfs;
    }
    if (offset > maxOfs) offset = maxOfs;
    lastOfs += hint; offset += hint;
  }
  lastOfs++;
  while (lastOfs < offset) {
    long long m = lastOfs + ((offset - lastOfs) >> 1);
    order = tsn2_ts_cmp(s, key, arr + (base + m) * (long long)s->esize);
    if (order < 0) offset = m; else lastOfs = m + 1;
  }
  return offset;
}
TSN2_FN char *tsn2_ts_temp(Tsn2Sort *s, long long need) {
  long long minSize = need > 32 ? need : 32;
  if (s->tmpcap >= minSize) return s->tmp;
  // the caller copies into the temp array right after this, so the old contents need not be kept
  tsn2_sort_scratch_free(s->tmp);
  char *t = tsn2_sort_scratch((size_t)minSize * s->esize);
  if (!t) { fprintf(stderr, "tsn: out of memory\n"); abort(); }
  s->tmp = t; s->tmpcap = minSize;
  return t;
}
// Length of the natural run at the start of [low, high): ascending (a<=b<=…) or strictly descending (a>b>…, then reversed in place).
TSN2_FN long long tsn2_ts_count_run(Tsn2Sort *s, long long lowArg, long long high) {
  char *w = s->w; size_t es = s->esize;
  long long low = lowArg + 1;
  if (low == high) return 1;
  long long runLength = 2;
  double order = tsn2_ts_cmp_at(s, w, low, low - 1);
  int isDescending = order < 0;
  for (long long idx = low + 1; idx < high; ++idx) {
    order = tsn2_ts_cmp_at(s, w, idx, idx - 1);
    if (isDescending ? (order >= 0) : (order < 0)) break;
    ++runLength;
  }
  if (isDescending) {
    for (long long i = lowArg, j = lowArg + runLength - 1; i < j; i++, j--) {
      char stackbuf[256]; char *t = es <= sizeof stackbuf ? stackbuf : malloc(es);
      memcpy(t, w + i * (long long)es, es);
      memcpy(w + i * (long long)es, w + j * (long long)es, es);
      memcpy(w + j * (long long)es, t, es);
      if (t != stackbuf) free(t);
    }
  }
  return runLength;
}
TSN2_FN void tsn2_ts_merge_low(Tsn2Sort *s, long long baseA, long long lengthAArg, long long baseB, long long lengthBArg) {
  char *w = s->w; size_t es = s->esize;
  long long lengthA = lengthAArg, lengthB = lengthBArg;
  char *tmp = tsn2_ts_temp(s, lengthA);
  tsn2_ts_copy(tmp, 0, w, baseA, lengthA, es);
  long long dest = baseA, cursorTemp = 0, cursorB = baseB;
  memcpy(w + dest++ * (long long)es, w + cursorB++ * (long long)es, es);
  for (;;) {
    if (--lengthB == 0) goto succeed;
    if (lengthA == 1) goto copyB;
    long long minGallop = s->minGallop;
    for (;;) {
      long long nofWinsA = 0, nofWinsB = 0;
      for (;;) {
        double order = tsn2_ts_cmp(s, w + cursorB * (long long)es, tmp + cursorTemp * (long long)es);
        if (order < 0) {
          memcpy(w + dest++ * (long long)es, w + cursorB++ * (long long)es, es);
          ++nofWinsB; nofWinsA = 0;
          if (--lengthB == 0) goto succeed;
          if (nofWinsB >= minGallop) break;
        } else {
          memcpy(w + dest++ * (long long)es, tmp + cursorTemp++ * (long long)es, es);
          ++nofWinsA; nofWinsB = 0;
          if (--lengthA == 1) goto copyB;
          if (nofWinsA >= minGallop) break;
        }
      }
      ++minGallop;
      int firstIteration = 1;
      while (nofWinsA >= 7 || nofWinsB >= 7 || firstIteration) {
        firstIteration = 0;
        minGallop = minGallop > 1 ? minGallop - 1 : 1;
        s->minGallop = minGallop;
        nofWinsA = tsn2_ts_gallop_right(s, tmp, w + cursorB * (long long)es, cursorTemp, lengthA, 0);
        if (nofWinsA > 0) {
          tsn2_ts_copy(w, dest, tmp, cursorTemp, nofWinsA, es);
          dest += nofWinsA; cursorTemp += nofWinsA; lengthA -= nofWinsA;
          if (lengthA == 1) goto copyB;
          if (lengthA == 0) goto succeed;
        }
        memcpy(w + dest++ * (long long)es, w + cursorB++ * (long long)es, es);
        if (--lengthB == 0) goto succeed;
        nofWinsB = tsn2_ts_gallop_left(s, w, tmp + cursorTemp * (long long)es, cursorB, lengthB, 0);
        if (nofWinsB > 0) {
          tsn2_ts_copy(w, dest, w, cursorB, nofWinsB, es);
          dest += nofWinsB; cursorB += nofWinsB; lengthB -= nofWinsB;
          if (lengthB == 0) goto succeed;
        }
        memcpy(w + dest++ * (long long)es, tmp + cursorTemp++ * (long long)es, es);
        if (--lengthA == 1) goto copyB;
      }
      ++minGallop;
      s->minGallop = minGallop;
    }
  succeed:
    if (lengthA > 0) tsn2_ts_copy(w, dest, tmp, cursorTemp, lengthA, es);
    return;
  copyB:
    tsn2_ts_copy(w, dest, w, cursorB, lengthB, es);
    memcpy(w + (dest + lengthB) * (long long)es, tmp + cursorTemp * (long long)es, es);
    return;
  }
}
TSN2_FN void tsn2_ts_merge_high(Tsn2Sort *s, long long baseA, long long lengthAArg, long long baseB, long long lengthBArg) {
  char *w = s->w; size_t es = s->esize;
  long long lengthA = lengthAArg, lengthB = lengthBArg;
  char *tmp = tsn2_ts_temp(s, lengthB);
  tsn2_ts_copy(tmp, 0, w, baseB, lengthB, es);
  long long dest = baseB + lengthB - 1, cursorTemp = lengthB - 1, cursorA = baseA + lengthA - 1;
  memcpy(w + dest-- * (long long)es, w + cursorA-- * (long long)es, es);
  for (;;) {
    if (--lengthA == 0) goto succeed;
    if (lengthB == 1) goto copyA;
    long long minGallop = s->minGallop;
    for (;;) {
      long long nofWinsA = 0, nofWinsB = 0;
      for (;;) {
        double order = tsn2_ts_cmp(s, tmp + cursorTemp * (long long)es, w + cursorA * (long long)es);
        if (order < 0) {
          memcpy(w + dest-- * (long long)es, w + cursorA-- * (long long)es, es);
          ++nofWinsA; nofWinsB = 0;
          if (--lengthA == 0) goto succeed;
          if (nofWinsA >= minGallop) break;
        } else {
          memcpy(w + dest-- * (long long)es, tmp + cursorTemp-- * (long long)es, es);
          ++nofWinsB; nofWinsA = 0;
          if (--lengthB == 1) goto copyA;
          if (nofWinsB >= minGallop) break;
        }
      }
      ++minGallop;
      int firstIteration = 1;
      while (nofWinsA >= 7 || nofWinsB >= 7 || firstIteration) {
        firstIteration = 0;
        minGallop = minGallop > 1 ? minGallop - 1 : 1;
        s->minGallop = minGallop;
        long long k = tsn2_ts_gallop_right(s, w, tmp + cursorTemp * (long long)es, baseA, lengthA, lengthA - 1);
        nofWinsA = lengthA - k;
        if (nofWinsA > 0) {
          dest -= nofWinsA; cursorA -= nofWinsA;
          tsn2_ts_copy(w, dest + 1, w, cursorA + 1, nofWinsA, es);
          lengthA -= nofWinsA;
          if (lengthA == 0) goto succeed;
        }
        memcpy(w + dest-- * (long long)es, tmp + cursorTemp-- * (long long)es, es);
        if (--lengthB == 1) goto copyA;
        k = tsn2_ts_gallop_left(s, tmp, w + cursorA * (long long)es, 0, lengthB, lengthB - 1);
        nofWinsB = lengthB - k;
        if (nofWinsB > 0) {
          dest -= nofWinsB; cursorTemp -= nofWinsB;
          tsn2_ts_copy(w, dest + 1, tmp, cursorTemp + 1, nofWinsB, es);
          lengthB -= nofWinsB;
          if (lengthB == 1) goto copyA;
          if (lengthB == 0) goto succeed;
        }
        memcpy(w + dest-- * (long long)es, w + cursorA-- * (long long)es, es);
        if (--lengthA == 0) goto succeed;
      }
      ++minGallop;
      s->minGallop = minGallop;
    }
  succeed:
    if (lengthB > 0) tsn2_ts_copy(w, dest - (lengthB - 1), tmp, 0, lengthB, es);
    return;
  copyA:
    dest -= lengthA; cursorA -= lengthA;
    tsn2_ts_copy(w, dest + 1, w, cursorA + 1, lengthA, es);
    memcpy(w + dest * (long long)es, tmp + cursorTemp * (long long)es, es);
    return;
  }
}
// Merge runs i and i+1 on the stack
TSN2_FN void tsn2_ts_merge_at(Tsn2Sort *s, long long i) {
  char *w = s->w; size_t es = s->esize;
  long long stackSize = s->runs;
  long long baseA = s->base[i], lengthA = s->len[i];
  long long baseB = s->base[i + 1], lengthB = s->len[i + 1];
  s->len[i] = lengthA + lengthB;
  if (i == stackSize - 3) { s->base[i + 1] = s->base[i + 2]; s->len[i + 1] = s->len[i + 2]; }
  s->runs = stackSize - 1;
  long long k = tsn2_ts_gallop_right(s, w, w + baseB * (long long)es, baseA, lengthA, 0);
  baseA += k; lengthA -= k;
  if (lengthA == 0) return;
  lengthB = tsn2_ts_gallop_left(s, w, w + (baseA + lengthA - 1) * (long long)es, baseB, lengthB, lengthB - 1);
  if (lengthB == 0) return;
  if (lengthA <= lengthB) tsn2_ts_merge_low(s, baseA, lengthA, baseB, lengthB);
  else tsn2_ts_merge_high(s, baseA, lengthA, baseB, lengthB);
}
TSN2_FN int tsn2_ts_run_invariant(Tsn2Sort *s, long long n) {
  if (n < 2) return 1;
  return s->len[n - 2] > s->len[n - 1] + s->len[n];
}
TSN2_FN void tsn2_ts_merge_collapse(Tsn2Sort *s) {
  while (s->runs > 1) {
    long long n = s->runs - 2;
    if (!tsn2_ts_run_invariant(s, n + 1) || !tsn2_ts_run_invariant(s, n)) {
      if (s->len[n - 1] < s->len[n + 1]) --n;
      tsn2_ts_merge_at(s, n);
    } else if (s->len[n] <= s->len[n + 1]) {
      tsn2_ts_merge_at(s, n);
    } else break;
  }
}
TSN2_FN void tsn2_ts_merge_force_collapse(Tsn2Sort *s) {
  while (s->runs > 1) {
    long long n = s->runs - 2;
    if (n > 0 && s->len[n - 1] < s->len[n + 1]) --n;
    tsn2_ts_merge_at(s, n);
  }
}
TSN2_FN long long tsn2_ts_min_run_length(long long nArg) {
  long long n = nArg, r = 0;
  while (n >= 64) { r |= (n & 1); n >>= 1; }
  return n + r;
}
TSN2_FN void tsn2_timsort(void *data, size_t esize, long long length, Tsn2SortCmp cmp, void *ctx) {
  if (length < 2) return;
  Tsn2Sort s;
  memset(&s, 0, sizeof s);
  s.w = (char *)data; s.esize = esize; s.cmp = cmp; s.ctx = ctx; s.minGallop = 7;
  long long remaining = length, low = 0;
  long long minRunLength = tsn2_ts_min_run_length(remaining);
  while (remaining != 0) {
    long long currentRunLength = tsn2_ts_count_run(&s, low, low + remaining);
    if (currentRunLength < minRunLength) {
      long long forcedRunLength = minRunLength < remaining ? minRunLength : remaining;
      tsn2_ts_binary_insertion(&s, low, low + currentRunLength, low + forcedRunLength);
      currentRunLength = forcedRunLength;
    }
    s.base[s.runs] = low; s.len[s.runs] = currentRunLength; s.runs++;
    tsn2_ts_merge_collapse(&s);
    low += currentRunLength; remaining -= currentRunLength;
  }
  tsn2_ts_merge_force_collapse(&s);
  tsn2_sort_scratch_free(s.tmp);
}
#endif
