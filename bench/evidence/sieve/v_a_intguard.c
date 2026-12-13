#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"
/* ablation a: remove the ±2^50 check on integer variables */
#define tsn_poschk(x,n,l) (x)


static const TsnStr tsn_lit0 = { .in = "sieve", .len = 5 };

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
int32_t v_N = 15000000LL;
TsnArr * v_comp = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
TSN_PUSH(v_comp, bool, false);
}
}
int64_t v_count = 0LL;
int64_t v_sum = 0LL;
{
int64_t v_i = 2LL;
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
if ((!({ uint8_t to_ = ({ bool *ip4 = (bool *)tsn_arr_opt_i(v_comp, v_i, sizeof(bool)); ip4 ? ((uint8_t)((*ip4))) : ((uint8_t)2); }); !tsn_nil_bool(to_) && ((to_) == 1); }))) {
{
((double)(v_count += 1));
((double)(v_sum = ((int64_t)((uint64_t)(v_sum + v_i) % (uint64_t)1000000007LL))));
{
int64_t v_j = (v_i * 2LL);
if ((((int64_t)v_N) + 0LL <= (int64_t)(v_comp)->len)) {
for (; (v_j < ((int64_t)v_N)); ((double)(v_j = v_j + v_i))) {
{
({ TsnArr *aa5 = v_comp; double ai5 = ((double)v_j); int64_t ak5 = v_j; bool av5 = true; *(bool *)((char *)&((bool *)aa5->data)[ak5]) = av5; av5; });
}
}
} else {
for (; (v_j < ((int64_t)v_N)); ((double)(v_j = v_j + v_i))) {
{
({ TsnArr *aa6 = v_comp; double ai6 = ((double)v_j); int64_t ak6 = v_j; bool av6 = true; *(bool *)tsn_arr_slot_i(aa6, ak6, sizeof(bool), tsn_undef_cell_bool()) = av6; av6; });
}
}
}
}
}
}
}
}
}
int64_t v_spot = 0LL;
{
int64_t v_i = (((int64_t)v_N) - 1000LL);
if ((((int64_t)v_N) + 0LL <= (int64_t)(v_comp)->len)) {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
if ((*(bool *)((char *)&((bool *)(v_comp)->data)[v_i]))) {
((double)(v_spot += 1));
}
}
}
} else {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
if (({ uint8_t to_ = ({ bool *ip8 = (bool *)tsn_arr_opt_i(v_comp, v_i, sizeof(bool)); ip8 ? ((uint8_t)((*ip8))) : ((uint8_t)2); }); !tsn_nil_bool(to_) && ((to_) == 1); })) {
((double)(v_spot += 1));
}
}
}
}
}
({ TsnStr cl9 = tsn_lit0; double cl10 = ((double)v_count); double cl11 = ((double)v_sum); double cl12 = ((double)v_N); double cl13 = ((double)v_spot); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl9); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl10); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl11); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl12); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl13); fputc('\n', stdout); });
tsn_report();
return 0;
}
