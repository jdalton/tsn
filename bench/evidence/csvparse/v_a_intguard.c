#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"
/* ablation a: remove the ±2^50 check on integer variables */
#define tsn_poschk(x,n,l) (x)


static const TsnStr tsn_lit0 = { .in = ",", .len = 1 };
static const TsnStr tsn_lit1 = { .in = "\n", .len = 1 };
static const TsnStr tsn_lit2 = { .in = "csvparse", .len = 8 };

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
int32_t v_CHUNK_ROWS = 200LL;
int32_t v_COLS = 6LL;
TsnArr * v_rowsText = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
int64_t v_seed = 7LL;
{
int64_t v_r = 0LL;
for (; (v_r < ((int64_t)v_CHUNK_ROWS)); ((double)(v_r += 1))) {
{
TsnArr * v_fields = ({ TsnArr *a3 = tsn_arr_new(2); a3; });
{
int64_t v_c = 0LL;
for (; (v_c < ((int64_t)v_COLS)); ((double)(v_c += 1))) {
{
((double)(v_seed = ((int64_t)((uint64_t)(v_seed * 48271LL) % (uint64_t)2147483647LL))));
TSN_PUSH(v_fields, TsnStr, tsn_int_str(((int64_t)((uint32_t)v_seed % (uint32_t)10000LL))));
}
}
}
TSN_PUSH(v_rowsText, TsnStr, tsn_join_str(v_fields, tsn_lit0));
tsn_arr_drop(v_fields);
}
}
}
TsnStr v_chunk = tsn_concat(tsn_join_str(v_rowsText, tsn_lit1), tsn_lit1);
TsnStr v_text = tsn_s_repeat(v_chunk, 15000.0);
int64_t v_len = tsn_s_length_i(v_text);
int64_t v_rows = 0LL;
int64_t v_fields = 0LL;
double v_sum = 0.0;
int64_t vi_sum = 0LL;
double v_num = 0.0;
int64_t vi_num = 0LL;
int32_t v_neg = 0LL;
double v_firstCol = 0.0;
int64_t vi_firstCol = 0LL;
double v_checksum = 0.0;
int64_t vi_checksum = 0LL;
{
int64_t v_i = 0LL;
const char *sa5 = tsn_s_adata(&v_text);
for (; (v_i < v_len); ((double)(v_i += 1))) {
{
int32_t v_c = tsn_s_unit_h(sa5, &v_text, v_i);
if ((((int64_t)v_c) == 44LL)) {
{
if ((((int64_t)v_neg) == 1LL)) {
({ int gok7 = 1; uint64_t gbad7 = 0;
int64_t g10 = vi_sum; gbad7 |= (uint64_t)g10 + 9007199254740991ULL;
int64_t g11 = vi_num; gbad7 |= (uint64_t)g11 + 9007199254740991ULL;
int64_t g9 = (int64_t)((uint64_t)g10 - (uint64_t)g11); gbad7 |= (uint64_t)g9 + 9007199254740991ULL;
int64_t g12 = 1000000007LL;
gok7 &= (gbad7 >> 54) == 0; int64_t g8 = (gok7 && g12 != 0) ? g9 % g12 : 0; gok7 &= (g9 >= 0) | (g8 != 0);
if (TSN_RARE(!gok7 | ((gbad7 >> 54) != 0))) { (v_sum = tsn_mod(((v_sum - v_num)), 1000000007.0)); vi_sum = tsn_d2s(v_sum); } else { v_sum = (double)g8; vi_sum = g8; } });
}
else {
({ int gok13 = 1; uint64_t gbad13 = 0;
int64_t g16 = vi_sum; gbad13 |= (uint64_t)g16 + 9007199254740991ULL;
int64_t g17 = vi_num; gbad13 |= (uint64_t)g17 + 9007199254740991ULL;
int64_t g15 = (int64_t)((uint64_t)g16 + (uint64_t)g17); gbad13 |= (uint64_t)g15 + 9007199254740991ULL;
int64_t g18 = 1000000007LL;
gok13 &= (gbad13 >> 54) == 0; int64_t g14 = (gok13 && g18 != 0) ? g15 % g18 : 0; gok13 &= (g15 >= 0) | (g14 != 0);
if (TSN_RARE(!gok13 | ((gbad13 >> 54) != 0))) { (v_sum = tsn_mod(((v_sum + v_num)), 1000000007.0)); vi_sum = tsn_d2s(v_sum); } else { v_sum = (double)g14; vi_sum = g14; } });
}
((double)(v_fields += 1));
({ (v_num = 0.0); vi_num = 0LL; });
((double)(v_neg = 0LL));
}
}
else {
if ((((int64_t)v_c) == 10LL)) {
{
if ((((int64_t)v_neg) == 1LL)) {
({ int gok19 = 1; uint64_t gbad19 = 0;
int64_t g22 = vi_sum; gbad19 |= (uint64_t)g22 + 9007199254740991ULL;
int64_t g23 = vi_num; gbad19 |= (uint64_t)g23 + 9007199254740991ULL;
int64_t g21 = (int64_t)((uint64_t)g22 - (uint64_t)g23); gbad19 |= (uint64_t)g21 + 9007199254740991ULL;
int64_t g24 = 1000000007LL;
gok19 &= (gbad19 >> 54) == 0; int64_t g20 = (gok19 && g24 != 0) ? g21 % g24 : 0; gok19 &= (g21 >= 0) | (g20 != 0);
if (TSN_RARE(!gok19 | ((gbad19 >> 54) != 0))) { (v_sum = tsn_mod(((v_sum - v_num)), 1000000007.0)); vi_sum = tsn_d2s(v_sum); } else { v_sum = (double)g20; vi_sum = g20; } });
}
else {
({ int gok25 = 1; uint64_t gbad25 = 0;
int64_t g28 = vi_sum; gbad25 |= (uint64_t)g28 + 9007199254740991ULL;
int64_t g29 = vi_num; gbad25 |= (uint64_t)g29 + 9007199254740991ULL;
int64_t g27 = (int64_t)((uint64_t)g28 + (uint64_t)g29); gbad25 |= (uint64_t)g27 + 9007199254740991ULL;
int64_t g30 = 1000000007LL;
gok25 &= (gbad25 >> 54) == 0; int64_t g26 = (gok25 && g30 != 0) ? g27 % g30 : 0; gok25 &= (g27 >= 0) | (g26 != 0);
if (TSN_RARE(!gok25 | ((gbad25 >> 54) != 0))) { (v_sum = tsn_mod(((v_sum + v_num)), 1000000007.0)); vi_sum = tsn_d2s(v_sum); } else { v_sum = (double)g26; vi_sum = g26; } });
}
((double)(v_fields += 1));
if ((v_firstCol == 0.0)) {
({ (v_firstCol = v_num); vi_firstCol = vi_num; });
}
({ int gok31 = 1; uint64_t gbad31 = 0;
int64_t g34 = vi_checksum; gbad31 |= (uint64_t)g34 + 9007199254740991ULL;
int64_t g35 = vi_firstCol; gbad31 |= (uint64_t)g35 + 9007199254740991ULL;
int64_t g33 = (int64_t)((uint64_t)g34 + (uint64_t)g35); gbad31 |= (uint64_t)g33 + 9007199254740991ULL;
int64_t g36 = 1000000007LL;
gok31 &= (gbad31 >> 54) == 0; int64_t g32 = (gok31 && g36 != 0) ? g33 % g36 : 0; gok31 &= (g33 >= 0) | (g32 != 0);
if (TSN_RARE(!gok31 | ((gbad31 >> 54) != 0))) { (v_checksum = tsn_mod(((v_checksum + v_firstCol)), 1000000007.0)); vi_checksum = tsn_d2s(v_checksum); } else { v_checksum = (double)g32; vi_checksum = g32; } });
((double)(v_rows += 1));
({ (v_num = 0.0); vi_num = 0LL; });
((double)(v_neg = 0LL));
({ (v_firstCol = 0.0); vi_firstCol = 0LL; });
}
}
else {
if ((((int64_t)v_c) == 45LL)) {
{
((double)(v_neg = 1LL));
}
}
else {
{
({ int gok37 = 1; uint64_t gbad37 = 0;
int64_t g40 = vi_num; gbad37 |= (uint64_t)g40 + 9007199254740991ULL;
int64_t g41 = 10LL;
int64_t g39 = (int64_t)((uint64_t)g40 * (uint64_t)g41); gbad37 |= (uint64_t)g39 + 9007199254740991ULL;
int64_t g43 = ((int64_t)v_c);
int64_t g44 = 48LL;
int64_t g42 = (int64_t)((uint64_t)g43 - (uint64_t)g44);
int64_t g38 = (int64_t)((uint64_t)g39 + (uint64_t)g42); gbad37 |= (uint64_t)g38 + 9007199254740991ULL;
if (TSN_RARE(!gok37 | ((gbad37 >> 54) != 0))) { (v_num = ((v_num * 10.0) + (((double)(((int64_t)v_c) - 48LL))))); vi_num = tsn_d2s(v_num); } else { v_num = (double)g38; vi_num = g38; } });
}
}
}
}
}
}
}
({ TsnStr cl45 = tsn_lit2; double cl46 = ((double)v_rows); double cl47 = ((double)v_fields); double cl48 = v_sum; double cl49 = v_checksum; double cl50 = ((double)v_len); double cl51 = tsn_s_length(v_chunk); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl45); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl46); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl47); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl48); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl49); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl50); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl51); fputc('\n', stdout); });
tsn_report();
return 0;
}
