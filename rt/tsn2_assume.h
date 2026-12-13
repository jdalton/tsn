// tsn2_assume.h — TSN_V2_OPT=assume (src/assume.rs, docs/REPORT-v2assume.md): the ceiling of "assume, stop when wrong".
// TSN2_ASM (assume=count): every assumption point owns a TsnAsmP2 entry in section tsn2_asm and counts what its value was
// (primitive kind, hidden class, function code); dumped at exit to $TSN_V2_ASM_OUT (stderr when unset). With TSN2_ASM_INIT
// also the module-init census (objects made before the entry module's body finished, and written after).
// TSN2_ASMON (assume): the points' checks; a failure prints the point and aborts. TSN2_ASMCNT: count the checks that ran.
#ifndef TSN2_ASSUME_H
#define TSN2_ASSUME_H
#ifdef TSN2_ASM
typedef struct TsnAsmP2 {
  const char *key;
  uint64_t n, k[8];                                  // undefined null boolean string int32 double bigint other
  TsnHC2 *hc[4]; uint64_t hn[4], hmore;              // objects: hidden classes
  TsnCode2 code[3]; uint64_t cn[3], cmore;           // functions: code
} TsnAsmP2;
extern TsnAsmP2 __start_tsn2_asm[] __attribute__((weak)), __stop_tsn2_asm[] __attribute__((weak));
static inline bool tsn2_asm_isi32(double d) { return d >= -2147483648.0 && d <= 2147483647.0 && d == (double)(int32_t)d && !(d == 0 && signbit(d)); }
TSN2_FN __attribute__((noinline)) void tsn2_asm_note(TsnAsmP2 *p, TsnV v) {
  p->n++;
  if (tsn2_isobj(v)) {
    TsnHC2 *h = tsn2_o(v)->hc;
    int i = 0; while (i < 4 && p->hc[i] && p->hc[i] != h) i++;
    if (i == 4) p->hmore++; else { p->hc[i] = h; p->hn[i]++; }
    if (h->kind == TSN2_K_FUNC) {
      TsnCode2 c = ((TsnFn2 *)tsn2_o(v))->code;
      int j = 0; while (j < 3 && p->code[j] && p->code[j] != c) j++;
      if (j == 3) p->cmore++; else { p->code[j] = c; p->cn[j]++; }
    }
    return;
  }
  int k = v == TSN2_UNDEF ? 0 : v == TSN2_NULL ? 1 : (v == TSN2_TRUE || v == TSN2_FALSE) ? 2 : tsn2_isstr(v) ? 3 : tsn2_isnum(v) ? (tsn2_asm_isi32(tsn2_d(v)) ? 4 : 5) : tsn2_isbig(v) ? 6 : 7;
  p->k[k]++;
}
TSN2_FN void tsn2_asm_key(FILE *f, TsnStr2 *k) {
  if (!k || tsn2_key_symbol(k) || tsn2_key_private(k)) { fputc('!', f); return; }
  k = tsn2_flat(k);
  if (k->kind != TSN2_S1 || !k->len) { fputc(k->len ? '!' : '-', f); return; }
  for (uint32_t i = 0; i < k->len; i++) fprintf(f, "%02x", k->b[i]);
}
TSN2_FN void tsn2_asm_dump(void) {
  if (!__start_tsn2_asm || __start_tsn2_asm == __stop_tsn2_asm) return;
  const char *p = getenv("TSN_V2_ASM_OUT");
  FILE *f = p && *p ? fopen(p, "w") : stderr;
  if (!f) return;
  for (TsnAsmP2 *a = __start_tsn2_asm; a < __stop_tsn2_asm; a++) {
    if (!a->n) continue;
    fprintf(f, "P\t%s\t%llu\t", a->key, (unsigned long long)a->n);
    for (int k = 0; k < 8; k++) fprintf(f, "%s%llu", k ? " " : "", (unsigned long long)a->k[k]);
    fputc('\t', f);
    for (int i = 0; i < 4 && a->hc[i]; i++) fprintf(f, "%s%lx:%llu", i ? " " : "", (unsigned long)(uintptr_t)a->hc[i], (unsigned long long)a->hn[i]);
    fprintf(f, "\t%llu\t", (unsigned long long)a->hmore);
    for (int i = 0; i < 3 && a->cn[i]; i++) fprintf(f, "%s%lx:%llu", i ? " " : "", (unsigned long)(uintptr_t)(void *)a->code[i], (unsigned long long)a->cn[i]);
    fprintf(f, "\t%llu\n", (unsigned long long)a->cmore);
  }
  // the hidden classes named above
  for (TsnAsmP2 *a = __start_tsn2_asm; a < __stop_tsn2_asm; a++)
    for (int i = 0; i < 4 && a->hc[i]; i++) {
      TsnHC2 *h = a->hc[i];
      fprintf(f, "H\t%lx\t%u\t%u\t%u\t%u\t", (unsigned long)(uintptr_t)h, h->kind, h->cap, h->nkeys, h->oflags);
      for (uint32_t j = 0; j < h->nkeys; j++) { fprintf(f, "%s%u:", j ? ";" : "", tsn2_hc_attr(h, j)); tsn2_asm_key(f, h->keys[j]); }
      fputc('\n', f);
    }
  if (f != stderr) fclose(f); else fflush(f);
}
#if TSN2_RT_UNIT
__attribute__((constructor)) TSN2_FN void tsn2_asm_init(void) { atexit(tsn2_asm_dump); }
#endif
#endif
// TSN2_GCOUNT (TSN_V2_GUARD_COUNT=1, src/acccount.rs `guard`): the run-time tests generated code executed, by class
// (property, call target, number / type, element) and the assumption checks (by kind x place); dumped to $TSN_V2_ASM_OUT.
#ifdef TSN2_GCOUNT
#define TSN2_ASMCNT 1
TSN2_VAR uint64_t tsn2_gcnt[4];
#define TSN2_GCNT(i) (tsn2_gcnt[i]++)
#else
#define TSN2_GCNT(i) ((void)0)
#endif
#if defined(TSN2_GCOUNT) || defined(TSN2_ASMCNT)
// assumption checks by kind (prim int fn hc) x place (entry loop other)
TSN2_VAR uint64_t tsn2_asm_nchk[12];
TSN2_FN void tsn2_asm_cdump(void) {
  const char *p = getenv("TSN_V2_ASM_OUT"); FILE *f = p && *p ? fopen(p, "w") : stderr; if (!f) return;
  uint64_t t = 0; for (int i = 0; i < 12; i++) t += tsn2_asm_nchk[i];
  fprintf(f, "checks\t%llu", (unsigned long long)t); for (int i = 0; i < 12; i++) fprintf(f, "\t%llu", (unsigned long long)tsn2_asm_nchk[i]); fputc('\n', f);
#ifdef TSN2_GCOUNT
  fprintf(f, "guards\t%llu\t%llu\t%llu\t%llu\n", (unsigned long long)tsn2_gcnt[0], (unsigned long long)tsn2_gcnt[1], (unsigned long long)tsn2_gcnt[2], (unsigned long long)tsn2_gcnt[3]);
#endif
  if (f != stderr) fclose(f);
}
#if TSN2_RT_UNIT
__attribute__((constructor)) TSN2_FN void tsn2_asm_cinit(void) { atexit(tsn2_asm_cdump); }
#endif
#endif
#ifdef TSN2_ASMON
TSN2_VAR TsnHC2 *tsn2_asm_hc[1 << 16];
#ifdef TSN2_ASMCNT
#define TSN2_ASM_CNT(i) (tsn2_asm_nchk[i]++)
#else
#define TSN2_ASM_CNT(i) ((void)0)
#endif
static inline bool tsn2_asm_isi32(double d) { return d >= -2147483648.0 && d <= 2147483647.0 && d == (double)(int32_t)d && !(d == 0 && signbit(d)); }
TSN2_FN __attribute__((noreturn, cold, noinline)) void tsn2_asm_fail(const char *k) {
  fflush(stdout); fprintf(stderr, "tsn2: assumption failed at point %s\n", k); fflush(stderr); abort();
}
// the first check of a hidden-class point latches the class the training run saw there
TSN2_FN __attribute__((cold, noinline)) void tsn2_asm_hcmiss(TsnV v, uint32_t id, const char *k) {
  if (tsn2_isobj(v) && !tsn2_asm_hc[id]) { tsn2_asm_hc[id] = tsn2_o(v)->hc; return; }
  tsn2_asm_fail(k);
}
#endif
#endif
