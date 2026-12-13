// Dedicated Bartlett mostly-copying nursery unit test:
//  (1) Nursery objects pinned by conservative roots (C stack local, interior pointer, callee-saved register,
//      .bss static, TSN2_TMP_ROOTS, and TSN2_GK_CONS raw reference) keep their EXACT pointer addresses and
//      contents across repeated minor GCs with heavy churn (> 64 MiB) and across major GC.
//  (2) Unpinned live nursery objects allocated alongside them (Object, Array, flat & rope String, Map, Set,
//      Closure, WeakMap, nested graph, and old->young dirty-card updates) are compacted sequentially into dense
//      old-space pages with forwarding and in-place slot updates.
//  (3) Dead pinned nursery pages are reclaimed back to npage == 0 after major GC.
//  (4) Passes with explicit tsn2_gc_verify() at every stage (and under TSN2_GC_VERIFY=1).
#include "tsn2.h"
#include "tsn2_node.h"
#include <assert.h>

#define MASK_PTR(p) ((uintptr_t)(p) ^ 0x5A5A5A5A5A5A5A5AULL)
#define UNMASK_PTR(x) ((x) ^ 0x5A5A5A5A5A5A5A5AULL)

static TsnHC2 *hc4;
static TsnObj2 *static_pinned;   // .bss static conservative root

typedef struct {
  TsnObj2 *root;
  uintptr_t orig_obj, orig_arr, orig_el, orig_str, orig_rope, orig_map, orig_set, orig_fn, orig_wm, orig_wm_val, orig_child;
  uintptr_t orig_wm_key;   // object key in WeakMap: address-hashed, so pinned
  size_t total_bytes;
} UnpinnedInfo;

static TsnV *exact_root_slot;   // malloc'd exact root (NOT in .bss, so strictly exact, never conservative)

static __attribute__((noinline)) void scrub_stack(void) {
  volatile uint64_t pad[512];
  for (size_t i = 0; i < 512; i++) pad[i] = 0;
  (void)pad[0];
}

static __attribute__((noinline)) void churn_nursery(size_t target_bytes) {
  size_t done = 0;
  while (done < target_bytes) {
    TsnObj2 *g = tsn2_alloc_obj(hc4, 4);
    g->s[0] = tsn2_num((double)done);
    g->s[1] = tsn2_num((double)(done + 1));
    done += sizeof(TsnObj2) + 4 * sizeof(TsnV) + 8;
  }
}

static __attribute__((noinline)) void build_unpinned_graph(UnpinnedInfo *info) {
  // Root container (2-slot + overflow plain object) stored strictly in exact_root_slot
  TsnObj2 *root = tsn2_alloc_obj(hc4, 4);
  *exact_root_slot = tsn2_ov(root);

  // 1. Plain object + nested child
  TsnObj2 *obj = tsn2_alloc_obj(hc4, 4);
  TsnObj2 *child = tsn2_alloc_obj(hc4, 4);
  child->s[0] = tsn2_num(111);
  child->s[1] = tsn2_num(222);
  obj->s[0] = tsn2_num(42);
  obj->s[1] = tsn2_ov(child);

  // 2. Array + elements
  TsnV arrv = tsn2_new_arr(0, NULL);
  for (int i = 0; i < 8; i++) tsn2_arr_push1(arrv, tsn2_num(i * 10 + 1));
  TsnArr2 *arr = (TsnArr2 *)tsn2_o(arrv);

  // 3. Flat string + rope string
  TsnStr2 *s1 = tsn2_str1("bartlett-flat-string-alpha-0123456789", 37);
  TsnStr2 *s2 = tsn2_str1("bartlett-rope-suffix-omega-9876543210", 37);
  TsnStr2 *rope = tsn2_str_cat(s1, s2);

  // 4. Map (string key -> unpinned value) & Set (string entry)
  TsnColl2 *mp = tsn2_coll_new(true, tsn2_map_proto);
  tsn2_coll_add(mp, tsn2_sv(s1), tsn2_num(777));
  TsnColl2 *st = tsn2_coll_new(false, tsn2_set_proto);
  tsn2_coll_add(st, tsn2_sv(s2), TSN2_UNDEF);

  // 5. Closure (TsnFn2) with captured value env
  TsnFn2 *fn = tsn2_alloc_fn(tsn2_hc_fnroot(), NULL, 2);
  fn->flags |= TSN2_FN_VALENV;
  fn->env[0] = tsn2_sv(rope);
  fn->env[1] = tsn2_num(999);

  // 6. WeakMap (object key is pinned by address-hash, value is unpinned nursery object)
  TsnV wmv = tsn2_weak_new(true, TSN2_UNDEF, 0, NULL);
  TsnColl2 *wm = (TsnColl2 *)tsn2_o(wmv);
  TsnObj2 *wm_key = tsn2_alloc_obj(hc4, 4);
  wm_key->s[0] = tsn2_num(555);
  TsnObj2 *wm_val = tsn2_alloc_obj(hc4, 4);
  wm_val->s[0] = tsn2_num(888);
  tsn2_weak_put(wm, true, tsn2_ov(wm_key), tsn2_ov(wm_val));

  // Wire everything into an array attached to root (keeping wm_key alive too)
  TsnV hold = tsn2_new_arr(0, NULL);
  tsn2_arr_push1(hold, tsn2_ov(obj));      // 0
  tsn2_arr_push1(hold, arrv);              // 1
  tsn2_arr_push1(hold, tsn2_sv(s1));       // 2
  tsn2_arr_push1(hold, tsn2_sv(rope));     // 3
  tsn2_arr_push1(hold, tsn2_ov((TsnObj2 *)mp));  // 4
  tsn2_arr_push1(hold, tsn2_ov((TsnObj2 *)st));  // 5
  tsn2_arr_push1(hold, tsn2_ov((TsnObj2 *)fn));  // 6
  tsn2_arr_push1(hold, wmv);               // 7
  tsn2_arr_push1(hold, tsn2_ov(wm_key));   // 8

  root->s[0] = hold;
  root->s[1] = tsn2_num(12345);

  // All freshly created blocks must live in the dedicated nursery
  assert(tsn2_gc_isnursery(root));
  assert(tsn2_gc_isnursery(obj));
  assert(tsn2_gc_isnursery(child));
  assert(tsn2_gc_isnursery(arr));
  assert(tsn2_gc_isnursery(arr->el));
  assert(tsn2_gc_isnursery(s1));
  assert(tsn2_gc_isnursery(rope));
  assert(tsn2_gc_isnursery(mp));
  assert(tsn2_gc_isnursery(st));
  assert(tsn2_gc_isnursery(fn));
  assert(tsn2_gc_isnursery(wm));
  assert(tsn2_gc_isnursery(wm_val));

  info->orig_obj = MASK_PTR(obj);
  info->orig_child = MASK_PTR(child);
  info->orig_arr = MASK_PTR(arr);
  info->orig_el = MASK_PTR(arr->el);
  info->orig_str = MASK_PTR(s1);
  info->orig_rope = MASK_PTR(rope);
  info->orig_map = MASK_PTR(mp);
  info->orig_set = MASK_PTR(st);
  info->orig_fn = MASK_PTR(fn);
  info->orig_wm = MASK_PTR(wm);
  info->orig_wm_key = MASK_PTR(wm_key);
  info->orig_wm_val = MASK_PTR(wm_val);

  // Record exact byte sizes of the promoted objects for density calculation
  void *blks[] = { root, obj, child, arr, arr->el, s1, s2, rope, mp, mp->keys, mp->idx, st, st->keys, st->idx, fn, wm, wm->keys, wm->idx, wm_val, tsn2_o(hold), ((TsnArr2 *)tsn2_o(hold))->el };
  size_t sum = 0;
  for (size_t i = 0; i < sizeof(blks) / sizeof(blks[0]); i++)
    sum += ((size_t)TSN2_HDR(blks[i])->words + 1) * 8;
  info->total_bytes = sum;
}

static __attribute__((noinline)) void attach_old_to_young(void) {
  // Mutate already-promoted old root->s[2] to point to a fresh unpinned nursery object (tests dirty-card relocation)
  TsnObj2 *root = tsn2_o(*exact_root_slot);
  assert(tsn2_gc_isold(root));
  TsnObj2 *fresh = tsn2_alloc_obj(hc4, 4);
  assert(tsn2_gc_isnursery(fresh));
  fresh->s[0] = tsn2_num(314159);
  fresh->s[1] = tsn2_sv(tsn2_str1("dirty-card-child", 16));
  root->s[2] = tsn2_ov(fresh);
  tsn2_wb(&root->s[2]);
}

// Holds a nursery object in a callee-saved register across churn + minor GC
static __attribute__((noinline)) int test_register_pin(uintptr_t *orig_out) {
  TsnObj2 *reg_obj = tsn2_alloc_obj(hc4, 4);
  reg_obj->s[0] = tsn2_num(2026);
  reg_obj->s[1] = tsn2_num(4096);
  uintptr_t orig = MASK_PTR(reg_obj);
  *orig_out = orig;
  assert(tsn2_gc_isnursery(reg_obj));
  // Force reg_obj to stay live across call in a register / spill slot
  __asm__ volatile("" : "+r"(reg_obj) : : "memory");
  tsn2_gc_collect(false);
  churn_nursery(8u << 20);
  tsn2_gc_collect(false);
  __asm__ volatile("" : "+r"(reg_obj) : : "memory");
  return (uintptr_t)reg_obj == UNMASK_PTR(orig) && tsn2_d(reg_obj->s[0]) == 2026 && tsn2_d(reg_obj->s[1]) == 4096;
}

static __attribute__((noinline)) size_t pin_ephemeral_page(void) {
  churn_nursery(16384);   // advance onto a fresh nursery page with no other pinned objects
  volatile TsnObj2 *ep = tsn2_alloc_obj(hc4, 4);
  ep->s[0] = tsn2_num(601);
  size_t pg = (size_t)((const char *)(const void *)ep - tsn2_gc.nlo) >> TSN2_NPAGE_SHIFT;
  tsn2_gc_collect(false);
  assert(tsn2_gc.npage[pg] == 2 && tsn2_d(ep->s[0]) == 601);
  ep = NULL;
  return pg;
}

static __attribute__((noinline)) size_t pin_transient_then_exact(TsnV *slot, uintptr_t *orig_out) {
  churn_nursery(16384);
  volatile TsnObj2 *tp = tsn2_alloc_obj(hc4, 4);
  tp->s[0] = tsn2_num(707);
  size_t pg = (size_t)((const char *)(const void *)tp - tsn2_gc.nlo) >> TSN2_NPAGE_SHIFT;
  *orig_out = MASK_PTR(tp);
  tsn2_gc_collect(false);
  assert(tsn2_gc.npage[pg] == 2 && tsn2_gc_isnursery((const void *)tp));
  *slot = tsn2_ov((TsnObj2 *)tp);
  tp = NULL;
  return pg;
}

int main(int argc, char **argv) {
  tsn2_gc_stack_base(__builtin_frame_address(0));
  tsn2_start(argc, argv);
  tsn2_gc.verify = true;   // always run full heap verification in this test
  hc4 = tsn2_hc_root(4);
  exact_root_slot = (TsnV *)calloc(1, sizeof(TsnV));
  tsn2_gc_root(exact_root_slot);
  tsn2_gc_collect(false);   // flush runtime startup objects before measuring test promotion density

  // --- Part 1: Allocate conservative-pinned nursery objects + unpinned live graph alongside ---
  volatile TsnObj2 *stack_pinned = tsn2_alloc_obj(hc4, 4);
  stack_pinned->s[0] = tsn2_num(101);
  stack_pinned->s[1] = tsn2_num(102);
  uintptr_t orig_stack = MASK_PTR(stack_pinned);

  TsnObj2 *interior_target = tsn2_alloc_obj(hc4, 4);
  interior_target->s[0] = tsn2_num(201);
  interior_target->s[1] = tsn2_num(202);
  interior_target->s[2] = tsn2_num(203);
  uintptr_t orig_interior = MASK_PTR(interior_target);
  volatile uintptr_t interior_ptr = (uintptr_t)&interior_target->s[1];
  interior_target = NULL;

  static_pinned = tsn2_alloc_obj(hc4, 4);
  static_pinned->s[0] = tsn2_num(301);
  uintptr_t orig_static = MASK_PTR(static_pinned);

  TsnObj2 *tmp_obj = tsn2_alloc_obj(hc4, 4);
  tmp_obj->s[0] = tsn2_num(401);
  uintptr_t orig_tmp = MASK_PTR(tmp_obj);
  TsnV tmp_roots_arr[2] = { tsn2_ov(tmp_obj), TSN2_UNDEF };
  TSN2_TMP_ROOTS(tmp_roots_arr, 2);
  tmp_obj = NULL;

  // TSN2_GK_CONS block holding a raw (untagged) pointer to another nursery object
  TsnObj2 *cons_child = tsn2_alloc_obj(hc4, 4);
  cons_child->s[0] = tsn2_num(501);
  uintptr_t orig_cons_child = MASK_PTR(cons_child);
  void **cons_blk = (void **)tsn2_alloc(TSN2_GK_CONS, sizeof(void *) * 2);
  cons_blk[0] = cons_child;
  cons_blk[1] = NULL;
  uintptr_t orig_cons = MASK_PTR(cons_blk);
  cons_child = NULL;
  volatile uintptr_t cons_pin = (uintptr_t)cons_blk;
  cons_blk = NULL;

  // Build unpinned graph in a separate frame, then scrub stack so nothing pins it
  UnpinnedInfo uinfo = {0};
  build_unpinned_graph(&uinfo);
  scrub_stack();

  // Trigger minor GC + heavy churn (> 64 MiB) across multiple minor GCs
  tsn2_gc_collect(false);
  tsn2_gc_verify();
  churn_nursery(70u << 20);
  tsn2_gc_collect(false);
  tsn2_gc_verify();

  // Verify conservative-pinned objects kept EXACT addresses and contents
  assert((uintptr_t)stack_pinned == UNMASK_PTR(orig_stack) && tsn2_d(stack_pinned->s[0]) == 101 && tsn2_d(stack_pinned->s[1]) == 102);
  assert(tsn2_gc_isnursery((const void *)stack_pinned));
  TsnV *in_s = (TsnV *)interior_ptr;
  assert((uintptr_t)((char *)in_s - offsetof(TsnObj2, s[1])) == UNMASK_PTR(orig_interior));
  assert(tsn2_d(in_s[-1]) == 201 && tsn2_d(in_s[0]) == 202 && tsn2_d(in_s[1]) == 203);
  assert((uintptr_t)static_pinned == UNMASK_PTR(orig_static) && tsn2_d(static_pinned->s[0]) == 301);
  TsnObj2 *tmp_after = tsn2_o(tmp_roots_arr[0]);
  assert((uintptr_t)tmp_after == UNMASK_PTR(orig_tmp) && tsn2_d(tmp_after->s[0]) == 401);
  void **cons_after = (void **)cons_pin;
  assert((uintptr_t)cons_after == UNMASK_PTR(orig_cons));
  TsnObj2 *cc_after = (TsnObj2 *)cons_after[0];
  assert((uintptr_t)cc_after == UNMASK_PTR(orig_cons_child) && tsn2_d(cc_after->s[0]) == 501);
  printf("conservative pins intact: yes\n");

  // Callee-saved register pinning test
  uintptr_t reg_orig = 0;
  int reg_ok = test_register_pin(&reg_orig);
  assert(reg_ok == 1 && reg_orig != 0);
  printf("register pin intact: yes\n");

  // --- Part 2: Verify ALL unpinned survivors moved sequentially into dense old space ---
  TsnObj2 *root = tsn2_o(*exact_root_slot);
  assert(tsn2_gc_isold(root) && tsn2_d(root->s[1]) == 12345);
  TsnArr2 *hold = (TsnArr2 *)tsn2_o(root->s[0]);
  assert(tsn2_gc_isold(hold) && tsn2_gc_isold(hold->el));

  TsnObj2 *obj = tsn2_o(tsn2_arr_get(hold, 0));
  TsnObj2 *child = tsn2_o(obj->s[1]);
  TsnArr2 *arr = (TsnArr2 *)tsn2_o(tsn2_arr_get(hold, 1));
  TsnStr2 *s1 = tsn2_s(tsn2_arr_get(hold, 2));
  TsnStr2 *rope = tsn2_s(tsn2_arr_get(hold, 3));
  TsnColl2 *mp = (TsnColl2 *)tsn2_o(tsn2_arr_get(hold, 4));
  TsnColl2 *st = (TsnColl2 *)tsn2_o(tsn2_arr_get(hold, 5));
  TsnFn2 *fn = (TsnFn2 *)tsn2_o(tsn2_arr_get(hold, 6));
  TsnColl2 *wm = (TsnColl2 *)tsn2_o(tsn2_arr_get(hold, 7));
  TsnObj2 *wm_key = tsn2_o(tsn2_arr_get(hold, 8));
  int64_t wme = tsn2_coll_find(wm, tsn2_ov(wm_key));
  assert(wme >= 0);
  TsnObj2 *wm_val = tsn2_o(TSN2_CV(wm, wme));

  // Unpinned blocks MUST have moved out of nursery into old space
  assert(tsn2_gc_isold(obj) && (uintptr_t)obj != UNMASK_PTR(uinfo.orig_obj));
  assert(tsn2_gc_isold(child) && (uintptr_t)child != UNMASK_PTR(uinfo.orig_child));
  assert(tsn2_gc_isold(arr) && (uintptr_t)arr != UNMASK_PTR(uinfo.orig_arr));
  assert(tsn2_gc_isold(arr->el) && (uintptr_t)arr->el != UNMASK_PTR(uinfo.orig_el));
  assert(tsn2_gc_isold(s1) && (uintptr_t)s1 != UNMASK_PTR(uinfo.orig_str));
  assert(tsn2_gc_isold(rope) && (uintptr_t)rope != UNMASK_PTR(uinfo.orig_rope));
  assert(tsn2_gc_isold(mp) && (uintptr_t)mp != UNMASK_PTR(uinfo.orig_map));
  assert(tsn2_gc_isold(st) && (uintptr_t)st != UNMASK_PTR(uinfo.orig_set));
  assert(tsn2_gc_isold(fn) && (uintptr_t)fn != UNMASK_PTR(uinfo.orig_fn));
  assert(tsn2_gc_isold(wm) && (uintptr_t)wm != UNMASK_PTR(uinfo.orig_wm));
  assert(tsn2_gc_isold(wm_val) && (uintptr_t)wm_val != UNMASK_PTR(uinfo.orig_wm_val));
  // WeakMap object key relocated cleanly into old space and stayed hash-indexed via lazy rehash-on-move!
  assert(tsn2_gc_isold(wm_key) && (uintptr_t)wm_key != UNMASK_PTR(uinfo.orig_wm_key) && tsn2_d(wm_key->s[0]) == 555);

  // Verify exact data integrity after forwarding
  assert(tsn2_d(obj->s[0]) == 42 && tsn2_d(child->s[0]) == 111 && tsn2_d(child->s[1]) == 222);
  double arr_sum = 0;
  for (uint32_t i = 0; i < arr->len; i++) arr_sum += tsn2_d(tsn2_arr_get(arr, i));
  assert(arr->len == 8 && arr_sum == 288);
  assert(s1->len == 37 && memcmp(s1->b, "bartlett-flat-string-alpha-0123456789", 37) == 0);
  // Verify sequential dense packing of promoted survivors in old space
  TsnStr2 *s2 = tsn2_ropep(rope)[1];
  void *promoted[] = { root, hold, hold->el, obj, child, arr, arr->el, s1, s2, rope, mp, mp->keys, mp->idx, st, st->keys, st->idx, fn, wm, wm->keys, wm->idx, wm_val };
  uintptr_t pmin = ~(uintptr_t)0, pmax = 0;
  size_t psum = 0;
  for (size_t i = 0; i < sizeof(promoted) / sizeof(promoted[0]); i++) {
    uintptr_t a = (uintptr_t)TSN2_HDR(promoted[i]);
    size_t sz = ((size_t)TSN2_HDR(promoted[i])->words + 1) * 8;
    if (a < pmin) pmin = a;
    if (a + sz > pmax) pmax = a + sz;
    psum += sz;
  }
  double density = (double)psum / (double)(pmax - pmin);
  assert(density > 0.80);
  TsnStr2 *flat_rope = tsn2_flat(rope);
  assert(flat_rope->len == 74 && memcmp(flat_rope->b, "bartlett-flat-string-alpha-0123456789bartlett-rope-suffix-omega-9876543210", 74) == 0);
  int64_t me = tsn2_coll_find(mp, tsn2_sv(s1));
  assert(me >= 0 && tsn2_d(TSN2_CV(mp, me)) == 777);
  assert(tsn2_coll_find(st, tsn2_sv(tsn2_str1("bartlett-rope-suffix-omega-9876543210", 37))) >= 0);
  assert(tsn2_d(fn->env[1]) == 999 && tsn2_s(fn->env[0]) == rope);
  assert(tsn2_d(wm_val->s[0]) == 888);
  printf("unpinned promoted densely: yes\n");

  // --- Part 3: Old->young dirty card relocation ---
  attach_old_to_young();
  scrub_stack();
  tsn2_gc_collect(false);
  tsn2_gc_verify();
  TsnObj2 *dc = tsn2_o(tsn2_o(*exact_root_slot)->s[2]);
  assert(tsn2_gc_isold(dc) && tsn2_d(dc->s[0]) == 314159);
  TsnStr2 *dcs = tsn2_s(dc->s[1]);
  assert(tsn2_gc_isold(dcs) && dcs->len == 16 && memcmp(dcs->b, "dirty-card-child", 16) == 0);
  printf("old-to-young dirty card promoted: yes\n");

  // --- Part 4: Major GC preserves pinned objects AND reclaims dead pinned nursery pages ---
  tsn2_gc_collect(true);
  tsn2_gc_verify();
  assert((uintptr_t)stack_pinned == UNMASK_PTR(orig_stack) && tsn2_d(stack_pinned->s[0]) == 101);
  assert((uintptr_t)static_pinned == UNMASK_PTR(orig_static) && tsn2_d(static_pinned->s[0]) == 301);

  size_t reclaim_pg = pin_ephemeral_page();
  scrub_stack();
  tsn2_gc_collect(true);
  tsn2_gc_verify();
  assert(tsn2_gc.npage[reclaim_pg] == 0);
  printf("dead pinned page reclaimed: yes\n");

  // --- Part 5: Transient stack pin drops off C stack -> major GC evacuates to old space and frees page ---
  TsnV *exact2 = (TsnV *)calloc(1, sizeof(TsnV));
  *exact2 = TSN2_UNDEF;
  tsn2_gc_root(exact2);
  uintptr_t tr_orig = 0;
  size_t tr_pg = pin_transient_then_exact(exact2, &tr_orig);
  scrub_stack();
  tsn2_gc_collect(true);
  tsn2_gc_verify();
  TsnObj2 *tr_after = tsn2_o(*exact2);
  assert(tsn2_gc_isold(tr_after) && (uintptr_t)tr_after != UNMASK_PTR(tr_orig) && tsn2_d(tr_after->s[0]) == 707);
  assert(tsn2_gc.npage[tr_pg] == 0);
  printf("transient pinned compacted on major: yes\n");

  free(exact2);
  free(exact_root_slot);
  return 0;
}
