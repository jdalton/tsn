#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"
/* ablation a: remove the ±2^50 check on integer variables */
#define tsn_poschk(x,n,l) (x)


static const TsnStr tsn_lit0 = { .in = "acc", .len = 3 };
static const TsnStr tsn_lit1 = { .in = "s", .len = 1 };
static const TsnStr tsn_lit2 = { .in = "x", .len = 1 };

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
int64_t v_x = 1LL;
int64_t v_acc = 0LL;
{
int64_t v_i = 0LL;
for (; (v_i < 20000000LL); ((double)(v_i += 1))) {
{
((double)(v_x = ((int64_t)((uint64_t)(v_x * 48271LL) % (uint64_t)2147483647LL))));
if ((((int64_t)((uint32_t)v_x % (uint32_t)2LL)) == 0LL)) {
((double)(v_acc += 1));
}
}
}
}
int64_t v_s = 0LL;
{
int64_t v_i = 0LL;
for (; (v_i < 20000000LL); ((double)(v_i += 1))) {
{
((double)(v_s = ((int64_t)((uint32_t)((v_s + (v_i * 3LL)) + 7LL) % (uint32_t)999983LL))));
}
}
}
({ TsnStr cl3 = tsn_lit0; double cl4 = ((double)v_acc); TsnStr cl5 = tsn_lit1; double cl6 = ((double)v_s); TsnStr cl7 = tsn_lit2; double cl8 = ((double)v_x); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl3); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl4); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl5); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl6); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl7); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl8); fputc('\n', stdout); });
tsn_report();
return 0;
}
