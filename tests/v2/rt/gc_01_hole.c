// The deferred start bits of the allocation fast path (rt/tsn2_gc.h, tsn2_hole_retire): an object bumped through the
// current, not yet retired hole and referenced only by an interior pointer on the stack must be found by the
// conservative scan of a collection that starts while the hole is live. Also tsn2_alloc_obj / tsn2_alloc_fn.
#include "tsn2.h"
#include "tsn2_node.h"
static TsnHC2 *hc3;
// returns only an interior pointer (slot 1) of a fresh object surrounded by other fresh objects
static __attribute__((noinline)) uintptr_t make(int k) {
  for (int i = 0; i < 50; i++) { TsnObj2 *g = tsn2_alloc_obj(hc3, 3); g->s[0] = tsn2_num(i); }
  TsnObj2 *o = tsn2_alloc_obj(hc3, 3);
  o->s[0] = tsn2_num(k); o->s[1] = tsn2_num(k * 2); o->s[2] = tsn2_num(k * 3);
  for (int i = 0; i < 50; i++) { TsnObj2 *g = tsn2_alloc_obj(hc3, 3); g->s[0] = tsn2_num(-i); }
  return (uintptr_t)&o->s[1];
}
static __attribute__((noinline)) void churn(void) {
  for (int i = 0; i < 200000; i++) { TsnObj2 *g = tsn2_alloc_obj(hc3, 3); g->s[0] = tsn2_num(i); g->s[2] = TSN2_NULL; }
}
int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);
  hc3 = tsn2_hc_root(3);
  volatile uintptr_t inner[4];
  for (int k = 0; k < 4; k++) inner[k] = make(k + 1);
  bool live_hole = tsn2_gc.hole_end && (char *)inner[3] >= tsn2_gc.hole_start && (char *)inner[3] < tsn2_gc.top;
  printf("in the live hole: %s\n", live_hole || tsn2_gc.stress ? "yes" : "no");
  tsn2_gc_collect(false);   // minor: the hole is retired before the stack is scanned (tsn2_block_at walks its headers)
  churn();                  // reuse whatever was freed
  tsn2_gc_collect(true);
  churn();
  for (int k = 0; k < 4; k++) {
    TsnV *s = (TsnV *)inner[k];
    TsnGcHdr2 *h = TSN2_HDR((char *)s - 16);
    printf("object %d: kind %d, slots %g %g %g\n", k + 1, h->kind, tsn2_d(s[-1]), tsn2_d(s[0]), tsn2_d(s[1]));
  }
  TsnFn2 *f = tsn2_alloc_fn(tsn2_hc_fnroot(), NULL, 2);
  printf("fn: nenv %u env %llx %llx flags %u\n", f->nenv, (unsigned long long)f->env[0], (unsigned long long)f->env[1], f->flags);
  printf("collections: %llu minor, %llu major\n", (unsigned long long)(tsn2_gc.n_minor > 0), (unsigned long long)(tsn2_gc.n_major > 0));
  return 0;
}
