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


static const TsnStr tsn_lit0 = { .in = "vm", .len = 2 };
static double f_run(TsnArr * v_prog, double v_rounds);
static double fi_run(TsnArr * v_prog, int64_t v_rounds);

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
int64_t v_sp = tsn_poschk(0LL, "sp", 16);
int64_t v_pc = 0LL;
while ((v_pc < ((int64_t)(v_prog)->len))) {
{
int32_t v_op = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
((double)(v_pc += (v_pc < 9007199254740992LL)));
{ switch (((int64_t)v_op)) {
case 0LL: {
{
({ TsnArr *aa8 = v_st; double ai8 = ((double)v_sp); int64_t ak8 = v_sp; double av8 = (*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa8, ak8, sizeof(double), tsn_undef_cell_num()) = av8; av8; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
((double)tsn_poschk((v_sp += 1), "sp", 25));
break;
}
}
case 1LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 29));
({ TsnArr *aa10 = v_st; double ai10 = ((double)(v_sp - 1LL)); int64_t ak10 = (v_sp - 1LL); double av10 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) + (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa10, ak10, sizeof(double), tsn_undef_cell_num()) = av10; av10; });
break;
}
}
case 2LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 34));
({ TsnArr *aa13 = v_st; double ai13 = ((double)(v_sp - 1LL)); int64_t ak13 = (v_sp - 1LL); double av13 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) * (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa13, ak13, sizeof(double), tsn_undef_cell_num()) = av13; av13; });
break;
}
}
case 3LL: {
{
({ TsnArr *aa16 = v_st; double ai16 = ((double)v_sp); int64_t ak16 = v_sp; double av16 = (*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa16, ak16, sizeof(double), tsn_undef_cell_num()) = av16; av16; });
((double)tsn_poschk((v_sp += 1), "sp", 40));
break;
}
}
case 4LL: {
{
double v_t = (*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num()));
({ TsnArr *aa19 = v_st; double ai19 = ((double)(v_sp - 1LL)); int64_t ak19 = (v_sp - 1LL); double av19 = (*(double *)tsn_arr_at_i(v_st, (v_sp - 2LL), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa19, ak19, sizeof(double), tsn_undef_cell_num()) = av19; av19; });
({ TsnArr *aa21 = v_st; double ai21 = ((double)(v_sp - 2LL)); int64_t ak21 = (v_sp - 2LL); double av21 = v_t; *(double *)tsn_arr_slot_i(aa21, ak21, sizeof(double), tsn_undef_cell_num()) = av21; av21; });
break;
}
}
case 5LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 50));
break;
}
}
case 6LL: {
{
({ TsnArr *aa22 = v_st; double ai22 = ((double)v_sp); int64_t ak22 = v_sp; double av22 = (*(double *)tsn_arr_at_i(v_mem, tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num()))), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa22, ak22, sizeof(double), tsn_undef_cell_num()) = av22; av22; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
((double)tsn_poschk((v_sp += 1), "sp", 56));
break;
}
}
case 7LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 60));
({ TsnArr *aa28 = v_mem; double ai28 = (*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); int64_t ak28 = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num()))); double av28 = (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa28, ak28, sizeof(double), tsn_undef_cell_num()) = av28; av28; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
break;
}
}
case 8LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 66));
if ((!({ double ea_ = ({ double *ip31 = (double *)tsn_arr_opt_i(v_st, v_sp, sizeof(double)); ip31 ? (*ip31) : TSN_UNDEF_NUM; }); double eb_ = 0.0; ea_ == eb_; }))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
case 9LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 72));
({ TsnArr *aa33 = v_st; double ai33 = ((double)(v_sp - 1LL)); int64_t ak33 = (v_sp - 1LL); double av33 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) - (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa33, ak33, sizeof(double), tsn_undef_cell_num()) = av33; av33; });
break;
}
}
case 10LL: {
{
((double)(v_pc = ((int64_t)(v_prog)->len)));
break;
}
}
case 11LL: {
{
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
break;
}
}
case 12LL: {
{
((double)tsn_poschk((v_sp = v_sp - 2LL), "sp", 85));
if (((*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) < (*(double *)tsn_arr_at_i(v_st, (v_sp + 1LL), sizeof(double), tsn_undef_cell_num())))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
case 13LL: {
{
((double)tsn_poschk((v_sp = v_sp - 2LL), "sp", 91));
if (((*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) > (*(double *)tsn_arr_at_i(v_st, (v_sp + 1LL), sizeof(double), tsn_undef_cell_num())))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
default: {
{
((double)(v_pc = ((int64_t)(v_prog)->len)));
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

static double fi_run(TsnArr * v_prog, int64_t v_rounds) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_st = ({ TsnArr *a44 = tsn_arr_new(0); a44; });
{
int64_t v_k = 0LL;
for (; (v_k < 8LL); ((double)(v_k += 1))) {
TSN_PUSH(v_st, double, 0.0);
}
}
TsnArr * v_mem = ({ TsnArr *a46 = tsn_arr_new(0); a46; });
{
int64_t v_k = 0LL;
for (; (v_k < 4LL); ((double)(v_k += 1))) {
TSN_PUSH(v_mem, double, 0.0);
}
}
double v_total = 0.0;
{
int64_t v_r = 0LL;
for (; (v_r < v_rounds); ((double)(v_r += (v_r < 9007199254740992LL)))) {
{
int64_t v_sp = tsn_poschk(0LL, "sp", 16);
int64_t v_pc = 0LL;
while ((v_pc < ((int64_t)(v_prog)->len))) {
{
int32_t v_op = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())));
((double)(v_pc += (v_pc < 9007199254740992LL)));
{ switch (((int64_t)v_op)) {
case 0LL: {
{
({ TsnArr *aa51 = v_st; double ai51 = ((double)v_sp); int64_t ak51 = v_sp; double av51 = (*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa51, ak51, sizeof(double), tsn_undef_cell_num()) = av51; av51; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
((double)tsn_poschk((v_sp += 1), "sp", 25));
break;
}
}
case 1LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 29));
({ TsnArr *aa53 = v_st; double ai53 = ((double)(v_sp - 1LL)); int64_t ak53 = (v_sp - 1LL); double av53 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) + (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa53, ak53, sizeof(double), tsn_undef_cell_num()) = av53; av53; });
break;
}
}
case 2LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 34));
({ TsnArr *aa56 = v_st; double ai56 = ((double)(v_sp - 1LL)); int64_t ak56 = (v_sp - 1LL); double av56 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) * (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa56, ak56, sizeof(double), tsn_undef_cell_num()) = av56; av56; });
break;
}
}
case 3LL: {
{
({ TsnArr *aa59 = v_st; double ai59 = ((double)v_sp); int64_t ak59 = v_sp; double av59 = (*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa59, ak59, sizeof(double), tsn_undef_cell_num()) = av59; av59; });
((double)tsn_poschk((v_sp += 1), "sp", 40));
break;
}
}
case 4LL: {
{
double v_t = (*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num()));
({ TsnArr *aa62 = v_st; double ai62 = ((double)(v_sp - 1LL)); int64_t ak62 = (v_sp - 1LL); double av62 = (*(double *)tsn_arr_at_i(v_st, (v_sp - 2LL), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa62, ak62, sizeof(double), tsn_undef_cell_num()) = av62; av62; });
({ TsnArr *aa64 = v_st; double ai64 = ((double)(v_sp - 2LL)); int64_t ak64 = (v_sp - 2LL); double av64 = v_t; *(double *)tsn_arr_slot_i(aa64, ak64, sizeof(double), tsn_undef_cell_num()) = av64; av64; });
break;
}
}
case 5LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 50));
break;
}
}
case 6LL: {
{
({ TsnArr *aa65 = v_st; double ai65 = ((double)v_sp); int64_t ak65 = v_sp; double av65 = (*(double *)tsn_arr_at_i(v_mem, tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num()))), sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa65, ak65, sizeof(double), tsn_undef_cell_num()) = av65; av65; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
((double)tsn_poschk((v_sp += 1), "sp", 56));
break;
}
}
case 7LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 60));
({ TsnArr *aa71 = v_mem; double ai71 = (*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())); int64_t ak71 = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num()))); double av71 = (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())); *(double *)tsn_arr_slot_i(aa71, ak71, sizeof(double), tsn_undef_cell_num()) = av71; av71; });
((double)(v_pc += (v_pc < 9007199254740992LL)));
break;
}
}
case 8LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 66));
if ((!({ double ea_ = ({ double *ip74 = (double *)tsn_arr_opt_i(v_st, v_sp, sizeof(double)); ip74 ? (*ip74) : TSN_UNDEF_NUM; }); double eb_ = 0.0; ea_ == eb_; }))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
case 9LL: {
{
((double)tsn_poschk((v_sp -= 1), "sp", 72));
({ TsnArr *aa76 = v_st; double ai76 = ((double)(v_sp - 1LL)); int64_t ak76 = (v_sp - 1LL); double av76 = ((*(double *)tsn_arr_at_i(v_st, (v_sp - 1LL), sizeof(double), tsn_undef_cell_num())) - (*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))); *(double *)tsn_arr_slot_i(aa76, ak76, sizeof(double), tsn_undef_cell_num()) = av76; av76; });
break;
}
}
case 10LL: {
{
((double)(v_pc = ((int64_t)(v_prog)->len)));
break;
}
}
case 11LL: {
{
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
break;
}
}
case 12LL: {
{
((double)tsn_poschk((v_sp = v_sp - 2LL), "sp", 85));
if (((*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) < (*(double *)tsn_arr_at_i(v_st, (v_sp + 1LL), sizeof(double), tsn_undef_cell_num())))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
case 13LL: {
{
((double)tsn_poschk((v_sp = v_sp - 2LL), "sp", 91));
if (((*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num())) > (*(double *)tsn_arr_at_i(v_st, (v_sp + 1LL), sizeof(double), tsn_undef_cell_num())))) {
((double)(v_pc = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_prog, v_pc, sizeof(double), tsn_undef_cell_num())))));
}
else {
((double)(v_pc += (v_pc < 9007199254740992LL)));
}
break;
}
}
default: {
{
((double)(v_pc = ((int64_t)(v_prog)->len)));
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
TsnArr * v_prog = ({ TsnArr *a87 = tsn_arr_new(2); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 3.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 4.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 5.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 7.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 7.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 200.0); TSN_PUSH(a87, double, 7.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 7.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 1.0); TSN_PUSH(a87, double, 9.0); TSN_PUSH(a87, double, 7.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 6.0); TSN_PUSH(a87, double, 2.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 0.0); TSN_PUSH(a87, double, 13.0); TSN_PUSH(a87, double, 24.0); TSN_PUSH(a87, double, 10.0); a87; });
({ double sq89 = fi_run(v_prog, 30000LL); ({ TsnStr cl88 = tsn_lit0; double cl90 = sq89; int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl88); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl90); fputc('\n', stdout); }); });
tsn_report();
return 0;
}
