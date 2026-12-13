#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"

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
(vi_sum = ((vi_sum - vi_num) % 1000000007LL));
}
else {
(vi_sum = ((vi_sum + vi_num) % 1000000007LL));
}
((double)(v_fields += (v_fields < 9007199254740992LL)));
(vi_num = 0LL);
((double)(v_neg = 0LL));
}
}
else {
if ((((int64_t)v_c) == 10LL)) {
{
if ((((int64_t)v_neg) == 1LL)) {
(vi_sum = ((vi_sum - vi_num) % 1000000007LL));
}
else {
(vi_sum = ((vi_sum + vi_num) % 1000000007LL));
}
((double)(v_fields += (v_fields < 9007199254740992LL)));
if ((vi_firstCol == 0LL)) {
(vi_firstCol = vi_num);
}
(vi_checksum = ((vi_checksum + vi_firstCol) % 1000000007LL));
((double)(v_rows += (v_rows < 9007199254740992LL)));
(vi_num = 0LL);
((double)(v_neg = 0LL));
(vi_firstCol = 0LL);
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
(vi_num = ((vi_num * 10LL) + ((((int64_t)v_c) - 48LL))));
}
}
}
}
}
}
}
({ TsnStr cl45 = tsn_lit2; double cl46 = ((double)v_rows); double cl47 = ((double)v_fields); double cl48 = (double)vi_sum; double cl49 = (double)vi_checksum; double cl50 = ((double)v_len); double cl51 = tsn_s_length(v_chunk); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl45); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl46); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl47); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl48); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl49); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl50); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl51); fputc('\n', stdout); });
tsn_report();
return 0;
}
