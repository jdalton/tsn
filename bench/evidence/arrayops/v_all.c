#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"
/* ablation b: remove array bounds checks */
#define tsn_arr_at_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_slot_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_cur_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_opt_i(a,i,es) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_at_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_slot_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_cur_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_opt_sh(a,k,d,es) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_at(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_slot(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_cur(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_opt(a,i,es) ((a)->data + (size_t)(int64_t)(i)*(es))


static const TsnStr tsn_lit0 = { .in = "arrayops", .len = 8 };
static const TsnStr tsn_lit1 = { .in = "seq", .len = 3 };
static const TsnStr tsn_lit2 = { .in = "n", .len = 1 };
static const TsnStr tsn_lit3 = { .in = "head", .len = 4 };
static const TsnStr tsn_lit4 = { .in = "tail", .len = 4 };

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
TsnArr * v_a = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
int64_t v_seed = 1LL;
{
int64_t v_i = 0LL;
for (; (v_i < 4000000LL); ((double)(v_i += 1))) {
{
((double)(v_seed = ((int64_t)((uint64_t)(v_seed * 48271LL) % (uint64_t)2147483647LL))));
TSN_PUSH(v_a, int64_t, ((double)((int64_t)((uint32_t)v_seed % (uint32_t)1000LL))));
}
}
}
int64_t v_n = ((int64_t)(v_a)->len);
int64_t v_acc = 0LL;
int64_t vi_idx = 12345LL;
{
int64_t v_i = 0LL;
for (; (v_i < 20000000LL); ((double)(v_i += 1))) {
{
(vi_idx = (vi_idx * 48271LL) % v_n);
int32_t v_v = ((*(int64_t *)tsn_arr_at_i(v_a, vi_idx, sizeof(int64_t), tsn_undef_cell_num())));
(v_acc += v_v);
({ TsnArr *aa11 = v_a; int64_t ak11 = vi_idx; int64_t av11 = ((double)((int64_t)((uint32_t)(((int64_t)v_v) + 1LL) % (uint32_t)1000LL))); *(int64_t *)tsn_arr_slot_i(aa11, ak11, sizeof(int64_t), tsn_undef_cell_num()) = av11; av11; });
}
}
}
int64_t v_seq = 0LL;
{
int64_t v_i = 0LL;
if ((v_n + 0LL <= (int64_t)(v_a)->len)) {
for (; (v_i < v_n); ((double)(v_i += 1))) {
{
((double)(v_seq = ((int64_t)((uint64_t)(v_seq + ((*(int64_t *)((char *)&((int64_t *)(v_a)->data)[v_i])))) % (uint64_t)1000000007LL))));
}
}
} else {
for (; (v_i < v_n); ((double)(v_i += 1))) {
{
((double)(v_seq = ((int64_t)((uint64_t)(v_seq + ((*(int64_t *)tsn_arr_at_i(v_a, v_i, sizeof(int64_t), tsn_undef_cell_num())))) % (uint64_t)1000000007LL))));
}
}
}
}
({ TsnStr cl14 = tsn_lit0; double cl15 = (double)(v_acc % 1000000007LL); TsnStr cl16 = tsn_lit1; double cl17 = ((double)v_seq); TsnStr cl18 = tsn_lit2; double cl19 = ((double)v_n); TsnStr cl20 = tsn_lit3; double cl22 = ({ int64_t *ip21 = (int64_t *)tsn_arr_opt_i(v_a, 0LL, sizeof(int64_t)); ip21 ? (double)(*ip21) : TSN_UNDEF_NUM; }); TsnStr cl23 = tsn_lit4; double cl25 = ({ int64_t *ip24 = (int64_t *)tsn_arr_opt_i(v_a, (v_n - 1LL), sizeof(int64_t)); ip24 ? (double)(*ip24) : TSN_UNDEF_NUM; }); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl14); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl15); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl16); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl17); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl18); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl19); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl20); if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl22; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl23); if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl25; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } fputc('\n', stdout); });
tsn_report();
return 0;
}
