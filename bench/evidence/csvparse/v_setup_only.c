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
printf("%lld %d\n", (long long)v_len, (int)tsn_s_length(v_chunk));
tsn_report();
return 0;
}
