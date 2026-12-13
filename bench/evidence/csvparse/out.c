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
static TsnArr * v_rowsText;
static TsnStr v_chunk;
static TsnStr v_text;

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
int64_t v_CHUNK_ROWS = 200LL;
int64_t v_COLS = 6LL;
tsn_add_root(&v_rowsText, sizeof v_rowsText);
v_rowsText = ({ TsnArr *a1 = tsn_arr_new(2); a1; });
int64_t v_seed = 7LL;
{
int64_t v_r = 0LL;
for (; (v_r < v_CHUNK_ROWS); ((double)(v_r += 1))) {
{
TsnArr * v_fields = ({ TsnArr *a3 = tsn_arr_new(2); a3; });
{
int64_t v_c = 0LL;
for (; (v_c < v_COLS); ((double)(v_c += 1))) {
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
tsn_add_root(&v_chunk, sizeof v_chunk);
v_chunk = tsn_concat(tsn_join_str(v_rowsText, tsn_lit1), tsn_lit1);
tsn_add_root(&v_text, sizeof v_text);
v_text = tsn_s_repeat(v_chunk, 15000.0);
int64_t v_len = tsn_s_length_i(v_text);
int64_t v_rows = 0LL;
int64_t v_fields = 0LL;
double v_sum = 0.0;
double v_num = 0.0;
int64_t vi_num = 0LL;
int64_t v_neg = 0LL;
double v_firstCol = 0.0;
int64_t vi_firstCol = 0LL;
double v_checksum = 0.0;
{
int64_t v_i = 0LL;
const char *sa5 = tsn_s_adata(&v_text);
for (; (v_i < v_len); ((double)(v_i += 1))) {
{
int64_t v_c = tsn_s_unit_h(sa5, &v_text, v_i);
if ((v_c == 44LL)) {
{
if ((v_neg == 1LL)) {
(v_sum = tsn_mod(((v_sum - v_num)), 1000000007.0));
}
else {
(v_sum = tsn_mod(((v_sum + v_num)), 1000000007.0));
}
((double)(v_fields += (v_fields < 9007199254740992LL)));
({ (v_num = 0.0); vi_num = 0LL; });
((double)(v_neg = 0LL));
}
}
else {
if ((v_c == 10LL)) {
{
if ((v_neg == 1LL)) {
(v_sum = tsn_mod(((v_sum - v_num)), 1000000007.0));
}
else {
(v_sum = tsn_mod(((v_sum + v_num)), 1000000007.0));
}
((double)(v_fields += (v_fields < 9007199254740992LL)));
if ((v_firstCol == 0.0)) {
({ (v_firstCol = v_num); vi_firstCol = vi_num; });
}
(v_checksum = tsn_mod(((v_checksum + v_firstCol)), 1000000007.0));
((double)(v_rows += (v_rows < 9007199254740992LL)));
({ (v_num = 0.0); vi_num = 0LL; });
((double)(v_neg = 0LL));
({ (v_firstCol = 0.0); vi_firstCol = 0LL; });
}
}
else {
if ((v_c == 45LL)) {
{
((double)(v_neg = 1LL));
}
}
else {
{
({ (v_num = ((v_num * 10.0) + (((double)(v_c - 48LL))))); vi_num = tsn_d2s(v_num); });
}
}
}
}
}
}
}
({ TsnStr cl7 = tsn_lit2; double cl8 = ((double)v_rows); double cl9 = ((double)v_fields); double cl10 = v_sum; double cl11 = v_checksum; double cl12 = ((double)v_len); double cl13 = tsn_s_length(v_chunk); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl7); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl8); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl9); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl10); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl11); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl12); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl13); fputc('\n', stdout); });
tsn_report();
return 0;
}
