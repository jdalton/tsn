#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_rt.h"

static const TsnStr tsn_lit0 = { .in = "vm", .len = 2 };
static TsnArr * v_prog;
static double f_run(TsnArr * v_prog, double v_rounds);

static double f_run(TsnArr * v_prog, double v_rounds) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_st = ({ TsnArr *a1 = tsn_arr_new(0); a1; });
{
int64_t v_k = 0LL;
for (; (v_k < 8LL); ((double)(v_k += 1))) {
TSN_PUSH(v_st, double, 0.0);
}
}
TsnArr * v_mem = ({ TsnArr *a3 = tsn_arr_new(0); a3; });
{
int64_t v_k = 0LL;
for (; (v_k < 4LL); ((double)(v_k += 1))) {
TSN_PUSH(v_mem, double, 0.0);
}
}
double v_total = 0.0;
{
int64_t v_r = 0LL;
for (; (((double)v_r) < v_rounds); ((double)(v_r += (v_r < 9007199254740992LL)))) {
{
double v_sp = 0.0;
double v_pc = 0.0;
while ((v_pc < ((double)(v_prog)->len))) {
{
double v_op = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num()));
(v_pc = (v_pc + 1.0));
{ switch (tsn_d2i(v_op)) {
case 0LL: {
{
({ TsnArr *aa8 = v_st; double ai8 = v_sp; double av8 = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot(aa8, ai8, sizeof(double), tsn_undef_cell_num()) = av8; av8; });
(v_pc = (v_pc + 1.0));
(v_sp = (v_sp + 1.0));
break;
}
}
case 1LL: {
{
(v_sp = (v_sp - 1.0));
({ TsnArr *aa10 = v_st; double ai10 = (v_sp - 1.0); double av10 = ((*(double *)tsn_arr_at(v_st, (v_sp - 1.0), sizeof(double), tsn_undef_cell_num())) + (*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot(aa10, ai10, sizeof(double), tsn_undef_cell_num()) = av10; av10; });
break;
}
}
case 2LL: {
{
(v_sp = (v_sp - 1.0));
({ TsnArr *aa13 = v_st; double ai13 = (v_sp - 1.0); double av13 = ((*(double *)tsn_arr_at(v_st, (v_sp - 1.0), sizeof(double), tsn_undef_cell_num())) * (*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot(aa13, ai13, sizeof(double), tsn_undef_cell_num()) = av13; av13; });
break;
}
}
case 3LL: {
{
({ TsnArr *aa16 = v_st; double ai16 = v_sp; double av16 = (*(double *)tsn_arr_at(v_st, (v_sp - 1.0), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot(aa16, ai16, sizeof(double), tsn_undef_cell_num()) = av16; av16; });
(v_sp = (v_sp + 1.0));
break;
}
}
case 4LL: {
{
double v_t = (*(double *)tsn_arr_at(v_st, (v_sp - 1.0), sizeof(double), tsn_undef_cell_num()));
({ TsnArr *aa19 = v_st; double ai19 = (v_sp - 1.0); double av19 = (*(double *)tsn_arr_at(v_st, (v_sp - 2.0), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot(aa19, ai19, sizeof(double), tsn_undef_cell_num()) = av19; av19; });
({ TsnArr *aa21 = v_st; double ai21 = (v_sp - 2.0); double av21 = v_t; *(double *)tsn_arr_slot(aa21, ai21, sizeof(double), tsn_undef_cell_num()) = av21; av21; });
break;
}
}
case 5LL: {
{
(v_sp = (v_sp - 1.0));
break;
}
}
case 6LL: {
{
({ TsnArr *aa22 = v_st; double ai22 = v_sp; double av22 = (*(double *)tsn_arr_at(v_mem, (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot(aa22, ai22, sizeof(double), tsn_undef_cell_num()) = av22; av22; });
(v_pc = (v_pc + 1.0));
(v_sp = (v_sp + 1.0));
break;
}
}
case 7LL: {
{
(v_sp = (v_sp - 1.0));
({ TsnArr *aa26 = v_mem; double ai26 = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); double av26 = (*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot(aa26, ai26, sizeof(double), tsn_undef_cell_num()) = av26; av26; });
(v_pc = (v_pc + 1.0));
break;
}
}
case 8LL: {
{
(v_sp = (v_sp - 1.0));
if ((!({ double ea_ = ({ double *ip28 = (double *)tsn_arr_opt(v_st, v_sp, sizeof(double)); ip28 ? (*ip28) : TSN_UNDEF_NUM; }); double eb_ = 0.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) {
(v_pc = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
}
else {
(v_pc = (v_pc + 1.0));
}
break;
}
}
case 9LL: {
{
(v_sp = (v_sp - 1.0));
({ TsnArr *aa30 = v_st; double ai30 = (v_sp - 1.0); double av30 = ((*(double *)tsn_arr_at(v_st, (v_sp - 1.0), sizeof(double), tsn_undef_cell_num())) - (*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot(aa30, ai30, sizeof(double), tsn_undef_cell_num()) = av30; av30; });
break;
}
}
case 10LL: {
{
(v_pc = ((double)(v_prog)->len));
break;
}
}
case 11LL: {
{
(v_pc = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
break;
}
}
case 12LL: {
{
(v_sp = (v_sp - 2.0));
if (((*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) < (*(double *)tsn_arr_at(v_st, (v_sp + 1.0), sizeof(double), tsn_undef_cell_num())))) {
(v_pc = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
}
else {
(v_pc = (v_pc + 1.0));
}
break;
}
}
case 13LL: {
{
(v_sp = (v_sp - 2.0));
if (((*(double *)tsn_arr_at(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) > (*(double *)tsn_arr_at(v_st, (v_sp + 1.0), sizeof(double), tsn_undef_cell_num())))) {
(v_pc = (*(double *)tsn_arr_at(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
}
else {
(v_pc = (v_pc + 1.0));
}
break;
}
}
default: {
{
(v_pc = ((double)(v_prog)->len));
break;
}
}
} }
}
}
(v_total += (*(double *)tsn_arr_at_i(v_mem, 1LL, sizeof(double), tsn_undef_cell_num())));
}
}
}
{ double tsn_ret = v_total; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

int main(void) {
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
tsn_add_root(&v_prog, sizeof v_prog);
v_prog = ({ TsnArr *a41 = tsn_arr_new(2); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 3.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 4.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 5.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 7.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 7.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 200.0); TSN_PUSH(a41, double, 7.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 7.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 1.0); TSN_PUSH(a41, double, 9.0); TSN_PUSH(a41, double, 7.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 6.0); TSN_PUSH(a41, double, 2.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 0.0); TSN_PUSH(a41, double, 13.0); TSN_PUSH(a41, double, 24.0); TSN_PUSH(a41, double, 10.0); a41; });
({ double sq43 = f_run(v_prog, 30000.0); ({ TsnStr cl42 = tsn_lit0; double cl44 = sq43; int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl42); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl44); fputc('\n', stdout); }); });
tsn_report();
return 0;
}
