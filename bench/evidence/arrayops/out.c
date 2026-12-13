#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"

static const TsnStr tsn_lit0 = { .in = "arrayops", .len = 8 };
static const TsnStr tsn_lit1 = { .in = "seq", .len = 3 };
static const TsnStr tsn_lit2 = { .in = "n", .len = 1 };
static const TsnStr tsn_lit3 = { .in = "head", .len = 4 };
static const TsnStr tsn_lit4 = { .in = "tail", .len = 4 };
static TsnArr * v_a;

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
tsn_add_root(&v_a, sizeof v_a);
v_a = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
int64_t v_seed = 1LL;
{
int64_t v_i = 0LL;
for (; (v_i < 4000000LL); ((double)(v_i += 1))) {
{
((double)(v_seed = ((int64_t)((uint64_t)(v_seed * 48271LL) % (uint64_t)2147483647LL))));
TSN_PUSH(v_a, double, ((double)((int64_t)((uint32_t)v_seed % (uint32_t)1000LL))));
}
}
}
int64_t v_n = ((int64_t)(v_a)->len);
double v_acc = 0.0;
double v_idx = 12345.0;
{
int64_t v_i = 0LL;
for (; (v_i < 20000000LL); ((double)(v_i += 1))) {
{
(v_idx = tsn_mod(((v_idx * 48271.0)), ((double)v_n)));
double v_v = (*(double *)tsn_arr_at(v_a, v_idx, sizeof(double), tsn_undef_cell_num()));
(v_acc += v_v);
({ TsnArr *aa5 = v_a; double ai5 = v_idx; double av5 = tsn_mod(((v_v + 1.0)), 1000.0); *(double *)tsn_arr_slot(aa5, ai5, sizeof(double), tsn_undef_cell_num()) = av5; av5; });
}
}
}
double v_seq = 0.0;
{
int64_t v_i = 0LL;
if ((v_n + 0LL <= (int64_t)(v_a)->len)) {
for (; (v_i < v_n); ((double)(v_i += 1))) {
{
(v_seq = tsn_mod(((v_seq + (*(double *)((char *)&((double *)(v_a)->data)[v_i])))), 1000000007.0));
}
}
} else {
for (; (v_i < v_n); ((double)(v_i += 1))) {
{
(v_seq = tsn_mod(((v_seq + (*(double *)tsn_arr_at_i(v_a, v_i, sizeof(double), tsn_undef_cell_num())))), 1000000007.0));
}
}
}
}
({ TsnStr cl8 = tsn_lit0; double cl9 = tsn_mod(v_acc, 1000000007.0); TsnStr cl10 = tsn_lit1; double cl11 = v_seq; TsnStr cl12 = tsn_lit2; double cl13 = ((double)v_n); TsnStr cl14 = tsn_lit3; double cl16 = ({ double *ip15 = (double *)tsn_arr_opt_i(v_a, 0LL, sizeof(double)); ip15 ? (*ip15) : TSN_UNDEF_NUM; }); TsnStr cl17 = tsn_lit4; double cl19 = ({ double *ip18 = (double *)tsn_arr_opt_i(v_a, (v_n - 1LL), sizeof(double)); ip18 ? (*ip18) : TSN_UNDEF_NUM; }); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl8); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl9); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl10); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl11); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl12); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl13); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl14); if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl16; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl17); if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl19; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } fputc('\n', stdout); });
tsn_report();
return 0;
}
