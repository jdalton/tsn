// Regression test for idle GC releasing an open nursery run created by tsn2_sl_detach():
// After tsn2_gc_collect() inside tsn2_gc_idle(), tsn2_sl_detach() flattens surviving substring
// slice nodes (TSN2_SROPE / TSN2_SLICE) by allocating fresh flat strings into a newly opened
// nursery run whose pages have not yet been retired (npage == 0). tsn2_gc_idle() must retire
// the open nursery run before MADV_DONTNEED-releasing free (npage == 0) nursery pages,
// otherwise the detached flat strings' headers and contents are zero-wiped (TSN2_GK_FREE).
#include "tsn2.h"
#include "tsn2_node.h"
#include <assert.h>

static TsnV *exact_slice_root;

static __attribute__((noinline)) void scrub_stack(void) {
  volatile uint64_t pad[512];
  for (size_t i = 0; i < 512; i++) pad[i] = 0;
  (void)pad[0];
}

static __attribute__((noinline)) void make_unpinned_slice(void) {
  char buf[4096];
  memset(buf, 'A', sizeof buf);
  memcpy(buf + 100, "detached-slice-payload-exact-0123456789!", 40);
  TsnStr2 *big = tsn2_str1(buf, sizeof buf);
  // Create a TSN2_SLICE (len 40 >= TSN2_SLICE_MIN and 40 * 2 < 4096 so tsn2_sl_seen queues it)
  TsnStr2 *sl = tsn2_str_part(big, 100, 140);
  assert(sl->kind == TSN2_SROPE && sl->pad == TSN2_SLICE && tsn2_ropep(sl)[1] != NULL);
  *exact_slice_root = tsn2_sv(sl);
}

int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);

  exact_slice_root = (TsnV *)calloc(1, sizeof(TsnV));
  *exact_slice_root = TSN2_UNDEF;
  tsn2_gc_root(exact_slice_root);

  // Ensure verify is OFF during tsn2_gc_idle() so MADV_DONTNEED actually executes (like production).
  int saved_verify = tsn2_gc.verify;
  tsn2_gc.verify = 0;

  // Case 1: unpinned slice promoted to old space during idle GC, then detached into nursery.
  make_unpinned_slice();
  scrub_stack();
  tsn2_gc_idle();

  // Case 2: stack-pinned slice kept on a quarantined nursery page (npage == 2), detached into nursery.
  char buf2[4096];
  memset(buf2, 'B', sizeof buf2);
  memcpy(buf2 + 200, "pinned-slice-payload-check-9876543210!!", 39);
  TsnStr2 *big2 = tsn2_str1(buf2, sizeof buf2);
  volatile TsnStr2 *pinned_sl = tsn2_str_part(big2, 200, 239);
  assert(pinned_sl->kind == TSN2_SROPE && pinned_sl->pad == TSN2_SLICE && tsn2_ropep((TsnStr2 *)pinned_sl)[1] != NULL);
  big2 = NULL;

  // Force idle GC while pinned_sl is on the C stack: tsn2_sl_detach() opens a nursery run
  // for the detached flat copy of pinned_sl, and tsn2_gc_idle() releases free nursery pages.
  tsn2_gc_idle();

  // Now run minor + major GC and verify that neither detached flat string was zero-wiped!
  tsn2_gc.verify = 1;
  tsn2_gc_collect(false);
  tsn2_gc_verify();
  tsn2_gc_collect(true);
  tsn2_gc_verify();

  TsnStr2 *s1 = tsn2_flat(tsn2_s(*exact_slice_root));
  assert(s1->len == 40 && memcmp(s1->b, "detached-slice-payload-exact-0123456789!", 40) == 0);
  TsnStr2 *s2 = tsn2_flat((TsnStr2 *)pinned_sl);
  assert(s2->len == 39 && memcmp(s2->b, "pinned-slice-payload-check-9876543210!!", 39) == 0);
  printf("idle slice detach intact: yes\n");

  tsn2_gc.verify = saved_verify;
  free(exact_slice_root);
  return 0;
}
