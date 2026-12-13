// Round 3 of the collector (docs/REPORT-v2gc.md): holes are not zeroed; tsn2_alloc zeroes each block itself and
// tsn2_alloc_noinit / tsn2_alloc_obj_noinit leave the payload to the caller. Blocks allocated over reused (dirty) memory
// must come back zeroed from tsn2_alloc; strings and grown arrays (noinit inside) must read back exactly; noinit objects
// written in full survive collections; and young blocks without start bits are found through interior pointers.
#include "tsn2.h"
#include "tsn2_node.h"
static TsnHC2 *hc4;
static __attribute__((noinline)) void dirty(void) {   // fill the young space with non-zero words, then free it
  for (int i = 0; i < 100000; i++) { TsnObj2 *g = tsn2_alloc_obj_noinit(hc4, 4); for (int k = 0; k < 4; k++) g->s[k] = tsn2_num(i + k + 0.5); }
}
int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);
  hc4 = tsn2_hc_root(4);
  dirty();
  tsn2_gc_collect(false);
  int nonzero = 0;
  TsnObj2 *keep[64];
  for (int i = 0; i < 20000; i++) {   // zeroed allocations over the freed (dirty) young space
    TsnV *v = (TsnV *)tsn2_alloc(TSN2_GK_VALS, sizeof(TsnV) * (size_t)(1 + i % 13));
    for (int k = 0; k < 1 + i % 13; k++) nonzero += v[k] != 0;
    TsnObj2 *o = tsn2_alloc_obj(hc4, 4);
    for (int k = 0; k < 4; k++) nonzero += o->s[k] != 0;
    if (i % 400 == 0) { TsnObj2 *n = tsn2_alloc_obj_noinit(hc4, 4); for (int k = 0; k < 4; k++) n->s[k] = tsn2_num(i * 10 + k); keep[i / 400] = n; }
  }
  printf("non-zero words in zeroed blocks: %d\n", nonzero);
  // strings over dirty memory: content, terminator, header fields
  TsnStr2 *s = tsn2_str1("hello, world", 12);
  TsnV arr = tsn2_new_arr(0, NULL);
  for (int i = 0; i < 1000; i++) tsn2_arr_push(NULL, arr, 1, (TsnV[]){ tsn2_num(i) });   // growth: copy + zeroed tail
  volatile uintptr_t inner = (uintptr_t)&keep[7]->s[2];   // an interior pointer into a young block (no start bit yet)
  TsnObj2 *k7 = keep[7]; keep[7] = NULL;
  bool sb = tsn2_gc_isnursery(k7)
    ? ((tsn2_gc.nstarts[((char *)k7 - 8 - tsn2_gc.nlo) >> 9] >> ((((char *)k7 - 8 - tsn2_gc.nlo) >> 3) & 63)) & 1)
    : ((tsn2_gc.starts[((char *)k7 - 8 - tsn2_gc.lo) >> 9] >> ((((char *)k7 - 8 - tsn2_gc.lo) >> 3) & 63)) & 1);
  printf("young block start bit: %s\n", sb && !tsn2_gc.stress ? "set (unexpected)" : "none");
  k7 = NULL;
  tsn2_gc_collect(false);
  dirty();
  tsn2_gc_collect(true);
  dirty();
  double sum = 0;
  for (int i = 0; i < 50; i++) if (keep[i]) for (int k = 0; k < 4; k++) sum += tsn2_d(keep[i]->s[k]);
  TsnV *in = (TsnV *)inner;
  printf("noinit objects: %g; through the interior pointer: %g %g\n", sum, tsn2_d(in[-2]), tsn2_d(in[1]));
  printf("string: %s len %u interned %u hash %u\n", s->b, s->len, s->interned, s->hash);
  TsnArr2 *a = (TsnArr2 *)tsn2_o(arr);
  double as = 0;
  for (uint32_t i = 0; i < a->len; i++) as += tsn2_d(tsn2_arr_get(a, i));
  printf("array: len %u sum %g\n", a->len, as);
  return 0;
}
