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


struct S0;
struct S0 { double f_id;double f_key; };

static const TsnStr tsn_lit0 = { .in = "quicksort", .len = 9 };

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
int32_t v_N = 800000LL;
TsnArr * v_items = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
int64_t v_seed = 12345LL;
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
((double)(v_seed = ((int64_t)((uint64_t)(v_seed * 48271LL) % (uint64_t)2147483647LL))));
TSN_PUSH(v_items, struct S0, ({ struct S0 o3; o3.f_id = ((double)v_i); o3.f_key = ((double)((int64_t)((uint32_t)v_seed % (uint32_t)1000000LL))); o3; }));
}
}
}
TsnArr * v_keys = ({ TsnArr *a4 = tsn_arr_new(2); a4; });
TsnArr * v_ids = ({ TsnArr *a5 = tsn_arr_new(2); a5; });
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
TSN_PUSH(v_keys, double, ((*(struct S0 *)tsn_arr_at_i(v_items, v_i, sizeof(struct S0), NULL))).f_key);
TSN_PUSH(v_ids, double, ((*(struct S0 *)tsn_arr_at_i(v_items, v_i, sizeof(struct S0), NULL))).f_id);
}
}
}
TsnArr * v_stack = ({ TsnArr *a9 = tsn_arr_new(2); a9; });
{
int64_t v_k = 0LL;
for (; (v_k < 4096LL); ((double)(v_k += 1))) {
TSN_PUSH(v_stack, double, 0.0);
}
}
int64_t v_top = 0LL;
({ TsnArr *aa11 = v_stack; double ai11 = ((double)v_top); int64_t ak11 = v_top; double av11 = 0.0; *(double *)tsn_arr_slot_i(aa11, ak11, sizeof(double), tsn_undef_cell_num()) = av11; av11; });
((double)(v_top += (v_top < 9007199254740992LL)));
({ TsnArr *aa12 = v_stack; double ai12 = ((double)v_top); int64_t ak12 = v_top; double av12 = ((double)(((int64_t)v_N) - 1LL)); *(double *)tsn_arr_slot_i(aa12, ak12, sizeof(double), tsn_undef_cell_num()) = av12; av12; });
((double)(v_top += (v_top < 9007199254740992LL)));
while ((v_top > 0LL)) {
{
((double)(v_top -= 1));
int32_t v_hi = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_stack, v_top, sizeof(double), tsn_undef_cell_num())));
((double)(v_top -= 1));
int32_t v_lo = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_stack, v_top, sizeof(double), tsn_undef_cell_num())));
if ((((int64_t)v_lo) >= ((int64_t)v_hi))) {
continue;
}
int64_t v_i = ((int64_t)v_lo);
int64_t v_j = ((int64_t)v_hi);
int32_t v_mid = ((int64_t)((uint32_t)(((int64_t)v_lo) + ((int64_t)v_hi)) / (uint32_t)2LL));
int32_t v_a = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_keys, ((int64_t)v_lo), sizeof(double), tsn_undef_cell_num())));
int32_t v_b = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_keys, ((int64_t)v_mid), sizeof(double), tsn_undef_cell_num())));
int32_t v_c = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_keys, ((int64_t)v_hi), sizeof(double), tsn_undef_cell_num())));
int32_t v_pivot = ((int64_t)v_a);
if ((((((int64_t)v_a) <= ((int64_t)v_b)) && (((int64_t)v_b) <= ((int64_t)v_c))) || ((((int64_t)v_c) <= ((int64_t)v_b)) && (((int64_t)v_b) <= ((int64_t)v_a))))) {
((double)(v_pivot = ((int64_t)v_b)));
}
else {
if ((((((int64_t)v_b) <= ((int64_t)v_a)) && (((int64_t)v_a) <= ((int64_t)v_c))) || ((((int64_t)v_c) <= ((int64_t)v_a)) && (((int64_t)v_a) <= ((int64_t)v_b))))) {
((double)(v_pivot = ((int64_t)v_a)));
}
else {
((double)(v_pivot = ((int64_t)v_c)));
}
}
while ((v_i <= v_j)) {
{
while (((*(double *)tsn_arr_at_i(v_keys, v_i, sizeof(double), tsn_undef_cell_num())) < ((double)v_pivot))) {
((double)(v_i += 1));
}
while (((*(double *)tsn_arr_at_i(v_keys, v_j, sizeof(double), tsn_undef_cell_num())) > ((double)v_pivot))) {
((double)(v_j -= 1));
}
if ((v_i <= v_j)) {
{
int32_t v_tk = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_keys, v_i, sizeof(double), tsn_undef_cell_num())));
({ TsnArr *aa21 = v_keys; double ai21 = ((double)v_i); int64_t ak21 = v_i; double av21 = (*(double *)tsn_arr_at_i(v_keys, v_j, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa21, ak21, sizeof(double), tsn_undef_cell_num()) = av21; av21; });
({ TsnArr *aa23 = v_keys; double ai23 = ((double)v_j); int64_t ak23 = v_j; double av23 = ((double)v_tk); *(double *)tsn_arr_slot_i(aa23, ak23, sizeof(double), tsn_undef_cell_num()) = av23; av23; });
int32_t v_ti = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_ids, v_i, sizeof(double), tsn_undef_cell_num())));
({ TsnArr *aa25 = v_ids; double ai25 = ((double)v_i); int64_t ak25 = v_i; double av25 = (*(double *)tsn_arr_at_i(v_ids, v_j, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa25, ak25, sizeof(double), tsn_undef_cell_num()) = av25; av25; });
({ TsnArr *aa27 = v_ids; double ai27 = ((double)v_j); int64_t ak27 = v_j; double av27 = ((double)v_ti); *(double *)tsn_arr_slot_i(aa27, ak27, sizeof(double), tsn_undef_cell_num()) = av27; av27; });
((double)(v_i += 1));
((double)(v_j -= 1));
}
}
}
}
if ((((int64_t)v_lo) < v_j)) {
{
({ TsnArr *aa28 = v_stack; double ai28 = ((double)v_top); int64_t ak28 = v_top; double av28 = ((double)v_lo); *(double *)tsn_arr_slot_i(aa28, ak28, sizeof(double), tsn_undef_cell_num()) = av28; av28; });
((double)(v_top += (v_top < 9007199254740992LL)));
({ TsnArr *aa29 = v_stack; double ai29 = ((double)v_top); int64_t ak29 = v_top; double av29 = ((double)v_j); *(double *)tsn_arr_slot_i(aa29, ak29, sizeof(double), tsn_undef_cell_num()) = av29; av29; });
((double)(v_top += (v_top < 9007199254740992LL)));
}
}
if ((v_i < ((int64_t)v_hi))) {
{
({ TsnArr *aa30 = v_stack; double ai30 = ((double)v_top); int64_t ak30 = v_top; double av30 = ((double)v_i); *(double *)tsn_arr_slot_i(aa30, ak30, sizeof(double), tsn_undef_cell_num()) = av30; av30; });
((double)(v_top += (v_top < 9007199254740992LL)));
({ TsnArr *aa31 = v_stack; double ai31 = ((double)v_top); int64_t ak31 = v_top; double av31 = ((double)v_hi); *(double *)tsn_arr_slot_i(aa31, ak31, sizeof(double), tsn_undef_cell_num()) = av31; av31; });
((double)(v_top += (v_top < 9007199254740992LL)));
}
}
}
}
bool v_sorted = true;
int64_t v_checksum = 0LL;
{
int64_t v_i = 1LL;
if ((((int64_t)v_N) + 0LL <= (int64_t)(v_keys)->len) && (((int64_t)v_N) + -1LL <= (int64_t)(v_keys)->len)) {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
if (((*(double *)((char *)&((double *)(v_keys)->data)[v_i])) < (*(double *)((char *)&((double *)(v_keys)->data)[(v_i - 1LL)])))) {
(v_sorted = false);
}
}
}
} else {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
if (((*(double *)tsn_arr_at_i(v_keys, v_i, sizeof(double), tsn_undef_cell_num())) < (*(double *)tsn_arr_at_i(v_keys, (v_i - 1LL), sizeof(double), tsn_undef_cell_num())))) {
(v_sorted = false);
}
}
}
}
}
{
int64_t v_i = 0LL;
if ((((int64_t)v_N) + 0LL <= (int64_t)(v_keys)->len)) {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
((double)(v_checksum = ((int64_t)((uint64_t)(v_checksum + (tsn_f2i_elem((*(double *)((char *)&((double *)(v_keys)->data)[v_i]))) * (((int64_t)((uint32_t)v_i % (uint32_t)97LL)) + 1LL))) % (uint64_t)1000000007LL))));
}
}
} else {
for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
{
((double)(v_checksum = ((int64_t)((uint64_t)(v_checksum + (tsn_f2i_elem((*(double *)tsn_arr_at_i(v_keys, v_i, sizeof(double), tsn_undef_cell_num()))) * (((int64_t)((uint32_t)v_i % (uint32_t)97LL)) + 1LL))) % (uint64_t)1000000007LL))));
}
}
}
}
({ TsnStr cl38 = tsn_lit0; bool cl39 = v_sorted; double cl41 = ({ double *ip40 = (double *)tsn_arr_opt_i(v_keys, 0LL, sizeof(double)); ip40 ? (*ip40) : TSN_UNDEF_NUM; }); double cl43 = ({ double *ip42 = (double *)tsn_arr_opt_i(v_keys, (((int64_t)v_N) - 1LL), sizeof(double)); ip42 ? (*ip42) : TSN_UNDEF_NUM; }); double cl44 = ((double)v_checksum); double cl45 = ((double)(v_ids)->len); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl38); if (pn_) fputc(' ', stdout); pn_ = 1; fputs((cl39) ? "true" : "false", stdout); if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl41; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } if (pn_) fputc(' ', stdout); pn_ = 1; { double pl_ = cl43; int pk_ = tsn_nil_num(pl_); if (pk_) tsn_print_nil(pk_); else { tsn_print_num(pl_); } } if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl44); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl45); fputc('\n', stdout); });
tsn_report();
return 0;
}
