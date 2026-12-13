#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_map.h"

#include "tsn_async.h"

#include "tsn_bytes.h"

#include "tsn_node.h"

struct C_M1_TsnDateFormat;
struct C_M1_DateParser;
struct C_M1_Date;
struct C_lit0;
struct C_lit1;
struct C_lit2;
struct C_lit3;
struct S0;
struct S1;
struct S2;
struct R0;
struct S4;
struct S5;
struct S6;
struct S7;
struct S8;
struct S9;
struct S10;
struct S11;
struct S12;
struct S13;
struct Env2;
struct S14;
struct Env13;
struct S15;
struct Env18;
struct S16;
struct Env21;
struct Env26;
struct S17;
struct S0 { TsnStr f_calendar;TsnStr f_dateStyle;TsnStr f_day;TsnStr f_dayPeriod;TsnStr f_era;TsnStr f_formatMatcher;double f_fractionalSecondDigits;TsnStr f_hour;uint8_t f_hour12;TsnStr f_hourCycle;TsnStr f_localeMatcher;TsnStr f_minute;TsnStr f_month;TsnStr f_numberingSystem;TsnStr f_second;TsnStr f_timeStyle;TsnStr f_timeZone;TsnStr f_timeZoneName;TsnStr f_weekday;TsnStr f_year; };
struct S1 { TsnDyn f_cause;TsnStr f_message;TsnStr f_name;TsnStr f_stack; };
struct S2 { double f_b;struct C_Uint16Array * f_d;double f_f;double f_i;struct C_Uint16Array * f_l;double f_m;double f_n;double f_p; };
struct R0 { double f_f;struct R0 * f_l;struct R0 * f_r;double f_s; };
struct S4 { struct C_Uint16Array * f_h;double f_i;double f_l;struct C_Uint16Array * f_p;double f_r;double f_w;double f_z; };
struct S5 { struct C_Uint8Array * f_dictionary;double f_level;double f_mem; };
struct S6 { TsnDyn f_cause;double f_code;TsnStr f_message;TsnStr f_name;TsnStr f_stack; };
struct S7 { TsnFn f_flush;TsnFn f_ondata;TsnFn f_ondrain;TsnFn f_push;double f_queuedSize;TsnFn f_terminate; };
struct S8 { double f_b;double f_c;struct C_Uint8Array * f_f;double f_h;struct C_Uint8Array * f_o;TsnFn f_r;TsnFn f_t;bool f_u; };
struct S9 { TsnFn f_flush;TsnFn f_ondata;TsnFn f_ondrain;TsnFn f_push;double f_queuedSize;TsnFn f_terminate; };
struct S10 { double f_i;double f_l;double f_w;double f_z; };
struct S11 { struct C_Uint8Array * f_dictionary;struct C_Uint16Array * f_h;double f_i;double f_l;double f_level;double f_mem;struct C_Uint16Array * f_p;double f_r;double f_w;double f_z; };
struct S12 { double f_b;double f_i; };
struct S13 { double f_i; };
struct S14 { struct C_Uint16Array * f_b;struct C_Int32Array * f_r; };
struct S15 { double f_l;struct C_Uint8Array * f_t; };
struct S16 { struct C_Uint16Array * f_c;double f_n; };
struct S17 { struct C_Uint8Array * f_dictionary;struct C_Uint8Array * f_out; };
struct C_M1_TsnDateFormat { const TsnClass *cls; TsnStr f_locale; double f_zone; TsnArr * f_info; TsnStr f_pat; TsnStr f_patFmt; TsnStr f_dateStyle; TsnStr f_timeStyle; TsnStr f_hourCycle; TsnStr f_weekday; TsnStr f_year; TsnStr f_month; TsnStr f_day; TsnStr f_hour; TsnStr f_minute; TsnStr f_second; double f_fsd; TsnStr f_tzn; };
struct C_M1_DateParser { const TsnClass *cls; TsnArr * f_kind; TsnArr * f_a; TsnArr * f_b; TsnArr * f_len; double f_pos; TsnArr * f_day; double f_namedMonth; bool f_iso; TsnArr * f_time; double f_hourOffset; double f_tzSign; double f_tzHour; double f_tzMin; };
struct C_M1_Date { const TsnClass *cls; double f___t; };
struct C_lit0 { const TsnClass *cls; TsnFn f_terminate; TsnFn f_postMessage; };
struct C_lit1 { const TsnClass *cls; TsnFn f_p; TsnFn f_d; };
struct C_lit2 { const TsnClass *cls; TsnFn f_p; TsnFn f_d; };
struct C_lit3 { const TsnClass *cls; TsnFn f_ondata; TsnStr f_name; double f_compression; double f_size; double f_originalSize; TsnFn f_start; TsnFn f_terminate; };
struct Env2 { TsnFn v_cb; };
struct Env13 { struct C_Uint8Array * *b_buf; };
struct Env18 { struct C_Uint16Array * v_tr; };
struct Env21 { struct C_Uint16Array * v_cl; double *b_cli; };
struct Env26 { struct C_Uint8Array * v_dat; double v_bs1; double v_bs2; double v_msk; };

static const TsnStr tsn_lit0 = { .in = "function", .len = 8 };
static const TsnStr tsn_lit1 = { .ptr = "-222\011{M2}/{D2}/{Y2}\n-22-\011{M2}/{Y2}\n-22n\011{M2}/{Dn}/{Y2}\n-2-2\011{Y2} (day: {D2})\n-2--\011{Y2}\n-2-n\011{Dn} {Y2}\n-2n2\011{Mn}/{D2}/{Y2}\n-2n-\011{Mn}/{Y2}\n-2nn\011{Mn}/{Dn}/{Y2}\n-2l2\011{Ml} {D2}, {Y2}\n-2l-\011{Ml} {Y2}\n-2ln\011{Ml} {Dn}, {Y2}\n-2s2\011{Ms} {D2}, {Y2}\n-2s-\011{Ms} {Y2}\n-2sn\011{Ms} {Dn}, {Y2}\n-2x2\011{Mx} {D2}, {Y2}\n-2x-\011{Mx} {Y2}\n-2xn\011{Mx} {Dn}, {Y2}\n--22\011{M2}/{D2}\n--2-\011{M2}\n--2n\011{M2}/{Dn}\n---2\011{D2}\n---n\011{Dn}\n--n2\011{Mn}/{D2}\n--n-\011{Mn}\n--nn\011{Mn}/{Dn}\n--l2\011{Ml} {D2}\n--l-\011{Ml}\n--ln\011{Ml} {Dn}\n--s2\011{Ms} {D2}\n--s-\011{Ms}\n--sn\011{Ms} {Dn}\n--x2\011{Mx} {D2}\n--x-\011{Mx}\n--xn\011{Mx} {Dn}\n-n22\011{M2}/{D2}/{Yn}\n-n2-\011{M2}/{Yn}\n-n2n\011{M2}/{Dn}/{Yn}\n-n-2\011{Yn} (day: {D2})\n-n--\011{Yn}\n-n-n\011{Yn} (day: {Dn})\n-nn2\011{Mn}/{D2}/{Yn}\n-nn-\011{Mn}/{Yn}\n-nnn\011{Mn}/{Dn}/{Yn}\n-nl2\011{Ml} {D2}, {Yn}\n-nl-\011{Ml} {Yn}\n-nln\011{Ml} {Dn}, {Yn}\n-ns2\011{Ms} {D2}, {Yn}\n-ns-\011{Ms} {Yn}\n-nsn\011{Ms} {Dn}, {Yn}\n-nx2\011{Mx} {D2}, {Yn}\n-nx-\011{Mx} {Yn}\n-nxn\011{Mx} {Dn}, {Yn}\nl222\011{Wl}, {M2}/{D2}/{Y2}\nl22-\011{M2}/{Y2} {Wl}\nl22n\011{Wl}, {M2}/{Dn}/{Y2}\nl2-2\011{D2} {Wl} {Y2}\nl2--\011{Y2} {Wl}\nl2-n\011{Dn} {Wl} {Y2}\nl2n2\011{Wl}, {Mn}/{D2}/{Y2}\nl2n-\011{Mn}/{Y2} {Wl}\nl2nn\011{Wl}, {Mn}/{Dn}/{Y2}\nl2l2\011{Wl}, {Ml} {D2}, {Y2}\nl2l-\011{Ml} {Y2} {Wl}\nl2ln\011{Wl}, {Ml} {Dn}, {Y2}\nl2s2\011{Wl}, {Ms} {D2}, {Y2}\nl2s-\011{Ms} {Y2} {Wl}\nl2sn\011{Wl}, {Ms} {Dn}, {Y2}\nl2x2\011{Wl}, {Mx} {D2}, {Y2}\nl2x-\011{Mx} {Y2} {Wl}\nl2xn\011{Wl}, {Mx} {Dn}, {Y2}\nl-22\011{Wl}, {M2}/{D2}\nl-2-\011{M2} {Wl}\nl-2n\011{Wl}, {M2}/{Dn}\nl--2\011{D2} {Wl}\nl---\011{Wl}\nl--n\011{Dn} {Wl}\nl-n2\011{Wl}, {Mn}/{D2}\nl-n-\011{Mn} {Wl}\nl-nn\011{Wl}, {Mn}/{Dn}\nl-l2\011{Wl}, {Ml} {D2}\nl-l-\011{Ml} {Wl}\nl-ln\011{Wl}, {Ml} {Dn}\nl-s2\011{Wl}, {Ms} {D2}\nl-s-\011{Ms} {Wl}\nl-sn\011{Wl}, {Ms} {Dn}\nl-x2\011{Wl}, {Mx} {D2}\nl-x-\011{Wl} (month: {Mx})\nl-xn\011{Wl}, {Mx} {Dn}\nln22\011{Wl}, {M2}/{D2}/{Yn}\nln2-\011{M2}/{Yn} {Wl}\nln2n\011{Wl}, {M2}/{Dn}/{Yn}\nln-2\011{D2} {Wl} {Yn}\nln--\011{Yn} {Wl}\nln-n\011{Dn} {Wl} {Yn}\nlnn2\011{Wl}, {Mn}/{D2}/{Yn}\nlnn-\011{Mn}/{Yn} {Wl}\nlnnn\011{Wl}, {Mn}/{Dn}/{Yn}\nlnl2\011{Wl}, {Ml} {D2}, {Yn}\nlnl-\011{Ml} {Yn} {Wl}\nlnln\011{Wl}, {Ml} {Dn}, {Yn}\nlns2\011{Wl}, {Ms} {D2}, {Yn}\nlns-\011{Ms} {Yn} {Wl}\nlnsn\011{Wl}, {Ms} {Dn}, {Yn}\nlnx2\011{Wl}, {Mx} {D2}, {Yn}\nlnx-\011{Mx} {Yn} {Wl}\nlnxn\011{Wl}, {Mx} {Dn}, {Yn}\ns222\011{Ws}, {M2}/{D2}/{Y2}\ns22-\011{M2}/{Y2} {Ws}\ns22n\011{Ws}, {M2}/{Dn}/{Y2}\ns2-2\011{D2} {Ws} {Y2}\ns2--\011{Ws} {Y2}\ns2-n\011{Dn} {Ws} {Y2}\ns2n2\011{Ws}, {Mn}/{D2}/{Y2}\ns2n-\011{Mn}/{Y2} {Ws}\ns2nn\011{Ws}, {Mn}/{Dn}/{Y2}\ns2l2\011{Ws}, {Ml} {D2}, {Y2}\ns2l-\011{Ml} {Y2} {Ws}\ns2ln\011{Ws}, {Ml} {Dn}, {Y2}\ns2s2\011{Ws}, {Ms} {D2}, {Y2}\ns2s-\011{Ms} {Y2} {Ws}\ns2sn\011{Ws}, {Ms} {Dn}, {Y2}\ns2x2\011{Ws}, {Mx} {D2}, {Y2}\ns2x-\011{Mx} {Y2} {Ws}\ns2xn\011{Ws}, {Mx} {Dn}, {Y2}\ns-22\011{Ws}, {M2}/{D2}\ns-2-\011{Ws} (month: {M2})\ns-2n\011{Ws}, {M2}/{Dn}\ns--2\011{D2} {Ws}\ns---\011{Ws}\ns--n\011{Dn} {Ws}\ns-n2\011{Ws}, {Mn}/{D2}\ns-n-\011{Mn} {Ws}\ns-nn\011{Ws}, {Mn}/{Dn}\ns-l2\011{Ws}, {Ml} {D2}\ns-l-\011{Ws} (month: {Ml})\ns-ln\011{Ws}, {Ml} {Dn}\ns-s2\011{Ws}, {Ms} {D2}\ns-s-\011{Ms} {Ws}\ns-sn\011{Ws}, {Ms} {Dn}\ns-x2\011{Ws}, {Mx} {D2}\ns-x-\011{Ws} (month: {Mx})\ns-xn\011{Ws}, {Mx} {Dn}\nsn22\011{Ws}, {M2}/{D2}/{Yn}\nsn2-\011{M2}/{Yn} {Ws}\nsn2n\011{Ws}, {M2}/{Dn}/{Yn}\nsn-2\011{D2} {Ws} {Yn}\nsn--\011{Yn} {Ws}\nsn-n\011{Dn} {Ws} {Yn}\nsnn2\011{Ws}, {Mn}/{D2}/{Yn}\nsnn-\011{Mn}/{Yn} {Ws}\nsnnn\011{Ws}, {Mn}/{Dn}/{Yn}\nsnl2\011{Ws}, {Ml} {D2}, {Yn}\nsnl-\011{Ml} {Yn} {Ws}\nsnln\011{Ws}, {Ml} {Dn}, {Yn}\nsns2\011{Ws}, {Ms} {D2}, {Yn}\nsns-\011{Ms} {Yn} {Ws}\nsnsn\011{Ws}, {Ms} {Dn}, {Yn}\nsnx2\011{Ws}, {Mx} {D2}, {Yn}\nsnx-\011{Mx} {Yn} {Ws}\nsnxn\011{Ws}, {Mx} {Dn}, {Yn}\nn222\011{Wn}, {M2}/{D2}/{Y2}\nn22-\011{M2}/{Y2} {Wn}\nn22n\011{Wn}, {M2}/{Dn}/{Y2}\nn2-2\011{D2} {Wn} {Y2}\nn2--\011{Y2} {Wn}\nn2-n\011{Dn} {Wn} {Y2}\nn2n2\011{Wn}, {Mn}/{D2}/{Y2}\nn2n-\011{Mn}/{Y2} {Wn}\nn2nn\011{Wn}, {Mn}/{Dn}/{Y2}\nn2l2\011{Wn}, {Ml} {D2}, {Y2}\nn2l-\011{Ml} {Y2} {Wn}\nn2ln\011{Wn}, {Ml} {Dn}, {Y2}\nn2s2\011{Wn}, {Ms} {D2}, {Y2}\nn2s-\011{Ms} {Y2} {Wn}\nn2sn\011{Wn}, {Ms} {Dn}, {Y2}\nn2x2\011{Wn}, {Mx} {D2}, {Y2}\nn2x-\011{Mx} {Y2} {Wn}\nn2xn\011{Wn}, {Mx} {Dn}, {Y2}\nn-22\011{Wn}, {M2}/{D2}\nn-2-\011{M2} {Wn}\nn-2n\011{Wn}, {M2}/{Dn}\nn--2\011{D2} {Wn}\nn---\011{Wn}\nn--n\011{Dn} {Wn}\nn-n2\011{Wn}, {Mn}/{D2}\nn-n-\011{Mn} {Wn}\nn-nn\011{Wn}, {Mn}/{Dn}\nn-l2\011{Wn}, {Ml} {D2}\nn-l-\011{Ml} {Wn}\nn-ln\011{Wn}, {Ml} {Dn}\nn-s2\011{Wn}, {Ms} {D2}\nn-s-\011{Ms} {Wn}\nn-sn\011{Wn}, {Ms} {Dn}\nn-x2\011{Wn}, {Mx} {D2}\nn-x-\011{Mx} {Wn}\nn-xn\011{Wn}, {Mx} {Dn}\nnn22\011{Wn}, {M2}/{D2}/{Yn}\nnn2-\011{M2}/{Yn} {Wn}\nnn2n\011{Wn}, {M2}/{Dn}/{Yn}\nnn-2\011{D2} {Wn} {Yn}\nnn--\011{Yn} {Wn}\nnn-n\011{Dn} {Wn} {Yn}\nnnn2\011{Wn}, {Mn}/{D2}/{Yn}\nnnn-\011{Mn}/{Yn} {Wn}\nnnnn\011{Wn}, {Mn}/{Dn}/{Yn}\nnnl2\011{Wn}, {Ml} {D2}, {Yn}\nnnl-\011{Ml} {Yn} {Wn}\nnnln\011{Wn}, {Ml} {Dn}, {Yn}\nnns2\011{Wn}, {Ms} {D2}, {Yn}\nnns-\011{Ms} {Yn} {Wn}\nnnsn\011{Wn}, {Ms} {Dn}, {Yn}\nnnx2\011{Wn}, {Mx} {D2}, {Yn}\nnnx-\011{Mx} {Yn} {Wn}\nnnxn\011{Wn}, {Mx} {Dn}, {Yn}", .u16 = 4419, .len = 4419 };
static const TsnStr tsn_lit2 = { .ptr = "-222\011, \n-22-\011, \n-22n\011, \n-2-2\011, \n-2--\011, \n-2-n\011, \n-2n2\011, \n-2n-\011, \n-2nn\011, \n-2l2\011 at \n-2l-\011 at \n-2ln\011 at \n-2s2\011, \n-2s-\011, \n-2sn\011, \n-2x2\011, \n-2x-\011, \n-2xn\011, \n--22\011, \n--2-\011, \n--2n\011, \n---2\011, \n---n\011, \n--n2\011, \n--n-\011, \n--nn\011, \n--l2\011 at \n--l-\011 at \n--ln\011 at \n--s2\011, \n--s-\011, \n--sn\011, \n--x2\011, \n--x-\011, \n--xn\011, \n-n22\011, \n-n2-\011, \n-n2n\011, \n-n-2\011, \n-n--\011, \n-n-n\011, \n-nn2\011, \n-nn-\011, \n-nnn\011, \n-nl2\011 at \n-nl-\011 at \n-nln\011 at \n-ns2\011, \n-ns-\011, \n-nsn\011, \n-nx2\011, \n-nx-\011, \n-nxn\011, \nl222\011, \nl22-\011, \nl22n\011, \nl2-2\011, \nl2--\011, \nl2-n\011, \nl2n2\011, \nl2n-\011, \nl2nn\011, \nl2l2\011 at \nl2l-\011 at \nl2ln\011 at \nl2s2\011, \nl2s-\011, \nl2sn\011, \nl2x2\011, \nl2x-\011, \nl2xn\011, \nl-22\011, \nl-2-\011, \nl-2n\011, \nl--2\011, \nl---\011, \nl--n\011, \nl-n2\011, \nl-n-\011, \nl-nn\011, \nl-l2\011 at \nl-l-\011 at \nl-ln\011 at \nl-s2\011, \nl-s-\011, \nl-sn\011, \nl-x2\011, \nl-x-\011, \nl-xn\011, \nln22\011, \nln2-\011, \nln2n\011, \nln-2\011, \nln--\011, \nln-n\011, \nlnn2\011, \nlnn-\011, \nlnnn\011, \nlnl2\011 at \nlnl-\011 at \nlnln\011 at \nlns2\011, \nlns-\011, \nlnsn\011, \nlnx2\011, \nlnx-\011, \nlnxn\011, \ns222\011, \ns22-\011, \ns22n\011, \ns2-2\011, \ns2--\011, \ns2-n\011, \ns2n2\011, \ns2n-\011, \ns2nn\011, \ns2l2\011 at \ns2l-\011 at \ns2ln\011 at \ns2s2\011, \ns2s-\011, \ns2sn\011, \ns2x2\011, \ns2x-\011, \ns2xn\011, \ns-22\011, \ns-2-\011, \ns-2n\011, \ns--2\011, \ns---\011, \ns--n\011, \ns-n2\011, \ns-n-\011, \ns-nn\011, \ns-l2\011 at \ns-l-\011 at \ns-ln\011 at \ns-s2\011, \ns-s-\011, \ns-sn\011, \ns-x2\011, \ns-x-\011, \ns-xn\011, \nsn22\011, \nsn2-\011, \nsn2n\011, \nsn-2\011, \nsn--\011, \nsn-n\011, \nsnn2\011, \nsnn-\011, \nsnnn\011, \nsnl2\011 at \nsnl-\011 at \nsnln\011 at \nsns2\011, \nsns-\011, \nsnsn\011, \nsnx2\011, \nsnx-\011, \nsnxn\011, \nn222\011, \nn22-\011, \nn22n\011, \nn2-2\011, \nn2--\011, \nn2-n\011, \nn2n2\011, \nn2n-\011, \nn2nn\011, \nn2l2\011 at \nn2l-\011 at \nn2ln\011 at \nn2s2\011, \nn2s-\011, \nn2sn\011, \nn2x2\011, \nn2x-\011, \nn2xn\011, \nn-22\011, \nn-2-\011, \nn-2n\011, \nn--2\011, \nn---\011, \nn--n\011, \nn-n2\011, \nn-n-\011, \nn-nn\011, \nn-l2\011 at \nn-l-\011 at \nn-ln\011 at \nn-s2\011, \nn-s-\011, \nn-sn\011, \nn-x2\011, \nn-x-\011, \nn-xn\011, \nnn22\011, \nnn2-\011, \nnn2n\011, \nnn-2\011, \nnn--\011, \nnn-n\011, \nnnn2\011, \nnnn-\011, \nnnnn\011, \nnnl2\011 at \nnnl-\011 at \nnnln\011 at \nnns2\011, \nnns-\011, \nnnsn\011, \nnnx2\011, \nnnx-\011, \nnnxn\011, ", .u16 = 1791, .len = 1791 };
static char tsn_litd3[TSN_S_WIDE_SIZE(18428)] __attribute__((aligned(8))) = "2221h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2221hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2221hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2221H-\011{H2}:{m2}:{s2}.{f1}\n2221Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2221Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2222h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2222hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2222hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2222H-\011{H2}:{m2}:{s2}.{f2}\n2222Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2222Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2223h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2223hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2223hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2223H-\011{H2}:{m2}:{s2}.{f3}\n2223Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2223Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n222-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n222-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n222-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n222-H-\011{H2}:{m2}:{s2}\n222-Hs\011{H2}:{m2}:{s2} {zs}\n222-Hl\011{H2}:{m2}:{s2} {zl}\n22-1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n22-1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n22-1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n22-1H-\011{H2}:{m2}:{s2}.{f1}\n22-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n22-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n22-2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n22-2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n22-2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n22-2H-\011{H2}:{m2}:{s2}.{f2}\n22-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n22-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n22-3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n22-3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n22-3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n22-3H-\011{H2}:{m2}:{s2}.{f3}\n22-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n22-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n22--h-\011{h2}:{m2}\342\200\257{a}\n22--hs\011{h2}:{m2}\342\200\257{a} {zs}\n22--hl\011{h2}:{m2}\342\200\257{a} {zl}\n22--H-\011{H2}:{m2}\n22--Hs\011{H2}:{m2} {zs}\n22--Hl\011{H2}:{m2} {zl}\n22n1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n22n1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n22n1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n22n1H-\011{H2}:{m2}:{s2}.{f1}\n22n1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n22n1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n22n2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n22n2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n22n2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n22n2H-\011{H2}:{m2}:{s2}.{f2}\n22n2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n22n2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n22n3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n22n3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n22n3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n22n3H-\011{H2}:{m2}:{s2}.{f3}\n22n3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n22n3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n22n-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n22n-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n22n-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n22n-H-\011{H2}:{m2}:{s2}\n22n-Hs\011{H2}:{m2}:{s2} {zs}\n22n-Hl\011{H2}:{m2}:{s2} {zl}\n2-21h-\011{h2}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\n2-21hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\n2-21hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\n2-21H-\011{f1} (hour: {H2})\n2-21Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\n2-21Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\n2-22h-\011{h2}\342\200\257{a} (second: {sn})\n2-22hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-22hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-22H-\011{H2} (second: {sn})\n2-22Hs\011{H2} {zs} (second: {sn})\n2-22Hl\011{H2} {zl} (second: {sn})\n2-23h-\011{h2}\342\200\257{a} (second: {sn})\n2-23hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-23hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-23H-\011{H2} (second: {sn})\n2-23Hs\011{H2} {zs} (second: {sn})\n2-23Hl\011{H2} {zl} (second: {sn})\n2-2-h-\011{h2}\342\200\257{a} (second: {sn})\n2-2-hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-2-hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-2-H-\011{H2} (second: {sn})\n2-2-Hs\011{H2} {zs} (second: {sn})\n2-2-Hl\011{H2} {zl} (second: {sn})\n2--1h-\011{h2}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\n2--1hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\n2--1hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\n2--1H-\011{f1} (hour: {H2})\n2--1Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\n2--1Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\n2--2h-\011{h2}\342\200\257{a} \342\224\234F14: {f2}\342\224\244\n2--2hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f2}\342\224\244\n2--2hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f2}\342\224\244\n2--2H-\011{H2} \342\224\234F14: {f2}\342\224\244\n2--2Hs\011{H2} {zs} \342\224\234F14: {f2}\342\224\244\n2--2Hl\011{H2} {zl} \342\224\234F14: {f2}\342\224\244\n2--3h-\011{h2}\342\200\257{a} \342\224\234F14: {f3}\342\224\244\n2--3hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f3}\342\224\244\n2--3hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f3}\342\224\244\n2--3H-\011{H2} \342\224\234F14: {f3}\342\224\244\n2--3Hs\011{H2} {zs} \342\224\234F14: {f3}\342\224\244\n2--3Hl\011{H2} {zl} \342\224\234F14: {f3}\342\224\244\n2---h-\011{h2}\342\200\257{a}\n2---hs\011{h2}\342\200\257{a} {zs}\n2---hl\011{h2}\342\200\257{a} {zl}\n2---H-\011{H2}\n2---Hs\011{H2} {zs}\n2---Hl\011{H2} {zl}\n2-n1h-\011{h2}\342\200\257{a} (second: {sn})\n2-n1hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n1hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n1H-\011{sn}.{f1} (hour: {H2})\n2-n1Hs\011{H2} {zs} (second: {sn})\n2-n1Hl\011{H2} {zl} (second: {sn})\n2-n2h-\011{h2}\342\200\257{a} (second: {sn})\n2-n2hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n2hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n2H-\011{sn}.{f2} (hour: {H2})\n2-n2Hs\011{H2} {zs} (second: {sn})\n2-n2Hl\011{H2} {zl} (second: {sn})\n2-n3h-\011{h2}\342\200\257{a} (second: {sn})\n2-n3hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n3hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n3H-\011{sn}.{f3} (hour: {H2})\n2-n3Hs\011{H2} {zs} (second: {sn})\n2-n3Hl\011{H2} {zl} (second: {sn})\n2-n-h-\011{h2}\342\200\257{a} (second: {sn})\n2-n-hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n-hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n-H-\011{sn} (hour: {H2})\n2-n-Hs\011{H2} {zs} (second: {sn})\n2-n-Hl\011{H2} {zl} (second: {sn})\n2n21h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2n21hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2n21hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2n21H-\011{H2}:{m2}:{s2}.{f1}\n2n21Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2n21Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2n22h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2n22hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2n22hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2n22H-\011{H2}:{m2}:{s2}.{f2}\n2n22Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2n22Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2n23h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2n23hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2n23hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2n23H-\011{H2}:{m2}:{s2}.{f3}\n2n23Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2n23Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2n2-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n2n2-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n2n2-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n2n2-H-\011{H2}:{m2}:{s2}\n2n2-Hs\011{H2}:{m2}:{s2} {zs}\n2n2-Hl\011{H2}:{m2}:{s2} {zl}\n2n-1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2n-1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2n-1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2n-1H-\011{H2}:{m2}:{s2}.{f1}\n2n-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2n-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2n-2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2n-2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2n-2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2n-2H-\011{H2}:{m2}:{s2}.{f2}\n2n-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2n-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2n-3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2n-3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2n-3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2n-3H-\011{H2}:{m2}:{s2}.{f3}\n2n-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2n-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2n--h-\011{h2}:{m2}\342\200\257{a}\n2n--hs\011{h2}:{m2}\342\200\257{a} {zs}\n2n--hl\011{h2}:{m2}\342\200\257{a} {zl}\n2n--H-\011{H2}:{m2}\n2n--Hs\011{H2}:{m2} {zs}\n2n--Hl\011{H2}:{m2} {zl}\n2nn1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2nn1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2nn1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2nn1H-\011{H2}:{m2}:{s2}.{f1}\n2nn1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2nn1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2nn2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2nn2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2nn2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2nn2H-\011{H2}:{m2}:{s2}.{f2}\n2nn2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2nn2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2nn3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2nn3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2nn3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2nn3H-\011{H2}:{m2}:{s2}.{f3}\n2nn3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2nn3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2nn-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n2nn-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n2nn-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n2nn-H-\011{H2}:{m2}:{s2}\n2nn-Hs\011{H2}:{m2}:{s2} {zs}\n2nn-Hl\011{H2}:{m2}:{s2} {zl}\n-221h-\011{m2}:{s2}.{f1}\n-221hs\011{m2}:{s2}.{f1} {zs}\n-221hl\011{m2}:{s2}.{f1} {zl}\n-221H-\011{m2}:{s2}.{f1}\n-221Hs\011{m2}:{s2}.{f1} {zs}\n-221Hl\011{m2}:{s2}.{f1} {zl}\n-222h-\011{m2}:{s2}.{f2}\n-222hs\011{m2}:{s2}.{f2} {zs}\n-222hl\011{m2}:{s2}.{f2} {zl}\n-222H-\011{m2}:{s2}.{f2}\n-222Hs\011{m2}:{s2}.{f2} {zs}\n-222Hl\011{m2}:{s2}.{f2} {zl}\n-223h-\011{m2}:{s2}.{f3}\n-223hs\011{m2}:{s2}.{f3} {zs}\n-223hl\011{m2}:{s2}.{f3} {zl}\n-223H-\011{m2}:{s2}.{f3}\n-223Hs\011{m2}:{s2}.{f3} {zs}\n-223Hl\011{m2}:{s2}.{f3} {zl}\n-22-h-\011{m2}:{s2}\n-22-hs\011{m2}:{s2} {zs}\n-22-hl\011{m2}:{s2} {zl}\n-22-H-\011{m2}:{s2}\n-22-Hs\011{m2}:{s2} {zs}\n-22-Hl\011{m2}:{s2} {zl}\n-2-1h-\011{m2}:{s2}.{f1}\n-2-1hs\011{m2}:{s2}.{f1} {zs}\n-2-1hl\011{m2}:{s2}.{f1} {zl}\n-2-1H-\011{m2}:{s2}.{f1}\n-2-1Hs\011{m2}:{s2}.{f1} {zs}\n-2-1Hl\011{m2}:{s2}.{f1} {zl}\n-2-2h-\011{m2}:{s2}.{f2}\n-2-2hs\011{m2}:{s2}.{f2} {zs}\n-2-2hl\011{m2}:{s2}.{f2} {zl}\n-2-2H-\011{m2}:{s2}.{f2}\n-2-2Hs\011{m2}:{s2}.{f2} {zs}\n-2-2Hl\011{m2}:{s2}.{f2} {zl}\n-2-3h-\011{m2}:{s2}.{f3}\n-2-3hs\011{m2}:{s2}.{f3} {zs}\n-2-3hl\011{m2}:{s2}.{f3} {zl}\n-2-3H-\011{m2}:{s2}.{f3}\n-2-3Hs\011{m2}:{s2}.{f3} {zs}\n-2-3Hl\011{m2}:{s2}.{f3} {zl}\n-2--h-\011{mn}\n-2--hs\011{mn} {zs}\n-2--hl\011{mn} {zl}\n-2--H-\011{mn}\n-2--Hs\011{mn} {zs}\n-2--Hl\011{mn} {zl}\n-2n1h-\011{m2}:{s2}.{f1}\n-2n1hs\011{m2}:{s2}.{f1} {zs}\n-2n1hl\011{m2}:{s2}.{f1} {zl}\n-2n1H-\011{m2}:{s2}.{f1}\n-2n1Hs\011{m2}:{s2}.{f1} {zs}\n-2n1Hl\011{m2}:{s2}.{f1} {zl}\n-2n2h-\011{m2}:{s2}.{f2}\n-2n2hs\011{m2}:{s2}.{f2} {zs}\n-2n2hl\011{m2}:{s2}.{f2} {zl}\n-2n2H-\011{m2}:{s2}.{f2}\n-2n2Hs\011{m2}:{s2}.{f2} {zs}\n-2n2Hl\011{m2}:{s2}.{f2} {zl}\n-2n3h-\011{m2}:{s2}.{f3}\n-2n3hs\011{m2}:{s2}.{f3} {zs}\n-2n3hl\011{m2}:{s2}.{f3} {zl}\n-2n3H-\011{m2}:{s2}.{f3}\n-2n3Hs\011{m2}:{s2}.{f3} {zs}\n-2n3Hl\011{m2}:{s2}.{f3} {zl}\n-2n-h-\011{m2}:{s2}\n-2n-hs\011{m2}:{s2} {zs}\n-2n-hl\011{m2}:{s2} {zl}\n-2n-H-\011{m2}:{s2}\n-2n-Hs\011{m2}:{s2} {zs}\n-2n-Hl\011{m2}:{s2} {zl}\n--21h-\011{f1} (second: {sn})\n--21hs\011{f1} (second: {sn})\n--21hl\011{f1} (second: {sn})\n--21H-\011{f1} (second: {sn})\n--21Hs\011{f1} (second: {sn})\n--21Hl\011{f1} (second: {sn})\n--22h-\011{sn}.{f2}\n--22hs\011{sn}.{f2} {zs}\n--22hl\011{sn}.{f2} {zl}\n--22H-\011{sn}.{f2}\n--22Hs\011{sn}.{f2} {zs}\n--22Hl\011{sn}.{f2} {zl}\n--23h-\011{sn}.{f3}\n--23hs\011{sn}.{f3} {zs}\n--23hl\011{sn}.{f3} {zl}\n--23H-\011{sn}.{f3}\n--23Hs\011{sn}.{f3} {zs}\n--23Hl\011{sn}.{f3} {zl}\n--2-h-\011{sn}\n--2-hs\011{sn} {zs}\n--2-hl\011{sn} {zl}\n--2-H-\011{sn}\n--2-Hs\011{sn} {zs}\n--2-Hl\011{sn} {zl}\n---1h-\011{f1}\n---1hs\011{f1} {zs}\n---1hl\011{f1} {zl}\n---1H-\011{f1}\n---1Hs\011{f1} {zs}\n---1Hl\011{f1} {zl}\n---2h-\011{f2}\n---2hs\011{f2} {zs}\n---2hl\011{f2} {zl}\n---2H-\011{f2}\n---2Hs\011{f2} {zs}\n---2Hl\011{f2} {zl}\n---3h-\011{f3}\n---3hs\011{f3} {zs}\n---3hl\011{f3} {zl}\n---3H-\011{f3}\n---3Hs\011{f3} {zs}\n---3Hl\011{f3} {zl}\n--n1h-\011{sn}.{f1}\n--n1hs\011{sn}.{f1} {zs}\n--n1hl\011{sn}.{f1} {zl}\n--n1H-\011{sn}.{f1}\n--n1Hs\011{sn}.{f1} {zs}\n--n1Hl\011{sn}.{f1} {zl}\n--n2h-\011{sn}.{f2}\n--n2hs\011{sn}.{f2} {zs}\n--n2hl\011{sn}.{f2} {zl}\n--n2H-\011{sn}.{f2}\n--n2Hs\011{sn}.{f2} {zs}\n--n2Hl\011{sn}.{f2} {zl}\n--n3h-\011{sn}.{f3}\n--n3hs\011{sn}.{f3} {zs}\n--n3hl\011{sn}.{f3} {zl}\n--n3H-\011{sn}.{f3}\n--n3Hs\011{sn}.{f3} {zs}\n--n3Hl\011{sn}.{f3} {zl}\n--n-h-\011{sn}\n--n-hs\011{sn} {zs}\n--n-hl\011{sn} {zl}\n--n-H-\011{sn}\n--n-Hs\011{sn} {zs}\n--n-Hl\011{sn} {zl}\n-n21h-\011{m2}:{s2}.{f1}\n-n21hs\011{m2}:{s2}.{f1} {zs}\n-n21hl\011{m2}:{s2}.{f1} {zl}\n-n21H-\011{m2}:{s2}.{f1}\n-n21Hs\011{m2}:{s2}.{f1} {zs}\n-n21Hl\011{m2}:{s2}.{f1} {zl}\n-n22h-\011{m2}:{s2}.{f2}\n-n22hs\011{m2}:{s2}.{f2} {zs}\n-n22hl\011{m2}:{s2}.{f2} {zl}\n-n22H-\011{m2}:{s2}.{f2}\n-n22Hs\011{m2}:{s2}.{f2} {zs}\n-n22Hl\011{m2}:{s2}.{f2} {zl}\n-n23h-\011{m2}:{s2}.{f3}\n-n23hs\011{m2}:{s2}.{f3} {zs}\n-n23hl\011{m2}:{s2}.{f3} {zl}\n-n23H-\011{m2}:{s2}.{f3}\n-n23Hs\011{m2}:{s2}.{f3} {zs}\n-n23Hl\011{m2}:{s2}.{f3} {zl}\n-n2-h-\011{m2}:{s2}\n-n2-hs\011{m2}:{s2} {zs}\n-n2-hl\011{m2}:{s2} {zl}\n-n2-H-\011{m2}:{s2}\n-n2-Hs\011{m2}:{s2} {zs}\n-n2-Hl\011{m2}:{s2} {zl}\n-n-1h-\011{m2}:{s2}.{f1}\n-n-1hs\011{m2}:{s2}.{f1} {zs}\n-n-1hl\011{m2}:{s2}.{f1} {zl}\n-n-1H-\011{m2}:{s2}.{f1}\n-n-1Hs\011{m2}:{s2}.{f1} {zs}\n-n-1Hl\011{m2}:{s2}.{f1} {zl}\n-n-2h-\011{m2}:{s2}.{f2}\n-n-2hs\011{m2}:{s2}.{f2} {zs}\n-n-2hl\011{m2}:{s2}.{f2} {zl}\n-n-2H-\011{m2}:{s2}.{f2}\n-n-2Hs\011{m2}:{s2}.{f2} {zs}\n-n-2Hl\011{m2}:{s2}.{f2} {zl}\n-n-3h-\011{m2}:{s2}.{f3}\n-n-3hs\011{m2}:{s2}.{f3} {zs}\n-n-3hl\011{m2}:{s2}.{f3} {zl}\n-n-3H-\011{m2}:{s2}.{f3}\n-n-3Hs\011{m2}:{s2}.{f3} {zs}\n-n-3Hl\011{m2}:{s2}.{f3} {zl}\n-n--h-\011{mn}\n-n--hs\011{mn} {zs}\n-n--hl\011{mn} {zl}\n-n--H-\011{mn}\n-n--Hs\011{mn} {zs}\n-n--Hl\011{mn} {zl}\n-nn1h-\011{m2}:{s2}.{f1}\n-nn1hs\011{m2}:{s2}.{f1} {zs}\n-nn1hl\011{m2}:{s2}.{f1} {zl}\n-nn1H-\011{m2}:{s2}.{f1}\n-nn1Hs\011{m2}:{s2}.{f1} {zs}\n-nn1Hl\011{m2}:{s2}.{f1} {zl}\n-nn2h-\011{m2}:{s2}.{f2}\n-nn2hs\011{m2}:{s2}.{f2} {zs}\n-nn2hl\011{m2}:{s2}.{f2} {zl}\n-nn2H-\011{m2}:{s2}.{f2}\n-nn2Hs\011{m2}:{s2}.{f2} {zs}\n-nn2Hl\011{m2}:{s2}.{f2} {zl}\n-nn3h-\011{m2}:{s2}.{f3}\n-nn3hs\011{m2}:{s2}.{f3} {zs}\n-nn3hl\011{m2}:{s2}.{f3} {zl}\n-nn3H-\011{m2}:{s2}.{f3}\n-nn3Hs\011{m2}:{s2}.{f3} {zs}\n-nn3Hl\011{m2}:{s2}.{f3} {zl}\n-nn-h-\011{m2}:{s2}\n-nn-hs\011{m2}:{s2} {zs}\n-nn-hl\011{m2}:{s2} {zl}\n-nn-H-\011{m2}:{s2}\n-nn-Hs\011{m2}:{s2} {zs}\n-nn-Hl\011{m2}:{s2} {zl}\nn221h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn221hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn221hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn221H-\011{H2}:{m2}:{s2}.{f1}\nn221Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn221Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn222h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn222hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn222hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn222H-\011{H2}:{m2}:{s2}.{f2}\nn222Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn222Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn223h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn223hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn223hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn223H-\011{H2}:{m2}:{s2}.{f3}\nn223Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn223Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn22-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nn22-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nn22-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nn22-H-\011{H2}:{m2}:{s2}\nn22-Hs\011{H2}:{m2}:{s2} {zs}\nn22-Hl\011{H2}:{m2}:{s2} {zl}\nn2-1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn2-1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn2-1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn2-1H-\011{H2}:{m2}:{s2}.{f1}\nn2-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn2-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn2-2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn2-2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn2-2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn2-2H-\011{H2}:{m2}:{s2}.{f2}\nn2-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn2-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn2-3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn2-3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn2-3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn2-3H-\011{H2}:{m2}:{s2}.{f3}\nn2-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn2-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn2--h-\011{hn}:{m2}\342\200\257{a}\nn2--hs\011{hn}:{m2}\342\200\257{a} {zs}\nn2--hl\011{hn}:{m2}\342\200\257{a} {zl}\nn2--H-\011{H2}:{m2}\nn2--Hs\011{H2}:{m2} {zs}\nn2--Hl\011{H2}:{m2} {zl}\nn2n1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn2n1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn2n1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn2n1H-\011{H2}:{m2}:{s2}.{f1}\nn2n1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn2n1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn2n2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn2n2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn2n2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn2n2H-\011{H2}:{m2}:{s2}.{f2}\nn2n2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn2n2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn2n3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn2n3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn2n3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn2n3H-\011{H2}:{m2}:{s2}.{f3}\nn2n3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn2n3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn2n-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nn2n-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nn2n-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nn2n-H-\011{H2}:{m2}:{s2}\nn2n-Hs\011{H2}:{m2}:{s2} {zs}\nn2n-Hl\011{H2}:{m2}:{s2} {zl}\nn-21h-\011{hn}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\nn-21hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\nn-21hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\nn-21H-\011{H2} \342\224\234F14: {f1}\342\224\244\nn-21Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\nn-21Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\nn-22h-\011{hn}\342\200\257{a} (second: {sn})\nn-22hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-22hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-22H-\011{H2} (second: {sn})\nn-22Hs\011{H2} {zs} (second: {sn})\nn-22Hl\011{H2} {zl} (second: {sn})\nn-23h-\011{hn}\342\200\257{a} (second: {sn})\nn-23hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-23hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-23H-\011{H2} (second: {sn})\nn-23Hs\011{H2} {zs} (second: {sn})\nn-23Hl\011{H2} {zl} (second: {sn})\nn-2-h-\011{hn}\342\200\257{a} (second: {sn})\nn-2-hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-2-hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-2-H-\011{H2} (second: {sn})\nn-2-Hs\011{H2} {zs} (second: {sn})\nn-2-Hl\011{H2} {zl} (second: {sn})\nn--1h-\011{hn}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\nn--1hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\nn--1hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\nn--1H-\011{H2} \342\224\234F14: {f1}\342\224\244\nn--1Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\nn--1Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\nn--2h-\011{hn}\342\200\257{a} \342\224\234F14: {f2}\342\224\244\nn--2hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f2}\342\224\244\nn--2hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f2}\342\224\244\nn--2H-\011{H2} \342\224\234F14: {f2}\342\224\244\nn--2Hs\011{H2} {zs} \342\224\234F14: {f2}\342\224\244\nn--2Hl\011{H2} {zl} \342\224\234F14: {f2}\342\224\244\nn--3h-\011{hn}\342\200\257{a} \342\224\234F14: {f3}\342\224\244\nn--3hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f3}\342\224\244\nn--3hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f3}\342\224\244\nn--3H-\011{H2} \342\224\234F14: {f3}\342\224\244\nn--3Hs\011{H2} {zs} \342\224\234F14: {f3}\342\224\244\nn--3Hl\011{H2} {zl} \342\224\234F14: {f3}\342\224\244\nn---h-\011{hn}\342\200\257{a}\nn---hs\011{hn}\342\200\257{a} {zs}\nn---hl\011{hn}\342\200\257{a} {zl}\nn---H-\011{H2}\nn---Hs\011{H2} {zs}\nn---Hl\011{H2} {zl}\nn-n1h-\011{hn}\342\200\257{a} (second: {sn})\nn-n1hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n1hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n1H-\011{H2} (second: {sn})\nn-n1Hs\011{H2} {zs} (second: {sn})\nn-n1Hl\011{H2} {zl} (second: {sn})\nn-n2h-\011{hn}\342\200\257{a} (second: {sn})\nn-n2hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n2hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n2H-\011{H2} (second: {sn})\nn-n2Hs\011{H2} {zs} (second: {sn})\nn-n2Hl\011{H2} {zl} (second: {sn})\nn-n3h-\011{hn}\342\200\257{a} (second: {sn})\nn-n3hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n3hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n3H-\011{H2} (second: {sn})\nn-n3Hs\011{H2} {zs} (second: {sn})\nn-n3Hl\011{H2} {zl} (second: {sn})\nn-n-h-\011{hn}\342\200\257{a} (second: {sn})\nn-n-hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n-hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n-H-\011{H2} (second: {sn})\nn-n-Hs\011{H2} {zs} (second: {sn})\nn-n-Hl\011{H2} {zl} (second: {sn})\nnn21h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnn21hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnn21hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnn21H-\011{H2}:{m2}:{s2}.{f1}\nnn21Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnn21Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnn22h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnn22hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnn22hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnn22H-\011{H2}:{m2}:{s2}.{f2}\nnn22Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnn22Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnn23h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnn23hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnn23hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnn23H-\011{H2}:{m2}:{s2}.{f3}\nnn23Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnn23Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnn2-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nnn2-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nnn2-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nnn2-H-\011{H2}:{m2}:{s2}\nnn2-Hs\011{H2}:{m2}:{s2} {zs}\nnn2-Hl\011{H2}:{m2}:{s2} {zl}\nnn-1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnn-1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnn-1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnn-1H-\011{H2}:{m2}:{s2}.{f1}\nnn-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnn-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnn-2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnn-2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnn-2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnn-2H-\011{H2}:{m2}:{s2}.{f2}\nnn-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnn-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnn-3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnn-3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnn-3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnn-3H-\011{H2}:{m2}:{s2}.{f3}\nnn-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnn-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnn--h-\011{hn}:{m2}\342\200\257{a}\nnn--hs\011{hn}:{m2}\342\200\257{a} {zs}\nnn--hl\011{hn}:{m2}\342\200\257{a} {zl}\nnn--H-\011{H2}:{m2}\nnn--Hs\011{H2}:{m2} {zs}\nnn--Hl\011{H2}:{m2} {zl}\nnnn1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnnn1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnnn1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnnn1H-\011{H2}:{m2}:{s2}.{f1}\nnnn1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnnn1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnnn2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnnn2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnnn2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnnn2H-\011{H2}:{m2}:{s2}.{f2}\nnnn2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnnn2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnnn3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnnn3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnnn3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnnn3H-\011{H2}:{m2}:{s2}.{f3}\nnnn3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnnn3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnnn-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nnnn-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nnnn-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nnnn-H-\011{H2}:{m2}:{s2}\nnnn-Hs\011{H2}:{m2}:{s2} {zs}\nnnn-Hl\011{H2}:{m2}:{s2} {zl}";
static const TsnStr tsn_lit3 = { .ptr = tsn_litd3, .u16 = 17812, .len = 18428 };
static char tsn_litd4[TSN_S_WIDE_SIZE(2489)] __attribute__((aligned(8))) = "l---222-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---222-H-\011{Wl} {H2}:{m2}:{s2}\nl---22--h-\011{Wl} {h2}:{m2}\342\200\257{a}\nl---22--H-\011{Wl} {H2}:{m2}\nl---22n-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---22n-H-\011{Wl} {H2}:{m2}:{s2}\nl---2---h-\011{Wl} {h2}\342\200\257{a}\nl---2n2-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---2n2-H-\011{Wl} {H2}:{m2}:{s2}\nl---2n--h-\011{Wl} {h2}:{m2}\342\200\257{a}\nl---2n--H-\011{Wl} {H2}:{m2}\nl---2nn-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---2nn-H-\011{Wl} {H2}:{m2}:{s2}\nl---n22-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---n22-H-\011{Wl} {H2}:{m2}:{s2}\nl---n2--h-\011{Wl} {hn}:{m2}\342\200\257{a}\nl---n2--H-\011{Wl} {H2}:{m2}\nl---n2n-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---n2n-H-\011{Wl} {H2}:{m2}:{s2}\nl---n---h-\011{Wl} {hn}\342\200\257{a}\nl---nn2-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---nn2-H-\011{Wl} {H2}:{m2}:{s2}\nl---nn--h-\011{Wl} {hn}:{m2}\342\200\257{a}\nl---nn--H-\011{Wl} {H2}:{m2}\nl---nnn-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---nnn-H-\011{Wl} {H2}:{m2}:{s2}\ns---222-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---222-H-\011{Ws} {H2}:{m2}:{s2}\ns---22--h-\011{Ws} {h2}:{m2}\342\200\257{a}\ns---22--H-\011{Ws} {H2}:{m2}\ns---22n-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---22n-H-\011{Ws} {H2}:{m2}:{s2}\ns---2---h-\011{Ws} {h2}\342\200\257{a}\ns---2n2-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---2n2-H-\011{Ws} {H2}:{m2}:{s2}\ns---2n--h-\011{Ws} {h2}:{m2}\342\200\257{a}\ns---2n--H-\011{Ws} {H2}:{m2}\ns---2nn-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---2nn-H-\011{Ws} {H2}:{m2}:{s2}\ns---n22-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---n22-H-\011{Ws} {H2}:{m2}:{s2}\ns---n2--h-\011{Ws} {hn}:{m2}\342\200\257{a}\ns---n2--H-\011{Ws} {H2}:{m2}\ns---n2n-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---n2n-H-\011{Ws} {H2}:{m2}:{s2}\ns---n---h-\011{Ws} {hn}\342\200\257{a}\ns---nn2-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---nn2-H-\011{Ws} {H2}:{m2}:{s2}\ns---nn--h-\011{Ws} {hn}:{m2}\342\200\257{a}\ns---nn--H-\011{Ws} {H2}:{m2}\ns---nnn-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---nnn-H-\011{Ws} {H2}:{m2}:{s2}\nn---222-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---222-H-\011{Wn} {H2}:{m2}:{s2}\nn---22--h-\011{Wn} {h2}:{m2}\342\200\257{a}\nn---22--H-\011{Wn} {H2}:{m2}\nn---22n-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---22n-H-\011{Wn} {H2}:{m2}:{s2}\nn---2---h-\011{Wn} {h2}\342\200\257{a}\nn---2n2-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---2n2-H-\011{Wn} {H2}:{m2}:{s2}\nn---2n--h-\011{Wn} {h2}:{m2}\342\200\257{a}\nn---2n--H-\011{Wn} {H2}:{m2}\nn---2nn-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---2nn-H-\011{Wn} {H2}:{m2}:{s2}\nn---n22-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---n22-H-\011{Wn} {H2}:{m2}:{s2}\nn---n2--h-\011{Wn} {hn}:{m2}\342\200\257{a}\nn---n2--H-\011{Wn} {H2}:{m2}\nn---n2n-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---n2n-H-\011{Wn} {H2}:{m2}:{s2}\nn---n---h-\011{Wn} {hn}\342\200\257{a}\nn---nn2-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---nn2-H-\011{Wn} {H2}:{m2}:{s2}\nn---nn--h-\011{Wn} {hn}:{m2}\342\200\257{a}\nn---nn--H-\011{Wn} {H2}:{m2}\nn---nnn-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---nnn-H-\011{Wn} {H2}:{m2}:{s2}";
static const TsnStr tsn_lit4 = { .ptr = tsn_litd4, .u16 = 2405, .len = 2489 };
static char tsn_litd5[TSN_S_WIDE_SIZE(1715)] __attribute__((aligned(8))) = "-fh\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\n-fH\011{H2}:{m2}:{s2} {zl}\n-lh\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\n-lH\011{H2}:{m2}:{s2} {zs}\n-mh\011{hn}:{m2}:{s2}\342\200\257{a}\n-mH\011{H2}:{m2}:{s2}\n-sh\011{hn}:{m2}\342\200\257{a}\n-sH\011{H2}:{m2}\nf-h\011{Wl}, {Ml} {Dn}, {Yn}\nf-H\011{Wl}, {Ml} {Dn}, {Yn}\nffh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zl}\nffH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zl}\nflh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zs}\nflH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zs}\nfmh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a}\nfmH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2}\nfsh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}\342\200\257{a}\nfsH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}\nl-h\011{Ml} {Dn}, {Yn}\nl-H\011{Ml} {Dn}, {Yn}\nlfh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zl}\nlfH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zl}\nllh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zs}\nllH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zs}\nlmh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a}\nlmH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2}\nlsh\011{Ml} {Dn}, {Yn} at {hn}:{m2}\342\200\257{a}\nlsH\011{Ml} {Dn}, {Yn} at {H2}:{m2}\nm-h\011{Ms} {Dn}, {Yn}\nm-H\011{Ms} {Dn}, {Yn}\nmfh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a} {zl}\nmfH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2} {zl}\nmlh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a} {zs}\nmlH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2} {zs}\nmmh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a}\nmmH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2}\nmsh\011{Ms} {Dn}, {Yn}, {hn}:{m2}\342\200\257{a}\nmsH\011{Ms} {Dn}, {Yn}, {H2}:{m2}\ns-h\011{Mn}/{Dn}/{Y2}\ns-H\011{Mn}/{Dn}/{Y2}\nsfh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a} {zl}\nsfH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2} {zl}\nslh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a} {zs}\nslH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2} {zs}\nsmh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a}\nsmH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2}\nssh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}\342\200\257{a}\nssH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}";
static const TsnStr tsn_lit5 = { .ptr = tsn_litd5, .u16 = 1675, .len = 1715 };
static const TsnStr tsn_lit6 = { .in = "Sun", .len = 3 };
static const TsnStr tsn_lit7 = { .in = "Mon", .len = 3 };
static const TsnStr tsn_lit8 = { .in = "Tue", .len = 3 };
static const TsnStr tsn_lit9 = { .in = "Wed", .len = 3 };
static const TsnStr tsn_lit10 = { .in = "Thu", .len = 3 };
static const TsnStr tsn_lit11 = { .in = "Fri", .len = 3 };
static const TsnStr tsn_lit12 = { .in = "Sat", .len = 3 };
static const TsnStr tsn_lit13 = { .in = "Jan", .len = 3 };
static const TsnStr tsn_lit14 = { .in = "Feb", .len = 3 };
static const TsnStr tsn_lit15 = { .in = "Mar", .len = 3 };
static const TsnStr tsn_lit16 = { .in = "Apr", .len = 3 };
static const TsnStr tsn_lit17 = { .in = "May", .len = 3 };
static const TsnStr tsn_lit18 = { .in = "Jun", .len = 3 };
static const TsnStr tsn_lit19 = { .in = "Jul", .len = 3 };
static const TsnStr tsn_lit20 = { .in = "Aug", .len = 3 };
static const TsnStr tsn_lit21 = { .in = "Sep", .len = 3 };
static const TsnStr tsn_lit22 = { .in = "Oct", .len = 3 };
static const TsnStr tsn_lit23 = { .in = "Nov", .len = 3 };
static const TsnStr tsn_lit24 = { .in = "Dec", .len = 3 };
static char tsn_litd25[TSN_S_WIDE_SIZE(116)] __attribute__((aligned(8))) = "Date \347\232\204 toString / toTimeString\357\274\232\350\277\231\344\270\252\346\227\266\345\214\272\345\234\250\350\277\231\344\270\200\345\271\264\347\232\204\345\205\250\345\220\215\357\274\210\345\244\217\344\273\244\346\227\266\347\232\204\347\211\271\346\256\212\346\203\205\345\206\265\357\274\211\345\222\214 Node \345\257\271\344\270\215\344\270\212";
static const TsnStr tsn_lit25 = { .ptr = tsn_litd25, .u16 = 62, .len = 116 };
static const TsnStr tsn_lit26 = { .in = "", .len = 0 };
static char tsn_litd27[TSN_S_WIDE_SIZE(121)] __attribute__((aligned(8))) = "Date \347\232\204 toString / toTimeString\357\274\232\344\270\215\347\237\245\351\201\223\350\277\231\344\270\252\346\227\266\345\214\272\347\232\204\345\205\250\345\220\215\357\274\210\347\234\213 TZ \347\216\257\345\242\203\345\217\230\351\207\217\346\210\226 /etc/localtime \346\214\207\347\232\204\346\227\266\345\214\272\357\274\211";
static const TsnStr tsn_lit27 = { .ptr = tsn_litd27, .u16 = 73, .len = 121 };
static const TsnStr tsn_lit28 = { .in = "0", .len = 1 };
static const TsnStr tsn_lit29 = { .in = "00", .len = 2 };
static const TsnStr tsn_lit30 = { .in = "-", .len = 1 };
static const TsnStr tsn_lit31 = { .in = " ", .len = 1 };
static const TsnStr tsn_lit32 = { .in = ":", .len = 1 };
static const TsnStr tsn_lit33 = { .in = "+", .len = 1 };
static const TsnStr tsn_lit34 = { .in = "GMT", .len = 3 };
static const TsnStr tsn_lit35 = { .in = " (", .len = 2 };
static const TsnStr tsn_lit36 = { .in = ")", .len = 1 };
static const TsnStr tsn_lit37 = { .in = "Date \347\232\204 ", .len = 9 };
static char tsn_litd38[TSN_S_WIDE_SIZE(97)] __attribute__((aligned(8))) = "\357\274\232\351\273\230\350\256\244\350\257\255\350\250\200\344\270\215\346\230\257 en-US\357\274\210\347\234\213 LC_ALL / LC_MESSAGES / LANG\357\274\211\357\274\214\345\210\253\347\232\204\350\257\255\350\250\200\347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211";
static const TsnStr tsn_lit38 = { .ptr = tsn_litd38, .u16 = 55, .len = 97 };
static const TsnStr tsn_lit39 = { .in = "/", .len = 1 };
static const TsnStr tsn_lit40 = { .in = " AM", .len = 3 };
static const TsnStr tsn_lit41 = { .in = " PM", .len = 3 };
static const TsnStr tsn_lit42 = { .in = "\n", .len = 1 };
static const TsnStr tsn_lit43 = { .in = "\011", .len = 1 };
static char tsn_litd44[TSN_S_WIDE_SIZE(37)] __attribute__((aligned(8))) = "Intl.DateTimeFormat\357\274\232\350\277\231\347\273\204\351\200\211\351\241\271\357\274\210";
static const TsnStr tsn_lit44 = { .ptr = tsn_litd44, .u16 = 25, .len = 37 };
static char tsn_litd45[TSN_S_WIDE_SIZE(24)] __attribute__((aligned(8))) = "\357\274\211\347\232\204\346\240\274\345\274\217\350\241\250\351\207\214\346\262\241\346\234\211";
static const TsnStr tsn_lit45 = { .ptr = tsn_litd45, .u16 = 8, .len = 24 };
static const TsnStr tsn_lit46 = { .in = "Sunday", .len = 6 };
static const TsnStr tsn_lit47 = { .in = "Monday", .len = 6 };
static const TsnStr tsn_lit48 = { .in = "Tuesday", .len = 7 };
static const TsnStr tsn_lit49 = { .in = "Wednesday", .len = 9 };
static const TsnStr tsn_lit50 = { .in = "Thursday", .len = 8 };
static const TsnStr tsn_lit51 = { .in = "Friday", .len = 6 };
static const TsnStr tsn_lit52 = { .in = "Saturday", .len = 8 };
static const TsnStr tsn_lit53 = { .in = "January", .len = 7 };
static const TsnStr tsn_lit54 = { .in = "February", .len = 8 };
static const TsnStr tsn_lit55 = { .in = "March", .len = 5 };
static const TsnStr tsn_lit56 = { .in = "April", .len = 5 };
static const TsnStr tsn_lit57 = { .in = "June", .len = 4 };
static const TsnStr tsn_lit58 = { .in = "July", .len = 4 };
static const TsnStr tsn_lit59 = { .in = "August", .len = 6 };
static const TsnStr tsn_lit60 = { .in = "September", .len = 9 };
static const TsnStr tsn_lit61 = { .in = "October", .len = 7 };
static const TsnStr tsn_lit62 = { .in = "November", .len = 8 };
static const TsnStr tsn_lit63 = { .in = "December", .len = 8 };
static const TsnStr tsn_lit64 = { .in = "Value ", .len = 6 };
static const TsnStr tsn_lit65 = { .ptr = " out of range for Intl.DateTimeFormat options property ", .u16 = 55, .len = 55 };
static const TsnStr tsn_lit66 = { .in = "2-digit", .len = 7 };
static const TsnStr tsn_lit67 = { .in = "numeric", .len = 7 };
static const TsnStr tsn_lit68 = { .in = "full", .len = 4 };
static const TsnStr tsn_lit69 = { .in = "long", .len = 4 };
static const TsnStr tsn_lit70 = { .in = "medium", .len = 6 };
static const TsnStr tsn_lit71 = { .in = "short", .len = 5 };
static char tsn_litd72[TSN_S_WIDE_SIZE(124)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\351\273\230\350\256\244\350\257\255\350\250\200\344\270\215\346\230\257 en-US\357\274\210\347\234\213 LC_ALL / LC_MESSAGES / LANG\357\274\211\357\274\214\345\210\253\347\232\204\350\257\255\350\250\200\347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211";
static const TsnStr tsn_lit72 = { .ptr = tsn_litd72, .u16 = 64, .len = 124 };
static const TsnStr tsn_lit73 = { .in = "en-US", .len = 5 };
static const TsnStr tsn_lit74 = { .in = "en-us", .len = 5 };
static const TsnStr tsn_lit75 = { .in = "en", .len = 2 };
static char tsn_litd76[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\350\257\255\350\250\200 \"";
static const TsnStr tsn_lit76 = { .ptr = tsn_litd76, .u16 = 14, .len = 38 };
static char tsn_litd77[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\" \347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211\357\274\210\345\217\252\346\234\211 en-US\357\274\211";
static const TsnStr tsn_lit77 = { .ptr = tsn_litd77, .u16 = 18, .len = 38 };
static const TsnStr tsn_lit78 = { .in = "EEEEE", .len = 5 };
static const TsnStr tsn_lit79 = { .in = "EEEE", .len = 4 };
static const TsnStr tsn_lit80 = { .in = "EEE", .len = 3 };
static const TsnStr tsn_lit81 = { .in = "narrow", .len = 6 };
static const TsnStr tsn_lit82 = { .in = "yy", .len = 2 };
static const TsnStr tsn_lit83 = { .in = "y", .len = 1 };
static const TsnStr tsn_lit84 = { .in = "MMMMM", .len = 5 };
static const TsnStr tsn_lit85 = { .in = "MMMM", .len = 4 };
static const TsnStr tsn_lit86 = { .in = "MMM", .len = 3 };
static const TsnStr tsn_lit87 = { .in = "MM", .len = 2 };
static const TsnStr tsn_lit88 = { .in = "M", .len = 1 };
static const TsnStr tsn_lit89 = { .in = "dd", .len = 2 };
static const TsnStr tsn_lit90 = { .in = "d", .len = 1 };
static const TsnStr tsn_lit91 = { .in = "HH", .len = 2 };
static const TsnStr tsn_lit92 = { .in = "H", .len = 1 };
static const TsnStr tsn_lit93 = { .in = "hh", .len = 2 };
static const TsnStr tsn_lit94 = { .in = "h", .len = 1 };
static const TsnStr tsn_lit95 = { .in = "mm", .len = 2 };
static const TsnStr tsn_lit96 = { .in = "m", .len = 1 };
static const TsnStr tsn_lit97 = { .in = "ss", .len = 2 };
static const TsnStr tsn_lit98 = { .in = "s", .len = 1 };
static const TsnStr tsn_lit99 = { .in = "SSS", .len = 3 };
static const TsnStr tsn_lit100 = { .in = "SS", .len = 2 };
static const TsnStr tsn_lit101 = { .in = "S", .len = 1 };
static const TsnStr tsn_lit102 = { .in = "3", .len = 1 };
static const TsnStr tsn_lit103 = { .in = "2", .len = 1 };
static const TsnStr tsn_lit104 = { .in = "1", .len = 1 };
static const TsnStr tsn_lit105 = { .in = "h23", .len = 3 };
static const TsnStr tsn_lit106 = { .in = "h12", .len = 3 };
static const TsnStr tsn_lit107 = { .in = "zzzz", .len = 4 };
static const TsnStr tsn_lit108 = { .in = "z", .len = 1 };
static char tsn_litd109[TSN_S_WIDE_SIZE(142)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\350\256\244\344\270\215\345\207\272\346\234\254\345\234\260\346\227\266\345\214\272\347\232\204\345\220\215\345\255\227\357\274\210TZ \347\216\257\345\242\203\345\217\230\351\207\217\346\210\226 /etc/localtime \346\214\207\347\232\204\346\227\266\345\214\272\344\270\215\345\234\250\346\240\270\345\257\271\350\277\207\347\232\204\346\227\266\345\214\272\350\241\250\351\207\214\357\274\211";
static const TsnStr tsn_lit109 = { .ptr = tsn_litd109, .u16 = 60, .len = 142 };
static const TsnStr tsn_lit110 = { .in = "{", .len = 1 };
static const TsnStr tsn_lit111 = { .in = "}", .len = 1 };
static const TsnStr tsn_lit112 = { .in = "W", .len = 1 };
static const TsnStr tsn_lit113 = { .in = "l", .len = 1 };
static const TsnStr tsn_lit114 = { .in = "Y", .len = 1 };
static const TsnStr tsn_lit115 = { .in = "n", .len = 1 };
static const TsnStr tsn_lit116 = { .in = "D", .len = 1 };
static const TsnStr tsn_lit117 = { .in = "f", .len = 1 };
static const TsnStr tsn_lit118 = { .in = "a", .len = 1 };
static const TsnStr tsn_lit119 = { .in = "gregory", .len = 7 };
static char tsn_litd120[TSN_S_WIDE_SIZE(35)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 calendar: \"";
static const TsnStr tsn_lit120 = { .ptr = tsn_litd120, .u16 = 33, .len = 35 };
static char tsn_litd121[TSN_S_WIDE_SIZE(21)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 gregory\357\274\211";
static const TsnStr tsn_lit121 = { .ptr = tsn_litd121, .u16 = 13, .len = 21 };
static const TsnStr tsn_lit122 = { .in = "latn", .len = 4 };
static char tsn_litd123[TSN_S_WIDE_SIZE(42)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 numberingSystem: \"";
static const TsnStr tsn_lit123 = { .ptr = tsn_litd123, .u16 = 40, .len = 42 };
static char tsn_litd124[TSN_S_WIDE_SIZE(18)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 latn\357\274\211";
static const TsnStr tsn_lit124 = { .ptr = tsn_litd124, .u16 = 10, .len = 18 };
static char tsn_litd125[TSN_S_WIDE_SIZE(36)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 hourCycle: \"";
static const TsnStr tsn_lit125 = { .ptr = tsn_litd125, .u16 = 34, .len = 36 };
static char tsn_litd126[TSN_S_WIDE_SIZE(23)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 h12\343\200\201h23\357\274\211";
static const TsnStr tsn_lit126 = { .ptr = tsn_litd126, .u16 = 13, .len = 23 };
static const TsnStr tsn_lit127 = { .in = "weekday", .len = 7 };
static const TsnStr tsn_lit128 = { .in = "nsl", .len = 3 };
static char tsn_litd129[TSN_S_WIDE_SIZE(34)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 era \351\200\211\351\241\271";
static const TsnStr tsn_lit129 = { .ptr = tsn_litd129, .u16 = 28, .len = 34 };
static const TsnStr tsn_lit130 = { .in = "year", .len = 4 };
static const TsnStr tsn_lit131 = { .in = "2n", .len = 2 };
static const TsnStr tsn_lit132 = { .in = "month", .len = 5 };
static const TsnStr tsn_lit133 = { .in = "2nxsl", .len = 5 };
static const TsnStr tsn_lit134 = { .in = "day", .len = 3 };
static char tsn_litd135[TSN_S_WIDE_SIZE(40)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 dayPeriod \351\200\211\351\241\271";
static const TsnStr tsn_lit135 = { .ptr = tsn_litd135, .u16 = 34, .len = 40 };
static const TsnStr tsn_lit136 = { .in = "hour", .len = 4 };
static const TsnStr tsn_lit137 = { .in = "minute", .len = 6 };
static const TsnStr tsn_lit138 = { .in = "second", .len = 6 };
static const TsnStr tsn_lit139 = { .ptr = "fractionalSecondDigits value is out of range.", .u16 = 45, .len = 45 };
static const TsnStr tsn_lit140 = { .in = "shortOffset", .len = 11 };
static const TsnStr tsn_lit141 = { .in = "longOffset", .len = 10 };
static const TsnStr tsn_lit142 = { .in = "shortGeneric", .len = 12 };
static const TsnStr tsn_lit143 = { .in = "longGeneric", .len = 11 };
static char tsn_litd144[TSN_S_WIDE_SIZE(39)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 timeZoneName: \"";
static const TsnStr tsn_lit144 = { .ptr = tsn_litd144, .u16 = 37, .len = 39 };
static char tsn_litd145[TSN_S_WIDE_SIZE(26)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 short\343\200\201long\357\274\211";
static const TsnStr tsn_lit145 = { .ptr = tsn_litd145, .u16 = 16, .len = 26 };
static const TsnStr tsn_lit146 = { .in = "timeZoneName", .len = 12 };
static const TsnStr tsn_lit147 = { .in = "sl", .len = 2 };
static const TsnStr tsn_lit148 = { .in = "dateStyle", .len = 9 };
static const TsnStr tsn_lit149 = { .in = "flms", .len = 4 };
static const TsnStr tsn_lit150 = { .in = "timeStyle", .len = 9 };
static char tsn_litd151[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\346\227\266\345\214\272 \"";
static const TsnStr tsn_lit151 = { .ptr = tsn_litd151, .u16 = 14, .len = 38 };
static char tsn_litd152[TSN_S_WIDE_SIZE(32)] __attribute__((aligned(8))) = "\" \344\270\215\345\234\250\346\240\270\345\257\271\350\277\207\347\232\204\346\227\266\345\214\272\350\241\250\351\207\214";
static const TsnStr tsn_lit152 = { .ptr = tsn_litd152, .u16 = 12, .len = 32 };
static const TsnStr tsn_lit153 = { .ptr = "Invalid option : timeStyle", .u16 = 26, .len = 26 };
static const TsnStr tsn_lit154 = { .ptr = "Invalid option : dateStyle", .u16 = 26, .len = 26 };
static const TsnStr tsn_lit155 = { .in = "---------", .len = 9 };
static const TsnStr tsn_lit156 = { .ptr = "Invalid option : option", .u16 = 23, .len = 23 };
static const TsnStr tsn_lit157 = { .in = "\342\200\257", .len = 3 };
static const TsnStr tsn_lit158 = { .in = "----", .len = 4 };
static const TsnStr tsn_lit159 = { .in = "{z", .len = 2 };
static const TsnStr tsn_lit160 = { .in = "literal", .len = 7 };
static const TsnStr tsn_lit161 = { .ptr = "fractionalSecond", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit162 = { .in = "dayPeriod", .len = 9 };
static const TsnStr tsn_lit163 = { .in = "AM", .len = 2 };
static const TsnStr tsn_lit164 = { .in = "PM", .len = 2 };
static char tsn_litd165[TSN_S_WIDE_SIZE(37)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\346\227\266\345\214\272 ";
static const TsnStr tsn_lit165 = { .ptr = tsn_litd165, .u16 = 13, .len = 37 };
static char tsn_litd166[TSN_S_WIDE_SIZE(43)] __attribute__((aligned(8))) = " \345\234\250\350\277\231\344\270\252\346\227\266\345\200\231\347\232\204\345\220\215\345\255\227\345\222\214 Node \345\257\271\344\270\215\344\270\212";
static const TsnStr tsn_lit166 = { .ptr = tsn_litd166, .u16 = 19, .len = 43 };
static char tsn_litd167[TSN_S_WIDE_SIZE(25)] __attribute__((aligned(8))) = " \347\232\204\345\244\217\344\273\244\346\227\266\346\262\241\346\234\211\345\220\215\345\255\227";
static const TsnStr tsn_lit167 = { .ptr = tsn_litd167, .u16 = 9, .len = 25 };
static const TsnStr tsn_lit168 = { .in = "\000", .len = 1 };
static char tsn_litd169[TSN_S_WIDE_SIZE(75)] __attribute__((aligned(8))) = "\351\235\236\346\263\225\346\227\245\346\234\237\347\232\204 toJSON()\357\274\210\347\273\223\346\236\234\346\230\257 null\357\274\214\345\243\260\346\230\216\347\232\204\347\261\273\345\236\213\345\215\264\346\230\257 string\357\274\211";
static const TsnStr tsn_lit169 = { .ptr = tsn_litd169, .u16 = 39, .len = 75 };
static const TsnStr tsn_lit170 = { .in = "Invalid Date", .len = 12 };
static const TsnStr tsn_lit171 = { .ptr = "toLocaleDateString()", .u16 = 20, .len = 20 };
static const TsnStr tsn_lit172 = { .ptr = "Invalid time value", .u16 = 18, .len = 18 };
static const TsnStr tsn_lit173 = { .in = "T", .len = 1 };
static const TsnStr tsn_lit174 = { .in = ".", .len = 1 };
static const TsnStr tsn_lit175 = { .in = "Z", .len = 1 };
static const TsnStr tsn_lit176 = { .in = ", ", .len = 2 };
static const TsnStr tsn_lit177 = { .in = " GMT", .len = 4 };
static const TsnStr tsn_lit178 = { .ptr = "toLocaleTimeString()", .u16 = 20, .len = 20 };
static const TsnStr tsn_lit179 = { .ptr = "toLocaleString()", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit180 = { .in = "number", .len = 6 };
static const TsnStr tsn_lit181 = { .in = "string", .len = 6 };
static const TsnStr tsn_lit182 = { .ptr = "async operations unsupported - update to Node 12+ (or Node 10-11 with the --experimental-worker CLI flag)", .u16 = 105, .len = 105 };
static const TsnStr tsn_lit183 = { .in = "length", .len = 6 };
static const TsnStr tsn_lit184 = { .ptr = "unexpected EOF", .u16 = 14, .len = 14 };
static const TsnStr tsn_lit185 = { .ptr = "invalid block type", .u16 = 18, .len = 18 };
static const TsnStr tsn_lit186 = { .ptr = "invalid length/literal", .u16 = 22, .len = 22 };
static const TsnStr tsn_lit187 = { .ptr = "invalid distance", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit188 = { .ptr = "stream finished", .u16 = 15, .len = 15 };
static const TsnStr tsn_lit189 = { .ptr = "no stream handler", .u16 = 17, .len = 17 };
static const TsnStr tsn_lit190 = { .in = "no callback", .len = 11 };
static const TsnStr tsn_lit191 = { .ptr = "invalid UTF-8 data", .u16 = 18, .len = 18 };
static const TsnStr tsn_lit192 = { .ptr = "extra field too long", .u16 = 20, .len = 20 };
static const TsnStr tsn_lit193 = { .ptr = "date not in range 1980-2099", .u16 = 27, .len = 27 };
static const TsnStr tsn_lit194 = { .ptr = "filename too long", .u16 = 17, .len = 17 };
static const TsnStr tsn_lit195 = { .ptr = "stream finishing", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit196 = { .ptr = "invalid zip data", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit197 = { .in = "code", .len = 4 };
static const TsnStr tsn_lit198 = { .in = "alpha ", .len = 6 };
static const TsnStr tsn_lit199 = { .in = "beta ", .len = 5 };
static const TsnStr tsn_lit200 = { .in = "gamma ", .len = 6 };
static const TsnStr tsn_lit201 = { .in = "delta\n", .len = 6 };
static const TsnStr tsn_lit202 = { .in = "epsilon ", .len = 8 };
static const TsnStr tsn_lit203 = { .in = "zeta ", .len = 5 };
static const TsnStr tsn_lit204 = { .in = "eta, ", .len = 5 };
static const TsnStr tsn_lit205 = { .in = "theta. ", .len = 7 };
static const TsnStr tsn_lit206 = { .in = "inflate", .len = 7 };
static const TsnStr tsn_lit207 = { .in = "ms ", .len = 3 };
static TsnStr v_M0_DATE_PAT;
static TsnStr v_M0_DATE_JOIN;
static TsnStr v_M0_TIME_PAT;
static TsnStr v_M0_EXCEPT_PAT;
static TsnStr v_M0_STYLE_PAT;
static int64_t v_M1_MS_DAY;
static int64_t v_M1_MAX_TIME;
static int64_t v_M1_MAX_LOCAL;
static TsnArr * v_M1_DAY_NAMES;
static TsnArr * v_M1_MONTH_NAMES;
static TsnArr * v_M1_CUM;
static TsnArr * v_M1_CUM_LEAP;
static double v_M1_cy;
static double v_M1_cm;
static int64_t vi_M1_cm;
static double v_M1_cd;
static double v_M1_civKey;
static double v_M1_offSec;
static double v_M1_offVal;
static TsnArr * v_M1_tzNames;
static bool v_M1_tzNamesLoaded;
static double v_M1_tzNameFrom;
static TsnArr * v_M1_fmtTables;
static TsnArr * v_M1_WEEKDAY_LONG;
static TsnArr * v_M1_MONTH_LONG;
static TsnArr * v_M1_NUM2;
static TsnArr * v_M1_STYLES;
static int64_t v_M1_T_END;
static int64_t v_M1_T_NUM;
static int64_t v_M1_T_SYM;
static int64_t v_M1_T_WS;
static int64_t v_M1_T_WORD;
static int64_t v_M1_T_OTHER;
static int64_t v_M1_K_NONE;
static int64_t v_M1_K_MONTH;
static int64_t v_M1_K_AMPM;
static int64_t v_M1_K_ZONE;
static int64_t v_M1_K_T;
static TsnArr * v_M1_WORDS;
static int64_t v_M1_NONE;
static struct C_M1_DateParser * v_M1_theParser;
static bool v_M1_blankNew;
static TsnFn v_M2_default;
static struct C_Uint8Array * v_M3_fleb;
static struct C_Uint8Array * v_M3_fdeb;
static struct C_Uint8Array * v_M3_clim;
static TsnFn v_M3_freb;
static struct C_Uint16Array * v_M3_fl;
static struct C_Int32Array * v_M3_revfl;
static struct C_Uint16Array * v_M3_fd;
static struct C_Int32Array * v_M3_revfd;
static struct C_Uint16Array * v_M3_rev;
static TsnFn v_M3_hMap;
static struct C_Uint8Array * v_M3_flt;
static struct C_Uint8Array * v_M3_fdt;
static struct C_Uint16Array * v_M3_flm;
static struct C_Uint16Array * v_M3_flrm;
static struct C_Uint16Array * v_M3_fdm;
static struct C_Uint16Array * v_M3_fdrm;
static TsnFn v_M3_max;
static TsnFn v_M3_bits;
static TsnFn v_M3_bits16;
static TsnFn v_M3_shft;
static TsnFn v_M3_slc;
static TsnArr * v_M3_ec;
static TsnFn v_M3_err;
static TsnFn v_M3_inflt;
static TsnFn v_M3_wbits;
static TsnFn v_M3_wbits16;
static TsnFn v_M3_hTree;
static TsnFn v_M3_ln;
static TsnFn v_M3_lc;
static TsnFn v_M3_clen;
static TsnFn v_M3_wfblk;
static TsnFn v_M3_wblk;
static struct C_Int32Array * v_M3_deo;
static struct C_Uint8Array * v_M3_et;
static TsnFn v_M3_dflt;
static struct C_Int32Array * v_M3_crct;
static TsnFn v_M3_dopt;
static struct C_TextEncoder * v_M3_te;
static struct C_TextDecoder * v_M3_td;
static int64_t v_M3_tds;
static int64_t v_M4_N;
static struct C_Uint8Array * v_bin;
static struct C_Uint8Array * v_txt;
static struct C_Uint8Array * v_a;
static struct C_Uint8Array * v_b;
static inline double f_M1_toInt(double v_x);
static inline double f_M1_timeClip(double v_t);
static inline bool f_M1_isLeap(double v_y);
static double f_M1_daysFromYearMonth(double v_y, double v_m);
static double f_M1_makeDay(double v_year, double v_month, double v_date);
static inline bool f_M1_isFiniteNum(double v_x);
static inline double f_M1_makeTime(double v_h, double v_m, double v_s, double v_ms);
static inline double f_M1_makeDate(double v_day, double v_time);
static void f_M1_civil(double v_days);
static inline double f_M1_weekday(double v_days);
static double f_M1_offsetAt(double v_t);
static inline double f_M1_toLocal(double v_t);
static double f_M1_toUtc(double v_tl);
static inline double f_M1_localToTime(double v_tl);
static double f_M1_equivalentTime(double v_t);
static TsnStr f_M1_tzName(double v_t);
static inline TsnStr f_M1_pad2(double v_n);
static inline TsnStr f_M1_pad3(double v_n);
static TsnStr f_M1_padN(double v_n, double v_width);
static inline TsnStr f_M1_yearText(double v_y);
static inline TsnStr f_M1_dateText(double v_days);
static TsnStr f_M1_clockText(double v_inDay);
static TsnStr f_M1_zoneText(double v_t, double v_off);
static inline void f_M1_needEnUs(TsnStr v_what);
static TsnStr f_M1_localeDateText(double v_days);
static TsnStr f_M1_localeTimeText(double v_inDay);
static inline TsnMap * f_M1_fmtTable(double v_i);
static inline TsnMap * fi_M1_fmtTable(int64_t v_i);
static TsnStr f_M1_fmtPat(double v_table, TsnStr v_key);
static TsnStr f_M1_optChar(TsnStr v_v, TsnStr v_prop, TsnArr * v_names, TsnStr v_chars);
static TsnStr f_M1_fmtLocale(TsnStr v_locales);
static void ctor_M1_TsnDateFormat(struct C_M1_TsnDateFormat *this_);
static void m_M1_TsnDateFormat___resolve(struct C_M1_TsnDateFormat *this_, bool v_reqHour);
static inline TsnArr * m_M1_TsnDateFormat___info(struct C_M1_TsnDateFormat *this_);
static inline TsnStr m_M1_TsnDateFormat___zoneId(struct C_M1_TsnDateFormat *this_);
static TsnStr f_M1_firstSub(TsnStr v_p, TsnArr * v_subs, TsnArr * v_vals);
static TsnStr f_M1_icuPattern(TsnStr v_pat);
static struct C_M1_TsnDateFormat * f_M1_makeDateFormat(TsnStr v_locales, struct S0 * v_o, double v_required, double v_defaults);
static inline double f_M1_optIndex(TsnStr v_c);
static TsnStr f_M1_formatDate(struct C_M1_TsnDateFormat * v_f, double v_t, TsnArr * v_parts);
static TsnStr f_M1_fmtZoneName(struct C_M1_TsnDateFormat * v_f, double v_t, bool v_long);
static bool f_M1_isSpace(double v_c);
static void ctor_M1_DateParser(struct C_M1_DateParser *this_);
static double m_M1_DateParser_es5(struct C_M1_DateParser *this_);
static inline bool m_M1_DateParser_isZ(struct C_M1_DateParser *this_);
static double m_M1_DateParser_finish(struct C_M1_DateParser *this_);
static inline bool m_M1_DateParser_isSign(struct C_M1_DateParser *this_);
static double m_M1_DateParser_next(struct C_M1_DateParser *this_);
static inline bool m_M1_DateParser_isSym(struct C_M1_DateParser *this_, double v_c);
static void m_M1_DateParser_push(struct C_M1_DateParser *this_, double v_kind, double v_a, double v_b, double v_len);
static inline bool m_M1_DateParser_isFixed(struct C_M1_DateParser *this_, double v_n);
static double m_M1_DateParser_millis(struct C_M1_DateParser *this_, double v_p);
static inline bool m_M1_DateParser_timeAdd(struct C_M1_DateParser *this_, double v_n);
static bool m_M1_DateParser_legacy(struct C_M1_DateParser *this_, double v_at);
static inline bool m_M1_DateParser_isEnd(struct C_M1_DateParser *this_);
static void m_M1_DateParser_tzSet(struct C_M1_DateParser *this_, double v_hours);
static inline bool m_M1_DateParser_timeExpects(struct C_M1_DateParser *this_, double v_n);
static inline bool m_M1_DateParser_skipSym(struct C_M1_DateParser *this_, double v_c);
static void m_M1_DateParser_reset(struct C_M1_DateParser *this_);
static void m_M1_DateParser_tokenize(struct C_M1_DateParser *this_, TsnStr v_s);
static bool m_M1_DateParser_timeAddFinal(struct C_M1_DateParser *this_, double v_n);
static inline bool m_M1_DateParser_isNum(struct C_M1_DateParser *this_);
static inline double m_M1_DateParser_num(struct C_M1_DateParser *this_);
static double f_M1_parseDate(TsnStr v_s);
static struct C_M1_Date * f_M1_blank(void);
static inline void ctor_M1_Date(struct C_M1_Date *this_);
static double m_M1_Date_getUTCMonth(struct C_M1_Date *this_);
static inline double m_M1_Date_setDate(struct C_M1_Date *this_, double v_d);
static inline double m_M1_Date_setUTCMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms);
static inline double m_M1_Date_setUTCSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms);
static TsnStr m_M1_Date_toJSON(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toDateString(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCHours(struct C_M1_Date *this_, double v_h);
static inline double m_M1_Date_setFullYear(struct C_M1_Date *this_, double v_y);
static TsnStr m_M1_Date_toLocaleDateString(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toISOString(struct C_M1_Date *this_);
static double m_M1_Date_getUTCMinutes(struct C_M1_Date *this_);
static inline double m_M1_Date_setSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms);
static inline double m_M1_Date_setMonth(struct C_M1_Date *this_, double v_mo);
static inline double m_M1_Date_setMilliseconds(struct C_M1_Date *this_, double v_ms);
static inline double m_M1_Date_setMinutes(struct C_M1_Date *this_, double v_mi);
static inline double m_M1_Date_setUTCFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d);
static inline double m_M1_Date_setHours(struct C_M1_Date *this_, double v_h);
static inline double m_M1_Date_setHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s);
static double m_M1_Date_getFullYear(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo);
static double m_M1_Date___setClock(struct C_M1_Date *this_, bool v_local, double v_which, double v_v0, double v_v1, double v_v2, double v_v3, double v_count);
static TsnStr m_M1_Date_toLocaleString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options);
static inline double m_M1_Date_setUTCMinutes(struct C_M1_Date *this_, double v_mi);
static double m_M1_Date_getHours(struct C_M1_Date *this_);
static inline double m_M1_Date_setMonth__2(struct C_M1_Date *this_, double v_mo, double v_d);
static inline double m_M1_Date_setUTCSeconds(struct C_M1_Date *this_, double v_s);
static inline double m_M1_Date_setFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d);
static double m_M1_Date_getUTCDay(struct C_M1_Date *this_);
static inline double m_M1_Date_setHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms);
static inline double m_M1_Date_setSeconds(struct C_M1_Date *this_, double v_s);
static inline double m_M1_Date_getTime(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCMonth(struct C_M1_Date *this_, double v_mo);
static double m_M1_Date_getDate(struct C_M1_Date *this_);
static TsnStr m_M1_Date___json(struct C_M1_Date *this_);
static double m_M1_Date_getMonth(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toUTCString(struct C_M1_Date *this_);
static inline double m_M1_Date_setMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms);
static inline double m_M1_Date_setFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo);
static double m_M1_Date_getUTCDate(struct C_M1_Date *this_);
static inline double m_M1_Date_setHours__2(struct C_M1_Date *this_, double v_h, double v_mi);
static inline double m_M1_Date_setUTCHours__2(struct C_M1_Date *this_, double v_h, double v_mi);
static inline double m_M1_Date_setUTCHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms);
static double m_M1_Date_getUTCMilliseconds(struct C_M1_Date *this_);
static double m_M1_Date_getSeconds(struct C_M1_Date *this_);
static double m_M1_Date_getUTCHours(struct C_M1_Date *this_);
static inline double m_M1_Date_setMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s);
static inline double m_M1_Date_setUTCFullYear(struct C_M1_Date *this_, double v_y);
static double m_M1_Date_getUTCSeconds(struct C_M1_Date *this_);
static double m_M1_Date_getTimezoneOffset(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toLocaleDateString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options);
static TsnStr m_M1_Date_toLocaleTimeString(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCMilliseconds(struct C_M1_Date *this_, double v_ms);
static double m_M1_Date_getMinutes(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s);
static inline double m_M1_Date_setUTCDate(struct C_M1_Date *this_, double v_d);
static TsnStr m_M1_Date_toString(struct C_M1_Date *this_);
static double m_M1_Date_getUTCFullYear(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toLocaleString(struct C_M1_Date *this_);
static inline double m_M1_Date_setUTCMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s);
static double m_M1_Date_getDay(struct C_M1_Date *this_);
static double m_M1_Date_getMilliseconds(struct C_M1_Date *this_);
static inline double m_M1_Date_valueOf(struct C_M1_Date *this_);
static double m_M1_Date___setDay(struct C_M1_Date *this_, bool v_local, double v_which, double v_v0, double v_v1, double v_v2, double v_count);
static inline double m_M1_Date_setUTCMonth__2(struct C_M1_Date *this_, double v_mo, double v_d);
static TsnStr m_M1_Date_toLocaleTimeString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options);
static inline double m_M1_Date_setTime(struct C_M1_Date *this_, double v_time);
static TsnStr m_M1_Date___inspect(struct C_M1_Date *this_);
static TsnStr m_M1_Date_toTimeString(struct C_M1_Date *this_);
static inline struct C_M1_Date * sm_M1_Date_new__2(double v_y, double v_mo);
static struct C_M1_Date * sm_M1_Date___local(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms);
static double sm_M1_Date___utc(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms);
static inline double sm_M1_Date_UTC__5(double v_y, double v_mo, double v_d, double v_h, double v_mi);
static inline struct C_M1_Date * sm_M1_Date_new__5(double v_y, double v_mo, double v_d, double v_h, double v_mi);
static inline double sm_M1_Date_UTC__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s);
static inline struct C_M1_Date * sm_M1_Date_new__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s);
static inline double sm_M1_Date_UTC__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms);
static inline struct C_M1_Date * sm_M1_Date_new__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms);
static inline double sm_M1_Date_UTC__3(double v_y, double v_mo, double v_d);
static inline struct C_M1_Date * sm_M1_Date_new__4(double v_y, double v_mo, double v_d, double v_h);
static inline double sm_M1_Date_now(void);
static inline double sm_M1_Date_UTC(double v_y);
static inline struct C_M1_Date * sm_M1_Date_new__3(double v_y, double v_mo, double v_d);
static struct C_M1_Date * sm_M1_Date_new__v(TsnDyn v_value);
static inline double sm_M1_Date_UTC__4(double v_y, double v_mo, double v_d, double v_h);
static inline double sm_M1_Date_parse(TsnStr v_s);
static inline double sm_M1_Date_UTC__2(double v_y, double v_mo);
static void * lam_1(void *env, TsnStr v__, double v___, TsnDyn v____, TsnArr * v_____, TsnFn v_cb);
static inline void lam_2(struct Env2 *env);
static int tsn_iv0(TsnFn f, const void *arg, void *out);
static inline void lam_3(void *env);
static struct S14 lamc_M3_freb(void *env, struct C_Uint8Array * v_eb, double v_start);
static struct C_Uint16Array * lamc_M3_hMap(void *env, struct C_Uint8Array * v_cd, double v_mb, double v_r);
static double lamc_M3_max(void *env, TsnDyn v_a);
static inline double lamc_M3_bits(void *env, struct C_Uint8Array * v_d, double v_p, double v_m);
static inline double lamc_M3_bits16(void *env, struct C_Uint8Array * v_d, double v_p);
static inline double lamc_M3_shft(void *env, double v_p);
static struct C_Uint8Array * lamc_M3_slc(void *env, struct C_Uint8Array * v_v, double v_s, double v_e);
static struct C_Error * lamc_M3_err(void *env, double v_ind, TsnDyn v_msg, double v_nt);
static struct C_Uint8Array * lamc_M3_inflt(void *env, struct C_Uint8Array * v_dat, struct S2 * v_st, struct C_Uint8Array * v_buf, struct C_Uint8Array * v_dict);
static inline void lam_13(struct Env13 *env, double v_l);
static void lamc_M3_wbits(void *env, struct C_Uint8Array * v_d, double v_p, double v_v);
static void lamc_M3_wbits16(void *env, struct C_Uint8Array * v_d, double v_p, double v_v);
static struct S15 lamc_M3_hTree(void *env, struct C_Uint16Array * v_d, double v_mb);
static inline double lam_17(void *env, struct R0 * v_a, struct R0 * v_b);
static double tsn_sc_0(void *ctx, const void *a, const void *b);
static inline double lam_18(struct Env18 *env, struct R0 * v_a, struct R0 * v_b);
static inline double lamc_M3_ln(void *env, struct R0 * v_n, struct C_Uint16Array * v_l, double v_d);
static struct S16 lamc_M3_lc(void *env, struct C_Uint8Array * v_c);
static inline void lam_21(struct Env21 *env, double v_v);
static double lamc_M3_clen(void *env, struct C_Uint16Array * v_cf, struct C_Uint8Array * v_cl);
static double lamc_M3_wfblk(void *env, struct C_Uint8Array * v_out, double v_pos, struct C_Uint8Array * v_dat);
static double lamc_M3_wblk(void *env, struct C_Uint8Array * v_dat, struct C_Uint8Array * v_out, double v_final, struct C_Int32Array * v_syms, struct C_Uint16Array * v_lf, struct C_Uint16Array * v_df, double v_eb, double v_li, double v_bs, double v_bl, double v_p);
static struct C_Uint8Array * lamc_M3_dflt(void *env, struct C_Uint8Array * v_dat, double v_lvl, double v_plvl, double v_pre, double v_post, struct S4 * v_st);
static inline double lam_26(struct Env26 *env, double v_i);
static struct C_Int32Array * lam_27(void *env);
static inline struct C_Uint8Array * lamc_M3_dopt(void *env, struct C_Uint8Array * v_dat, struct S5 v_opt, double v_pre, double v_post, struct S4 * v_st);
static inline struct C_Uint8Array * f_M3_deflateSync(struct C_Uint8Array * v_data, struct S5 * v_opts);
static inline struct C_Uint8Array * f_M3_inflateSync(struct C_Uint8Array * v_data, struct S17 * v_opts);
static struct C_Uint8Array * f_M4_makeBin(void);
static struct C_Uint8Array * f_M4_makeTxt(void);
static double f_M4_sum32(struct C_Uint8Array * v_b);
static const TsnClass cls_M1_TsnDateFormat = { NULL, "TsnDateFormat", NULL, NULL, { (void *)m_M1_TsnDateFormat___info, (void *)m_M1_TsnDateFormat___zoneId, (void *)m_M1_TsnDateFormat___resolve } };
static const TsnClass cls_M1_DateParser = { NULL, "DateParser", NULL, NULL, { (void *)m_M1_DateParser_reset, (void *)m_M1_DateParser_push, (void *)m_M1_DateParser_tokenize, (void *)m_M1_DateParser_next, (void *)m_M1_DateParser_isNum, (void *)m_M1_DateParser_isFixed, (void *)m_M1_DateParser_num, (void *)m_M1_DateParser_isSym, (void *)m_M1_DateParser_isSign, (void *)m_M1_DateParser_isEnd, (void *)m_M1_DateParser_isZ, (void *)m_M1_DateParser_skipSym, (void *)m_M1_DateParser_millis, (void *)m_M1_DateParser_timeAdd, (void *)m_M1_DateParser_timeAddFinal, (void *)m_M1_DateParser_timeExpects, (void *)m_M1_DateParser_tzSet, (void *)m_M1_DateParser_es5, (void *)m_M1_DateParser_legacy, (void *)m_M1_DateParser_finish } };
static const TsnClass cls_M1_Date = { NULL, "Date", NULL, NULL, { (void *)m_M1_Date_getTime, (void *)m_M1_Date_valueOf, (void *)m_M1_Date_getUTCFullYear, (void *)m_M1_Date_getUTCMonth, (void *)m_M1_Date_getUTCDate, (void *)m_M1_Date_getUTCDay, (void *)m_M1_Date_getUTCHours, (void *)m_M1_Date_getUTCMinutes, (void *)m_M1_Date_getUTCSeconds, (void *)m_M1_Date_getUTCMilliseconds, (void *)m_M1_Date_getFullYear, (void *)m_M1_Date_getMonth, (void *)m_M1_Date_getDate, (void *)m_M1_Date_getDay, (void *)m_M1_Date_getHours, (void *)m_M1_Date_getMinutes, (void *)m_M1_Date_getSeconds, (void *)m_M1_Date_getMilliseconds, (void *)m_M1_Date_getTimezoneOffset, (void *)m_M1_Date_setTime, (void *)m_M1_Date___setClock, (void *)m_M1_Date_setMilliseconds, (void *)m_M1_Date_setUTCMilliseconds, (void *)m_M1_Date_setSeconds, (void *)m_M1_Date_setSeconds__2, (void *)m_M1_Date_setUTCSeconds, (void *)m_M1_Date_setUTCSeconds__2, (void *)m_M1_Date_setMinutes, (void *)m_M1_Date_setMinutes__2, (void *)m_M1_Date_setMinutes__3, (void *)m_M1_Date_setUTCMinutes, (void *)m_M1_Date_setUTCMinutes__2, (void *)m_M1_Date_setUTCMinutes__3, (void *)m_M1_Date_setHours, (void *)m_M1_Date_setHours__2, (void *)m_M1_Date_setHours__3, (void *)m_M1_Date_setHours__4, (void *)m_M1_Date_setUTCHours, (void *)m_M1_Date_setUTCHours__2, (void *)m_M1_Date_setUTCHours__3, (void *)m_M1_Date_setUTCHours__4, (void *)m_M1_Date___setDay, (void *)m_M1_Date_setDate, (void *)m_M1_Date_setUTCDate, (void *)m_M1_Date_setMonth, (void *)m_M1_Date_setMonth__2, (void *)m_M1_Date_setUTCMonth, (void *)m_M1_Date_setUTCMonth__2, (void *)m_M1_Date_setFullYear, (void *)m_M1_Date_setFullYear__2, (void *)m_M1_Date_setFullYear__3, (void *)m_M1_Date_setUTCFullYear, (void *)m_M1_Date_setUTCFullYear__2, (void *)m_M1_Date_setUTCFullYear__3, (void *)m_M1_Date_toISOString, (void *)m_M1_Date_toJSON, (void *)m_M1_Date___json, (void *)m_M1_Date___inspect, (void *)m_M1_Date_toUTCString, (void *)m_M1_Date_toString, (void *)m_M1_Date_toDateString, (void *)m_M1_Date_toTimeString, (void *)m_M1_Date_toLocaleString, (void *)m_M1_Date_toLocaleString__l, (void *)m_M1_Date_toLocaleDateString, (void *)m_M1_Date_toLocaleDateString__l, (void *)m_M1_Date_toLocaleTimeString, (void *)m_M1_Date_toLocaleTimeString__l } };
static const TsnClass cls_lit0 = { NULL, "Object", { NULL } };
static const TsnClass cls_lit1 = { NULL, "Object", { NULL } };
static const TsnClass cls_lit2 = { NULL, "Object", { NULL } };
static const TsnClass cls_lit3 = { NULL, "Object", { NULL } };

static inline double f_M1_toInt(double v_x) {
if ((v_x != v_x)) {
{ double tsn_ret = 0.0; return tsn_ret; }
}
{ double tsn_ret = (trunc(v_x) + 0.0); return tsn_ret; }
abort();
}

static inline double f_M1_timeClip(double v_t) {
if ((!((v_t >= (-((double)v_M1_MAX_TIME))) && (v_t <= ((double)v_M1_MAX_TIME))))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = (trunc(v_t) + 0.0); return tsn_ret; }
abort();
}

static inline bool f_M1_isLeap(double v_y) {
{ bool tsn_ret = ((tsn_mod(v_y, 4.0) == 0.0) && (((tsn_mod(v_y, 100.0) != 0.0) || (tsn_mod(v_y, 400.0) == 0.0)))); return tsn_ret; }
abort();
}

static double f_M1_daysFromYearMonth(double v_y, double v_m) {
double v_yd = (v_y + 399999.0);
int64_t v_base = 146816162LL;
double v_d = (((((365.0 * v_yd) + trunc((v_yd / 4.0))) - trunc((v_yd / 100.0))) + trunc((v_yd / 400.0))) - ((double)v_base));
{ double tsn_ret = (v_d + ((f_M1_isLeap(v_y) ? (*(double *)tsn_arr_at(v_M1_CUM_LEAP, v_m, sizeof(double), tsn_undef_cell_num())) : (*(double *)tsn_arr_at(v_M1_CUM, v_m, sizeof(double), tsn_undef_cell_num()))))); return tsn_ret; }
abort();
}

static double f_M1_makeDay(double v_year, double v_month, double v_date) {
if ((!((((v_year >= (-1000000.0)) && (v_year <= 1000000.0)) && (v_month >= (-10000000.0))) && (v_month <= 10000000.0)))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
if ((((v_date != v_date) || (v_date == INFINITY)) || (v_date == (-INFINITY)))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
double v_y = trunc(v_year);
double v_m = trunc(v_month);
(v_y += trunc((v_m / 12.0)));
(v_m = tsn_mod(v_m, 12.0));
if ((v_m < 0.0)) {
{
(v_m += 12.0);
(v_y -= 1.0);
}
}
{ double tsn_ret = ((f_M1_daysFromYearMonth(v_y, (v_m + 0.0)) - 1.0) + f_M1_toInt(v_date)); return tsn_ret; }
abort();
}

static inline bool f_M1_isFiniteNum(double v_x) {
{ bool tsn_ret = (((v_x == v_x) && (v_x != INFINITY)) && (v_x != (-INFINITY))); return tsn_ret; }
abort();
}

static inline double f_M1_makeTime(double v_h, double v_m, double v_s, double v_ms) {
if (((((!f_M1_isFiniteNum(v_h)) || (!f_M1_isFiniteNum(v_m))) || (!f_M1_isFiniteNum(v_s))) || (!f_M1_isFiniteNum(v_ms)))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = ((((f_M1_toInt(v_h) * 3600000.0) + (f_M1_toInt(v_m) * 60000.0)) + (f_M1_toInt(v_s) * 1000.0)) + f_M1_toInt(v_ms)); return tsn_ret; }
abort();
}

static inline double f_M1_makeDate(double v_day, double v_time) {
if (((!f_M1_isFiniteNum(v_day)) || (!f_M1_isFiniteNum(v_time)))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = ((v_day * ((double)v_M1_MS_DAY)) + v_time); return tsn_ret; }
abort();
}

static void f_M1_civil(double v_days) {
if ((v_days == v_M1_civKey)) {
{ return; }
}
(v_M1_civKey = v_days);
double v_z = (v_days + 719468.0);
double v_era = floor((v_z / 146097.0));
double v_doe = (v_z - (v_era * 146097.0));
double v_yoe = floor((((((v_doe - floor((v_doe / 1460.0))) + floor((v_doe / 36524.0))) - floor((v_doe / 146096.0)))) / 365.0));
double v_doy = (v_doe - ((((365.0 * v_yoe) + floor((v_yoe / 4.0))) - floor((v_yoe / 100.0)))));
double v_mp = floor(((((5.0 * v_doy) + 2.0)) / 153.0));
(v_M1_cd = ((v_doy - floor(((((153.0 * v_mp) + 2.0)) / 5.0))) + 1.0));
double v_m = ((v_mp < 10.0) ? (v_mp + 3.0) : (v_mp - 9.0));
int64_t vi_m = tsn_d2s(v_m);
(v_M1_cy = ((v_yoe + (v_era * 400.0)) + (((v_m <= 2.0) ? 1.0 : 0.0))));
({ (v_M1_cm = (v_m - 1.0)); vi_M1_cm = tsn_sh_add(vi_m, (-1LL), v_M1_cm); });
}

static inline double f_M1_weekday(double v_days) {
double v_w = tsn_mod(((v_days + 4.0)), 7.0);
{ double tsn_ret = ((v_w < 0.0) ? (v_w + 7.0) : (v_w + 0.0)); return tsn_ret; }
abort();
}

static double f_M1_offsetAt(double v_t) {
TsnMark tsn_m = tsn_mark();
double v_c = v_t;
if ((v_c > ((double)v_M1_MAX_TIME))) {
(v_c = ((double)v_M1_MAX_TIME));
}
if ((v_c < (-((double)v_M1_MAX_TIME)))) {
(v_c = (-((double)v_M1_MAX_TIME)));
}
double v_sec = floor((v_c / 1000.0));
if ((v_sec != v_M1_offSec)) {
{
(v_M1_offVal = (({ double gx7 = __tsn_tz_offset(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx7; }) * 1000.0));
(v_M1_offSec = v_sec);
}
}
{ double tsn_ret = v_M1_offVal; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double f_M1_toLocal(double v_t) {
{ double tsn_ret = (v_t + ({ double gx8 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx8; })); return tsn_ret; }
abort();
}

static double f_M1_toUtc(double v_tl) {
double v_a = ({ double gx9 = f_M1_offsetAt((v_tl - ((double)v_M1_MS_DAY))); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx9; });
double v_b = ({ double gx10 = f_M1_offsetAt((v_tl + ((double)v_M1_MS_DAY))); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx10; });
double v_u1 = (v_tl - v_a);
if ((v_a == v_b)) {
{ double tsn_ret = v_u1; return tsn_ret; }
}
if ((({ double gx11 = f_M1_offsetAt(v_u1); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx11; }) == v_a)) {
{ double tsn_ret = v_u1; return tsn_ret; }
}
double v_u2 = (v_tl - v_b);
if ((({ double gx12 = f_M1_offsetAt(v_u2); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx12; }) == v_b)) {
{ double tsn_ret = v_u2; return tsn_ret; }
}
{ double tsn_ret = v_u1; return tsn_ret; }
abort();
}

static inline double f_M1_localToTime(double v_tl) {
if ((!((v_tl >= (-((double)v_M1_MAX_LOCAL))) && (v_tl <= ((double)v_M1_MAX_LOCAL))))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = f_M1_timeClip(({ double gx13 = f_M1_toUtc(trunc(v_tl)); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx13; })); return tsn_ret; }
abort();
}

static double f_M1_equivalentTime(double v_t) {
double v_days = floor((v_t / ((double)v_M1_MS_DAY)));
double v_inDay = (v_t - (v_days * ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
double v_y = v_M1_cy;
double v_m = v_M1_cm;
double v_d = v_M1_cd;
double v_wd = f_M1_weekday(f_M1_daysFromYearMonth(v_y, 0.0));
double v_recent = (((f_M1_isLeap(v_y) ? 1956.0 : 1967.0)) + (tsn_mod(((v_wd * 12.0)), 28.0)));
double v_ey = (2008.0 + (tsn_mod((((v_recent + (3.0 * 28.0)) - 2008.0)), 28.0)));
{ double tsn_ret = (((((f_M1_daysFromYearMonth(v_ey, v_m) + v_d) - 1.0)) * ((double)v_M1_MS_DAY)) + v_inDay); return tsn_ret; }
abort();
}

static TsnStr f_M1_tzName(double v_t) {
TsnMark tsn_m = tsn_mark();
if ((!v_M1_tzNamesLoaded)) {
{
(v_M1_tzNames = ({ TsnArr * gx15 = (TsnArr *)__tsn_tz_names(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx15; }));
(v_M1_tzNameFrom = ({ double gx16 = __tsn_tz_name_from(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx16; }));
(v_M1_tzNamesLoaded = true);
}
}
double v_q = v_t;
if (((v_q < 0.0) || (v_q > 2147483647000.0))) {
(v_q = f_M1_equivalentTime(v_q));
}
double v_sec = floor((v_q / 1000.0));
if ((v_sec < v_M1_tzNameFrom)) {
({ __tsn_unsupported(tsn_lit25); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
TsnStr v_name = ((((int64_t)(v_M1_tzNames)->len) < 2LL) ? tsn_lit26 : (({ bool gx17 = __tsn_tz_isdst(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx17; }) ? (*(TsnStr *)tsn_arr_at_i(v_M1_tzNames, 1LL, sizeof(TsnStr), tsn_undef_cell_str())) : (*(TsnStr *)tsn_arr_at_i(v_M1_tzNames, 0LL, sizeof(TsnStr), tsn_undef_cell_str()))));
if ((tsn_s_length_i(v_name) == 0LL)) {
({ __tsn_unsupported(tsn_lit27); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = v_name; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnStr f_M1_pad2(double v_n) {
{ TsnStr tsn_ret = ((v_n < 10.0) ? tsn_concat_sn(tsn_lit28, v_n) : tsn_concat_sn(tsn_lit26, v_n)); return tsn_ret; }
abort();
}

static inline TsnStr f_M1_pad3(double v_n) {
{ TsnStr tsn_ret = ((v_n < 10.0) ? tsn_concat_sn(tsn_lit29, v_n) : ((v_n < 100.0) ? tsn_concat_sn(tsn_lit28, v_n) : tsn_concat_sn(tsn_lit26, v_n))); return tsn_ret; }
abort();
}

static TsnStr f_M1_padN(double v_n, double v_width) {
TsnStr v_s = tsn_concat_sn(tsn_lit26, v_n);
while ((tsn_s_length(v_s) < v_width)) {
(v_s = tsn_concat(tsn_lit28, v_s));
}
{ TsnStr tsn_ret = v_s; return tsn_ret; }
abort();
}

static inline TsnStr f_M1_yearText(double v_y) {
{ TsnStr tsn_ret = ((v_y < 0.0) ? tsn_concat(tsn_lit30, f_M1_padN((-v_y), 4.0)) : f_M1_padN(v_y, 4.0)); return tsn_ret; }
abort();
}

static inline TsnStr f_M1_dateText(double v_days) {
f_M1_civil(v_days);
{ TsnStr tsn_ret = tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(({ TsnStr ts_ = ({ TsnStr *ip20 = (TsnStr *)tsn_arr_opt(v_M1_DAY_NAMES, f_M1_weekday(v_days), sizeof(TsnStr)); ip20 ? (*ip20) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; }), tsn_lit31), ({ TsnStr ts_ = ({ TsnStr *ip21 = (TsnStr *)tsn_arr_opt_sh(v_M1_MONTH_NAMES, vi_M1_cm, v_M1_cm, sizeof(TsnStr)); ip21 ? (*ip21) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit31), f_M1_pad2(v_M1_cd)), tsn_lit31), f_M1_yearText(v_M1_cy)); return tsn_ret; }
abort();
}

static TsnStr f_M1_clockText(double v_inDay) {
double v_h = floor((v_inDay / 3600000.0));
double v_m = tsn_mod(floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(floor((v_inDay / 1000.0)), 60.0);
{ TsnStr tsn_ret = ({ TsnStr cp22[5]; cp22[0] = f_M1_pad2(v_h); cp22[1] = tsn_lit32; cp22[2] = f_M1_pad2(v_m); cp22[3] = tsn_lit32; cp22[4] = f_M1_pad2(v_s); tsn_concat_arr(cp22, 5); }); return tsn_ret; }
abort();
}

static TsnStr f_M1_zoneText(double v_t, double v_off) {
double v_mins = trunc((v_off / 60000.0));
TsnStr v_sign = tsn_lit33;
if ((v_mins < 0.0)) {
{
(v_sign = tsn_lit30);
(v_mins = (-v_mins));
}
}
{ TsnStr tsn_ret = ({ TsnStr cp24[7]; cp24[0] = tsn_lit34; cp24[1] = v_sign; cp24[2] = f_M1_pad2(floor((v_mins / 60.0))); cp24[3] = f_M1_pad2(tsn_mod(v_mins, 60.0)); cp24[4] = tsn_lit35; cp24[5] = ({ TsnStr gx23 = f_M1_tzName(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { return (TsnStr){0}; } gx23; }); cp24[6] = tsn_lit36; tsn_concat_arr(cp24, 7); }); return tsn_ret; }
abort();
}

static inline void f_M1_needEnUs(TsnStr v_what) {
TsnMark tsn_m = tsn_mark();
if ((!({ bool gx25 = __tsn_locale_en_us(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx25; }))) {
({ __tsn_unsupported(({ TsnStr cp26[3]; cp26[0] = tsn_lit37; cp26[1] = v_what; cp26[2] = tsn_lit38; tsn_concat_arr(cp26, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
tsn_release(tsn_m);
}

static TsnStr f_M1_localeDateText(double v_days) {
f_M1_civil(v_days);
double v_y = ((v_M1_cy > 0.0) ? v_M1_cy : (1.0 - v_M1_cy));
{ TsnStr tsn_ret = ({ TsnStr cp27[5]; cp27[0] = tsn_num_str((v_M1_cm + 1.0)); cp27[1] = tsn_lit39; cp27[2] = tsn_num_str(v_M1_cd); cp27[3] = tsn_lit39; cp27[4] = tsn_num_str(v_y); tsn_concat_arr(cp27, 5); }); return tsn_ret; }
abort();
}

static TsnStr f_M1_localeTimeText(double v_inDay) {
double v_h = floor((v_inDay / 3600000.0));
double v_m = tsn_mod(floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(floor((v_inDay / 1000.0)), 60.0);
double v_h12 = ((tsn_mod(v_h, 12.0) == 0.0) ? 12.0 : tsn_mod(v_h, 12.0));
{ TsnStr tsn_ret = ({ TsnStr cp28[6]; cp28[0] = tsn_num_str(v_h12); cp28[1] = tsn_lit32; cp28[2] = f_M1_pad2(v_m); cp28[3] = tsn_lit32; cp28[4] = f_M1_pad2(v_s); cp28[5] = ((v_h < 12.0) ? tsn_lit40 : tsn_lit41); tsn_concat_arr(cp28, 6); }); return tsn_ret; }
abort();
}

static inline TsnMap * f_M1_fmtTable(double v_i) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)(v_M1_fmtTables)->len) == 0LL)) {
{
TsnArr * v_srcs = ({ TsnArr *a30 = tsn_arr_new(0); TSN_PUSH(a30, TsnStr, v_M0_DATE_PAT); TSN_PUSH(a30, TsnStr, v_M0_DATE_JOIN); TSN_PUSH(a30, TsnStr, v_M0_TIME_PAT); TSN_PUSH(a30, TsnStr, v_M0_EXCEPT_PAT); TSN_PUSH(a30, TsnStr, v_M0_STYLE_PAT); a30; });
{
int64_t v_j = 0LL;
for (; (v_j < ((int64_t)(v_srcs)->len)); ((double)(v_j += 1))) {
{
TsnMap * v_m = ({ TsnMap * gx33 = (TsnMap *)({ TsnMap *nm32 = tsn_map_new(1, TSN_KEY_STR, sizeof(TsnStr)); nm32; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx33; });
TsnArr * v_lines = ({ TsnArr * gx35 = (TsnArr *)tsn_s_split((*(TsnStr *)tsn_arr_at_i(v_srcs, v_j, sizeof(TsnStr), tsn_undef_cell_str())), tsn_lit42, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx35; });
{
int64_t v_k = 0LL;
for (; (v_k < ((int64_t)(v_lines)->len)); ((double)(v_k += 1))) {
{
TsnStr v_line = (*(TsnStr *)tsn_arr_at_i(v_lines, v_k, sizeof(TsnStr), tsn_undef_cell_str()));
int64_t v_tab = tsn_s_index_of_i(v_line, tsn_lit43, 0LL);
({ TsnMap * gx41 = (TsnMap *)({ TsnMap *cm38 = v_m; TsnStr ck38 = ({ TsnStr gx39 = tsn_s_slice_i(v_line, 0LL, v_tab); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx39; }); TsnStr cv38 = ({ TsnStr gx40 = tsn_s_slice_i(v_line, (v_tab + 1LL), INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx40; }); tsn_map_set_k(cm38, tsn_key_s(ck38), &cv38); cm38; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx41; });
}
}
}
({ TSN_PUSH(v_M1_fmtTables, TsnMap *, v_m); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } });
}
}
}
tsn_arr_drop(v_srcs);
}
}
{ TsnMap * tsn_ret = (*(TsnMap * *)tsn_arr_at(v_M1_fmtTables, v_i, sizeof(TsnMap *), tsn_undef_cell_ptr())); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnMap * fi_M1_fmtTable(int64_t v_i) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)(v_M1_fmtTables)->len) == 0LL)) {
{
TsnArr * v_srcs = ({ TsnArr *a43 = tsn_arr_new(0); TSN_PUSH(a43, TsnStr, v_M0_DATE_PAT); TSN_PUSH(a43, TsnStr, v_M0_DATE_JOIN); TSN_PUSH(a43, TsnStr, v_M0_TIME_PAT); TSN_PUSH(a43, TsnStr, v_M0_EXCEPT_PAT); TSN_PUSH(a43, TsnStr, v_M0_STYLE_PAT); a43; });
{
int64_t v_j = 0LL;
for (; (v_j < ((int64_t)(v_srcs)->len)); ((double)(v_j += 1))) {
{
TsnMap * v_m = ({ TsnMap * gx46 = (TsnMap *)({ TsnMap *nm45 = tsn_map_new(1, TSN_KEY_STR, sizeof(TsnStr)); nm45; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx46; });
TsnArr * v_lines = ({ TsnArr * gx48 = (TsnArr *)tsn_s_split((*(TsnStr *)tsn_arr_at_i(v_srcs, v_j, sizeof(TsnStr), tsn_undef_cell_str())), tsn_lit42, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx48; });
{
int64_t v_k = 0LL;
for (; (v_k < ((int64_t)(v_lines)->len)); ((double)(v_k += 1))) {
{
TsnStr v_line = (*(TsnStr *)tsn_arr_at_i(v_lines, v_k, sizeof(TsnStr), tsn_undef_cell_str()));
int64_t v_tab = tsn_s_index_of_i(v_line, tsn_lit43, 0LL);
({ TsnMap * gx54 = (TsnMap *)({ TsnMap *cm51 = v_m; TsnStr ck51 = ({ TsnStr gx52 = tsn_s_slice_i(v_line, 0LL, v_tab); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx52; }); TsnStr cv51 = ({ TsnStr gx53 = tsn_s_slice_i(v_line, (v_tab + 1LL), INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx53; }); tsn_map_set_k(cm51, tsn_key_s(ck51), &cv51); cm51; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx54; });
}
}
}
({ TSN_PUSH(v_M1_fmtTables, TsnMap *, v_m); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } });
}
}
}
tsn_arr_drop(v_srcs);
}
}
{ TsnMap * tsn_ret = (*(TsnMap * *)tsn_arr_at_i(v_M1_fmtTables, v_i, sizeof(TsnMap *), tsn_undef_cell_ptr())); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_fmtPat(double v_table, TsnStr v_key) {
TsnMark tsn_m = tsn_mark();
TsnStr v_p = ({ TsnStr gx59 = ({ TsnMap * sq57 = ({ TsnMap * gx56 = (TsnMap *)f_M1_fmtTable(v_table); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx56; }); ({ void *cp58 = tsn_map_get_k(sq57, tsn_key_s(v_key)); cp58 ? (*(TsnStr *)cp58) : TSN_UNDEF_STR; }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx59; });
if ((tsn_nil_str(v_p) == 1)) {
({ __tsn_unsupported(({ TsnStr cp60[3]; cp60[0] = tsn_lit44; cp60[1] = v_key; cp60[2] = tsn_lit45; tsn_concat_arr(cp60, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
abort();
}
{ TsnStr tsn_ret = v_p; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_optChar(TsnStr v_v, TsnStr v_prop, TsnArr * v_names, TsnStr v_chars) {
TsnMark tsn_m = tsn_mark();
if ((tsn_nil_str(v_v) == 1)) {
{ TsnStr tsn_ret = tsn_lit30; tsn_release(tsn_m); return tsn_ret; }
}
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)(v_names)->len)); ((double)(v_i += 1))) {
if (tsn_str_eq(({ TsnStr *ip64 = (TsnStr *)tsn_arr_opt_i(v_names, v_i, sizeof(TsnStr)); ip64 ? (*ip64) : TSN_UNDEF_STR; }), v_v)) {
{ TsnStr tsn_ret = ({ TsnStr gx65 = tsn_s_char_at(v_chars, ((double)v_i)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx65; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx68 = (struct C_RangeError *)({ struct C_RangeError *nw67 = tsn_alloc(1, sizeof(struct C_RangeError)); nw67->cls = &cls_RangeError; ctor_RangeError(nw67, ({ TsnStr cp66[4]; cp66[0] = tsn_lit64; cp66[1] = v_v; cp66[2] = tsn_lit65; cp66[3] = v_prop; tsn_concat_arr(cp66, 4); })); nw67; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx68; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return (TsnStr){0}; } }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_fmtLocale(TsnStr v_locales) {
TsnMark tsn_m = tsn_mark();
if ((tsn_nil_str(v_locales) == 1)) {
{
if ((!({ bool gx71 = __tsn_locale_en_us(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx71; }))) {
({ __tsn_unsupported(tsn_lit72); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = tsn_lit73; tsn_release(tsn_m); return tsn_ret; }
}
}
TsnStr v_low = ({ TsnStr gx72 = tsn_s_case(v_locales, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx72; });
if (tsn_str_eq(v_low, tsn_lit74)) {
{ TsnStr tsn_ret = tsn_lit73; tsn_release(tsn_m); return tsn_ret; }
}
if (tsn_str_eq(v_low, tsn_lit75)) {
{ TsnStr tsn_ret = tsn_lit75; tsn_release(tsn_m); return tsn_ret; }
}
({ __tsn_unsupported(({ TsnStr cp73[3]; cp73[0] = tsn_lit76; cp73[1] = v_locales; cp73[2] = tsn_lit77; tsn_concat_arr(cp73, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
abort();
tsn_release(tsn_m);
abort();
}

static void ctor_M1_TsnDateFormat(struct C_M1_TsnDateFormat *this_) {
this_->f_locale = tsn_lit73;
this_->f_zone = (-1.0);
this_->f_info = ({ TsnArr *a74 = tsn_arr_new(2); a74; });
this_->f_pat = tsn_lit26;
this_->f_patFmt = tsn_lit26;
this_->f_dateStyle = tsn_lit26;
this_->f_timeStyle = tsn_lit26;
this_->f_hourCycle = tsn_lit26;
this_->f_weekday = tsn_lit26;
this_->f_year = tsn_lit26;
this_->f_month = tsn_lit26;
this_->f_day = tsn_lit26;
this_->f_hour = tsn_lit26;
this_->f_minute = tsn_lit26;
this_->f_second = tsn_lit26;
this_->f_fsd = 0.0;
this_->f_tzn = tsn_lit26;
}

static void m_M1_TsnDateFormat___resolve(struct C_M1_TsnDateFormat *this_, bool v_reqHour) {
TsnMark tsn_m = tsn_mark();
TsnStr v_p = ({ TsnStr gx75 = f_M1_icuPattern((this_)->f_pat); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx75; });
((this_)->f_weekday = ({ TsnStr gx78 = f_M1_firstSub(v_p, ({ TsnArr *a76 = tsn_arr_new(0); TSN_PUSH(a76, TsnStr, tsn_lit78); TSN_PUSH(a76, TsnStr, tsn_lit79); TSN_PUSH(a76, TsnStr, tsn_lit80); a76; }), ({ TsnArr *a77 = tsn_arr_new(0); TSN_PUSH(a77, TsnStr, tsn_lit81); TSN_PUSH(a77, TsnStr, tsn_lit69); TSN_PUSH(a77, TsnStr, tsn_lit71); a77; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx78; }));
((this_)->f_year = ({ TsnStr gx80 = f_M1_firstSub(v_p, ({ TsnArr *a79 = tsn_arr_new(0); TSN_PUSH(a79, TsnStr, tsn_lit82); TSN_PUSH(a79, TsnStr, tsn_lit83); a79; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx80; }));
((this_)->f_month = ({ TsnStr gx83 = f_M1_firstSub(v_p, ({ TsnArr *a81 = tsn_arr_new(0); TSN_PUSH(a81, TsnStr, tsn_lit84); TSN_PUSH(a81, TsnStr, tsn_lit85); TSN_PUSH(a81, TsnStr, tsn_lit86); TSN_PUSH(a81, TsnStr, tsn_lit87); TSN_PUSH(a81, TsnStr, tsn_lit88); a81; }), ({ TsnArr *a82 = tsn_arr_new(0); TSN_PUSH(a82, TsnStr, tsn_lit81); TSN_PUSH(a82, TsnStr, tsn_lit69); TSN_PUSH(a82, TsnStr, tsn_lit71); TSN_PUSH(a82, TsnStr, tsn_lit66); TSN_PUSH(a82, TsnStr, tsn_lit67); a82; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx83; }));
((this_)->f_day = ({ TsnStr gx85 = f_M1_firstSub(v_p, ({ TsnArr *a84 = tsn_arr_new(0); TSN_PUSH(a84, TsnStr, tsn_lit89); TSN_PUSH(a84, TsnStr, tsn_lit90); a84; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx85; }));
((this_)->f_hour = ({ TsnStr gx88 = f_M1_firstSub(v_p, ({ TsnArr *a86 = tsn_arr_new(0); TSN_PUSH(a86, TsnStr, tsn_lit91); TSN_PUSH(a86, TsnStr, tsn_lit92); TSN_PUSH(a86, TsnStr, tsn_lit93); TSN_PUSH(a86, TsnStr, tsn_lit94); a86; }), ({ TsnArr *a87 = tsn_arr_new(0); TSN_PUSH(a87, TsnStr, tsn_lit66); TSN_PUSH(a87, TsnStr, tsn_lit67); TSN_PUSH(a87, TsnStr, tsn_lit66); TSN_PUSH(a87, TsnStr, tsn_lit67); a87; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx88; }));
((this_)->f_minute = ({ TsnStr gx90 = f_M1_firstSub(v_p, ({ TsnArr *a89 = tsn_arr_new(0); TSN_PUSH(a89, TsnStr, tsn_lit95); TSN_PUSH(a89, TsnStr, tsn_lit96); a89; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx90; }));
((this_)->f_second = ({ TsnStr gx92 = f_M1_firstSub(v_p, ({ TsnArr *a91 = tsn_arr_new(0); TSN_PUSH(a91, TsnStr, tsn_lit97); TSN_PUSH(a91, TsnStr, tsn_lit98); a91; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx92; }));
TsnStr v_fs = ({ TsnStr gx95 = f_M1_firstSub(v_p, ({ TsnArr *a93 = tsn_arr_new(0); TSN_PUSH(a93, TsnStr, tsn_lit99); TSN_PUSH(a93, TsnStr, tsn_lit100); TSN_PUSH(a93, TsnStr, tsn_lit101); a93; }), ({ TsnArr *a94 = tsn_arr_new(0); TSN_PUSH(a94, TsnStr, tsn_lit102); TSN_PUSH(a94, TsnStr, tsn_lit103); TSN_PUSH(a94, TsnStr, tsn_lit104); a94; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx95; });
((this_)->f_fsd = (tsn_str_eq(v_fs, tsn_lit26) ? 0.0 : (tsn_str_eq(v_fs, tsn_lit104) ? 1.0 : (tsn_str_eq(v_fs, tsn_lit103) ? 2.0 : 3.0))));
((this_)->f_hourCycle = (v_reqHour ? ({ TsnStr gx98 = f_M1_firstSub(v_p, ({ TsnArr *a96 = tsn_arr_new(0); TSN_PUSH(a96, TsnStr, tsn_lit92); TSN_PUSH(a96, TsnStr, tsn_lit94); a96; }), ({ TsnArr *a97 = tsn_arr_new(0); TSN_PUSH(a97, TsnStr, tsn_lit105); TSN_PUSH(a97, TsnStr, tsn_lit106); a97; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx98; }) : tsn_lit26));
((this_)->f_tzn = ({ TsnStr gx101 = f_M1_firstSub(v_p, ({ TsnArr *a99 = tsn_arr_new(0); TSN_PUSH(a99, TsnStr, tsn_lit107); TSN_PUSH(a99, TsnStr, tsn_lit108); a99; }), ({ TsnArr *a100 = tsn_arr_new(0); TSN_PUSH(a100, TsnStr, tsn_lit69); TSN_PUSH(a100, TsnStr, tsn_lit71); a100; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx101; }));
tsn_release(tsn_m);
}

static inline TsnArr * m_M1_TsnDateFormat___info(struct C_M1_TsnDateFormat *this_) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)((this_)->f_info)->len) == 0LL)) {
{
((this_)->f_info = ({ TsnArr * gx102 = (TsnArr *)__tsn_tz_info((this_)->f_zone); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } gx102; }));
if ((((int64_t)((this_)->f_info)->len) < 5LL)) {
({ __tsn_unsupported(tsn_lit109); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } });
}
}
}
{ TsnArr * tsn_ret = (this_)->f_info; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnStr m_M1_TsnDateFormat___zoneId(struct C_M1_TsnDateFormat *this_) {
TsnMark tsn_m = tsn_mark();
{ TsnStr tsn_ret = (*(TsnStr *)tsn_arr_at_i(({ TsnArr * gx103 = (TsnArr *)m_M1_TsnDateFormat___info((struct C_M1_TsnDateFormat *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx103; }), 0LL, sizeof(TsnStr), tsn_undef_cell_str())); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_firstSub(TsnStr v_p, TsnArr * v_subs, TsnArr * v_vals) {
TsnMark tsn_m = tsn_mark();
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)(v_subs)->len)); ((double)(v_i += 1))) {
if ((tsn_s_index_of_i(v_p, (*(TsnStr *)tsn_arr_at_i(v_subs, v_i, sizeof(TsnStr), tsn_undef_cell_str())), 0LL) >= 0LL)) {
{ TsnStr tsn_ret = (*(TsnStr *)tsn_arr_at_i(v_vals, v_i, sizeof(TsnStr), tsn_undef_cell_str())); tsn_release(tsn_m); return tsn_ret; }
}
}
}
{ TsnStr tsn_ret = tsn_lit26; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_icuPattern(TsnStr v_pat) {
TsnMark tsn_m = tsn_mark();
TsnStr v_out = tsn_lit26;
int64_t v_i = 0LL;
while ((v_i < tsn_s_length_i(v_pat))) {
{
int64_t v_open = tsn_s_index_of_i(v_pat, tsn_lit110, v_i);
if ((v_open < 0LL)) {
{
({ TsnStr *al108 = &(v_out); TsnStr ap108 = *al108; ap108 = tsn_append(ap108, ({ TsnStr gx109 = tsn_s_slice_i(v_pat, v_i, INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx109; })); *al108 = ap108; ap108; });
break;
}
}
({ TsnStr *al110 = &(v_out); TsnStr ap110 = *al110; ap110 = tsn_append(ap110, ({ TsnStr gx111 = tsn_s_slice_i(v_pat, v_i, v_open); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx111; })); *al110 = ap110; ap110; });
int64_t v_close = tsn_s_index_of_i(v_pat, tsn_lit111, v_open);
TsnStr v_t = ({ TsnStr gx112 = tsn_s_slice_i(v_pat, (v_open + 1LL), v_close); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx112; });
TsnStr v_a = ({ TsnStr gx113 = tsn_s_char_at(v_t, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx113; });
TsnStr v_b = ((tsn_s_length_i(v_t) > 1LL) ? ({ TsnStr gx114 = tsn_s_char_at(v_t, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx114; }) : tsn_lit26);
bool v_two = tsn_str_eq(v_b, tsn_lit103);
if (tsn_str_eq(v_a, tsn_lit112)) {
({ TsnStr *al115 = &(v_out); TsnStr ap115 = *al115; ap115 = tsn_append(ap115, (tsn_str_eq(v_b, tsn_lit113) ? tsn_lit79 : (tsn_str_eq(v_b, tsn_lit98) ? tsn_lit80 : tsn_lit78))); *al115 = ap115; ap115; });
}
else {
if (tsn_str_eq(v_a, tsn_lit114)) {
({ TsnStr *al116 = &(v_out); TsnStr ap116 = *al116; ap116 = tsn_append(ap116, (v_two ? tsn_lit82 : tsn_lit83)); *al116 = ap116; ap116; });
}
else {
if (tsn_str_eq(v_a, tsn_lit88)) {
({ TsnStr *al117 = &(v_out); TsnStr ap117 = *al117; ap117 = tsn_append(ap117, (tsn_str_eq(v_b, tsn_lit115) ? tsn_lit88 : (v_two ? tsn_lit87 : (tsn_str_eq(v_b, tsn_lit98) ? tsn_lit86 : (tsn_str_eq(v_b, tsn_lit113) ? tsn_lit85 : tsn_lit84))))); *al117 = ap117; ap117; });
}
else {
if (tsn_str_eq(v_a, tsn_lit116)) {
({ TsnStr *al118 = &(v_out); TsnStr ap118 = *al118; ap118 = tsn_append(ap118, (v_two ? tsn_lit89 : tsn_lit90)); *al118 = ap118; ap118; });
}
else {
if (tsn_str_eq(v_a, tsn_lit94)) {
({ TsnStr *al119 = &(v_out); TsnStr ap119 = *al119; ap119 = tsn_append(ap119, (v_two ? tsn_lit93 : tsn_lit94)); *al119 = ap119; ap119; });
}
else {
if (tsn_str_eq(v_a, tsn_lit92)) {
({ TsnStr *al120 = &(v_out); TsnStr ap120 = *al120; ap120 = tsn_append(ap120, (v_two ? tsn_lit91 : tsn_lit92)); *al120 = ap120; ap120; });
}
else {
if (tsn_str_eq(v_a, tsn_lit96)) {
({ TsnStr *al121 = &(v_out); TsnStr ap121 = *al121; ap121 = tsn_append(ap121, (v_two ? tsn_lit95 : tsn_lit96)); *al121 = ap121; ap121; });
}
else {
if (tsn_str_eq(v_a, tsn_lit98)) {
({ TsnStr *al122 = &(v_out); TsnStr ap122 = *al122; ap122 = tsn_append(ap122, (v_two ? tsn_lit97 : tsn_lit98)); *al122 = ap122; ap122; });
}
else {
if (tsn_str_eq(v_a, tsn_lit117)) {
({ TsnStr *al123 = &(v_out); TsnStr ap123 = *al123; ap123 = tsn_append(ap123, (tsn_str_eq(v_b, tsn_lit104) ? tsn_lit101 : (tsn_str_eq(v_b, tsn_lit103) ? tsn_lit100 : tsn_lit99))); *al123 = ap123; ap123; });
}
else {
if (tsn_str_eq(v_a, tsn_lit118)) {
({ TsnStr *al124 = &(v_out); TsnStr ap124 = *al124; ap124 = tsn_append(ap124, tsn_lit118); *al124 = ap124; ap124; });
}
else {
({ TsnStr *al125 = &(v_out); TsnStr ap125 = *al125; ap125 = tsn_append(ap125, (tsn_str_eq(v_b, tsn_lit113) ? tsn_lit107 : tsn_lit108)); *al125 = ap125; ap125; });
}
}
}
}
}
}
}
}
}
}
((double)(v_i = (v_close + 1LL)));
}
}
{ TsnStr tsn_ret = v_out; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_TsnDateFormat * f_M1_makeDateFormat(TsnStr v_locales, struct S0 * v_o, double v_required, double v_defaults) {
struct C_M1_TsnDateFormat * v_f = ({ struct C_M1_TsnDateFormat * gx127 = (struct C_M1_TsnDateFormat *)({ struct C_M1_TsnDateFormat *nw126 = tsn_alloc(1, sizeof(struct C_M1_TsnDateFormat)); nw126->cls = &cls_M1_TsnDateFormat; ctor_M1_TsnDateFormat(nw126); nw126; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx127; });
((v_f)->f_locale = ({ TsnStr gx128 = f_M1_fmtLocale(v_locales); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx128; }));
TsnStr v_w = tsn_lit30;
TsnStr v_y = tsn_lit30;
TsnStr v_mo = tsn_lit30;
TsnStr v_d = tsn_lit30;
TsnStr v_h = tsn_lit30;
TsnStr v_mi = tsn_lit30;
TsnStr v_s = tsn_lit30;
TsnStr v_fs = tsn_lit30;
TsnStr v_z = tsn_lit30;
TsnStr v_ds = tsn_lit30;
TsnStr v_ts = tsn_lit30;
TsnStr v_cyc = tsn_lit94;
TsnStr v_tz = TSN_UNDEF_STR;
if ((!(tsn_nil_ptr(v_o) == 1))) {
{
TsnStr v_cal = (v_o)->f_calendar;
if (((!(tsn_nil_str(v_cal) == 1)) && (!tsn_str_eq(v_cal, tsn_lit119)))) {
({ __tsn_unsupported(({ TsnStr cp129[3]; cp129[0] = tsn_lit120; cp129[1] = v_cal; cp129[2] = tsn_lit121; tsn_concat_arr(cp129, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
TsnStr v_ns = (v_o)->f_numberingSystem;
if (((!(tsn_nil_str(v_ns) == 1)) && (!tsn_str_eq(v_ns, tsn_lit122)))) {
({ __tsn_unsupported(({ TsnStr cp130[3]; cp130[0] = tsn_lit123; cp130[1] = v_ns; cp130[2] = tsn_lit124; tsn_concat_arr(cp130, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
uint8_t v_hour12 = (v_o)->f_hour12;
TsnStr v_hc = (v_o)->f_hourCycle;
if ((!(tsn_nil_str(v_hc) == 1))) {
{
if (((!tsn_str_eq(v_hc, tsn_lit106)) && (!tsn_str_eq(v_hc, tsn_lit105)))) {
({ __tsn_unsupported(({ TsnStr cp131[3]; cp131[0] = tsn_lit125; cp131[1] = v_hc; cp131[2] = tsn_lit126; tsn_concat_arr(cp131, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_cyc = (tsn_str_eq(v_hc, tsn_lit105) ? tsn_lit92 : tsn_lit94));
}
}
if ((!(tsn_nil_bool(v_hour12) == 1))) {
(v_cyc = (((v_hour12) == 1) ? tsn_lit94 : tsn_lit92));
}
(v_tz = (v_o)->f_timeZone);
(v_w = ({ TsnStr gx133 = f_M1_optChar((v_o)->f_weekday, tsn_lit127, ({ TsnArr *a132 = tsn_arr_new(0); TSN_PUSH(a132, TsnStr, tsn_lit81); TSN_PUSH(a132, TsnStr, tsn_lit71); TSN_PUSH(a132, TsnStr, tsn_lit69); a132; }), tsn_lit128); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx133; }));
if ((!(tsn_nil_str((v_o)->f_era) == 1))) {
({ __tsn_unsupported(tsn_lit129); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_y = ({ TsnStr gx134 = f_M1_optChar((v_o)->f_year, tsn_lit130, v_M1_NUM2, tsn_lit131); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx134; }));
(v_mo = ({ TsnStr gx136 = f_M1_optChar((v_o)->f_month, tsn_lit132, ({ TsnArr *a135 = tsn_arr_new(0); TSN_PUSH(a135, TsnStr, tsn_lit66); TSN_PUSH(a135, TsnStr, tsn_lit67); TSN_PUSH(a135, TsnStr, tsn_lit81); TSN_PUSH(a135, TsnStr, tsn_lit71); TSN_PUSH(a135, TsnStr, tsn_lit69); a135; }), tsn_lit133); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx136; }));
(v_d = ({ TsnStr gx137 = f_M1_optChar((v_o)->f_day, tsn_lit134, v_M1_NUM2, tsn_lit131); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx137; }));
if ((!(tsn_nil_str((v_o)->f_dayPeriod) == 1))) {
({ __tsn_unsupported(tsn_lit135); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_h = ({ TsnStr gx138 = f_M1_optChar((v_o)->f_hour, tsn_lit136, v_M1_NUM2, tsn_lit131); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx138; }));
(v_mi = ({ TsnStr gx139 = f_M1_optChar((v_o)->f_minute, tsn_lit137, v_M1_NUM2, tsn_lit131); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx139; }));
(v_s = ({ TsnStr gx140 = f_M1_optChar((v_o)->f_second, tsn_lit138, v_M1_NUM2, tsn_lit131); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx140; }));
double v_fv = (v_o)->f_fractionalSecondDigits;
if ((!(tsn_nil_num(v_fv) == 1))) {
{
if ((((v_fv != 1.0) && (v_fv != 2.0)) && (v_fv != 3.0))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx142 = (struct C_RangeError *)({ struct C_RangeError *nw141 = tsn_alloc(1, sizeof(struct C_RangeError)); nw141->cls = &cls_RangeError; ctor_RangeError(nw141, tsn_lit139); nw141; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx142; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
(v_fs = tsn_concat_sn(tsn_lit26, v_fv));
}
}
TsnStr v_zn = (v_o)->f_timeZoneName;
if ((((tsn_str_eq(v_zn, tsn_lit140) || tsn_str_eq(v_zn, tsn_lit141)) || tsn_str_eq(v_zn, tsn_lit142)) || tsn_str_eq(v_zn, tsn_lit143))) {
({ __tsn_unsupported(({ TsnStr cp143[3]; cp143[0] = tsn_lit144; cp143[1] = v_zn; cp143[2] = tsn_lit145; tsn_concat_arr(cp143, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_z = ({ TsnStr gx145 = f_M1_optChar(v_zn, tsn_lit146, ({ TsnArr *a144 = tsn_arr_new(0); TSN_PUSH(a144, TsnStr, tsn_lit71); TSN_PUSH(a144, TsnStr, tsn_lit69); a144; }), tsn_lit147); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx145; }));
(v_ds = ({ TsnStr gx146 = f_M1_optChar((v_o)->f_dateStyle, tsn_lit148, v_M1_STYLES, tsn_lit149); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx146; }));
(v_ts = ({ TsnStr gx147 = f_M1_optChar((v_o)->f_timeStyle, tsn_lit150, v_M1_STYLES, tsn_lit149); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx147; }));
}
}
if ((!(tsn_nil_str(v_tz) == 1))) {
{
double v_zi = ({ double gx148 = __tsn_tz_find(v_tz); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx148; });
if ((v_zi < 0.0)) {
({ __tsn_unsupported(({ TsnStr cp149[3]; cp149[0] = tsn_lit151; cp149[1] = v_tz; cp149[2] = tsn_lit152; tsn_concat_arr(cp149, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
((v_f)->f_zone = v_zi);
}
}
if (((!tsn_str_eq(v_ds, tsn_lit30)) || (!tsn_str_eq(v_ts, tsn_lit30)))) {
{
if (((v_required == 1.0) && (!tsn_str_eq(v_ts, tsn_lit30)))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx151 = (struct C_TypeError *)({ struct C_TypeError *nw150 = tsn_alloc(1, sizeof(struct C_TypeError)); nw150->cls = &cls_TypeError; ctor_TypeError(nw150, tsn_lit153); nw150; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx151; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
if (((v_required == 2.0) && (!tsn_str_eq(v_ds, tsn_lit30)))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx153 = (struct C_TypeError *)({ struct C_TypeError *nw152 = tsn_alloc(1, sizeof(struct C_TypeError)); nw152->cls = &cls_TypeError; ctor_TypeError(nw152, tsn_lit154); nw152; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx153; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
if ((!tsn_str_eq((({ TsnStr cp154[9]; cp154[0] = v_w; cp154[1] = v_y; cp154[2] = v_mo; cp154[3] = v_d; cp154[4] = v_h; cp154[5] = v_mi; cp154[6] = v_s; cp154[7] = v_fs; cp154[8] = v_z; tsn_concat_arr(cp154, 9); })), tsn_lit155))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx156 = (struct C_TypeError *)({ struct C_TypeError *nw155 = tsn_alloc(1, sizeof(struct C_TypeError)); nw155->cls = &cls_TypeError; ctor_TypeError(nw155, tsn_lit156); nw155; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx156; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
((v_f)->f_pat = ({ TsnStr gx158 = f_M1_fmtPat(4.0, ({ TsnStr cp157[3]; cp157[0] = v_ds; cp157[1] = v_ts; cp157[2] = v_cyc; tsn_concat_arr(cp157, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx158; }));
((v_f)->f_patFmt = ({ TsnStr gx161 = ({ TsnArr * sq160 = ({ TsnArr * gx159 = (TsnArr *)tsn_s_split((v_f)->f_pat, tsn_lit157, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx159; }); tsn_join_str(sq160, tsn_lit31); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx161; }));
if ((!tsn_str_eq(v_ds, tsn_lit30))) {
((v_f)->f_dateStyle = (*(TsnStr *)tsn_arr_at_i(v_M1_STYLES, tsn_f2i(f_M1_optIndex(v_ds)), sizeof(TsnStr), tsn_undef_cell_str())));
}
if ((!tsn_str_eq(v_ts, tsn_lit30))) {
{
((v_f)->f_timeStyle = (*(TsnStr *)tsn_arr_at_i(v_M1_STYLES, tsn_f2i(f_M1_optIndex(v_ts)), sizeof(TsnStr), tsn_undef_cell_str())));
((v_f)->f_hourCycle = (tsn_str_eq(v_cyc, tsn_lit94) ? tsn_lit106 : tsn_lit105));
}
}
return v_f;
}
}
bool v_need = true;
if (((v_required != 2.0) && (!tsn_str_eq((({ TsnStr cp164[4]; cp164[0] = v_w; cp164[1] = v_y; cp164[2] = v_mo; cp164[3] = v_d; tsn_concat_arr(cp164, 4); })), tsn_lit158)))) {
(v_need = false);
}
if (((v_required != 1.0) && (!tsn_str_eq((({ TsnStr cp165[4]; cp165[0] = v_h; cp165[1] = v_mi; cp165[2] = v_s; cp165[3] = v_fs; tsn_concat_arr(cp165, 4); })), tsn_lit158)))) {
(v_need = false);
}
if ((v_need && (((int64_t)(tsn_i32(v_defaults) & ((int32_t)1LL))) != 0LL))) {
{
(v_y = tsn_lit115);
(v_mo = tsn_lit115);
(v_d = tsn_lit115);
}
}
if ((v_need && (((int64_t)(tsn_i32(v_defaults) & ((int32_t)2LL))) != 0LL))) {
{
(v_h = tsn_lit115);
(v_mi = tsn_lit115);
(v_s = tsn_lit115);
}
}
TsnStr v_dk = ({ TsnStr cp166[4]; cp166[0] = v_w; cp166[1] = v_y; cp166[2] = v_mo; cp166[3] = v_d; tsn_concat_arr(cp166, 4); });
TsnStr v_tk = ({ TsnStr cp167[6]; cp167[0] = v_h; cp167[1] = v_mi; cp167[2] = v_s; cp167[3] = v_fs; cp167[4] = v_cyc; cp167[5] = v_z; tsn_concat_arr(cp167, 6); });
TsnStr v_exc = ({ TsnStr gx172 = ({ TsnMap * sq169 = ({ TsnMap * gx168 = (TsnMap *)fi_M1_fmtTable(3LL); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx168; }); TsnStr sq171 = tsn_concat(v_dk, v_tk); ({ void *cp170 = tsn_map_get_k(sq169, tsn_key_s(sq171)); cp170 ? (*(TsnStr *)cp170) : TSN_UNDEF_STR; }); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx172; });
if ((!(tsn_nil_str(v_exc) == 1))) {
((v_f)->f_pat = v_exc);
}
else {
if (tsn_str_eq(v_dk, tsn_lit158)) {
((v_f)->f_pat = ({ TsnStr gx173 = f_M1_fmtPat(2.0, v_tk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx173; }));
}
else {
if (tsn_str_eq(({ TsnStr gx174 = tsn_s_slice_i(v_tk, 0LL, 4LL); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx174; }), tsn_lit158)) {
((v_f)->f_pat = (tsn_str_eq(v_z, tsn_lit30) ? ({ TsnStr gx175 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx175; }) : ({ TsnStr cp178[5]; cp178[0] = ({ TsnStr gx176 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx176; }); cp178[1] = ({ TsnStr gx177 = f_M1_fmtPat(1.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx177; }); cp178[2] = tsn_lit159; cp178[3] = v_z; cp178[4] = tsn_lit111; tsn_concat_arr(cp178, 5); })));
}
else {
((v_f)->f_pat = ({ TsnStr cp182[3]; cp182[0] = ({ TsnStr gx179 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx179; }); cp182[1] = ({ TsnStr gx180 = f_M1_fmtPat(1.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx180; }); cp182[2] = ({ TsnStr gx181 = f_M1_fmtPat(2.0, v_tk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx181; }); tsn_concat_arr(cp182, 3); }));
}
}
}
((v_f)->f_patFmt = ({ TsnStr gx185 = ({ TsnArr * sq184 = ({ TsnArr * gx183 = (TsnArr *)tsn_s_split((v_f)->f_pat, tsn_lit157, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx183; }); tsn_join_str(sq184, tsn_lit31); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx185; }));
({ m_M1_TsnDateFormat___resolve((struct C_M1_TsnDateFormat *)(v_f), (!tsn_str_eq(v_h, tsn_lit30))); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
return v_f;
abort();
}

static inline double f_M1_optIndex(TsnStr v_c) {
{ double tsn_ret = (tsn_str_eq(v_c, tsn_lit117) ? 0.0 : (tsn_str_eq(v_c, tsn_lit113) ? 1.0 : (tsn_str_eq(v_c, tsn_lit96) ? 2.0 : 3.0))); return tsn_ret; }
abort();
}

static TsnStr f_M1_formatDate(struct C_M1_TsnDateFormat * v_f, double v_t, TsnArr * v_parts) {
TsnMark tsn_m = tsn_mark();
double v_off = 0.0;
if (((v_f)->f_zone < 0.0)) {
(v_off = ({ double gx186 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx186; }));
}
else {
(v_off = (({ double gx187 = __tsn_tz_offset_in((v_f)->f_zone, floor((v_t / 1000.0))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx187; }) * 1000.0));
}
double v_l = (v_t + v_off);
double v_days = floor((v_l / ((double)v_M1_MS_DAY)));
double v_inDay = (v_l - (v_days * ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
double v_y = v_M1_cy;
double v_mo = v_M1_cm;
int64_t vi_mo = vi_M1_cm;
double v_d = v_M1_cd;
double v_wd = f_M1_weekday(v_days);
double v_h = floor((v_inDay / 3600000.0));
double v_mi = tsn_mod(floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(floor((v_inDay / 1000.0)), 60.0);
double v_ms = tsn_mod(v_inDay, 1000.0);
TsnStr v_p = ((tsn_nil_ptr(v_parts) == 2) ? (v_f)->f_patFmt : (v_f)->f_pat);
TsnStr v_out = tsn_lit26;
int64_t v_i = 0LL;
while ((v_i < tsn_s_length_i(v_p))) {
{
int64_t v_open = tsn_s_index_of_i(v_p, tsn_lit110, v_i);
int64_t v_litEnd = ((v_open < 0LL) ? tsn_s_length_i(v_p) : v_open);
if ((v_litEnd > v_i)) {
{
TsnStr v_lit = ({ TsnStr gx188 = tsn_s_slice_i(v_p, v_i, v_litEnd); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx188; });
({ TsnStr *al189 = &(v_out); TsnStr ap189 = *al189; ap189 = tsn_append(ap189, v_lit); *al189 = ap189; ap189; });
if ((!(tsn_nil_ptr(v_parts) == 2))) {
({ double gx191 = ({ TsnArr *am190 = v_parts; TSN_PUSH(am190, TsnStr, tsn_lit160); TSN_PUSH(am190, TsnStr, v_lit); (double)am190->len; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx191; });
}
}
}
if ((v_open < 0LL)) {
break;
}
TsnStr v_a = ({ TsnStr gx192 = tsn_s_char_at(v_p, ((double)(v_open + 1LL))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx192; });
TsnStr v_b = ({ TsnStr gx193 = tsn_s_char_at(v_p, ((double)(v_open + 2LL))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx193; });
TsnStr v_type = tsn_lit26;
TsnStr v_v = tsn_lit26;
if (tsn_str_eq(v_a, tsn_lit112)) {
{
(v_type = tsn_lit127);
(v_v = (tsn_str_eq(v_b, tsn_lit113) ? (*(TsnStr *)tsn_arr_at(v_M1_WEEKDAY_LONG, v_wd, sizeof(TsnStr), tsn_undef_cell_str())) : (tsn_str_eq(v_b, tsn_lit98) ? (*(TsnStr *)tsn_arr_at(v_M1_DAY_NAMES, v_wd, sizeof(TsnStr), tsn_undef_cell_str())) : ({ TsnStr gx197 = tsn_s_char_at((*(TsnStr *)tsn_arr_at(v_M1_WEEKDAY_LONG, v_wd, sizeof(TsnStr), tsn_undef_cell_str())), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx197; }))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit114)) {
{
(v_type = tsn_lit130);
double v_yoe = ((v_y > 0.0) ? v_y : (1.0 - v_y));
(v_v = (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(tsn_mod(v_yoe, 100.0)) : tsn_concat_sn(tsn_lit26, v_yoe)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit88)) {
{
(v_type = tsn_lit132);
(v_v = (tsn_str_eq(v_b, tsn_lit115) ? tsn_concat_sn(tsn_lit26, ((v_mo + 1.0))) : (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2((v_mo + 1.0)) : (tsn_str_eq(v_b, tsn_lit113) ? (*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_LONG, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())) : (tsn_str_eq(v_b, tsn_lit98) ? (*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_NAMES, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())) : ({ TsnStr gx201 = tsn_s_char_at((*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_LONG, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx201; }))))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit116)) {
{
(v_type = tsn_lit134);
(v_v = (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(v_d) : tsn_concat_sn(tsn_lit26, v_d)));
}
}
else {
if ((tsn_str_eq(v_a, tsn_lit94) || tsn_str_eq(v_a, tsn_lit92))) {
{
(v_type = tsn_lit136);
double v_hv = (tsn_str_eq(v_a, tsn_lit92) ? v_h : ((tsn_mod(v_h, 12.0) == 0.0) ? 12.0 : tsn_mod(v_h, 12.0)));
(v_v = (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(v_hv) : tsn_concat_sn(tsn_lit26, v_hv)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit96)) {
{
(v_type = tsn_lit137);
(v_v = (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(v_mi) : tsn_concat_sn(tsn_lit26, v_mi)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit98)) {
{
(v_type = tsn_lit138);
(v_v = (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(v_s) : tsn_concat_sn(tsn_lit26, v_s)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit117)) {
{
(v_type = tsn_lit161);
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? tsn_concat_sn(tsn_lit26, floor((v_ms / 100.0))) : (tsn_str_eq(v_b, tsn_lit103) ? f_M1_pad2(floor((v_ms / 10.0))) : f_M1_pad3(v_ms))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit118)) {
{
(v_type = tsn_lit162);
(v_v = ((v_h < 12.0) ? tsn_lit163 : tsn_lit164));
}
}
else {
{
(v_type = tsn_lit146);
(v_v = ({ TsnStr gx202 = f_M1_fmtZoneName(v_f, v_t, tsn_str_eq(v_b, tsn_lit113)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx202; }));
}
}
}
}
}
}
}
}
}
}
({ TsnStr *al203 = &(v_out); TsnStr ap203 = *al203; ap203 = tsn_append(ap203, v_v); *al203 = ap203; ap203; });
if ((!(tsn_nil_ptr(v_parts) == 2))) {
({ double gx205 = ({ TsnArr *am204 = v_parts; TSN_PUSH(am204, TsnStr, v_type); TSN_PUSH(am204, TsnStr, v_v); (double)am204->len; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx205; });
}
((double)(v_i = (tsn_s_index_of_i(v_p, tsn_lit111, v_open) + 1LL)));
}
}
{ TsnStr tsn_ret = v_out; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_fmtZoneName(struct C_M1_TsnDateFormat * v_f, double v_t, bool v_long) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_info = ({ TsnArr * gx206 = (TsnArr *)m_M1_TsnDateFormat___info((struct C_M1_TsnDateFormat *)(v_f)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx206; });
double v_sec = floor((v_t / 1000.0));
if (((v_sec < ({ double gx207 = __tsn_tz_name_from_in((v_f)->f_zone); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx207; })) || (v_sec >= 253402300800.0))) {
({ __tsn_unsupported(tsn_concat(tsn_concat(tsn_lit165, ({ TsnStr ts_ = ({ TsnStr *ip208 = (TsnStr *)tsn_arr_opt_i(v_info, 0LL, sizeof(TsnStr)); ip208 ? (*ip208) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit166)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
bool v_dst = (((v_f)->f_zone < 0.0) ? ({ bool gx209 = __tsn_tz_isdst(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx209; }) : ({ bool gx210 = __tsn_tz_isdst_in((v_f)->f_zone, v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx210; }));
TsnStr v_name = (*(TsnStr *)tsn_arr_at_i(v_info, ((v_dst ? 2LL : 1LL) + (v_long ? 0LL : 2LL)), sizeof(TsnStr), tsn_undef_cell_str()));
if ((tsn_s_length_i(v_name) == 0LL)) {
({ __tsn_unsupported(tsn_concat(tsn_concat(tsn_lit165, ({ TsnStr ts_ = ({ TsnStr *ip212 = (TsnStr *)tsn_arr_opt_i(v_info, 0LL, sizeof(TsnStr)); ip212 ? (*ip212) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit167)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = v_name; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static bool f_M1_isSpace(double v_c) {
if (((v_c == 32.0) || ((v_c >= 9.0) && (v_c <= 13.0)))) {
{ bool tsn_ret = true; return tsn_ret; }
}
if ((v_c < 160.0)) {
{ bool tsn_ret = false; return tsn_ret; }
}
{ bool tsn_ret = (((((((((v_c == 160.0) || (v_c == 5760.0)) || (((v_c >= 8192.0) && (v_c <= 8202.0)))) || (v_c == 8232.0)) || (v_c == 8233.0)) || (v_c == 8239.0)) || (v_c == 8287.0)) || (v_c == 12288.0)) || (v_c == 65279.0)); return tsn_ret; }
abort();
}

static void ctor_M1_DateParser(struct C_M1_DateParser *this_) {
this_->f_kind = ({ TsnArr *a214 = tsn_arr_new(2); a214; });
this_->f_a = ({ TsnArr *a215 = tsn_arr_new(2); a215; });
this_->f_b = ({ TsnArr *a216 = tsn_arr_new(2); a216; });
this_->f_len = ({ TsnArr *a217 = tsn_arr_new(2); a217; });
this_->f_pos = 0.0;
this_->f_day = ({ TsnArr *a218 = tsn_arr_new(2); a218; });
this_->f_namedMonth = ((double)v_M1_NONE);
this_->f_iso = false;
this_->f_time = ({ TsnArr *a219 = tsn_arr_new(2); a219; });
this_->f_hourOffset = ((double)v_M1_NONE);
this_->f_tzSign = 0.0;
this_->f_tzHour = ((double)v_M1_NONE);
this_->f_tzMin = ((double)v_M1_NONE);
}

static double m_M1_DateParser_es5(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
if (({ bool gx220 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx220; })) {
{
double v_signAt = ({ double gx221 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx221; });
if ((!({ bool gx222 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 6.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx222; }))) {
{ double tsn_ret = v_signAt; tsn_release(tsn_m); return tsn_ret; }
}
double v_sign = (({ double ea_ = ({ double *ip223 = (double *)tsn_arr_opt((this_)->f_a, v_signAt, sizeof(double)); ip223 ? (*ip223) : TSN_UNDEF_NUM; }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) ? 1.0 : (-1.0));
double v_year = ({ TsnArr * sq224 = (this_)->f_a; ({ double *ip226 = (double *)tsn_arr_opt(sq224, ({ double gx225 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx225; }), sizeof(double)); ip226 ? (*ip226) : TSN_UNDEF_NUM; }); });
if (((v_sign < 0.0) && ({ double ea_ = v_year; double eb_ = 0.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) {
{ double tsn_ret = v_signAt; tsn_release(tsn_m); return tsn_ret; }
}
({ TSN_PUSH((this_)->f_day, double, (v_sign * tsn_ck_num(v_year))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
if (({ bool gx227 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx227; })) {
{
({ ({ TsnArr * sq228 = (this_)->f_day; double sq232 = ({ TsnArr * sq229 = (this_)->f_a; (*(double *)tsn_arr_at(sq229, ({ double gx230 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx230; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq228, double, sq232); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
{
{ double tsn_ret = ({ double gx233 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx233; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
if (({ bool gx234 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx234; })) {
{
if ((((!({ bool gx235 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx235; })) || (({ double gx236 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx236; }) < 1.0)) || (({ double gx237 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx237; }) > 12.0))) {
{ double tsn_ret = ({ double gx238 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx238; }); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq239 = (this_)->f_day; double sq243 = ({ TsnArr * sq240 = (this_)->f_a; (*(double *)tsn_arr_at(sq240, ({ double gx241 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx241; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq239, double, sq243); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx244 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx244; })) {
{
if ((((!({ bool gx245 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx245; })) || (({ double gx246 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx246; }) < 1.0)) || (({ double gx247 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx247; }) > 31.0))) {
{ double tsn_ret = ({ double gx248 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx248; }); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq249 = (this_)->f_day; double sq253 = ({ TsnArr * sq250 = (this_)->f_a; (*(double *)tsn_arr_at(sq250, ({ double gx251 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx251; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq249, double, sq253); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
}
}
if ((!(({ double ea_ = ({ double *ip254 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip254 ? (*ip254) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_WORD); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ({ double ea_ = ({ double *ip255 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip255 ? (*ip255) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_T); !tsn_nil_num(ea_) && (ea_ == eb_); })))) {
{
if ((!({ bool gx256 = m_M1_DateParser_isEnd((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx256; }))) {
{ double tsn_ret = ({ double gx257 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx257; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
else {
{
({ double gx258 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx258; });
if (((!({ bool gx259 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx259; })) || (({ double gx260 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx260; }) > 24.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
bool v_is24 = (({ double gx261 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx261; }) == 24.0);
({ ({ TsnArr * sq262 = (this_)->f_time; double sq266 = ({ TsnArr * sq263 = (this_)->f_a; (*(double *)tsn_arr_at(sq263, ({ double gx264 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx264; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq262, double, sq266); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if ((!({ bool gx267 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx267; }))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
if ((((!({ bool gx268 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx268; })) || (({ double gx269 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx269; }) > 59.0)) || (v_is24 && (({ double gx270 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx270; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq271 = (this_)->f_time; double sq275 = ({ TsnArr * sq272 = (this_)->f_a; (*(double *)tsn_arr_at(sq272, ({ double gx273 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx273; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq271, double, sq275); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx276 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx276; })) {
{
if ((((!({ bool gx277 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx277; })) || (({ double gx278 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx278; }) > 59.0)) || (v_is24 && (({ double gx279 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx279; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq280 = (this_)->f_time; double sq284 = ({ TsnArr * sq281 = (this_)->f_a; (*(double *)tsn_arr_at(sq281, ({ double gx282 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx282; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq280, double, sq284); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx285 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx285; })) {
{
if (((!({ bool gx286 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx286; })) || (v_is24 && (({ double gx287 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx287; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq288 = (this_)->f_time; double sq291 = ({ double gx290 = m_M1_DateParser_millis((struct C_M1_DateParser *)(this_), ({ double gx289 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx289; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx290; }); TSN_PUSH(sq288, double, sq291); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
}
}
if (({ bool gx292 = m_M1_DateParser_isZ((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx292; })) {
{
({ double gx293 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx293; });
({ m_M1_DateParser_tzSet((struct C_M1_DateParser *)(this_), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
if (({ bool gx294 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx294; })) {
{
((this_)->f_tzSign = (({ double ea_ = ({ TsnArr * sq295 = (this_)->f_a; ({ double *ip297 = (double *)tsn_arr_opt(sq295, ({ double gx296 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx296; }), sizeof(double)); ip297 ? (*ip297) : TSN_UNDEF_NUM; }); }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) ? 1.0 : (-1.0)));
if (({ bool gx298 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx298; })) {
{
double v_hm = ({ TsnArr * sq299 = (this_)->f_a; (*(double *)tsn_arr_at(sq299, ({ double gx300 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx300; }), sizeof(double), tsn_undef_cell_num())); });
double v_h = floor((v_hm / 100.0));
double v_m = tsn_mod(v_hm, 100.0);
if (((v_h > 23.0) || (v_m > 59.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
((this_)->f_tzHour = v_h);
((this_)->f_tzMin = v_m);
}
}
else {
{
if (((!({ bool gx302 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx302; })) || (({ double gx303 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx303; }) > 23.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
((this_)->f_tzHour = ({ TsnArr * sq304 = (this_)->f_a; (*(double *)tsn_arr_at(sq304, ({ double gx305 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx305; }), sizeof(double), tsn_undef_cell_num())); }));
if ((!({ bool gx307 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx307; }))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
if (((!({ bool gx308 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx308; })) || (({ double gx309 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx309; }) > 59.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
((this_)->f_tzMin = ({ TsnArr * sq310 = (this_)->f_a; (*(double *)tsn_arr_at(sq310, ({ double gx311 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx311; }), sizeof(double), tsn_undef_cell_num())); }));
}
}
}
}
}
if ((!({ bool gx313 = m_M1_DateParser_isEnd((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx313; }))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
}
}
if ((((this_)->f_tzHour == ((double)v_M1_NONE)) && (((int64_t)((this_)->f_time)->len) == 0LL))) {
({ m_M1_DateParser_tzSet((struct C_M1_DateParser *)(this_), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
((this_)->f_iso = true);
{ double tsn_ret = (-2.0); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isZ(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = ((({ double ea_ = ({ double *ip314 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip314 ? (*ip314) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_WORD); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ({ double ea_ = ({ double *ip315 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip315 ? (*ip315) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_ZONE); !tsn_nil_num(ea_) && (ea_ == eb_); })) && ({ double ea_ = ({ double *ip316 = (double *)tsn_arr_opt((this_)->f_len, (this_)->f_pos, sizeof(double)); ip316 ? (*ip316) : TSN_UNDEF_NUM; }); double eb_ = 1.0; !tsn_nil_num(ea_) && (ea_ == eb_); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_DateParser_finish(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)((this_)->f_day)->len) < 1LL)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
while ((((int64_t)((this_)->f_day)->len) < 3LL)) {
({ TSN_PUSH((this_)->f_day, double, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
double v_year = 0.0;
double v_month = 0.0;
double v_day = 0.0;
double v_c0 = (*(double *)tsn_arr_at_i((this_)->f_day, 0LL, sizeof(double), tsn_undef_cell_num()));
double v_c1 = (*(double *)tsn_arr_at_i((this_)->f_day, 1LL, sizeof(double), tsn_undef_cell_num()));
double v_c2 = (*(double *)tsn_arr_at_i((this_)->f_day, 2LL, sizeof(double), tsn_undef_cell_num()));
int64_t v_given = ((int64_t)((this_)->f_day)->len);
bool v_c0IsDay = ((v_c0 >= 1.0) && (v_c0 <= 31.0));
if (((this_)->f_namedMonth == ((double)v_M1_NONE))) {
{
if (((this_)->f_iso || (!v_c0IsDay))) {
{
(v_year = v_c0);
(v_month = v_c1);
(v_day = v_c2);
}
}
else {
{
(v_month = v_c0);
(v_day = v_c1);
(v_year = v_c2);
}
}
}
}
else {
{
(v_month = (this_)->f_namedMonth);
if ((!v_c0IsDay)) {
{
(v_year = v_c0);
(v_day = v_c1);
}
}
else {
{
(v_day = v_c0);
(v_year = v_c1);
}
}
}
}
if ((v_given > 3LL)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
if ((!(this_)->f_iso)) {
{
if (((v_year >= 0.0) && (v_year <= 49.0))) {
(v_year += 2000.0);
}
else {
if (((v_year >= 50.0) && (v_year <= 99.0))) {
(v_year += 1900.0);
}
}
}
}
if (((((v_month < 1.0) || (v_month > 12.0)) || (v_day < 1.0)) || (v_day > 31.0))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
while ((((int64_t)((this_)->f_time)->len) < 4LL)) {
({ TSN_PUSH((this_)->f_time, double, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
double v_hour = ({ double *ip320 = (double *)tsn_arr_opt_i((this_)->f_time, 0LL, sizeof(double)); ip320 ? (*ip320) : TSN_UNDEF_NUM; });
double v_minute = ({ double *ip321 = (double *)tsn_arr_opt_i((this_)->f_time, 1LL, sizeof(double)); ip321 ? (*ip321) : TSN_UNDEF_NUM; });
double v_second = ({ double *ip322 = (double *)tsn_arr_opt_i((this_)->f_time, 2LL, sizeof(double)); ip322 ? (*ip322) : TSN_UNDEF_NUM; });
double v_ms = ({ double *ip323 = (double *)tsn_arr_opt_i((this_)->f_time, 3LL, sizeof(double)); ip323 ? (*ip323) : TSN_UNDEF_NUM; });
if (((this_)->f_hourOffset != ((double)v_M1_NONE))) {
{
if (((tsn_ck_num(v_hour) < 0.0) || (tsn_ck_num(v_hour) > 12.0))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
(v_hour = ((tsn_mod(tsn_ck_num(v_hour), 12.0)) + (this_)->f_hourOffset));
}
}
if (((((((((tsn_ck_num(v_hour) < 0.0) || (tsn_ck_num(v_hour) > 23.0)) || (tsn_ck_num(v_minute) < 0.0)) || (tsn_ck_num(v_minute) > 59.0)) || (tsn_ck_num(v_second) < 0.0)) || (tsn_ck_num(v_second) > 59.0)) || (tsn_ck_num(v_ms) < 0.0)) || (tsn_ck_num(v_ms) > 999.0))) {
{
if (((((!({ double ea_ = v_hour; double eb_ = 24.0; !tsn_nil_num(ea_) && (ea_ == eb_); })) || (!({ double ea_ = v_minute; double eb_ = 0.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) || (!({ double ea_ = v_second; double eb_ = 0.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) || (!({ double ea_ = v_ms; double eb_ = 0.0; !tsn_nil_num(ea_) && (ea_ == eb_); })))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
}
}
double v_date = f_M1_makeDate(f_M1_makeDay(v_year, (v_month - 1.0), v_day), f_M1_makeTime(tsn_ck_num(v_hour), tsn_ck_num(v_minute), tsn_ck_num(v_second), tsn_ck_num(v_ms)));
if ((tsn_f2i((this_)->f_tzSign) == 0LL)) {
{ double tsn_ret = ({ double gx324 = f_M1_localToTime(v_date); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx324; }); tsn_release(tsn_m); return tsn_ret; }
}
double v_h = (((this_)->f_tzHour == ((double)v_M1_NONE)) ? 0.0 : (this_)->f_tzHour);
double v_m = (((this_)->f_tzMin == ((double)v_M1_NONE)) ? 0.0 : (this_)->f_tzMin);
double v_total = tsn_mod((((v_h * 3600.0) + (v_m * 60.0))), 4294967296.0);
if ((v_total > 2147483647.0)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = f_M1_timeClip((v_date - (((this_)->f_tzSign * v_total) * 1000.0))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isSign(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (({ double ea_ = ({ double *ip325 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip325 ? (*ip325) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_SYM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ((({ double ea_ = ({ double *ip326 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip326 ? (*ip326) : TSN_UNDEF_NUM; }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) || ({ double ea_ = ({ double *ip327 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip327 ? (*ip327) : TSN_UNDEF_NUM; }); double eb_ = 45.0; !tsn_nil_num(ea_) && (ea_ == eb_); })))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_DateParser_next(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
double v_p = (this_)->f_pos;
if ((!({ double ea_ = ({ double *ip328 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip328 ? (*ip328) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); !tsn_nil_num(ea_) && (ea_ == eb_); }))) {
((this_)->f_pos = (v_p + 1.0));
}
{ double tsn_ret = v_p; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isSym(struct C_M1_DateParser *this_, double v_c) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (({ double ea_ = ({ double *ip329 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip329 ? (*ip329) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_SYM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ({ double ea_ = ({ double *ip330 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip330 ? (*ip330) : TSN_UNDEF_NUM; }); double eb_ = v_c; !tsn_nil_num(ea_) && (ea_ == eb_); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static void m_M1_DateParser_push(struct C_M1_DateParser *this_, double v_kind, double v_a, double v_b, double v_len) {
TsnMark tsn_m = tsn_mark();
({ TSN_PUSH((this_)->f_kind, double, v_kind); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ TSN_PUSH((this_)->f_a, double, v_a); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ TSN_PUSH((this_)->f_b, double, v_b); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ TSN_PUSH((this_)->f_len, double, v_len); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static inline bool m_M1_DateParser_isFixed(struct C_M1_DateParser *this_, double v_n) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (({ double ea_ = ({ double *ip331 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip331 ? (*ip331) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_NUM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ({ double ea_ = ({ double *ip332 = (double *)tsn_arr_opt((this_)->f_len, (this_)->f_pos, sizeof(double)); ip332 ? (*ip332) : TSN_UNDEF_NUM; }); double eb_ = v_n; !tsn_nil_num(ea_) && (ea_ == eb_); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_DateParser_millis(struct C_M1_DateParser *this_, double v_p) {
TsnMark tsn_m = tsn_mark();
double v_v = (*(double *)tsn_arr_at((this_)->f_a, v_p, sizeof(double), tsn_undef_cell_num()));
double v_len = (*(double *)tsn_arr_at((this_)->f_len, v_p, sizeof(double), tsn_undef_cell_num()));
if ((v_len == 1.0)) {
{ double tsn_ret = (v_v * 100.0); tsn_release(tsn_m); return tsn_ret; }
}
if ((v_len == 2.0)) {
{ double tsn_ret = (v_v * 10.0); tsn_release(tsn_m); return tsn_ret; }
}
if ((v_len > 3.0)) {
{
if ((v_len > 9.0)) {
(v_len = 9.0);
}
double v_factor = 1.0;
while ((v_len > 3.0)) {
{
(v_factor *= 10.0);
(v_len--);
}
}
(v_v = trunc((v_v / v_factor)));
}
}
{ double tsn_ret = v_v; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_timeAdd(struct C_M1_DateParser *this_, double v_n) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)((this_)->f_time)->len) < 4LL)) {
{
({ TSN_PUSH((this_)->f_time, double, v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
{ bool tsn_ret = true; tsn_release(tsn_m); return tsn_ret; }
}
}
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static bool m_M1_DateParser_legacy(struct C_M1_DateParser *this_, double v_at) {
TsnMark tsn_m = tsn_mark();
bool v_hasNumber = (((int64_t)((this_)->f_day)->len) > 0LL);
double v_p = v_at;
while ((!({ double ea_ = ({ double *ip335 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip335 ? (*ip335) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); !tsn_nil_num(ea_) && (ea_ == eb_); }))) {
{
double v_kind = ({ double *ip336 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip336 ? (*ip336) : TSN_UNDEF_NUM; });
if (({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_NUM); !tsn_nil_num(ea_) && (ea_ == eb_); })) {
{
(v_hasNumber = true);
double v_n = (*(double *)tsn_arr_at((this_)->f_a, v_p, sizeof(double), tsn_undef_cell_num()));
if (({ bool gx338 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx338; })) {
{
if (({ bool gx339 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx339; })) {
{
if ((((int64_t)((this_)->f_time)->len) != 0LL)) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
({ TSN_PUSH((this_)->f_time, double, v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
({ TSN_PUSH((this_)->f_time, double, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
}
}
else {
{
if ((!({ bool gx340 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx340; }))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
if (({ bool gx341 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx341; })) {
({ double gx342 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx342; });
}
}
}
}
}
else {
if ((({ bool gx343 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx343; }) && ({ bool gx344 = m_M1_DateParser_timeExpects((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx344; }))) {
{
({ bool gx345 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx345; });
if ((!({ bool gx346 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx346; }))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
double v_ms = ({ double gx348 = m_M1_DateParser_millis((struct C_M1_DateParser *)(this_), ({ double gx347 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx347; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx348; });
({ bool gx349 = m_M1_DateParser_timeAddFinal((struct C_M1_DateParser *)(this_), v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx349; });
}
}
else {
if ((((((this_)->f_tzHour != ((double)v_M1_NONE)) && ((this_)->f_tzMin == ((double)v_M1_NONE))) && (v_n >= 0.0)) && (v_n <= 59.0))) {
{
((this_)->f_tzMin = v_n);
}
}
else {
if (({ bool gx350 = m_M1_DateParser_timeExpects((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx350; })) {
{
({ bool gx351 = m_M1_DateParser_timeAddFinal((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx351; });
double v_k = ({ double *ip352 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip352 ? (*ip352) : TSN_UNDEF_NUM; });
if ((!(((({ double ea_ = v_k; double eb_ = ((double)v_M1_T_END); !tsn_nil_num(ea_) && (ea_ == eb_); }) || ({ double ea_ = v_k; double eb_ = ((double)v_M1_T_WS); !tsn_nil_num(ea_) && (ea_ == eb_); })) || ({ bool gx353 = m_M1_DateParser_isZ((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx353; })) || ({ bool gx354 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx354; })))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
else {
{
if ((((int64_t)((this_)->f_day)->len) >= 3LL)) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
({ TSN_PUSH((this_)->f_day, double, v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
({ bool gx355 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx355; });
}
}
}
}
}
}
}
else {
if (({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_WORD); !tsn_nil_num(ea_) && (ea_ == eb_); })) {
{
double v_type = ({ double *ip356 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip356 ? (*ip356) : TSN_UNDEF_NUM; });
double v_value = (*(double *)tsn_arr_at((this_)->f_b, v_p, sizeof(double), tsn_undef_cell_num()));
if ((({ double ea_ = v_type; double eb_ = ((double)v_M1_K_AMPM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && (((int64_t)((this_)->f_time)->len) != 0LL))) {
{
((this_)->f_hourOffset = v_value);
}
}
else {
if (({ double ea_ = v_type; double eb_ = ((double)v_M1_K_MONTH); !tsn_nil_num(ea_) && (ea_ == eb_); })) {
{
((this_)->f_namedMonth = v_value);
({ bool gx358 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx358; });
}
}
else {
if ((({ double ea_ = v_type; double eb_ = ((double)v_M1_K_ZONE); !tsn_nil_num(ea_) && (ea_ == eb_); }) && v_hasNumber)) {
{
({ m_M1_DateParser_tzSet((struct C_M1_DateParser *)(this_), v_value); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
}
}
else {
{
if (v_hasNumber) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
if (({ bool gx359 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx359; })) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
}
}
}
}
else {
if (((({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_SYM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && (({ double ea_ = ({ double *ip360 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip360 ? (*ip360) : TSN_UNDEF_NUM; }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) || ({ double ea_ = ({ double *ip361 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip361 ? (*ip361) : TSN_UNDEF_NUM; }); double eb_ = 45.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) && ((((this_)->f_tzHour == 0.0) && ((this_)->f_tzMin == 0.0)) || (((int64_t)((this_)->f_time)->len) != 0LL)))) {
{
((this_)->f_tzSign = (({ double ea_ = ({ double *ip362 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip362 ? (*ip362) : TSN_UNDEF_NUM; }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) ? 1.0 : (-1.0)));
double v_n = 0.0;
double v_length = 0.0;
if (({ bool gx363 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx363; })) {
{
double v_q = ({ double gx364 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx364; });
(v_length = (*(double *)tsn_arr_at((this_)->f_len, v_q, sizeof(double), tsn_undef_cell_num())));
(v_n = (*(double *)tsn_arr_at((this_)->f_a, v_q, sizeof(double), tsn_undef_cell_num())));
}
}
(v_hasNumber = true);
if (({ bool gx367 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx367; })) {
{
((this_)->f_tzHour = v_n);
((this_)->f_tzMin = ((double)v_M1_NONE));
}
}
else {
if (((v_length == 2.0) || (v_length == 1.0))) {
{
((this_)->f_tzHour = v_n);
((this_)->f_tzMin = 0.0);
}
}
else {
if (((v_length == 4.0) || (v_length == 3.0))) {
{
((this_)->f_tzHour = floor((v_n / 100.0)));
((this_)->f_tzMin = tsn_mod(v_n, 100.0));
}
}
else {
{
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
}
}
}
else {
if (((({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_SYM); !tsn_nil_num(ea_) && (ea_ == eb_); }) && ((({ double ea_ = ({ double *ip368 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip368 ? (*ip368) : TSN_UNDEF_NUM; }); double eb_ = 43.0; !tsn_nil_num(ea_) && (ea_ == eb_); }) || ({ double ea_ = ({ double *ip369 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip369 ? (*ip369) : TSN_UNDEF_NUM; }); double eb_ = 45.0; !tsn_nil_num(ea_) && (ea_ == eb_); })) || ({ double ea_ = ({ double *ip370 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip370 ? (*ip370) : TSN_UNDEF_NUM; }); double eb_ = 41.0; !tsn_nil_num(ea_) && (ea_ == eb_); }))) && v_hasNumber)) {
{
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
}
}
(v_p = ({ double gx371 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx371; }));
}
}
{ bool tsn_ret = true; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isEnd(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = ({ double ea_ = ({ double *ip372 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip372 ? (*ip372) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); !tsn_nil_num(ea_) && (ea_ == eb_); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static void m_M1_DateParser_tzSet(struct C_M1_DateParser *this_, double v_hours) {
TsnMark tsn_m = tsn_mark();
((this_)->f_tzSign = ((v_hours < 0.0) ? (-1.0) : 1.0));
((this_)->f_tzHour = ((v_hours < 0.0) ? (-v_hours) : v_hours));
((this_)->f_tzMin = 0.0);
tsn_release(tsn_m);
}

static inline bool m_M1_DateParser_timeExpects(struct C_M1_DateParser *this_, double v_n) {
TsnMark tsn_m = tsn_mark();
int64_t v_k = ((int64_t)((this_)->f_time)->len);
{ bool tsn_ret = ((((((v_k == 1LL) && (v_n >= 0.0)) && (v_n <= 59.0))) || ((((v_k == 2LL) && (v_n >= 0.0)) && (v_n <= 59.0)))) || ((((v_k == 3LL) && (v_n >= 0.0)) && (v_n <= 999.0)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_skipSym(struct C_M1_DateParser *this_, double v_c) {
TsnMark tsn_m = tsn_mark();
if (({ bool gx373 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), v_c); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx373; })) {
{
({ double gx374 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx374; });
{ bool tsn_ret = true; tsn_release(tsn_m); return tsn_ret; }
}
}
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static void m_M1_DateParser_reset(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
({ TsnArr *la_ = (this_)->f_kind; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
({ TsnArr *la_ = (this_)->f_a; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
({ TsnArr *la_ = (this_)->f_b; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
({ TsnArr *la_ = (this_)->f_len; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
((this_)->f_pos = 0.0);
({ TsnArr *la_ = (this_)->f_day; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
((this_)->f_namedMonth = ((double)v_M1_NONE));
((this_)->f_iso = false);
({ TsnArr *la_ = (this_)->f_time; double ln_ = 0.0; if ((size_t)ln_ <= la_->len) la_->len = (size_t)ln_; ln_; });
((this_)->f_hourOffset = ((double)v_M1_NONE));
((this_)->f_tzSign = 0.0);
((this_)->f_tzHour = ((double)v_M1_NONE));
((this_)->f_tzMin = ((double)v_M1_NONE));
tsn_release(tsn_m);
}

static void m_M1_DateParser_tokenize(struct C_M1_DateParser *this_, TsnStr v_s) {
TsnMark tsn_m = tsn_mark();
int64_t v_n = tsn_s_length_i(v_s);
int64_t v_nul = tsn_s_index_of_i(v_s, tsn_lit168, 0LL);
if ((v_nul >= 0LL)) {
((double)(v_n = v_nul));
}
int64_t v_i = 0LL;
while ((v_i < v_n)) {
{
double v_c = ({ double gx375 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx375; });
if (((v_c >= 48.0) && (v_c <= 57.0))) {
{
int64_t v_start = v_i;
while (((v_i < v_n) && (({ double gx376 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx376; }) == 48.0))) {
((double)(v_i += (v_i < 9007199254740992LL)));
}
double v_v = 0.0;
int64_t v_k = 0LL;
while ((v_i < v_n)) {
{
double v_d = ({ double gx377 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx377; });
if (((v_d < 48.0) || (v_d > 57.0))) {
break;
}
if ((v_k < 9LL)) {
(v_v = ((v_v * 10.0) + ((v_d - 48.0))));
}
((double)(v_k += (v_k < 9007199254740992LL)));
((double)(v_i += (v_i < 9007199254740992LL)));
}
}
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_NUM), v_v, 0.0, ((double)(v_i - v_start))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
else {
if ((((((v_c == 58.0) || (v_c == 45.0)) || (v_c == 43.0)) || (v_c == 46.0)) || (v_c == 41.0))) {
{
((double)(v_i += (v_i < 9007199254740992LL)));
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_SYM), v_c, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
else {
if (((v_c >= 65.0) && (!f_M1_isSpace(v_c)))) {
{
int64_t v_p0 = 0LL;
int64_t v_p1 = 0LL;
int64_t v_p2 = 0LL;
int64_t v_len = 0LL;
while ((v_i < v_n)) {
{
double v_d = ({ double gx378 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx378; });
if (((v_d < 65.0) || f_M1_isSpace(v_d))) {
break;
}
if ((v_len == 0LL)) {
((double)(v_p0 = ((int64_t)(tsn_i32(v_d) | ((int32_t)32LL)))));
}
else {
if ((v_len == 1LL)) {
((double)(v_p1 = ((int64_t)(tsn_i32(v_d) | ((int32_t)32LL)))));
}
else {
if ((v_len == 2LL)) {
((double)(v_p2 = ((int64_t)(tsn_i32(v_d) | ((int32_t)32LL)))));
}
}
}
((double)(v_len += (v_len < 9007199254740992LL)));
((double)(v_i += (v_i < 9007199254740992LL)));
}
}
double v_type = ((double)v_M1_K_NONE);
double v_value = 0.0;
{
int64_t v_w = 0LL;
for (; (v_w < ((int64_t)(v_M1_WORDS)->len)); ((double)(v_w = v_w + 5LL))) {
{
if ((((((*(double *)((char *)&((double *)(v_M1_WORDS)->data)[v_w])) == ((double)v_p0)) && ({ double ea_ = ({ double *ip380 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 1LL), sizeof(double)); ip380 ? (*ip380) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_p1); !tsn_nil_num(ea_) && (ea_ == eb_); })) && ({ double ea_ = ({ double *ip381 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 2LL), sizeof(double)); ip381 ? (*ip381) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_p2); !tsn_nil_num(ea_) && (ea_ == eb_); })) && ((v_len <= 3LL) || ({ double ea_ = ({ double *ip382 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 3LL), sizeof(double)); ip382 ? (*ip382) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_MONTH); !tsn_nil_num(ea_) && (ea_ == eb_); })))) {
{
(v_type = (*(double *)tsn_arr_at_i(v_M1_WORDS, (v_w + 3LL), sizeof(double), tsn_undef_cell_num())));
(v_value = (*(double *)tsn_arr_at_i(v_M1_WORDS, (v_w + 4LL), sizeof(double), tsn_undef_cell_num())));
break;
}
}
}
}
}
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_WORD), v_type, v_value, ((double)v_len)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
else {
if (f_M1_isSpace(v_c)) {
{
((double)(v_i += (v_i < 9007199254740992LL)));
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_WS), 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
else {
if ((v_c == 40.0)) {
{
int64_t v_balance = 0LL;
while (true) {
{
double v_d = ({ double gx385 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx385; });
if ((v_d == 41.0)) {
((double)(v_balance -= (v_balance > -9007199254740992LL)));
}
else {
if ((v_d == 40.0)) {
((double)(v_balance += (v_balance < 9007199254740992LL)));
}
}
((double)(v_i += (v_i < 9007199254740992LL)));
if ((!((v_balance > 0LL) && (v_i < v_n)))) {
break;
}
}
}
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_OTHER), 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
else {
{
((double)(v_i += (v_i < 9007199254740992LL)));
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_OTHER), 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
}
}
}
}
}
}
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_END), 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static bool m_M1_DateParser_timeAddFinal(struct C_M1_DateParser *this_, double v_n) {
TsnMark tsn_m = tsn_mark();
if ((!({ bool gx386 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx386; }))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
while ((((int64_t)((this_)->f_time)->len) < 4LL)) {
({ TSN_PUSH((this_)->f_time, double, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
}
{ bool tsn_ret = true; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isNum(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = ({ double ea_ = ({ double *ip387 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip387 ? (*ip387) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_NUM); !tsn_nil_num(ea_) && (ea_ == eb_); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_DateParser_num(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = (*(double *)tsn_arr_at((this_)->f_a, (this_)->f_pos, sizeof(double), tsn_undef_cell_num())); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double f_M1_parseDate(TsnStr v_s) {
TsnMark tsn_m = tsn_mark();
struct C_M1_DateParser * v_p = v_M1_theParser;
({ m_M1_DateParser_reset((struct C_M1_DateParser *)(v_p)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
({ m_M1_DateParser_tokenize((struct C_M1_DateParser *)(v_p), v_s); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
double v_r = ({ double gx391 = m_M1_DateParser_es5((struct C_M1_DateParser *)(v_p)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx391; });
if ((v_r == (-1.0))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
if (((v_r >= 0.0) && (!({ bool gx392 = m_M1_DateParser_legacy((struct C_M1_DateParser *)(v_p), v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx392; })))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = ({ double gx393 = m_M1_DateParser_finish((struct C_M1_DateParser *)(v_p)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx393; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * f_M1_blank(void) {
TsnMark tsn_m = tsn_mark();
(v_M1_blankNew = true);
struct C_M1_Date * v_d = ({ struct C_M1_Date * gx395 = (struct C_M1_Date *)({ struct C_M1_Date *nw394 = tsn_alloc(1, sizeof(struct C_M1_Date)); nw394->cls = &cls_M1_Date; ctor_M1_Date(nw394); nw394; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx395; });
(v_M1_blankNew = false);
{ struct C_M1_Date * tsn_ret = v_d; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void ctor_M1_Date(struct C_M1_Date *this_) {
this_->f___t = 0;
TsnMark tsn_m = tsn_mark();
((this_)->f___t = (v_M1_blankNew ? NAN : ({ double gx396 = __tsn_now_ms(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx396; })));
tsn_release(tsn_m);
}

static double m_M1_Date_getUTCMonth(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cm; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setDate(struct C_M1_Date *this_, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx397 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 2.0, v_d, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx397; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx398 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, v_s, v_ms, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx398; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx399 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 2.0, v_s, v_ms, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx399; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toJSON(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
({ __tsn_unsupported(tsn_lit169); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = ({ TsnStr gx400 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx400; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toDateString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = f_M1_dateText(({ double sq402 = (({ double gx401 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx401; }) / ((double)v_M1_MS_DAY)); floor(sq402); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours(struct C_M1_Date *this_, double v_h) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx403 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx403; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear(struct C_M1_Date *this_, double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx404 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx404; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleDateString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit171); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = f_M1_localeDateText(({ double sq406 = (({ double gx405 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx405; }) / ((double)v_M1_MS_DAY)); floor(sq406); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toISOString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx408 = (struct C_RangeError *)({ struct C_RangeError *nw407 = tsn_alloc(1, sizeof(struct C_RangeError)); nw407->cls = &cls_RangeError; ctor_RangeError(nw407, tsn_lit172); nw407; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx408; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return (TsnStr){0}; } }
}
double v_days = floor((v_t / ((double)v_M1_MS_DAY)));
double v_inDay = (v_t - (v_days * ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
double v_y = v_M1_cy;
TsnStr v_ys = (((v_y >= 0.0) && (v_y <= 9999.0)) ? f_M1_padN(v_y, 4.0) : tsn_concat((((v_y < 0.0) ? tsn_lit30 : tsn_lit33)), f_M1_padN(((v_y < 0.0) ? (-v_y) : v_y), 6.0)));
{ TsnStr tsn_ret = ({ TsnStr cp409[10]; cp409[0] = v_ys; cp409[1] = tsn_lit30; cp409[2] = f_M1_pad2((v_M1_cm + 1.0)); cp409[3] = tsn_lit30; cp409[4] = f_M1_pad2(v_M1_cd); cp409[5] = tsn_lit173; cp409[6] = f_M1_clockText(v_inDay); cp409[7] = tsn_lit174; cp409[8] = f_M1_pad3(tsn_mod(v_inDay, 1000.0)); cp409[9] = tsn_lit175; tsn_concat_arr(cp409, 10); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCMinutes(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = floor((((v_t - (floor((v_t / 3600000.0)) * 3600000.0))) / 60000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx410 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 2.0, v_s, v_ms, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx410; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMonth(struct C_M1_Date *this_, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx411 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 1.0, v_mo, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx411; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMilliseconds(struct C_M1_Date *this_, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx412 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 3.0, v_ms, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx412; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes(struct C_M1_Date *this_, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx413 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx413; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx414 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, v_mo, v_d, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx414; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours(struct C_M1_Date *this_, double v_h) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx415 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx415; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx416 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, v_s, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx416; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getFullYear(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq418 = (({ double gx417 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx417; }) / ((double)v_M1_MS_DAY)); floor(sq418); }));
{ double tsn_ret = v_M1_cy; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx419 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, v_mo, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx419; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date___setClock(struct C_M1_Date *this_, bool v_local, double v_which, double v_v0, double v_v1, double v_v2, double v_v3, double v_count) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = (v_local ? ({ double gx420 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx420; }) : v_t);
double v_day = floor((v_l / ((double)v_M1_MS_DAY)));
double v_inDay = (v_l - (v_day * ((double)v_M1_MS_DAY)));
double v_h = floor((v_inDay / 3600000.0));
double v_mi = tsn_mod(floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(floor((v_inDay / 1000.0)), 60.0);
double v_ms = tsn_mod(v_inDay, 1000.0);
if ((v_which == 0.0)) {
{
(v_h = v_v0);
if ((v_count >= 2.0)) {
(v_mi = v_v1);
}
if ((v_count >= 3.0)) {
(v_s = v_v2);
}
if ((v_count >= 4.0)) {
(v_ms = v_v3);
}
}
}
else {
if ((v_which == 1.0)) {
{
(v_mi = v_v0);
if ((v_count >= 2.0)) {
(v_s = v_v1);
}
if ((v_count >= 3.0)) {
(v_ms = v_v2);
}
}
}
else {
if ((v_which == 2.0)) {
{
(v_s = v_v0);
if ((v_count >= 2.0)) {
(v_ms = v_v1);
}
}
}
else {
{
(v_ms = v_v0);
}
}
}
}
double v_r = f_M1_makeDate(v_day, f_M1_makeTime(v_h, v_mi, v_s, v_ms));
((this_)->f___t = (v_local ? ({ double gx421 = f_M1_localToTime(v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx421; }) : f_M1_timeClip(v_r)));
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx423 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx422 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx422; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx423; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes(struct C_M1_Date *this_, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx424 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx424; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getHours(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx425 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx425; });
{ double tsn_ret = floor((((v_l - (floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))) / 3600000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMonth__2(struct C_M1_Date *this_, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx426 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 1.0, v_mo, v_d, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx426; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCSeconds(struct C_M1_Date *this_, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx427 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 2.0, v_s, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx427; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx428 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, v_mo, v_d, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx428; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCDay(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = f_M1_weekday(floor((v_t / ((double)v_M1_MS_DAY)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx429 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, v_s, v_ms, 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx429; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setSeconds(struct C_M1_Date *this_, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx430 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 2.0, v_s, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx430; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_getTime(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMonth(struct C_M1_Date *this_, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx431 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 1.0, v_mo, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx431; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getDate(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq433 = (({ double gx432 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx432; }) / ((double)v_M1_MS_DAY)); floor(sq433); }));
{ double tsn_ret = v_M1_cd; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date___json(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = TSN_NULL_STR; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx434 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx434; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMonth(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq436 = (({ double gx435 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx435; }) / ((double)v_M1_MS_DAY)); floor(sq436); }));
{ double tsn_ret = v_M1_cm; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toUTCString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
double v_days = floor((v_t / ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
{ TsnStr tsn_ret = tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(({ TsnStr ts_ = ({ TsnStr *ip437 = (TsnStr *)tsn_arr_opt(v_M1_DAY_NAMES, f_M1_weekday(v_days), sizeof(TsnStr)); ip437 ? (*ip437) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; }), tsn_lit176), f_M1_pad2(v_M1_cd)), tsn_lit31), ({ TsnStr ts_ = ({ TsnStr *ip438 = (TsnStr *)tsn_arr_opt_sh(v_M1_MONTH_NAMES, vi_M1_cm, v_M1_cm, sizeof(TsnStr)); ip438 ? (*ip438) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit31), f_M1_yearText(v_M1_cy)), tsn_lit31), f_M1_clockText((v_t - (v_days * ((double)v_M1_MS_DAY))))), tsn_lit177); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx439 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, v_s, v_ms, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx439; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx440 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, v_mo, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx440; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCDate(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cd; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__2(struct C_M1_Date *this_, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx441 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx441; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__2(struct C_M1_Date *this_, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx442 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx442; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx443 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, v_s, v_ms, 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx443; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCMilliseconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (v_t - (floor((v_t / 1000.0)) * 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getSeconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx444 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx444; });
{ double tsn_ret = floor((((v_l - (floor((v_l / 60000.0)) * 60000.0))) / 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCHours(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = floor((((v_t - (floor((v_t / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))) / 3600000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx445 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, v_s, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx445; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear(struct C_M1_Date *this_, double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx446 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx446; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCSeconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = floor((((v_t - (floor((v_t / 60000.0)) * 60000.0))) / 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getTimezoneOffset(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (({ double sq448 = ((-({ double gx447 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx447; })) / 60000.0); trunc(sq448); }) + 0.0); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleDateString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx450 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx449 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 1.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx449; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx450; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleTimeString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit178); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx451 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx451; });
{ TsnStr tsn_ret = f_M1_localeTimeText((v_l - (floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMilliseconds(struct C_M1_Date *this_, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx452 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 3.0, v_ms, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx452; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMinutes(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx453 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx453; });
{ double tsn_ret = floor((((v_l - (floor((v_l / 3600000.0)) * 3600000.0))) / 60000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx454 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, v_s, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx454; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCDate(struct C_M1_Date *this_, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx455 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 2.0, v_d, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx455; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
double v_off = ({ double gx456 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx456; });
double v_l = (v_t + v_off);
double v_days = floor((v_l / ((double)v_M1_MS_DAY)));
{ TsnStr tsn_ret = ({ TsnStr cp458[5]; cp458[0] = f_M1_dateText(v_days); cp458[1] = tsn_lit31; cp458[2] = f_M1_clockText((v_l - (v_days * ((double)v_M1_MS_DAY)))); cp458[3] = tsn_lit31; cp458[4] = ({ TsnStr gx457 = f_M1_zoneText(v_t, v_off); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx457; }); tsn_concat_arr(cp458, 5); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCFullYear(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cy; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit179); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx459 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx459; });
double v_days = floor((v_l / ((double)v_M1_MS_DAY)));
{ TsnStr tsn_ret = ({ TsnStr cp460[3]; cp460[0] = f_M1_localeDateText(v_days); cp460[1] = tsn_lit176; cp460[2] = f_M1_localeTimeText((v_l - (v_days * ((double)v_M1_MS_DAY)))); tsn_concat_arr(cp460, 3); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx461 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, v_s, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx461; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getDay(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = f_M1_weekday(({ double sq463 = (({ double gx462 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx462; }) / ((double)v_M1_MS_DAY)); floor(sq463); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMilliseconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (v_t - (floor((v_t / 1000.0)) * 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_valueOf(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date___setDay(struct C_M1_Date *this_, bool v_local, double v_which, double v_v0, double v_v1, double v_v2, double v_count) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
double v_day = 0.0;
double v_inDay = 0.0;
if ((v_t != v_t)) {
{
if ((v_which != 0.0)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
}
}
else {
{
double v_l = (v_local ? ({ double gx464 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx464; }) : v_t);
(v_day = floor((v_l / ((double)v_M1_MS_DAY))));
(v_inDay = (v_l - (v_day * ((double)v_M1_MS_DAY))));
}
}
f_M1_civil(v_day);
double v_y = v_M1_cy;
double v_mo = v_M1_cm;
double v_d = v_M1_cd;
if ((v_which == 0.0)) {
{
(v_y = v_v0);
if ((v_count >= 2.0)) {
(v_mo = v_v1);
}
if ((v_count >= 3.0)) {
(v_d = v_v2);
}
}
}
else {
if ((v_which == 1.0)) {
{
(v_mo = v_v0);
if ((v_count >= 2.0)) {
(v_d = v_v1);
}
}
}
else {
{
(v_d = v_v0);
}
}
}
double v_r = f_M1_makeDate(f_M1_makeDay(v_y, v_mo, v_d), v_inDay);
((this_)->f___t = (v_local ? ({ double gx465 = f_M1_localToTime(v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx465; }) : f_M1_timeClip(v_r)));
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMonth__2(struct C_M1_Date *this_, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx466 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 1.0, v_mo, v_d, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx466; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleTimeString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx468 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx467 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 2.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx467; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx468; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setTime(struct C_M1_Date *this_, double v_time) {
TsnMark tsn_m = tsn_mark();
((this_)->f___t = f_M1_timeClip(v_time));
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date___inspect(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx469 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx469; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toTimeString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit170; tsn_release(tsn_m); return tsn_ret; }
}
double v_off = ({ double gx470 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx470; });
double v_l = (v_t + v_off);
{ TsnStr tsn_ret = ({ TsnStr cp472[3]; cp472[0] = f_M1_clockText((v_l - (floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))); cp472[1] = tsn_lit31; cp472[2] = ({ TsnStr gx471 = f_M1_zoneText(v_t, v_off); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx471; }); tsn_concat_arr(cp472, 3); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__2(double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx473 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx473; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * sm_M1_Date___local(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
struct C_M1_Date * v_r = ({ struct C_M1_Date * gx474 = (struct C_M1_Date *)f_M1_blank(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx474; });
double v_year = v_y;
if ((v_year == v_year)) {
{
double v_yi = f_M1_toInt(v_year);
if (((v_yi >= 0.0) && (v_yi <= 99.0))) {
(v_year = (1900.0 + v_yi));
}
}
}
((v_r)->f___t = ({ double gx475 = f_M1_localToTime(f_M1_makeDate(f_M1_makeDay(v_year, v_mo, v_d), f_M1_makeTime(v_h, v_mi, v_s, v_ms))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx475; }));
{ struct C_M1_Date * tsn_ret = v_r; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double sm_M1_Date___utc(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
double v_year = v_y;
if ((v_year == v_year)) {
{
double v_yi = f_M1_toInt(v_year);
if (((v_yi >= 0.0) && (v_yi <= 99.0))) {
(v_year = (1900.0 + v_yi));
}
}
}
{ double tsn_ret = f_M1_timeClip(f_M1_makeDate(f_M1_makeDay(v_year, v_mo, v_d), f_M1_makeTime(v_h, v_mi, v_s, v_ms))); return tsn_ret; }
abort();
}

static inline double sm_M1_Date_UTC__5(double v_y, double v_mo, double v_d, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx476 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx476; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__5(double v_y, double v_mo, double v_d, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx477 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx477; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx478 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, v_s, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx478; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx479 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, v_s, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx479; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx480 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, v_s, v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx480; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx481 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, v_s, v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx481; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__3(double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx482 = sm_M1_Date___utc(v_y, v_mo, v_d, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx482; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__4(double v_y, double v_mo, double v_d, double v_h) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx483 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx483; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_now(void) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx484 = __tsn_now_ms(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx484; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC(double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx485 = sm_M1_Date___utc(v_y, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx485; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__3(double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx486 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx486; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * sm_M1_Date_new__v(TsnDyn v_value) {
TsnMark tsn_m = tsn_mark();
struct C_M1_Date * v_d = ({ struct C_M1_Date * gx487 = (struct C_M1_Date *)f_M1_blank(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx487; });
if (tsn_str_eq(tsn_dyn_typeof(v_value), tsn_lit180)) {
((v_d)->f___t = f_M1_timeClip(tsn_dyn_as_num(v_value)));
}
else {
if (tsn_str_eq(tsn_dyn_typeof(v_value), tsn_lit181)) {
((v_d)->f___t = ({ double gx488 = f_M1_parseDate(tsn_dyn_as_str(v_value)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx488; }));
}
else {
if (tsn_dyn_eq(v_value, tsn_dyn_nil(2))) {
((v_d)->f___t = 0.0);
}
else {
if (tsn_dyn_eq(v_value, tsn_dyn_nil(1))) {
((v_d)->f___t = NAN);
}
else {
((v_d)->f___t = (((struct C_M1_Date *)tsn_dyn_as_ptr(v_value, 5, "要类的实例")))->f___t);
}
}
}
}
{ struct C_M1_Date * tsn_ret = v_d; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__4(double v_y, double v_mo, double v_d, double v_h) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx489 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx489; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_parse(TsnStr v_s) {
{ double tsn_ret = ({ double gx490 = f_M1_parseDate(v_s); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx490; }); return tsn_ret; }
abort();
}

static inline double sm_M1_Date_UTC__2(double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx491 = sm_M1_Date___utc(v_y, v_mo, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx491; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void lam_2(struct Env2 *env) {
TsnFn v_cb = env->v_cb;
TsnMark tsn_m = tsn_mark();
({ ({ ({ TsnFn fn495 = v_cb; ((void (*)(void *, struct C_Error *, char))fn495.code)(fn495.env, ({ struct C_Error * gx494 = (struct C_Error *)({ struct C_Error *nw493 = tsn_alloc(1, sizeof(struct C_Error)); nw493->cls = &cls_Error; ctor_Error(nw493, tsn_lit182); nw493; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx494; }), 0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static int tsn_iv0(TsnFn f, const void *arg, void *out) {
(void)arg; (void)out;
((void (*)(void *))f.code)(f.env); if (tsn_exc_pending) return 0;
return 0;
}

static inline void lam_3(void *env) {
}

static void * lam_1(void *env, TsnStr v__, double v___, TsnDyn v____, TsnArr * v_____, TsnFn v_cb) {
TsnMark tsn_m = tsn_mark();
({ tsn_queue_microtask(({ struct Env2 *e = tsn_alloc(1, sizeof(struct Env2)); e->v_cb = v_cb; (TsnFn){ (void *)lam_2, e }; }), tsn_iv0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (void *){0}; } });
TsnFn v_NOP = ((TsnFn){ (void *)lam_3, NULL });
{ void * tsn_ret = ({ struct C_lit0 *il496 = tsn_alloc(1, sizeof(struct C_lit0)); il496->cls = &cls_lit0; il496->f_terminate = v_NOP; il496->f_postMessage = v_NOP; il496; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct S14 lamc_M3_freb(void *env, struct C_Uint8Array * v_eb, double v_start) {
struct C_Uint16Array * v_b = ({ struct C_Uint16Array * gx503 = (struct C_Uint16Array *)tsn_ta_new_len(4, 31.0); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct S14){0}; } gx503; });
{
int64_t v_i = 0LL;
uint8_t *tp504 = tsn_view_ptr((TsnView *)(v_b)); size_t tp504n = ((TsnView *)(v_b))->len; (void)tp504n;
for (; (v_i < 31LL); ((double)(v_i += 1))) {
{
({ TsnView *bv506 = (TsnView *)(v_b); double bi506 = ((double)v_i); double bd506 = (v_start += ((double)((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_eb), (v_i - 1LL), 1)) & 31))))); tsn_ta_put(bv506, bi506, 4, bd506); });
}
}
}
struct C_Int32Array * v_r = ({ struct C_Int32Array * gx508 = (struct C_Int32Array *)tsn_ta_new_len(5, ({ TsnView *bv507 = (TsnView *)(v_b); tsn_ta_get_strict_i(bv507, (int64_t)(30LL), 4); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct S14){0}; } gx508; });
{
int64_t v_i = 1LL;
uint8_t *tp509 = tsn_view_ptr((TsnView *)(v_b)); size_t tp509n = ((TsnView *)(v_b))->len; (void)tp509n;
for (; (v_i < 30LL); ((double)(v_i += 1))) {
{
{
int64_t v_j = tsn_ta_geti_h(tp509, v_i, 4);
for (; (v_j < tsn_ta_geti_h(tp509, (v_i + 1LL), 4)); ((double)(v_j += 1))) {
{
({ TsnView *bv512 = (TsnView *)(v_r); double bd512 = ((double)((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)(v_j - tsn_ta_geti_h(tp509, v_i, 4))) << ((uint32_t)((int32_t)5LL) & 31)))) | ((int32_t)v_i)))); tsn_ta_put_i(bv512, (int64_t)(v_j), 5, bd512); });
}
}
}
}
}
}
return ({ struct S14 o513; o513.f_b = v_b; o513.f_r = v_r; o513; });
abort();
}

static struct C_Uint16Array * lamc_M3_hMap(void *env, struct C_Uint8Array * v_cd, double v_mb, double v_r) {
TsnMark tsn_m = tsn_mark();
double v_s = (v_cd)->f_length;
int64_t v_i = 0LL;
struct C_Uint16Array * v_l = ({ struct C_Uint16Array * gx526 = (struct C_Uint16Array *)tsn_ta_new_len(4, v_mb); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint16Array *){0}; } gx526; });
{
for (; (((double)v_i) < v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if (({ double to_ = ({ TsnView *bv528 = (TsnView *)(v_cd); tsn_ta_get_opt_i(bv528, (int64_t)(v_i), 1); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })) {
({ TsnView *bv530 = (TsnView *)(v_l); double bi530 = (({ TsnView *bv529 = (TsnView *)(v_cd); tsn_ta_get_nan_i(bv529, (int64_t)(v_i), 1); }) - 1.0); double bo530 = tsn_ta_get_nan(bv530, bi530, 4); tsn_ta_put(bv530, bi530, 4, bo530 + 1); bo530 + 1; });
}
}
}
}
struct C_Uint16Array * v_le = ({ struct C_Uint16Array * gx531 = (struct C_Uint16Array *)tsn_ta_new_len(4, v_mb); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint16Array *){0}; } gx531; });
{
((double)(v_i = 1LL));
for (; (((double)v_i) < v_mb); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
({ TsnView *bv533 = (TsnView *)(v_le); double bd533 = ((double)((int64_t)(int32_t)((uint32_t)tsn_i32(((({ TsnView *bv534 = (TsnView *)(v_le); tsn_ta_get_nan_i(bv534, (int64_t)((v_i - 1LL)), 4); }) + ({ TsnView *bv535 = (TsnView *)(v_l); tsn_ta_get_nan_i(bv535, (int64_t)((v_i - 1LL)), 4); })))) << ((uint32_t)((int32_t)1LL) & 31)))); tsn_ta_put_i(bv533, (int64_t)(v_i), 4, bd533); });
}
}
}
struct C_Uint16Array * v_co = ((struct C_Uint16Array *){0});
if (({ double tr_ = v_r; tr_ != 0 && tr_ == tr_; })) {
{
(v_co = ({ struct C_Uint16Array * gx536 = (struct C_Uint16Array *)tsn_ta_new_len(4, ((double)((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_mb) & 31))))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint16Array *){0}; } gx536; }));
double v_rvb = (15.0 - v_mb);
{
((double)(v_i = 0LL));
uint8_t *tp537 = tsn_view_ptr((TsnView *)(v_M3_rev)); size_t tp537n = ((TsnView *)(v_M3_rev))->len; (void)tp537n;
for (; (((double)v_i) < v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if (({ double to_ = ({ TsnView *bv539 = (TsnView *)(v_cd); tsn_ta_get_opt_i(bv539, (int64_t)(v_i), 1); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })) {
{
int64_t v_sv = ((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)(uint32_t)v_i) << ((uint32_t)((int32_t)4LL) & 31)))) | ((int32_t)tsn_ta_geti_z((TsnView *)(v_cd), v_i, 1))));
double v_r = (v_mb - ({ TsnView *bv540 = (TsnView *)(v_cd); tsn_ta_get_nan_i(bv540, (int64_t)(v_i), 1); }));
int64_t v_v = ((int64_t)(tsn_shl(({ TsnView *bv542 = (TsnView *)(v_le); double bi542 = (({ TsnView *bv541 = (TsnView *)(v_cd); tsn_ta_get_nan_i(bv541, (int64_t)(v_i), 1); }) - 1.0); double bo542 = tsn_ta_get_nan(bv542, bi542, 4); tsn_ta_put(bv542, bi542, 4, bo542 + 1); bo542; }), v_r)));
{
int64_t v_m = ((int64_t)(((int32_t)(uint32_t)v_v) | ((int32_t)(uint32_t)(((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_r) & 31))) - 1LL))));
for (; (v_v <= v_m); ((double)(v_v += 1))) {
{
({ TsnView *bv545 = (TsnView *)(v_co); double bd545 = ((double)v_sv); tsn_ta_put_i(bv545, (int64_t)(((int64_t)(tsn_i32(({ TsnView *bv546 = (TsnView *)(v_M3_rev); tsn_ta_get_nan_i(bv546, (int64_t)(v_v), 4); })) >> ((uint32_t)tsn_i32(v_rvb) & 31)))), 4, bd545); });
}
}
}
}
}
}
}
}
}
}
else {
{
(v_co = ({ struct C_Uint16Array * gx547 = (struct C_Uint16Array *)tsn_ta_new_len(4, v_s); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint16Array *){0}; } gx547; }));
{
((double)(v_i = 0LL));
for (; (((double)v_i) < v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if (({ double to_ = ({ TsnView *bv549 = (TsnView *)(v_cd); tsn_ta_get_opt_i(bv549, (int64_t)(v_i), 1); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })) {
{
({ TsnView *bv550 = (TsnView *)(v_co); double bi550 = ((double)v_i); double bd550 = ({ double sq554 = ({ TsnView *bv553 = (TsnView *)(v_M3_rev); double bi553 = ({ TsnView *bv552 = (TsnView *)(v_le); double bi552 = (({ TsnView *bv551 = (TsnView *)(v_cd); tsn_ta_get_nan_i(bv551, (int64_t)(v_i), 1); }) - 1.0); double bo552 = tsn_ta_get_nan(bv552, bi552, 4); tsn_ta_put(bv552, bi552, 4, bo552 + 1); bo552; }); tsn_ta_get_nan(bv553, bi553, 4); }); tsn_shr(sq554, ((15.0 - ({ TsnView *bv555 = (TsnView *)(v_cd); tsn_ta_get_nan_i(bv555, (int64_t)(v_i), 1); })))); }); tsn_ta_put(bv550, bi550, 4, bd550); });
}
}
}
}
}
}
}
{ struct C_Uint16Array * tsn_ret = v_co; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double lamc_M3_max(void *env, TsnDyn v_a) {
TsnMark tsn_m = tsn_mark();
double v_m = tsn_dyn_as_num(tsn_dyn_at(v_a, 0.0));
{
int64_t v_i = 1LL;
for (; (((double)v_i) < tsn_dyn_as_num(tsn_dyn_get(v_a, tsn_lit183))); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if ((tsn_dyn_as_num(tsn_dyn_at(v_a, ((double)v_i))) > v_m)) {
(v_m = tsn_dyn_as_num(tsn_dyn_at(v_a, ((double)v_i))));
}
}
}
}
{ double tsn_ret = v_m; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lamc_M3_bits(void *env, struct C_Uint8Array * v_d, double v_p, double v_m) {
TsnMark tsn_m = tsn_mark();
int64_t v_o = ((int64_t)(tsn_i32(((v_p / 8.0))) | ((int32_t)0LL)));
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_d), v_o, 1)) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_d), (v_o + 1LL), 1)) << ((uint32_t)((int32_t)8LL) & 31))))))) >> ((uint32_t)((int32_t)((int64_t)(tsn_i32(v_p) & ((int32_t)7LL)))) & 31)))) & tsn_i32(v_m)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lamc_M3_bits16(void *env, struct C_Uint8Array * v_d, double v_p) {
TsnMark tsn_m = tsn_mark();
int64_t v_o = ((int64_t)(tsn_i32(((v_p / 8.0))) | ((int32_t)0LL)));
{ double tsn_ret = (((double)((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_d), v_o, 1)) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_d), (v_o + 1LL), 1)) << ((uint32_t)((int32_t)8LL) & 31))))))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_d), (v_o + 2LL), 1)) << ((uint32_t)((int32_t)16LL) & 31))))))) >> ((uint32_t)((int32_t)((int64_t)(tsn_i32(v_p) & ((int32_t)7LL)))) & 31))))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lamc_M3_shft(void *env, double v_p) {
{ double tsn_ret = ((double)((int64_t)(tsn_i32(((((v_p + 7.0)) / 8.0))) | ((int32_t)0LL)))); return tsn_ret; }
abort();
}

static struct C_Uint8Array * lamc_M3_slc(void *env, struct C_Uint8Array * v_v, double v_s, double v_e) {
TsnMark tsn_m = tsn_mark();
if ((false || (v_s < 0.0))) {
(v_s = 0.0);
}
if (((tsn_nil_num(v_e) != 0) || (v_e > (v_v)->f_length))) {
(v_e = (v_v)->f_length);
}
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx584 = (struct C_Uint8Array *)tsn_ta_new_copy(1, (TsnView *)(({ struct C_Uint8Array * gx583 = (struct C_Uint8Array *)({ TsnView * bq582_0 = (TsnView *)(v_v); double bq582_1 = v_s; double bq582_2 = v_e; (struct C_Uint8Array *)tsn_ta_subarray(bq582_0, bq582_1, bq582_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx583; }))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx584; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Error * lamc_M3_err(void *env, double v_ind, TsnDyn v_msg, double v_nt) {
TsnMark tsn_m = tsn_mark();
struct C_Error * v_e = ({ struct C_Error * gx588 = (struct C_Error *)({ struct C_Error *nw587 = tsn_alloc(1, sizeof(struct C_Error)); nw587->cls = &cls_Error; ctor_Error(nw587, ({ TsnDyn qd_ = v_msg; tsn_dyn_truthy(qd_) ? ({ TsnDyn do_ = qd_; do_.tag <= 1 ? (do_.tag == 0 ? TSN_UNDEF_STR : TSN_NULL_STR) : tsn_dyn_as_str(do_); }) : ({ TsnStr *ip586 = (TsnStr *)tsn_arr_opt(v_M3_ec, v_ind, sizeof(TsnStr)); ip586 ? (*ip586) : TSN_UNDEF_STR; }); })); nw587; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Error *){0}; } gx588; });
({ void *eo589 = (void *)(v_e); double ev589 = v_ind; tsn_expando_set(eo589, tsn_lit197, ({ double od_ = ev589; int ok_ = tsn_nil_num(od_); ok_ ? tsn_dyn_nil(ok_) : tsn_dyn_num(od_); })); ev589; });
if (1) {
({ ({ }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Error *){0}; } });
}
if ((!({ double to_ = v_nt; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }))) {
{ tsn_exc = tsn_dyn_obj(v_e); tsn_exc_pending = 1; { tsn_release(tsn_m); return (struct C_Error *){0}; } }
}
{ struct C_Error * tsn_ret = (v_e); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void lam_13(struct Env13 *env, double v_l) {
struct C_Uint8Array * *b_buf = env->b_buf;
TsnMark tsn_m = tsn_mark();
double v_bl = (({ struct C_Uint8Array * gx593 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu592 = (*b_buf); int knu592 = tsn_nil_ptr(nu592); if (__builtin_expect(knu592, 0)) tsn_throw_read_nil(knu592, "length", 0 | 0); nu592; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx593; }))->f_length;
if ((v_l > v_bl)) {
{
struct C_Uint8Array * v_nbuf = ({ struct C_Uint8Array * gx594 = (struct C_Uint8Array *)tsn_ta_new_len(1, tsn_max((v_bl * 2.0), v_l)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx594; });
({ ({ TsnView * bq595_0 = (TsnView *)(v_nbuf); TsnView * bq595_1 = (TsnView *)(({ struct C_Uint8Array * gx597 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu596 = (*b_buf); if (tsn_nil_ptr(nu596)) tsn_throw_type_msg("Cannot convert undefined or null to object", 0); nu596; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx597; })); double bq595_2 = TSN_UNDEF_NUM; tsn_ta_set_view(bq595_0, bq595_1, bq595_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
((*b_buf) = v_nbuf);
}
}
tsn_release(tsn_m);
}

static struct C_Uint8Array * lamc_M3_inflt(void *env, struct C_Uint8Array * v_dat, struct S2 * v_st, struct C_Uint8Array * v_buf, struct C_Uint8Array * v_dict) {
struct C_Uint8Array * *b_buf = tsn_alloc(1, sizeof(struct C_Uint8Array *)); *b_buf = v_buf;
TsnMark tsn_m = tsn_mark();
double v_sl = (v_dat)->f_length;
double v_dl = (({ struct C_Uint8Array * to_ = v_dict; !tsn_nil_ptr(to_) && ((to_) != NULL); }) ? (v_dict)->f_length : 0.0);
if (((!({ double tr_ = v_sl; tr_ != 0 && tr_ == tr_; })) || (({ double to_ = (v_st)->f_f; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) && (!({ struct C_Uint16Array * to_ = (v_st)->f_l; !tsn_nil_ptr(to_) && ((to_) != NULL); }))))) {
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * lv_ = (*b_buf); ({ struct C_Uint8Array * to_ = lv_; !tsn_nil_ptr(to_) && ((to_) != NULL); }) ? lv_ : ({ struct C_Uint8Array * gx590 = (struct C_Uint8Array *)tsn_ta_new_len(1, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx590; }); }); tsn_release(tsn_m); return tsn_ret; }
}
bool v_noBuf = (!({ struct C_Uint8Array * to_ = (*b_buf); !tsn_nil_ptr(to_) && ((to_) != NULL); }));
bool v_resize = (v_noBuf || ((v_st)->f_i != 2.0));
double v_noSt = (v_st)->f_i;
if (v_noBuf) {
((*b_buf) = ({ struct C_Uint8Array * gx591 = (struct C_Uint8Array *)tsn_ta_new_len(1, (v_sl * 3.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx591; }));
}
TsnFn v_cbuf = ({ struct Env13 *e = tsn_alloc(0, sizeof(struct Env13)); e->b_buf = b_buf; (TsnFn){ (void *)lam_13, e }; });
double v_final = ({ double lv_ = (v_st)->f_f; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
double v_pos = ({ double lv_ = (v_st)->f_p; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
double v_bt = ({ double lv_ = (v_st)->f_b; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
struct C_Uint16Array * v_lm = (v_st)->f_l;
struct C_Uint16Array * v_dm = (v_st)->f_d;
double v_lbt = (v_st)->f_m;
double v_dbt = (v_st)->f_n;
double v_tbts = (v_sl * 8.0);
do {
{
if ((!({ struct C_Uint16Array * to_ = v_lm; !tsn_nil_ptr(to_) && ((to_) != NULL); }))) {
{
(v_final = lamc_M3_bits(NULL, v_dat, v_pos, 1.0));
int64_t v_type = tsn_f2i(lamc_M3_bits(NULL, v_dat, (v_pos + 1.0), 3.0));
(v_pos += 3.0);
if ((!({ double tr_ = ((double)v_type); tr_ != 0 && tr_ == tr_; }))) {
{
int64_t v_s = (tsn_f2i(lamc_M3_shft(NULL, v_pos)) + 4LL);
int64_t v_l = ((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_dat), (v_s - 4LL), 1)) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_dat), (v_s - 3LL), 1)) << ((uint32_t)((int32_t)8LL) & 31))))));
int64_t v_t = (v_s + v_l);
if ((((double)v_t) > v_sl)) {
{
if (({ double tr_ = v_noSt; tr_ != 0 && tr_ == tr_; })) {
({ struct C_Error * gx599 = (struct C_Error *)({ struct C_Error * gx598 = (struct C_Error *)lamc_M3_err(NULL, 0.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx598; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx599; });
}
break;
}
}
if (v_resize) {
({ ({ ({ TsnFn fn600 = v_cbuf; lam_13((struct Env13 *)fn600.env, (v_bt + ((double)v_l))); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
}
({ ({ struct C_Uint8Array * sq603 = ({ struct C_Uint8Array * gx602 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu601 = (*b_buf); int knu601 = tsn_nil_ptr(nu601); if (__builtin_expect(knu601, 0)) tsn_throw_read_nil(knu601, "set", 0 | 0); nu601; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx602; }); struct C_Uint8Array * sq607 = ({ struct C_Uint8Array * gx606 = (struct C_Uint8Array *)({ TsnView * bq605_0 = (TsnView *)(v_dat); double bq605_1 = ((double)v_s); double bq605_2 = ((double)v_t); (struct C_Uint8Array *)tsn_ta_subarray(bq605_0, bq605_1, bq605_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx606; }); ({ TsnView * bq604_0 = (TsnView *)(sq603); TsnView * bq604_1 = (TsnView *)(sq607); double bq604_2 = v_bt; tsn_ta_set_view(bq604_0, bq604_1, bq604_2); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
((((v_st)->f_b = (v_bt += ((double)v_l))), ((v_st)->f_p = (v_pos = ((double)(v_t * 8LL))))), ((v_st)->f_f = v_final));
continue;
}
}
else {
if ((v_type == 1LL)) {
((((v_lm = v_M3_flrm), (v_dm = v_M3_fdrm)), (v_lbt = 9.0)), (v_dbt = 5.0));
}
else {
if ((v_type == 2LL)) {
{
int64_t v_hLit = (tsn_f2i(lamc_M3_bits(NULL, v_dat, v_pos, 31.0)) + 257LL);
int64_t v_hcLen = (tsn_f2i(lamc_M3_bits(NULL, v_dat, (v_pos + 10.0), 15.0)) + 4LL);
int64_t v_tl = ((v_hLit + tsn_f2i(lamc_M3_bits(NULL, v_dat, (v_pos + 5.0), 31.0))) + 1LL);
(v_pos += 14.0);
struct C_Uint8Array * v_ldt = ({ struct C_Uint8Array * gx608 = (struct C_Uint8Array *)tsn_ta_new_len(1, ((double)v_tl)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx608; });
struct C_Uint8Array * v_clt = ({ struct C_Uint8Array * gx609 = (struct C_Uint8Array *)tsn_ta_new_len(1, 19.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx609; });
{
int64_t v_i = 0LL;
uint8_t *tp610 = tsn_view_ptr((TsnView *)(v_M3_clim)); size_t tp610n = ((TsnView *)(v_M3_clim))->len; (void)tp610n;
for (; (v_i < v_hcLen); ((double)(v_i += 1))) {
{
({ TsnView *bv613 = (TsnView *)(v_clt); double bi613 = ({ TsnView *bv612 = (TsnView *)(v_M3_clim); tsn_ta_get_strict_i(bv612, (int64_t)(v_i), 1); }); double bd613 = lamc_M3_bits(NULL, v_dat, (v_pos + ((double)(v_i * 3LL))), 7.0); tsn_ta_put(bv613, bi613, 1, bd613); });
}
}
}
(v_pos += ((double)(v_hcLen * 3LL)));
double v_clb = lamc_M3_max(NULL, tsn_dyn_obj(v_clt));
int64_t v_clbmsk = (((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_clb) & 31))) - 1LL);
struct C_Uint16Array * v_clm = ({ struct C_Uint16Array * gx615 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx614 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_clt, v_clb, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx614; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx615; });
{
int64_t v_i = 0LL;
for (; (v_i < v_tl); ) {
{
int64_t v_r = tsn_ta_geti_z((TsnView *)(v_clm), tsn_f2i(lamc_M3_bits(NULL, v_dat, v_pos, ((double)v_clbmsk))), 4);
(v_pos += ((double)((int64_t)(((int32_t)v_r) & ((int32_t)15LL)))));
int64_t v_s = ((int64_t)(((int32_t)v_r) >> ((uint32_t)((int32_t)4LL) & 31)));
if ((v_s < 16LL)) {
{
({ TsnView *bv618 = (TsnView *)(v_ldt); double bi618 = ({ int64_t io617 = v_i; (v_i += (v_i < 9007199254740992LL)); (double)io617; }); double bd618 = ((double)v_s); tsn_ta_put(bv618, bi618, 1, bd618); });
}
}
else {
{
int64_t v_c = 0LL;
int64_t v_n = 0LL;
if ((v_s == 16LL)) {
((((double)(v_n = (3LL + tsn_f2i(lamc_M3_bits(NULL, v_dat, v_pos, 3.0))))), (v_pos += 2.0)), ((double)(v_c = tsn_ta_geti_strict((TsnView *)(v_ldt), (v_i - 1LL), 1))));
}
else {
if ((v_s == 17LL)) {
(((double)(v_n = (3LL + tsn_f2i(lamc_M3_bits(NULL, v_dat, v_pos, 7.0))))), (v_pos += 3.0));
}
else {
if ((v_s == 18LL)) {
(((double)(v_n = (11LL + tsn_f2i(lamc_M3_bits(NULL, v_dat, v_pos, 127.0))))), (v_pos += 7.0));
}
}
}
while (({ double tr_ = ({ int64_t io619 = v_n; (v_n -= (v_n > -9007199254740992LL)); (double)io619; }); tr_ != 0 && tr_ == tr_; })) {
({ TsnView *bv621 = (TsnView *)(v_ldt); double bi621 = ({ int64_t io620 = v_i; (v_i += (v_i < 9007199254740992LL)); (double)io620; }); double bd621 = ((double)v_c); tsn_ta_put(bv621, bi621, 1, bd621); });
}
}
}
}
}
}
struct C_Uint8Array * v_lt = ({ struct C_Uint8Array * gx623 = (struct C_Uint8Array *)({ TsnView * bq622_0 = (TsnView *)(v_ldt); double bq622_1 = 0.0; double bq622_2 = ((double)v_hLit); (struct C_Uint8Array *)tsn_ta_subarray(bq622_0, bq622_1, bq622_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx623; });
struct C_Uint8Array * v_dt = ({ struct C_Uint8Array * gx625 = (struct C_Uint8Array *)({ TsnView * bq624_0 = (TsnView *)(v_ldt); double bq624_1 = ((double)v_hLit); double bq624_2 = TSN_UNDEF_NUM; (struct C_Uint8Array *)tsn_ta_subarray(bq624_0, bq624_1, bq624_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx625; });
(v_lbt = lamc_M3_max(NULL, tsn_dyn_obj(v_lt)));
(v_dbt = lamc_M3_max(NULL, tsn_dyn_obj(v_dt)));
(v_lm = ({ struct C_Uint16Array * gx627 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx626 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_lt, v_lbt, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx626; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx627; }));
(v_dm = ({ struct C_Uint16Array * gx629 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx628 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_dt, v_dbt, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx628; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx629; }));
}
}
else {
({ struct C_Error * gx631 = (struct C_Error *)({ struct C_Error * gx630 = (struct C_Error *)lamc_M3_err(NULL, 1.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx630; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx631; });
}
}
}
if ((v_pos > v_tbts)) {
{
if (({ double tr_ = v_noSt; tr_ != 0 && tr_ == tr_; })) {
({ struct C_Error * gx633 = (struct C_Error *)({ struct C_Error * gx632 = (struct C_Error *)lamc_M3_err(NULL, 0.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx632; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx633; });
}
break;
}
}
}
}
if (v_resize) {
({ ({ ({ TsnFn fn634 = v_cbuf; lam_13((struct Env13 *)fn634.env, (v_bt + 131072.0)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
}
double v_lms = ((tsn_shl(1.0, ({ double on635 = v_lbt; int kon635 = tsn_nil_num(on635); kon635 == 1 ? NAN : kon635 == 2 ? 0.0 : on635; }))) - 1.0);
double v_dms = ((tsn_shl(1.0, ({ double on636 = v_dbt; int kon636 = tsn_nil_num(on636); kon636 == 1 ? NAN : kon636 == 2 ? 0.0 : on636; }))) - 1.0);
double v_lpos = v_pos;
{
for (; 1; (v_lpos = v_pos)) {
{
double v_c = ({ TsnView *bv640 = (TsnView *)(({ struct C_Uint16Array * gx639 = (struct C_Uint16Array *)({ struct C_Uint16Array * nu638 = v_lm; int knu638 = tsn_nil_ptr(nu638); if (__builtin_expect(knu638, 0)) tsn_throw_read_nil(knu638, "[]", 0 | 0); nu638; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx639; })); tsn_ta_get_opt_i(bv640, (int64_t)(((int64_t)(((int32_t)tsn_f2i(lamc_M3_bits16(NULL, v_dat, v_pos))) & tsn_i32(v_lms)))), 4); });
int64_t v_sym = ((int64_t)(tsn_i32(tsn_ck_num(v_c)) >> ((uint32_t)((int32_t)4LL) & 31)));
(v_pos += ((double)((int64_t)(tsn_i32(tsn_ck_num(v_c)) & ((int32_t)15LL)))));
if ((v_pos > v_tbts)) {
{
if (({ double tr_ = v_noSt; tr_ != 0 && tr_ == tr_; })) {
({ struct C_Error * gx642 = (struct C_Error *)({ struct C_Error * gx641 = (struct C_Error *)lamc_M3_err(NULL, 0.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx641; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx642; });
}
break;
}
}
if ((!({ double to_ = v_c; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }))) {
({ struct C_Error * gx644 = (struct C_Error *)({ struct C_Error * gx643 = (struct C_Error *)lamc_M3_err(NULL, 2.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx643; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx644; });
}
if ((v_sym < 256LL)) {
({ TsnView *bv647 = (TsnView *)(({ struct C_Uint8Array * gx646 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu645 = (*b_buf); int knu645 = tsn_nil_ptr(nu645); if (__builtin_expect(knu645, 0)) tsn_throw_read_nil(knu645, "[]", 0 | 2); nu645; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx646; })); double bi647 = (v_bt++); double bd647 = ((double)v_sym); tsn_ta_put(bv647, bi647, 1, bd647); });
}
else {
if ((v_sym == 256LL)) {
{
((v_lpos = v_pos), (v_lm = ((struct C_Uint16Array *)1)));
break;
}
}
else {
{
double v_add = ((double)(v_sym - 254LL));
if ((v_sym > 264LL)) {
{
int64_t v_i = (v_sym - 257LL);
double v_b = ({ TsnView *bv648 = (TsnView *)(v_M3_fleb); tsn_ta_get_strict_i(bv648, (int64_t)(v_i), 1); });
(v_add = (lamc_M3_bits(NULL, v_dat, v_pos, ((double)(((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_b) & 31))) - 1LL))) + ({ TsnView *bv649 = (TsnView *)(v_M3_fl); tsn_ta_get_nan_i(bv649, (int64_t)(v_i), 4); })));
(v_pos += v_b);
}
}
double v_d = ({ TsnView *bv652 = (TsnView *)(({ struct C_Uint16Array * gx651 = (struct C_Uint16Array *)({ struct C_Uint16Array * nu650 = v_dm; int knu650 = tsn_nil_ptr(nu650); if (__builtin_expect(knu650, 0)) tsn_throw_read_nil(knu650, "[]", 0 | 0); nu650; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx651; })); tsn_ta_get_opt_i(bv652, (int64_t)(((int64_t)(((int32_t)tsn_f2i(lamc_M3_bits16(NULL, v_dat, v_pos))) & tsn_i32(v_dms)))), 4); });
int64_t v_dsym = ((int64_t)(tsn_i32(tsn_ck_num(v_d)) >> ((uint32_t)((int32_t)4LL) & 31)));
if ((!({ double to_ = v_d; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }))) {
({ struct C_Error * gx654 = (struct C_Error *)({ struct C_Error * gx653 = (struct C_Error *)lamc_M3_err(NULL, 3.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx653; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx654; });
}
(v_pos += ((double)((int64_t)(tsn_i32(tsn_ck_num(v_d)) & ((int32_t)15LL)))));
int64_t v_dt = tsn_ta_geti_strict((TsnView *)(v_M3_fd), v_dsym, 4);
if ((v_dsym > 3LL)) {
{
double v_b = ({ TsnView *bv655 = (TsnView *)(v_M3_fdeb); tsn_ta_get_strict_i(bv655, (int64_t)(v_dsym), 1); });
(((double)(v_dt = v_dt + ((int64_t)(((int32_t)tsn_f2i(lamc_M3_bits16(NULL, v_dat, v_pos))) & ((int32_t)(uint32_t)(((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_b) & 31))) - 1LL)))))), (v_pos += v_b));
}
}
if ((v_pos > v_tbts)) {
{
if (({ double tr_ = v_noSt; tr_ != 0 && tr_ == tr_; })) {
({ struct C_Error * gx657 = (struct C_Error *)({ struct C_Error * gx656 = (struct C_Error *)lamc_M3_err(NULL, 0.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx656; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx657; });
}
break;
}
}
if (v_resize) {
({ ({ ({ TsnFn fn658 = v_cbuf; lam_13((struct Env13 *)fn658.env, (v_bt + 131072.0)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
}
double v_end = (v_bt + v_add);
if ((v_bt < ((double)v_dt))) {
{
double v_shift = (v_dl - ((double)v_dt));
double v_dend = tsn_min(((double)v_dt), v_end);
if (((v_shift + v_bt) < 0.0)) {
({ struct C_Error * gx660 = (struct C_Error *)({ struct C_Error * gx659 = (struct C_Error *)lamc_M3_err(NULL, 3.0, tsn_dyn_nil(1), TSN_UNDEF_NUM); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx659; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx660; });
}
{
for (; (v_bt < v_dend); (++v_bt)) {
({ TsnView *bv664 = (TsnView *)(({ struct C_Uint8Array * gx663 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu662 = (*b_buf); int knu662 = tsn_nil_ptr(nu662); if (__builtin_expect(knu662, 0)) tsn_throw_read_nil(knu662, "[]", 0 | 2); nu662; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx663; })); double bi664 = v_bt; double bd664 = ({ TsnView *bv667 = (TsnView *)(({ struct C_Uint8Array * gx666 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu665 = v_dict; int knu665 = tsn_nil_ptr(nu665); if (__builtin_expect(knu665, 0)) tsn_throw_read_nil(knu665, "[]", 0 | 0); nu665; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx666; })); double bi667 = (v_shift + v_bt); tsn_ta_get_nan(bv667, bi667, 1); }); tsn_ta_put(bv664, bi664, 1, bd664); });
}
}
}
}
{
for (; (v_bt < v_end); (++v_bt)) {
({ TsnView *bv671 = (TsnView *)(({ struct C_Uint8Array * gx670 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu669 = (*b_buf); int knu669 = tsn_nil_ptr(nu669); if (__builtin_expect(knu669, 0)) tsn_throw_read_nil(knu669, "[]", 0 | 2); nu669; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx670; })); double bi671 = v_bt; double bd671 = ({ TsnView *bv674 = (TsnView *)(({ struct C_Uint8Array * gx673 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu672 = (*b_buf); int knu672 = tsn_nil_ptr(nu672); if (__builtin_expect(knu672, 0)) tsn_throw_read_nil(knu672, "[]", 0 | 0); nu672; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx673; })); double bi674 = (v_bt - ((double)v_dt)); tsn_ta_get_nan(bv674, bi674, 1); }); tsn_ta_put(bv671, bi671, 1, bd671); });
}
}
}
}
}
}
}
}
(((((v_st)->f_l = v_lm), ((v_st)->f_p = v_lpos)), ((v_st)->f_b = v_bt)), ((v_st)->f_f = v_final));
if (({ struct C_Uint16Array * to_ = v_lm; !tsn_nil_ptr(to_) && ((to_) != NULL); })) {
((((v_final = 1.0), ((v_st)->f_m = v_lbt)), ((v_st)->f_d = v_dm)), ((v_st)->f_n = v_dbt));
}
}
} while ((!({ double tr_ = v_final; tr_ != 0 && tr_ == tr_; })));
{ struct C_Uint8Array * tsn_ret = (((v_bt != (({ struct C_Uint8Array * gx676 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu675 = (*b_buf); int knu675 = tsn_nil_ptr(nu675); if (__builtin_expect(knu675, 0)) tsn_throw_read_nil(knu675, "length", 0 | 0); nu675; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx676; }))->f_length) && v_noBuf) ? ({ struct C_Uint8Array * gx678 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx677 = (struct C_Uint8Array *)lamc_M3_slc(NULL, (*b_buf), 0.0, v_bt); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx677; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx678; }) : ({ struct C_Uint8Array * gx682 = (struct C_Uint8Array *)({ TsnView * bq681_0 = (TsnView *)(({ struct C_Uint8Array * gx680 = (struct C_Uint8Array *)({ struct C_Uint8Array * nu679 = (*b_buf); int knu679 = tsn_nil_ptr(nu679); if (__builtin_expect(knu679, 0)) tsn_throw_read_nil(knu679, "subarray", 0 | 0); nu679; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx680; })); double bq681_1 = 0.0; double bq681_2 = v_bt; (struct C_Uint8Array *)tsn_ta_subarray(bq681_0, bq681_1, bq681_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx682; })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static void lamc_M3_wbits(void *env, struct C_Uint8Array * v_d, double v_p, double v_v) {
TsnMark tsn_m = tsn_mark();
({ double *bp683 = &(v_v); *bp683 = tsn_shl((*bp683), ((double)((int64_t)(tsn_i32(v_p) & ((int32_t)7LL))))); *bp683; });
int64_t v_o = ((int64_t)(tsn_i32(((v_p / 8.0))) | ((int32_t)0LL)));
({ TsnView *bv684 = (TsnView *)(v_d); double bi684 = ((double)v_o); double bo684 = tsn_ta_get_nan(bv684, bi684, 1); double br684 = v_v; tsn_ta_put(bv684, bi684, 1, ((double)(tsn_i32(bo684) | tsn_i32(br684)))); });
({ TsnView *bv685 = (TsnView *)(v_d); double bi685 = ((double)(v_o + 1LL)); double bo685 = tsn_ta_get_nan(bv685, bi685, 1); double br685 = ((double)((int64_t)(tsn_i32(v_v) >> ((uint32_t)((int32_t)8LL) & 31)))); tsn_ta_put(bv685, bi685, 1, ((double)(tsn_i32(bo685) | tsn_i32(br685)))); });
tsn_release(tsn_m);
}

static void lamc_M3_wbits16(void *env, struct C_Uint8Array * v_d, double v_p, double v_v) {
TsnMark tsn_m = tsn_mark();
({ double *bp686 = &(v_v); *bp686 = tsn_shl((*bp686), ((double)((int64_t)(tsn_i32(v_p) & ((int32_t)7LL))))); *bp686; });
int64_t v_o = ((int64_t)(tsn_i32(((v_p / 8.0))) | ((int32_t)0LL)));
({ TsnView *bv687 = (TsnView *)(v_d); double bi687 = ((double)v_o); double bo687 = tsn_ta_get_nan(bv687, bi687, 1); double br687 = v_v; tsn_ta_put(bv687, bi687, 1, ((double)(tsn_i32(bo687) | tsn_i32(br687)))); });
({ TsnView *bv688 = (TsnView *)(v_d); double bi688 = ((double)(v_o + 1LL)); double bo688 = tsn_ta_get_nan(bv688, bi688, 1); double br688 = ((double)((int64_t)(tsn_i32(v_v) >> ((uint32_t)((int32_t)8LL) & 31)))); tsn_ta_put(bv688, bi688, 1, ((double)(tsn_i32(bo688) | tsn_i32(br688)))); });
({ TsnView *bv689 = (TsnView *)(v_d); double bi689 = ((double)(v_o + 2LL)); double bo689 = tsn_ta_get_nan(bv689, bi689, 1); double br689 = ((double)((int64_t)(tsn_i32(v_v) >> ((uint32_t)((int32_t)16LL) & 31)))); tsn_ta_put(bv689, bi689, 1, ((double)(tsn_i32(bo689) | tsn_i32(br689)))); });
tsn_release(tsn_m);
}

static inline double lam_17(void *env, struct R0 * v_a, struct R0 * v_b) {
{ double tsn_ret = ((v_a)->f_f - (v_b)->f_f); return tsn_ret; }
abort();
}

static double tsn_sc_0(void *ctx, const void *a, const void *b) { TsnFn *f = ctx; if (tsn_exc_pending) return 0; return ((double (*)(void *, struct R0 *, struct R0 *))f->code)(f->env, *(const struct R0 * *)a, *(const struct R0 * *)b); }
static inline double lam_18(struct Env18 *env, struct R0 * v_a, struct R0 * v_b) {
struct C_Uint16Array * v_tr = env->v_tr;
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double lv_ = (({ TsnView *bv732 = (TsnView *)(v_tr); double bi732 = (v_b)->f_s; tsn_ta_get_nan(bv732, bi732, 4); }) - ({ TsnView *bv733 = (TsnView *)(v_tr); double bi733 = (v_a)->f_s; tsn_ta_get_nan(bv733, bi733, 4); })); ({ double tr_ = lv_; tr_ != 0 && tr_ == tr_; }) ? lv_ : ((v_a)->f_f - (v_b)->f_f); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct S15 lamc_M3_hTree(void *env, struct C_Uint16Array * v_d, double v_mb) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_t = ({ TsnArr *a690 = tsn_arr_new(0); a690; });
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_d)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if (({ double to_ = ({ TsnView *bv692 = (TsnView *)(v_d); tsn_ta_get_opt_i(bv692, (int64_t)(v_i), 4); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })) {
({ TSN_PUSH(v_t, struct R0 *, ({ struct R0 *o693 = tsn_alloc(0, sizeof(struct R0)); o693->f_s = ((double)v_i); o693->f_f = ({ TsnView *bv694 = (TsnView *)(v_d); tsn_ta_get_strict_i(bv694, (int64_t)(v_i), 4); }); o693->f_l = ((struct R0 *)0); o693->f_r = ((struct R0 *)0); o693; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } });
}
}
}
}
int64_t v_s = ((int64_t)(v_t)->len);
TsnArr * v_t2 = ({ TsnArr * gx695 = (TsnArr *)({ TsnArr *t = v_t; tsn_arr_slice(t, 0, (double)t->len, sizeof(struct R0 *), 0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx695; });
if ((!({ double tr_ = ((double)v_s); tr_ != 0 && tr_ == tr_; }))) {
{ struct S15 tsn_ret = ({ struct S15 o696; o696.f_t = v_M3_et; o696.f_l = 0.0; o696; }); tsn_release(tsn_m); return tsn_ret; }
}
if ((v_s == 1LL)) {
{
struct C_Uint8Array * v_v = ({ struct C_Uint8Array * gx698 = (struct C_Uint8Array *)tsn_ta_new_len(1, (((*(struct R0 * *)tsn_arr_at_i(v_t, 0LL, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s + 1.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx698; });
({ TsnView *bv700 = (TsnView *)(v_v); double bi700 = ((*(struct R0 * *)tsn_arr_at_i(v_t, 0LL, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s; double bd700 = 1.0; tsn_ta_put(bv700, bi700, 1, bd700); });
{ struct S15 tsn_ret = ({ struct S15 o701; o701.f_t = v_v; o701.f_l = 1.0; o701; }); tsn_release(tsn_m); return tsn_ret; }
}
}
({ TsnArr * gx703 = (TsnArr *)({ TsnArr *am702 = v_t; TsnFn af702 = ((TsnFn){ (void *)lam_17, NULL }); tsn_arr_sort(am702, sizeof(struct R0 *), tsn_sc_0, &af702); am702; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx703; });
({ TSN_PUSH(v_t, struct R0 *, ({ struct R0 *o704 = tsn_alloc(0, sizeof(struct R0)); o704->f_s = (-1.0); o704->f_f = 25001.0; o704->f_l = ((struct R0 *)0); o704->f_r = ((struct R0 *)0); o704; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } });
struct R0 * v_l = ({ struct R0 * *ip705 = (struct R0 * *)tsn_arr_opt_i(v_t, 0LL, sizeof(struct R0 *)); ip705 ? (*ip705) : ((struct R0 *)0); });
struct R0 * v_r = ({ struct R0 * *ip706 = (struct R0 * *)tsn_arr_opt_i(v_t, 1LL, sizeof(struct R0 *)); ip706 ? (*ip706) : ((struct R0 *)0); });
int64_t v_i0 = 0LL;
int64_t v_i1 = 1LL;
int64_t v_i2 = 2LL;
({ TsnArr *aa707 = v_t; double ai707 = 0.0; int64_t ak707 = 0LL; struct R0 * av707 = ({ struct R0 *o708 = tsn_alloc(0, sizeof(struct R0)); o708->f_s = (-1.0); o708->f_f = ((tsn_ck_ptr(v_l))->f_f + (tsn_ck_ptr(v_r))->f_f); o708->f_l = v_l; o708->f_r = v_r; o708; }); *(struct R0 * *)tsn_arr_slot_i(aa707, ak707, sizeof(struct R0 *), tsn_undef_cell_ptr()) = av707; av707; });
while ((v_i1 != (v_s - 1LL))) {
{
(v_l = ({ struct R0 * *ip713 = (struct R0 * *)tsn_arr_opt(v_t, ((((*(struct R0 * *)tsn_arr_at_i(v_t, v_i0, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_f < ((*(struct R0 * *)tsn_arr_at_i(v_t, v_i2, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_f) ? ({ int64_t io711 = v_i0; (v_i0 += (v_i0 < 9007199254740992LL)); (double)io711; }) : ({ int64_t io712 = v_i2; (v_i2 += (v_i2 < 9007199254740992LL)); (double)io712; })), sizeof(struct R0 *)); ip713 ? (*ip713) : ((struct R0 *)0); }));
(v_r = ({ struct R0 * *ip718 = (struct R0 * *)tsn_arr_opt(v_t, (((v_i0 != v_i1) && (((*(struct R0 * *)tsn_arr_at_i(v_t, v_i0, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_f < ((*(struct R0 * *)tsn_arr_at_i(v_t, v_i2, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_f)) ? ({ int64_t io716 = v_i0; (v_i0 += (v_i0 < 9007199254740992LL)); (double)io716; }) : ({ int64_t io717 = v_i2; (v_i2 += (v_i2 < 9007199254740992LL)); (double)io717; })), sizeof(struct R0 *)); ip718 ? (*ip718) : ((struct R0 *)0); }));
({ TsnArr *aa720 = v_t; double ai720 = ({ int64_t io719 = v_i1; (v_i1 += (v_i1 < 9007199254740992LL)); (double)io719; }); struct R0 * av720 = ({ struct R0 *o721 = tsn_alloc(0, sizeof(struct R0)); o721->f_s = (-1.0); o721->f_f = ((tsn_ck_ptr(v_l))->f_f + (tsn_ck_ptr(v_r))->f_f); o721->f_l = v_l; o721->f_r = v_r; o721; }); *(struct R0 * *)tsn_arr_slot(aa720, ai720, sizeof(struct R0 *), tsn_undef_cell_ptr()) = av720; av720; });
}
}
double v_maxSym = ((*(struct R0 * *)tsn_arr_at_i(v_t2, 0LL, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s;
{
int64_t v_i = 1LL;
if ((v_s + 0LL <= (int64_t)(v_t2)->len)) {
for (; (v_i < v_s); ((double)(v_i += 1))) {
{
if ((((*(struct R0 * *)((char *)&((struct R0 * *)(v_t2)->data)[v_i])))->f_s > v_maxSym)) {
(v_maxSym = ((*(struct R0 * *)((char *)&((struct R0 * *)(v_t2)->data)[v_i])))->f_s);
}
}
}
} else {
for (; (v_i < v_s); ((double)(v_i += 1))) {
{
if ((((*(struct R0 * *)tsn_arr_at_i(v_t2, v_i, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s > v_maxSym)) {
(v_maxSym = ((*(struct R0 * *)tsn_arr_at_i(v_t2, v_i, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s);
}
}
}
}
}
struct C_Uint16Array * v_tr = ({ struct C_Uint16Array * gx727 = (struct C_Uint16Array *)tsn_ta_new_len(4, (v_maxSym + 1.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx727; });
double v_mbt = ({ double gx730 = ({ double gx729 = lamc_M3_ln(NULL, (*(struct R0 * *)tsn_arr_at_i(v_t, (v_i1 - 1LL), sizeof(struct R0 *), tsn_undef_cell_ptr())), v_tr, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx729; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx730; });
if ((v_mbt > v_mb)) {
{
int64_t v_i = 0LL;
double v_dt = 0.0;
double v_lft = (v_mbt - v_mb);
int64_t v_cst = ((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_lft) & 31)));
({ TsnArr * gx734 = (TsnArr *)({ TsnArr *am731 = v_t2; TsnFn af731 = ({ struct Env18 *e = tsn_alloc(0, sizeof(struct Env18)); e->v_tr = v_tr; (TsnFn){ (void *)lam_18, e }; }); tsn_arr_sort(am731, sizeof(struct R0 *), tsn_sc_0, &af731); am731; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx734; });
{
for (; (v_i < v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
double v_i2 = ((*(struct R0 * *)tsn_arr_at_i(v_t2, v_i, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s;
if ((({ TsnView *bv737 = (TsnView *)(v_tr); double bi737 = v_i2; tsn_ta_get_nan(bv737, bi737, 4); }) > v_mb)) {
{
(v_dt += ((double)(v_cst - ((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(((v_mbt - ({ TsnView *bv738 = (TsnView *)(v_tr); double bi738 = v_i2; tsn_ta_get_nan(bv738, bi738, 4); })))) & 31))))));
({ TsnView *bv739 = (TsnView *)(v_tr); double bi739 = v_i2; double bd739 = v_mb; tsn_ta_put(bv739, bi739, 4, bd739); });
}
}
else {
break;
}
}
}
}
({ double *bp740 = &(v_dt); *bp740 = tsn_shr((*bp740), v_lft); *bp740; });
while ((v_dt > 0.0)) {
{
double v_i2 = ((*(struct R0 * *)tsn_arr_at_i(v_t2, v_i, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s;
if ((({ TsnView *bv742 = (TsnView *)(v_tr); double bi742 = v_i2; tsn_ta_get_nan(bv742, bi742, 4); }) < v_mb)) {
(v_dt -= tsn_shl(1.0, (((v_mb - ({ TsnView *bv743 = (TsnView *)(v_tr); double bi743 = v_i2; double bo743 = tsn_ta_get_nan(bv743, bi743, 4); tsn_ta_put(bv743, bi743, 4, bo743 + 1); bo743; })) - 1.0))));
}
else {
((double)(v_i += (v_i < 9007199254740992LL)));
}
}
}
{
for (; ((v_i >= 0LL) && ({ double tr_ = v_dt; tr_ != 0 && tr_ == tr_; })); ((double)(v_i -= (v_i > -9007199254740992LL)))) {
{
double v_i2 = ((*(struct R0 * *)tsn_arr_at_i(v_t2, v_i, sizeof(struct R0 *), tsn_undef_cell_ptr())))->f_s;
if (({ double ea_ = ({ TsnView *bv746 = (TsnView *)(v_tr); double bi746 = v_i2; tsn_ta_get_opt(bv746, bi746, 4); }); double eb_ = v_mb; !tsn_nil_num(ea_) && (ea_ == eb_); })) {
{
({ TsnView *bv747 = (TsnView *)(v_tr); double bi747 = v_i2; double bo747 = tsn_ta_get_nan(bv747, bi747, 4); tsn_ta_put(bv747, bi747, 4, bo747 - 1); bo747 - 1; });
(++v_dt);
}
}
}
}
}
(v_mbt = v_mb);
}
}
{ struct S15 tsn_ret = ({ struct S15 o748; o748.f_t = ({ struct C_Uint8Array * gx749 = (struct C_Uint8Array *)tsn_ta_new_copy(1, (TsnView *)(v_tr)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S15){0}; } gx749; }); o748.f_l = v_mbt; o748; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lamc_M3_ln(void *env, struct R0 * v_n, struct C_Uint16Array * v_l, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = (((v_n)->f_s == (-1.0)) ? ({ double sq752 = ({ double gx751 = ({ double gx750 = lamc_M3_ln(NULL, (v_n)->f_l, v_l, (v_d + 1.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx750; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx751; }); double sq755 = ({ double gx754 = ({ double gx753 = lamc_M3_ln(NULL, (v_n)->f_r, v_l, (v_d + 1.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx753; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx754; }); tsn_max(sq752, sq755); }) : (({ TsnView *bv756 = (TsnView *)(v_l); double bi756 = (v_n)->f_s; double bd756 = v_d; tsn_ta_put(bv756, bi756, 4, bd756); }))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void lam_21(struct Env21 *env, double v_v) {
struct C_Uint16Array * v_cl = env->v_cl;
double *b_cli = env->b_cli;
TsnMark tsn_m = tsn_mark();
({ TsnView *bv760 = (TsnView *)(v_cl); double bi760 = ((*b_cli)++); double bd760 = v_v; tsn_ta_put(bv760, bi760, 4, bd760); });
tsn_release(tsn_m);
}

static struct S16 lamc_M3_lc(void *env, struct C_Uint8Array * v_c) {
TsnMark tsn_m = tsn_mark();
double v_s = (v_c)->f_length;
while ((({ double tr_ = v_s; tr_ != 0 && tr_ == tr_; }) && (!({ double to_ = ({ TsnView *bv757 = (TsnView *)(v_c); double bi757 = (--v_s); tsn_ta_get_opt(bv757, bi757, 1); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })))) {
}
struct C_Uint16Array * v_cl = ({ struct C_Uint16Array * gx758 = (struct C_Uint16Array *)tsn_ta_new_len(4, (++v_s)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } gx758; });
double *b_cli = tsn_alloc(1, sizeof(double)); *b_cli = 0.0;
double v_cln = ({ TsnView *bv759 = (TsnView *)(v_c); tsn_ta_get_opt_i(bv759, (int64_t)(0LL), 1); });
int64_t v_cls = 1LL;
TsnFn v_w = ({ struct Env21 *e = tsn_alloc(0, sizeof(struct Env21)); e->v_cl = v_cl; e->b_cli = b_cli; (TsnFn){ (void *)lam_21, e }; });
{
int64_t v_i = 1LL;
for (; (((double)v_i) <= v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
if ((({ double ea_ = ({ TsnView *bv762 = (TsnView *)(v_c); tsn_ta_get_opt_i(bv762, (int64_t)(v_i), 1); }); double eb_ = v_cln; int ka_ = tsn_nil_num(ea_), kb_ = tsn_nil_num(eb_); (ka_ || kb_) ? ka_ == kb_ : (ea_ == eb_); }) && (((double)v_i) != v_s))) {
((double)(v_cls += (v_cls < 9007199254740992LL)));
}
else {
{
if (((!({ double to_ = v_cln; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); })) && (v_cls > 2LL))) {
{
{
for (; (v_cls > 138LL); ((double)(v_cls = v_cls - 138LL))) {
({ ({ ({ TsnFn fn764 = v_w; lam_21((struct Env21 *)fn764.env, 32754.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } });
}
}
if ((v_cls > 2LL)) {
{
({ ({ ({ TsnFn fn765 = v_w; lam_21((struct Env21 *)fn765.env, ((v_cls > 10LL) ? ((double)((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(((((double)v_cls) - 11.0))) << ((uint32_t)((int32_t)5LL) & 31)))) | ((int32_t)28690LL)))) : ((double)((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(((((double)v_cls) - 3.0))) << ((uint32_t)((int32_t)5LL) & 31)))) | ((int32_t)12305LL)))))); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } });
((double)(v_cls = 0LL));
}
}
}
}
else {
if ((v_cls > 3LL)) {
{
(({ ({ ({ TsnFn fn766 = v_w; lam_21((struct Env21 *)fn766.env, v_cln); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }), ((double)(v_cls -= (v_cls > -9007199254740992LL))));
{
for (; (v_cls > 6LL); ((double)(v_cls = v_cls - 6LL))) {
({ ({ ({ TsnFn fn768 = v_w; lam_21((struct Env21 *)fn768.env, 8304.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } });
}
}
if ((v_cls > 2LL)) {
(({ ({ ({ TsnFn fn769 = v_w; lam_21((struct Env21 *)fn769.env, ((double)((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(((((double)v_cls) - 3.0))) << ((uint32_t)((int32_t)5LL) & 31)))) | ((int32_t)8208LL))))); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }), ((double)(v_cls = 0LL)));
}
}
}
}
while (({ double tr_ = ({ int64_t io770 = v_cls; (v_cls -= (v_cls > -9007199254740992LL)); (double)io770; }); tr_ != 0 && tr_ == tr_; })) {
({ ({ ({ TsnFn fn771 = v_w; lam_21((struct Env21 *)fn771.env, v_cln); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } });
}
((double)(v_cls = 1LL));
(v_cln = ({ TsnView *bv772 = (TsnView *)(v_c); tsn_ta_get_opt_i(bv772, (int64_t)(v_i), 1); }));
}
}
}
}
}
{ struct S16 tsn_ret = ({ struct S16 o773; o773.f_c = ({ struct C_Uint16Array * gx775 = (struct C_Uint16Array *)({ TsnView * bq774_0 = (TsnView *)(v_cl); double bq774_1 = 0.0; double bq774_2 = (*b_cli); (struct C_Uint16Array *)tsn_ta_subarray(bq774_0, bq774_1, bq774_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S16){0}; } gx775; }); o773.f_n = v_s; o773; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double lamc_M3_clen(void *env, struct C_Uint16Array * v_cf, struct C_Uint8Array * v_cl) {
TsnMark tsn_m = tsn_mark();
double v_l = 0.0;
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_cl)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
(v_l += (({ TsnView *bv777 = (TsnView *)(v_cf); tsn_ta_get_nan_i(bv777, (int64_t)(v_i), 4); }) * ({ TsnView *bv778 = (TsnView *)(v_cl); tsn_ta_get_nan_i(bv778, (int64_t)(v_i), 1); })));
}
}
{ double tsn_ret = v_l; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double lamc_M3_wfblk(void *env, struct C_Uint8Array * v_out, double v_pos, struct C_Uint8Array * v_dat) {
TsnMark tsn_m = tsn_mark();
double v_s = (v_dat)->f_length;
int64_t v_o = tsn_f2i(lamc_M3_shft(NULL, (v_pos + 2.0)));
({ TsnView *bv779 = (TsnView *)(v_out); double bd779 = ((double)((int64_t)(tsn_i32(v_s) & ((int32_t)255LL)))); tsn_ta_put_i(bv779, (int64_t)(v_o), 1, bd779); });
({ TsnView *bv780 = (TsnView *)(v_out); double bd780 = ((double)((int64_t)(tsn_i32(v_s) >> ((uint32_t)((int32_t)8LL) & 31)))); tsn_ta_put_i(bv780, (int64_t)((v_o + 1LL)), 1, bd780); });
({ TsnView *bv781 = (TsnView *)(v_out); double bd781 = ((double)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_out), v_o, 1)) ^ ((int32_t)255LL)))); tsn_ta_put_i(bv781, (int64_t)((v_o + 2LL)), 1, bd781); });
({ TsnView *bv782 = (TsnView *)(v_out); double bd782 = ((double)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_out), (v_o + 1LL), 1)) ^ ((int32_t)255LL)))); tsn_ta_put_i(bv782, (int64_t)((v_o + 3LL)), 1, bd782); });
{
int64_t v_i = 0LL;
for (; (((double)v_i) < v_s); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ TsnView *bv784 = (TsnView *)(v_out); double bi784 = ((((double)v_o) + ((double)v_i)) + 4.0); double bd784 = ({ TsnView *bv785 = (TsnView *)(v_dat); tsn_ta_get_nan_i(bv785, (int64_t)(v_i), 1); }); tsn_ta_put(bv784, bi784, 1, bd784); });
}
}
{ double tsn_ret = (((((double)(v_o + 4LL)) + v_s)) * 8.0); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double lamc_M3_wblk(void *env, struct C_Uint8Array * v_dat, struct C_Uint8Array * v_out, double v_final, struct C_Int32Array * v_syms, struct C_Uint16Array * v_lf, struct C_Uint16Array * v_df, double v_eb, double v_li, double v_bs, double v_bl, double v_p) {
TsnMark tsn_m = tsn_mark();
lamc_M3_wbits(NULL, v_out, (v_p++), v_final);
({ TsnView *bv786 = (TsnView *)(v_lf); double bi786 = 256.0; double bo786 = tsn_ta_get_nan(bv786, bi786, 4); tsn_ta_put(bv786, bi786, 4, bo786 + 1); bo786 + 1; });
struct S15 d789 = ({ struct S15 gx788 = ({ struct S15 gx787 = lamc_M3_hTree(NULL, v_lf, 15.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx787; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx788; });
struct C_Uint8Array * v_dlt = (d789).f_t;
double v_mlb = (d789).f_l;
struct S15 d792 = ({ struct S15 gx791 = ({ struct S15 gx790 = lamc_M3_hTree(NULL, v_df, 15.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx790; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx791; });
struct C_Uint8Array * v_ddt = (d792).f_t;
double v_mdb = (d792).f_l;
struct S16 d795 = ({ struct S16 gx794 = ({ struct S16 gx793 = lamc_M3_lc(NULL, v_dlt); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx793; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx794; });
struct C_Uint16Array * v_lclt = (d795).f_c;
double v_nlc = (d795).f_n;
struct S16 d798 = ({ struct S16 gx797 = ({ struct S16 gx796 = lamc_M3_lc(NULL, v_ddt); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx796; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx797; });
struct C_Uint16Array * v_lcdt = (d798).f_c;
double v_ndc = (d798).f_n;
struct C_Uint16Array * v_lcfreq = ({ struct C_Uint16Array * gx799 = (struct C_Uint16Array *)tsn_ta_new_len(4, 19.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx799; });
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_lclt)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ TsnView *bv801 = (TsnView *)(v_lcfreq); double bi801 = ((double)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_lclt), v_i, 4)) & ((int32_t)31LL)))); double bo801 = tsn_ta_get_nan(bv801, bi801, 4); tsn_ta_put(bv801, bi801, 4, bo801 + 1); bo801 + 1; });
}
}
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_lcdt)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ TsnView *bv803 = (TsnView *)(v_lcfreq); double bi803 = ((double)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_lcdt), v_i, 4)) & ((int32_t)31LL)))); double bo803 = tsn_ta_get_nan(bv803, bi803, 4); tsn_ta_put(bv803, bi803, 4, bo803 + 1); bo803 + 1; });
}
}
struct S15 d806 = ({ struct S15 gx805 = ({ struct S15 gx804 = lamc_M3_hTree(NULL, v_lcfreq, 7.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx804; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx805; });
struct C_Uint8Array * v_lct = (d806).f_t;
double v_mlcb = (d806).f_l;
int64_t v_nlcc = 19LL;
{
for (; ((v_nlcc > 4LL) && (!({ double to_ = ({ TsnView *bv807 = (TsnView *)(v_lct); tsn_ta_get_opt_i(bv807, (int64_t)(tsn_ta_geti_in((TsnView *)(v_M3_clim), (v_nlcc - 1LL), 1)), 1); }); !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }))); ((double)(v_nlcc -= 1))) {
}
}
int64_t v_flen = ((int64_t)(int32_t)((uint32_t)tsn_i32(((v_bl + 5.0))) << ((uint32_t)((int32_t)3LL) & 31)));
double v_ftlen = ((lamc_M3_clen(NULL, v_lf, v_M3_flt) + lamc_M3_clen(NULL, v_df, v_M3_fdt)) + v_eb);
double v_dtlen = ((((((((lamc_M3_clen(NULL, v_lf, v_dlt) + lamc_M3_clen(NULL, v_df, v_ddt)) + v_eb) + 14.0) + ((double)(3LL * v_nlcc))) + lamc_M3_clen(NULL, v_lcfreq, v_lct)) + (2.0 * ({ TsnView *bv809 = (TsnView *)(v_lcfreq); tsn_ta_get_nan_i(bv809, (int64_t)(16LL), 4); }))) + (3.0 * ({ TsnView *bv810 = (TsnView *)(v_lcfreq); tsn_ta_get_nan_i(bv810, (int64_t)(17LL), 4); }))) + (7.0 * ({ TsnView *bv811 = (TsnView *)(v_lcfreq); tsn_ta_get_nan_i(bv811, (int64_t)(18LL), 4); })));
if ((((v_bs >= 0.0) && (((double)v_flen) <= v_ftlen)) && (((double)v_flen) <= v_dtlen))) {
{ double tsn_ret = ({ double sq812 = v_p; lamc_M3_wfblk(NULL, v_out, sq812, ({ struct C_Uint8Array * gx814 = (struct C_Uint8Array *)({ TsnView * bq813_0 = (TsnView *)(v_dat); double bq813_1 = v_bs; double bq813_2 = (v_bs + v_bl); (struct C_Uint8Array *)tsn_ta_subarray(bq813_0, bq813_1, bq813_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx814; })); }); tsn_release(tsn_m); return tsn_ret; }
}
struct C_Uint16Array * v_lm = ((struct C_Uint16Array *){0});
struct C_Uint8Array * v_ll = ((struct C_Uint8Array *){0});
struct C_Uint16Array * v_dm = ((struct C_Uint16Array *){0});
struct C_Uint8Array * v_dl = ((struct C_Uint8Array *){0});
(lamc_M3_wbits(NULL, v_out, v_p, (1.0 + (((double)((v_dtlen < v_ftlen)))))), (v_p += 2.0));
if ((v_dtlen < v_ftlen)) {
{
((((v_lm = ({ struct C_Uint16Array * gx816 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx815 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_dlt, v_mlb, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx815; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx816; })), (v_ll = v_dlt)), (v_dm = ({ struct C_Uint16Array * gx818 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx817 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_ddt, v_mdb, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx817; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx818; }))), (v_dl = v_ddt));
struct C_Uint16Array * v_llm = ({ struct C_Uint16Array * gx820 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx819 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_lct, v_mlcb, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx819; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx820; });
lamc_M3_wbits(NULL, v_out, v_p, (v_nlc - 257.0));
lamc_M3_wbits(NULL, v_out, (v_p + 5.0), (v_ndc - 1.0));
lamc_M3_wbits(NULL, v_out, (v_p + 10.0), ((double)(v_nlcc - 4LL)));
(v_p += 14.0);
{
int64_t v_i = 0LL;
uint8_t *tp821 = tsn_view_ptr((TsnView *)(v_M3_clim)); size_t tp821n = ((TsnView *)(v_M3_clim))->len; (void)tp821n;
for (; (v_i < v_nlcc); ((double)(v_i += 1))) {
lamc_M3_wbits(NULL, v_out, (v_p + ((double)(3LL * v_i))), ({ TsnView *bv824 = (TsnView *)(v_lct); double bi824 = ({ TsnView *bv823 = (TsnView *)(v_M3_clim); tsn_ta_get_strict_i(bv823, (int64_t)(v_i), 1); }); tsn_ta_get_nan(bv824, bi824, 1); }));
}
}
(v_p += ((double)(3LL * v_nlcc)));
TsnArr * v_lcts = ({ TsnArr *a825 = tsn_arr_new(0); TSN_PUSH(a825, struct C_Uint16Array *, v_lclt); TSN_PUSH(a825, struct C_Uint16Array *, v_lcdt); a825; });
{
int64_t v_it = 0LL;
for (; (v_it < 2LL); ((double)(v_it += 1))) {
{
struct C_Uint16Array * v_clct = (*(struct C_Uint16Array * *)tsn_arr_at_i(v_lcts, v_it, sizeof(struct C_Uint16Array *), tsn_undef_cell_ptr()));
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_clct)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
int64_t v_len = ((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_clct), v_i, 4)) & ((int32_t)31LL)));
(lamc_M3_wbits(NULL, v_out, v_p, ({ TsnView *bv829 = (TsnView *)(v_llm); tsn_ta_get_nan_i(bv829, (int64_t)(v_len), 4); })), (v_p += ({ TsnView *bv830 = (TsnView *)(v_lct); tsn_ta_get_nan_i(bv830, (int64_t)(v_len), 1); })));
if ((v_len > 15LL)) {
(lamc_M3_wbits(NULL, v_out, v_p, ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_clct), v_i, 4)) >> ((uint32_t)((int32_t)5LL) & 31)))) & ((int32_t)127LL))))), (v_p += ((double)((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_clct), v_i, 4)) >> ((uint32_t)((int32_t)12LL) & 31))))));
}
}
}
}
}
}
}
tsn_arr_drop(v_lcts);
}
}
else {
{
((((v_lm = v_M3_flm), (v_ll = v_M3_flt)), (v_dm = v_M3_fdm)), (v_dl = v_M3_fdt));
}
}
{
int64_t v_i = 0LL;
uint8_t *tp831 = tsn_view_ptr((TsnView *)(v_M3_fleb)); size_t tp831n = ((TsnView *)(v_M3_fleb))->len; (void)tp831n;
uint8_t *tp832 = tsn_view_ptr((TsnView *)(v_M3_fdeb)); size_t tp832n = ((TsnView *)(v_M3_fdeb))->len; (void)tp832n;
for (; (((double)v_i) < v_li); ((double)(v_i += (v_i < 9007199254740992LL)))) {
{
int64_t v_sym = tsn_ta_geti_strict((TsnView *)(v_syms), v_i, 5);
if ((v_sym > 255LL)) {
{
int64_t v_len = ((int64_t)(((int32_t)((int64_t)(((int32_t)v_sym) >> ((uint32_t)((int32_t)18LL) & 31)))) & ((int32_t)31LL)));
(lamc_M3_wbits16(NULL, v_out, v_p, ({ TsnView *bv834 = (TsnView *)(v_lm); tsn_ta_get_nan_i(bv834, (int64_t)((v_len + 257LL)), 4); })), (v_p += ({ TsnView *bv835 = (TsnView *)(v_ll); tsn_ta_get_nan_i(bv835, (int64_t)((v_len + 257LL)), 1); })));
if ((v_len > 7LL)) {
(lamc_M3_wbits(NULL, v_out, v_p, ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)v_sym) >> ((uint32_t)((int32_t)23LL) & 31)))) & ((int32_t)31LL))))), (v_p += ({ TsnView *bv836 = (TsnView *)(v_M3_fleb); tsn_ta_get_nan_i(bv836, (int64_t)(v_len), 1); })));
}
int64_t v_dst = ((int64_t)(((int32_t)v_sym) & ((int32_t)31LL)));
(lamc_M3_wbits16(NULL, v_out, v_p, ({ TsnView *bv837 = (TsnView *)(v_dm); tsn_ta_get_nan_i(bv837, (int64_t)(v_dst), 4); })), (v_p += ({ TsnView *bv838 = (TsnView *)(v_dl); tsn_ta_get_nan_i(bv838, (int64_t)(v_dst), 1); })));
if ((v_dst > 3LL)) {
(lamc_M3_wbits16(NULL, v_out, v_p, ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)v_sym) >> ((uint32_t)((int32_t)5LL) & 31)))) & ((int32_t)8191LL))))), (v_p += ({ TsnView *bv839 = (TsnView *)(v_M3_fdeb); tsn_ta_get_nan_i(bv839, (int64_t)(v_dst), 1); })));
}
}
}
else {
{
(lamc_M3_wbits16(NULL, v_out, v_p, ({ TsnView *bv840 = (TsnView *)(v_lm); tsn_ta_get_nan_i(bv840, (int64_t)(v_sym), 4); })), (v_p += ({ TsnView *bv841 = (TsnView *)(v_ll); tsn_ta_get_nan_i(bv841, (int64_t)(v_sym), 1); })));
}
}
}
}
}
lamc_M3_wbits16(NULL, v_out, v_p, ({ TsnView *bv842 = (TsnView *)(v_lm); tsn_ta_get_nan_i(bv842, (int64_t)(256LL), 4); }));
{ double tsn_ret = (v_p + ({ TsnView *bv843 = (TsnView *)(v_ll); tsn_ta_get_nan_i(bv843, (int64_t)(256LL), 1); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_26(struct Env26 *env, double v_i) {
struct C_Uint8Array * v_dat = env->v_dat;
double v_bs1 = env->v_bs1;
double v_bs2 = env->v_bs2;
double v_msk = env->v_msk;
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(tsn_i32(({ TsnView *bv855 = (TsnView *)(v_dat); double bi855 = v_i; tsn_ta_get_nan(bv855, bi855, 1); })) ^ ((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(({ TsnView *bv856 = (TsnView *)(v_dat); double bi856 = (v_i + 1.0); tsn_ta_get_nan(bv856, bi856, 1); })) << ((uint32_t)tsn_i32(v_bs1) & 31))))))) ^ ((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(({ TsnView *bv857 = (TsnView *)(v_dat); double bi857 = (v_i + 2.0); tsn_ta_get_nan(bv857, bi857, 1); })) << ((uint32_t)tsn_i32(v_bs2) & 31))))))) & tsn_i32(v_msk)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * lamc_M3_dflt(void *env, struct C_Uint8Array * v_dat, double v_lvl, double v_plvl, double v_pre, double v_post, struct S4 * v_st) {
TsnMark tsn_m = tsn_mark();
double v_s = ({ double lv_ = (v_st)->f_z; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : (v_dat)->f_length; });
struct C_Uint8Array * v_o = ({ struct C_Uint8Array * gx847 = (struct C_Uint8Array *)tsn_ta_new_len(1, (((v_pre + v_s) + (5.0 * ((1.0 + ceil((v_s / 7000.0)))))) + v_post)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx847; });
struct C_Uint8Array * v_w = ({ struct C_Uint8Array * gx849 = (struct C_Uint8Array *)({ TsnView * bq848_0 = (TsnView *)(v_o); double bq848_1 = v_pre; double bq848_2 = ((v_o)->f_length - v_post); (struct C_Uint8Array *)tsn_ta_subarray(bq848_0, bq848_1, bq848_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx849; });
double v_lst = (v_st)->f_l;
double v_pos = ((double)((int64_t)(tsn_i32((({ double lv_ = (v_st)->f_r; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; }))) & ((int32_t)7LL))));
if (({ double tr_ = v_lvl; tr_ != 0 && tr_ == tr_; })) {
{
if (({ double tr_ = v_pos; tr_ != 0 && tr_ == tr_; })) {
({ TsnView *bv850 = (TsnView *)(v_w); double bd850 = tsn_shr(({ double on851 = (v_st)->f_r; int kon851 = tsn_nil_num(on851); kon851 == 1 ? NAN : kon851 == 2 ? 0.0 : on851; }), 3.0); tsn_ta_put_i(bv850, (int64_t)(0LL), 1, bd850); });
}
double v_opt = ({ TsnView *bv852 = (TsnView *)(v_M3_deo); double bi852 = (v_lvl - 1.0); tsn_ta_get_nan(bv852, bi852, 5); });
int64_t v_n = ((int64_t)(tsn_i32(v_opt) >> ((uint32_t)((int32_t)13LL) & 31)));
int64_t v_c = ((int64_t)(tsn_i32(v_opt) & ((int32_t)8191LL)));
double v_msk = ((double)(((int64_t)(int32_t)((uint32_t)((int32_t)1LL) << ((uint32_t)tsn_i32(v_plvl) & 31))) - 1LL));
struct C_Uint16Array * v_prev = ({ struct C_Uint16Array * lv_ = (v_st)->f_p; ({ struct C_Uint16Array * to_ = lv_; !tsn_nil_ptr(to_) && ((to_) != NULL); }) ? lv_ : ({ struct C_Uint16Array * gx853 = (struct C_Uint16Array *)tsn_ta_new_len(4, 32768.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx853; }); });
struct C_Uint16Array * v_head = ({ struct C_Uint16Array * lv_ = (v_st)->f_h; ({ struct C_Uint16Array * to_ = lv_; !tsn_nil_ptr(to_) && ((to_) != NULL); }) ? lv_ : ({ struct C_Uint16Array * gx854 = (struct C_Uint16Array *)tsn_ta_new_len(4, (v_msk + 1.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx854; }); });
double v_bs1 = ceil((v_plvl / 3.0));
double v_bs2 = (2.0 * v_bs1);
TsnFn v_hsh = ({ struct Env26 *e = tsn_alloc(0, sizeof(struct Env26)); e->v_dat = v_dat; e->v_bs1 = v_bs1; e->v_bs2 = v_bs2; e->v_msk = v_msk; (TsnFn){ (void *)lam_26, e }; });
struct C_Int32Array * v_syms = ({ struct C_Int32Array * gx858 = (struct C_Int32Array *)tsn_ta_new_len(5, 25000.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx858; });
struct C_Uint16Array * v_lf = ({ struct C_Uint16Array * gx859 = (struct C_Uint16Array *)tsn_ta_new_len(4, 288.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx859; });
struct C_Uint16Array * v_df = ({ struct C_Uint16Array * gx860 = (struct C_Uint16Array *)tsn_ta_new_len(4, 32.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx860; });
double v_lc = 0.0;
double v_eb = 0.0;
double v_i = ({ double lv_ = (v_st)->f_i; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
double v_li = 0.0;
double v_wi = ({ double lv_ = (v_st)->f_w; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
double v_bs = 0.0;
{
for (; ((v_i + 2.0) < v_s); (++v_i)) {
{
double v_hv = ({ double gx864 = ({ double gx863 = ({ TsnFn fn862 = v_hsh; lam_26((struct Env26 *)fn862.env, v_i); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx863; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx864; });
double v_imod = ((double)((int64_t)(tsn_i32(v_i) & ((int32_t)32767LL))));
double v_pimod = ({ TsnView *bv865 = (TsnView *)(v_head); double bi865 = v_hv; tsn_ta_get_opt(bv865, bi865, 4); });
({ TsnView *bv866 = (TsnView *)(v_prev); double bi866 = v_imod; double bd866 = v_pimod; tsn_ta_put(bv866, bi866, 4, bd866); });
({ TsnView *bv867 = (TsnView *)(v_head); double bi867 = v_hv; double bd867 = v_imod; tsn_ta_put(bv867, bi867, 4, bd867); });
if ((v_wi <= v_i)) {
{
double v_rem = (v_s - v_i);
if ((((v_lc > 7000.0) || (v_li > 24576.0)) && ((v_rem > 423.0) || (!({ double tr_ = v_lst; tr_ != 0 && tr_ == tr_; }))))) {
{
(v_pos = ({ double gx869 = ({ double gx868 = lamc_M3_wblk(NULL, v_dat, v_w, 0.0, v_syms, v_lf, v_df, v_eb, v_li, v_bs, (v_i - v_bs), v_pos); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx868; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx869; }));
((v_li = (v_lc = (v_eb = 0.0))), (v_bs = v_i));
{
int64_t v_j = 0LL;
uint8_t *tp870 = tsn_view_ptr((TsnView *)(v_lf)); size_t tp870n = ((TsnView *)(v_lf))->len; (void)tp870n;
for (; (v_j < 286LL); ((double)(v_j += 1))) {
({ int64_t bd872 = 0LL; tsn_ta_puti_h(tp870, v_j, 4, bd872); (double)bd872; });
}
}
{
int64_t v_j = 0LL;
uint8_t *tp873 = tsn_view_ptr((TsnView *)(v_df)); size_t tp873n = ((TsnView *)(v_df))->len; (void)tp873n;
for (; (v_j < 30LL); ((double)(v_j += 1))) {
({ int64_t bd875 = 0LL; tsn_ta_puti_h(tp873, v_j, 4, bd875); (double)bd875; });
}
}
}
}
int64_t v_l = 2LL;
double v_d = 0.0;
int64_t v_ch = v_c;
double v_dif = ((double)((int64_t)(tsn_i32((v_imod - tsn_ck_num(v_pimod))) & ((int32_t)32767LL))));
if (((v_rem > 2.0) && (v_hv == ({ double gx878 = ({ double gx877 = ({ TsnFn fn876 = v_hsh; lam_26((struct Env26 *)fn876.env, (v_i - v_dif)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx877; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx878; })))) {
{
double v_maxn = (tsn_min(((double)v_n), v_rem) - 1.0);
double v_maxd = tsn_min(32767.0, v_i);
double v_ml = tsn_min(258.0, v_rem);
while ((((v_dif <= v_maxd) && ({ double tr_ = ((double)(v_ch -= (v_ch > -9007199254740992LL))); tr_ != 0 && tr_ == tr_; })) && (!({ double ea_ = v_pimod; double eb_ = v_imod; !tsn_nil_num(ea_) && (ea_ == eb_); })))) {
{
if (({ double ea_ = ({ TsnView *bv879 = (TsnView *)(v_dat); double bi879 = (v_i + ((double)v_l)); tsn_ta_get_opt(bv879, bi879, 1); }); double eb_ = ({ TsnView *bv880 = (TsnView *)(v_dat); double bi880 = ((v_i + ((double)v_l)) - v_dif); tsn_ta_get_opt(bv880, bi880, 1); }); int ka_ = tsn_nil_num(ea_), kb_ = tsn_nil_num(eb_); (ka_ || kb_) ? ka_ == kb_ : (ea_ == eb_); })) {
{
int64_t v_nl = 0LL;
{
for (; ((((double)v_nl) < v_ml) && ({ double ea_ = ({ TsnView *bv881 = (TsnView *)(v_dat); double bi881 = (v_i + ((double)v_nl)); tsn_ta_get_opt(bv881, bi881, 1); }); double eb_ = ({ TsnView *bv882 = (TsnView *)(v_dat); double bi882 = ((v_i + ((double)v_nl)) - v_dif); tsn_ta_get_opt(bv882, bi882, 1); }); int ka_ = tsn_nil_num(ea_), kb_ = tsn_nil_num(eb_); (ka_ || kb_) ? ka_ == kb_ : (ea_ == eb_); })); ((double)(v_nl += (v_nl < 9007199254740992LL)))) {
}
}
if ((v_nl > v_l)) {
{
(((double)(v_l = v_nl)), (v_d = v_dif));
if ((((double)v_nl) > v_maxn)) {
break;
}
double v_mmd = tsn_min(v_dif, ((double)(v_nl - 2LL)));
int64_t v_md = 0LL;
{
int64_t v_j = 0LL;
for (; (((double)v_j) < v_mmd); ((double)(v_j += (v_j < 9007199254740992LL)))) {
{
int64_t v_ti = ((int64_t)(tsn_i32(((v_i - v_dif) + ((double)v_j))) & ((int32_t)32767LL)));
int64_t v_pti = tsn_ta_geti_strict((TsnView *)(v_prev), v_ti, 4);
int64_t v_cd = ((int64_t)(((int32_t)(v_ti - v_pti)) & ((int32_t)32767LL)));
if ((v_cd > v_md)) {
(((double)(v_md = v_cd)), (v_pimod = ((double)v_ti)));
}
}
}
}
}
}
}
}
((v_imod = tsn_ck_num(v_pimod)), (v_pimod = ({ TsnView *bv885 = (TsnView *)(v_prev); double bi885 = v_imod; tsn_ta_get_opt(bv885, bi885, 4); })));
(v_dif += ((double)((int64_t)(tsn_i32((v_imod - tsn_ck_num(v_pimod))) & ((int32_t)32767LL)))));
}
}
}
}
if (({ double tr_ = v_d; tr_ != 0 && tr_ == tr_; })) {
{
({ TsnView *bv886 = (TsnView *)(v_syms); double bi886 = (v_li++); double bd886 = ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)268435456LL) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_M3_revfl), v_l, 5)) << ((uint32_t)((int32_t)18LL) & 31))))))) | tsn_i32(({ TsnView *bv887 = (TsnView *)(v_M3_revfd); double bi887 = v_d; tsn_ta_get_nan(bv887, bi887, 5); }))))); tsn_ta_put(bv886, bi886, 5, bd886); });
int64_t v_lin = ((int64_t)(((int32_t)tsn_ta_geti_z((TsnView *)(v_M3_revfl), v_l, 5)) & ((int32_t)31LL)));
int64_t v_din = ((int64_t)(tsn_i32(({ TsnView *bv888 = (TsnView *)(v_M3_revfd); double bi888 = v_d; tsn_ta_get_nan(bv888, bi888, 5); })) & ((int32_t)31LL)));
(v_eb += (({ TsnView *bv889 = (TsnView *)(v_M3_fleb); tsn_ta_get_nan_i(bv889, (int64_t)(v_lin), 1); }) + ({ TsnView *bv890 = (TsnView *)(v_M3_fdeb); tsn_ta_get_nan_i(bv890, (int64_t)(v_din), 1); })));
({ TsnView *bv891 = (TsnView *)(v_lf); double bi891 = ((double)(257LL + v_lin)); double bo891 = tsn_ta_get_nan(bv891, bi891, 4); tsn_ta_put(bv891, bi891, 4, bo891 + 1); bo891 + 1; });
({ TsnView *bv892 = (TsnView *)(v_df); double bi892 = ((double)v_din); double bo892 = tsn_ta_get_nan(bv892, bi892, 4); tsn_ta_put(bv892, bi892, 4, bo892 + 1); bo892 + 1; });
(v_wi = (v_i + ((double)v_l)));
(++v_lc);
}
}
else {
{
({ TsnView *bv893 = (TsnView *)(v_syms); double bi893 = (v_li++); double bd893 = ({ TsnView *bv894 = (TsnView *)(v_dat); double bi894 = v_i; tsn_ta_get_nan(bv894, bi894, 1); }); tsn_ta_put(bv893, bi893, 5, bd893); });
({ TsnView *bv896 = (TsnView *)(v_lf); double bi896 = ({ TsnView *bv895 = (TsnView *)(v_dat); double bi895 = v_i; tsn_ta_get_strict(bv895, bi895, 1); }); double bo896 = tsn_ta_get_nan(bv896, bi896, 4); tsn_ta_put(bv896, bi896, 4, bo896 + 1); bo896 + 1; });
}
}
}
}
}
}
}
{
(v_i = tsn_max(v_i, v_wi));
for (; (v_i < v_s); (++v_i)) {
{
({ TsnView *bv898 = (TsnView *)(v_syms); double bi898 = (v_li++); double bd898 = ({ TsnView *bv899 = (TsnView *)(v_dat); double bi899 = v_i; tsn_ta_get_nan(bv899, bi899, 1); }); tsn_ta_put(bv898, bi898, 5, bd898); });
({ TsnView *bv901 = (TsnView *)(v_lf); double bi901 = ({ TsnView *bv900 = (TsnView *)(v_dat); double bi900 = v_i; tsn_ta_get_strict(bv900, bi900, 1); }); double bo901 = tsn_ta_get_nan(bv901, bi901, 4); tsn_ta_put(bv901, bi901, 4, bo901 + 1); bo901 + 1; });
}
}
}
(v_pos = ({ double gx903 = ({ double gx902 = lamc_M3_wblk(NULL, v_dat, v_w, v_lst, v_syms, v_lf, v_df, v_eb, v_li, v_bs, (v_i - v_bs), v_pos); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx902; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx903; }));
if ((!({ double tr_ = v_lst; tr_ != 0 && tr_ == tr_; }))) {
{
((v_st)->f_r = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_pos) & ((int32_t)7LL)))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)tsn_ta_geti_z((TsnView *)(v_w), ((int64_t)(tsn_i32(((v_pos / 8.0))) | ((int32_t)0LL))), 1)) << ((uint32_t)((int32_t)3LL) & 31))))))));
(v_pos -= 7.0);
(((((v_st)->f_h = v_head), ((v_st)->f_p = v_prev)), ((v_st)->f_i = v_i)), ((v_st)->f_w = v_wi));
}
}
}
}
else {
{
{
double v_i = ({ double lv_ = (v_st)->f_w; ({ double to_ = lv_; !tsn_nil_num(to_) && ({ double tr_ = to_; tr_ != 0 && tr_ == tr_; }); }) ? lv_ : 0.0; });
for (; (v_i < (v_s + v_lst)); (v_i += 65535.0)) {
{
double v_e = (v_i + 65535.0);
if ((v_e >= v_s)) {
{
({ TsnView *bv905 = (TsnView *)(v_w); double bd905 = v_lst; tsn_ta_put_i(bv905, (int64_t)(((int64_t)(tsn_i32(((v_pos / 8.0))) | ((int32_t)0LL)))), 1, bd905); });
(v_e = v_s);
}
}
(v_pos = ({ double sq906 = (v_pos + 1.0); lamc_M3_wfblk(NULL, v_w, sq906, ({ struct C_Uint8Array * gx908 = (struct C_Uint8Array *)({ TsnView * bq907_0 = (TsnView *)(v_dat); double bq907_1 = v_i; double bq907_2 = v_e; (struct C_Uint8Array *)tsn_ta_subarray(bq907_0, bq907_1, bq907_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx908; })); }));
}
}
}
((v_st)->f_i = v_s);
}
}
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx910 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx909 = (struct C_Uint8Array *)lamc_M3_slc(NULL, v_o, 0.0, ((v_pre + lamc_M3_shft(NULL, v_pos)) + v_post)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx909; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx910; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Int32Array * lam_27(void *env) {
TsnMark tsn_m = tsn_mark();
struct C_Int32Array * v_t = ({ struct C_Int32Array * gx911 = (struct C_Int32Array *)tsn_ta_new_len(5, 256.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Int32Array *){0}; } gx911; });
{
int64_t v_i = 0LL;
uint8_t *tp912 = tsn_view_ptr((TsnView *)(v_t)); size_t tp912n = ((TsnView *)(v_t))->len; (void)tp912n;
for (; (v_i < 256LL); ((double)(v_i += 1))) {
{
double v_c = ((double)v_i);
int64_t v_k = 9LL;
while (({ double tr_ = ((double)(v_k -= (v_k > -9007199254740992LL))); tr_ != 0 && tr_ == tr_; })) {
(v_c = ((double)(tsn_i32((({ double lv_ = (((double)((int64_t)(tsn_i32(v_c) & ((int32_t)1LL))))); ({ double tr_ = lv_; tr_ != 0 && tr_ == tr_; }) ? (-306674912.0) : lv_; }))) ^ tsn_i32((((double)((int64_t)((uint32_t)tsn_i32(v_c) >> ((uint32_t)((int32_t)1LL) & 31)))))))));
}
({ TsnView *bv914 = (TsnView *)(v_t); double bd914 = v_c; tsn_ta_put_i(bv914, (int64_t)(v_i), 5, bd914); });
}
}
}
{ struct C_Int32Array * tsn_ret = v_t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * lamc_M3_dopt(void *env, struct C_Uint8Array * v_dat, struct S5 v_opt, double v_pre, double v_post, struct S4 * v_st) {
TsnMark tsn_m = tsn_mark();
if ((!({ struct S4 * to_ = v_st; !tsn_nil_ptr(to_) && ((to_) != NULL); }))) {
{
(v_st = ({ struct S4 *o918 = tsn_alloc(1, sizeof(struct S4)); o918->f_l = 1.0; o918->f_h = ((struct C_Uint16Array *)0); o918->f_i = TSN_UNDEF_NUM; o918->f_p = ((struct C_Uint16Array *)0); o918->f_r = TSN_UNDEF_NUM; o918->f_w = TSN_UNDEF_NUM; o918->f_z = TSN_UNDEF_NUM; o918; }));
if (({ struct C_Uint8Array * to_ = (v_opt).f_dictionary; !tsn_nil_ptr(to_) && ((to_) != NULL); })) {
{
struct C_Uint8Array * v_dict = ({ struct C_Uint8Array * gx920 = (struct C_Uint8Array *)({ TsnView * bq919_0 = (TsnView *)((v_opt).f_dictionary); double bq919_1 = (-32768.0); double bq919_2 = TSN_UNDEF_NUM; (struct C_Uint8Array *)tsn_ta_subarray(bq919_0, bq919_1, bq919_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx920; });
struct C_Uint8Array * v_newDat = ({ struct C_Uint8Array * gx921 = (struct C_Uint8Array *)tsn_ta_new_len(1, ((v_dict)->f_length + (v_dat)->f_length)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx921; });
({ ({ TsnView * bq922_0 = (TsnView *)(v_newDat); TsnView * bq922_1 = (TsnView *)(v_dict); double bq922_2 = TSN_UNDEF_NUM; tsn_ta_set_view(bq922_0, bq922_1, bq922_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
({ ({ TsnView * bq923_0 = (TsnView *)(v_newDat); TsnView * bq923_1 = (TsnView *)(v_dat); double bq923_2 = (v_dict)->f_length; tsn_ta_set_view(bq923_0, bq923_1, bq923_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
(v_dat = v_newDat);
((v_st)->f_w = (v_dict)->f_length);
}
}
}
}
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx925 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx924 = (struct C_Uint8Array *)lamc_M3_dflt(NULL, v_dat, ((tsn_nil_num((v_opt).f_level) != 0) ? 6.0 : (v_opt).f_level), ((tsn_nil_num((v_opt).f_mem) != 0) ? ((({ double tr_ = (v_st)->f_l; tr_ != 0 && tr_ == tr_; }) ? ceil((tsn_max(8.0, tsn_min(13.0, log((v_dat)->f_length))) * 1.5)) : 20.0)) : ((12.0 + (v_opt).f_mem))), v_pre, v_post, v_st); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx924; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx925; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * f_M3_deflateSync(struct C_Uint8Array * v_data, struct S5 * v_opts) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx928 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx927 = (struct C_Uint8Array *)lamc_M3_dopt(NULL, v_data, ({ struct S5 * lv_ = v_opts; ({ struct S5 * to_ = lv_; !tsn_nil_ptr(to_) && true; }) ? (*(lv_)) : ({ struct S5 o926; o926.f_dictionary = ((struct C_Uint8Array *)0); o926.f_level = TSN_UNDEF_NUM; o926.f_mem = TSN_UNDEF_NUM; o926; }); }), 0.0, 0.0, ((struct S4 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx927; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx928; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * f_M3_inflateSync(struct C_Uint8Array * v_data, struct S17 * v_opts) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx931 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx930 = (struct C_Uint8Array *)lamc_M3_inflt(NULL, v_data, ({ struct S2 *o929 = tsn_alloc(1, sizeof(struct S2)); o929->f_i = 2.0; o929->f_b = TSN_UNDEF_NUM; o929->f_d = ((struct C_Uint16Array *)0); o929->f_f = TSN_UNDEF_NUM; o929->f_l = ((struct C_Uint16Array *)0); o929->f_m = TSN_UNDEF_NUM; o929->f_n = TSN_UNDEF_NUM; o929->f_p = TSN_UNDEF_NUM; o929; }), ({ struct S17 * lv_ = v_opts; ({ struct S17 * to_ = lv_; !tsn_nil_ptr(to_) && true; }) ? ((*(v_opts))).f_out : ((struct C_Uint8Array *)0); }), ({ struct S17 * lv_ = v_opts; ({ struct S17 * to_ = lv_; !tsn_nil_ptr(to_) && true; }) ? ((*(v_opts))).f_dictionary : ((struct C_Uint8Array *)0); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx930; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx931; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * f_M4_makeBin(void) {
TsnMark tsn_m = tsn_mark();
struct C_Uint8Array * v_data = ({ struct C_Uint8Array * gx938 = (struct C_Uint8Array *)tsn_ta_new_len(1, ((double)v_M4_N)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx938; });
int64_t v_x = 12345LL;
{
int64_t v_i = 0LL;
for (; (v_i < v_M4_N); ((double)(v_i += 1))) {
{
((double)(v_x = ((int64_t)(tsn_i32((((((double)v_x) * 1103515245.0) + 12345.0))) & ((int32_t)2147483647LL)))));
({ TsnView *bv940 = (TsnView *)(v_data); double bd940 = (((((int64_t)((uint32_t)v_i % (uint32_t)5LL)) == 0LL)) ? (((double)((int64_t)(((int32_t)v_i) & ((int32_t)127LL))))) : ((double)((int64_t)(((int32_t)((int64_t)((uint32_t)((int32_t)v_x) >> ((uint32_t)((int32_t)16LL) & 31)))) & ((int32_t)255LL))))); tsn_ta_put_i(bv940, (int64_t)(v_i), 1, bd940); });
}
}
}
{ struct C_Uint8Array * tsn_ret = v_data; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * f_M4_makeTxt(void) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_words = ({ TsnArr *a941 = tsn_arr_new(0); TSN_PUSH(a941, TsnStr, tsn_lit198); TSN_PUSH(a941, TsnStr, tsn_lit199); TSN_PUSH(a941, TsnStr, tsn_lit200); TSN_PUSH(a941, TsnStr, tsn_lit201); TSN_PUSH(a941, TsnStr, tsn_lit202); TSN_PUSH(a941, TsnStr, tsn_lit203); TSN_PUSH(a941, TsnStr, tsn_lit204); TSN_PUSH(a941, TsnStr, tsn_lit205); a941; });
struct C_Uint8Array * v_txt = ({ struct C_Uint8Array * gx942 = (struct C_Uint8Array *)tsn_ta_new_len(1, ((double)v_M4_N)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx942; });
int64_t v_x = 99LL;
int64_t v_tp = 0LL;
while ((v_tp < v_M4_N)) {
{
((double)(v_x = ((int64_t)(tsn_i32((((((double)v_x) * 1103515245.0) + 12345.0))) & ((int32_t)2147483647LL)))));
TsnStr v_w = (*(TsnStr *)tsn_arr_at_i(v_words, ((int64_t)(((int32_t)((int64_t)((uint32_t)((int32_t)v_x) >> ((uint32_t)((int32_t)16LL) & 31)))) & ((int32_t)7LL))), sizeof(TsnStr), tsn_undef_cell_str()));
{
int64_t v_j = 0LL;
const char *sa944 = tsn_s_adata(&v_w);
for (; ((v_j < tsn_s_length_i(v_w)) && (v_tp < v_M4_N)); ((double)(v_j += 1))) {
({ TsnView *bv947 = (TsnView *)(v_txt); double bi947 = ({ int64_t io946 = v_tp; (v_tp += (v_tp < 9007199254740992LL)); (double)io946; }); double bd947 = ((double)tsn_s_unit_h(sa944, &v_w, v_j)); tsn_ta_put(bv947, bi947, 1, bd947); });
}
}
}
}
{ struct C_Uint8Array * tsn_ret = v_txt; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double f_M4_sum32(struct C_Uint8Array * v_b) {
TsnMark tsn_m = tsn_mark();
double v_s = 0.0;
{
int64_t v_i = 0LL;
for (; (((double)v_i) < (v_b)->f_length); ((double)(v_i += (v_i < 9007199254740992LL)))) {
(v_s = tsn_mod((((v_s * 31.0) + ({ TsnView *bv949 = (TsnView *)(v_b); tsn_ta_get_nan_i(bv949, (int64_t)(v_i), 1); }))), 1000000007.0));
}
}
{ double tsn_ret = v_s; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static bool tsn_cls_to_str_all(void *o, TsnStr *out) {
for (const TsnClass *c = *(const TsnClass **)o; c; c = c->parent) {
if (tsn_cls_same(c, &cls_M1_Date)) { *out = m_M1_Date_toString((struct C_M1_Date *)o); return true; }
}
return false;
}

static bool tsn_cls_to_num_all(void *o, double *out) {
for (const TsnClass *c = *(const TsnClass **)o; c; c = c->parent) {
if (tsn_cls_same(c, &cls_M1_Date)) { *out = m_M1_Date_valueOf((struct C_M1_Date *)o); return true; }
}
return false;
}

static void tsn_mstub_M1_Date_getDate(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getDate \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getDay(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getDay \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getFullYear(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getFullYear \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getHours(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getHours \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getMilliseconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getMilliseconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getMinutes(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getMinutes \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getMonth(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getMonth \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getSeconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getSeconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getTime(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getTime \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getTimezoneOffset(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getTimezoneOffset \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCDate(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCDate \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCDay(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCDay \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCFullYear(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCFullYear \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCHours(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCHours \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCMilliseconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCMilliseconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCMinutes(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCMinutes \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCMonth(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCMonth \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_getUTCSeconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 getUTCSeconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setDate(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setDate \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setFullYear(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setFullYear \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setFullYear__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setFullYear__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setFullYear__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setFullYear__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setHours(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setHours \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setHours__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setHours__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setHours__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setHours__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setHours__4(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setHours__4 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMilliseconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMilliseconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMinutes(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMinutes \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMinutes__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMinutes__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMinutes__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMinutes__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMonth(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMonth \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setMonth__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setMonth__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setSeconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setSeconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setSeconds__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setSeconds__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setTime(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setTime \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCDate(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCDate \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCFullYear(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCFullYear \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCFullYear__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCFullYear__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCFullYear__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCFullYear__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCHours(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCHours \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCHours__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCHours__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCHours__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCHours__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCHours__4(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCHours__4 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMilliseconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMilliseconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMinutes(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMinutes \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMinutes__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMinutes__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMinutes__3(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMinutes__3 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMonth(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMonth \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCMonth__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCMonth__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCSeconds(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCSeconds \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_setUTCSeconds__2(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 setUTCSeconds__2 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toDateString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toDateString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toISOString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toISOString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toJSON(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toJSON \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleDateString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleDateString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleDateString__l(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleDateString__l \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleString__l(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleString__l \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleTimeString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleTimeString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toLocaleTimeString__l(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toLocaleTimeString__l \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toTimeString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toTimeString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_toUTCString(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 toUTCString \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_Date_valueOf(void) { tsn_die("\346\212\212\347\261\273 Date \347\232\204\346\226\271\346\263\225 valueOf \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_es5(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 es5 \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_finish(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 finish \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isEnd(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isEnd \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isFixed(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isFixed \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isNum(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isNum \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isSign(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isSign \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isSym(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isSym \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_isZ(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 isZ \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_legacy(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 legacy \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_millis(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 millis \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_next(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 next \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_num(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 num \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_push(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 push \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_reset(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 reset \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_skipSym(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 skipSym \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_timeAdd(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 timeAdd \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_timeAddFinal(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 timeAddFinal \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_timeExpects(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 timeExpects \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_tokenize(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 tokenize \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M1_DateParser_tzSet(void) { tsn_die("\346\212\212\347\261\273 DateParser \347\232\204\346\226\271\346\263\225 tzSet \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static bool tsn_cls_get_impl(void *p, TsnStr key, TsnDyn *out) {
const TsnClass *c = *(const TsnClass **)p;
if (tsn_cls_same(c, &cls_M1_Date)) { if (key.len == 3 && memcmp(tsn_sdata(&key), "__t", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_Date *)p)->f___t); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "getDate", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getDate, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "getDay", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getDay, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getFullYear", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getFullYear, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "getHours", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getHours, NULL }); return true; } if (key.len == 15 && memcmp(tsn_sdata(&key), "getMilliseconds", 15) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMilliseconds, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getMinutes", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMinutes, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "getMonth", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMonth, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getSeconds", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getSeconds, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "getTime", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getTime, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "getTimezoneOffset", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getTimezoneOffset, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getUTCDate", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCDate, NULL }); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "getUTCDay", 9) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCDay, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "getUTCFullYear", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCFullYear, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getUTCHours", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCHours, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "getUTCMilliseconds", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMilliseconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "getUTCMinutes", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMinutes, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getUTCMonth", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMonth, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "getUTCSeconds", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCSeconds, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "setDate", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setDate, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setFullYear", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setFullYear__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear__2, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setFullYear__3", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear__3, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "setHours", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__2", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__2, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__3", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__4", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__4, NULL }); return true; } if (key.len == 15 && memcmp(tsn_sdata(&key), "setMilliseconds", 15) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMilliseconds, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setMinutes", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setMinutes__2", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes__2, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setMinutes__3", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes__3, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "setMonth", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMonth, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setMonth__2", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMonth__2, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setSeconds", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setSeconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setSeconds__2", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setSeconds__2, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "setTime", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setTime, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setUTCDate", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCDate, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCFullYear", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "setUTCFullYear__2", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear__2, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "setUTCFullYear__3", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setUTCHours", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__2, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__3", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__3, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__4", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__4, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "setUTCMilliseconds", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMilliseconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setUTCMinutes", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCMinutes__2", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes__2, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCMinutes__3", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setUTCMonth", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMonth, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCMonth__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMonth__2, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setUTCSeconds", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCSeconds, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCSeconds__2", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCSeconds__2, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "toDateString", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toDateString, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "toISOString", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toISOString, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "toJSON", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toJSON, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "toLocaleDateString", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleDateString, NULL }); return true; } if (key.len == 21 && memcmp(tsn_sdata(&key), "toLocaleDateString__l", 21) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleDateString__l, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "toLocaleString", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleString, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "toLocaleString__l", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleString__l, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "toLocaleTimeString", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleTimeString, NULL }); return true; } if (key.len == 21 && memcmp(tsn_sdata(&key), "toLocaleTimeString__l", 21) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleTimeString__l, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "toString", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toString, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "toTimeString", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toTimeString, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "toUTCString", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toUTCString, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "valueOf", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_valueOf, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M1_DateParser)) { if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_pos); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "namedMonth", 10) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_namedMonth); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "iso", 3) == 0) { *out = tsn_dyn_bool(((struct C_M1_DateParser *)p)->f_iso); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "hourOffset", 10) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_hourOffset); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "tzSign", 6) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzSign); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "tzHour", 6) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzHour); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "tzMin", 5) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzMin); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "es5", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_es5, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "finish", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_finish, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isEnd", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isEnd, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "isFixed", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isFixed, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isNum", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isNum, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "isSign", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isSign, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isSym", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isSym, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "isZ", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isZ, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "legacy", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_legacy, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "millis", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_millis, NULL }); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "next", 4) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_next, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "num", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_num, NULL }); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "push", 4) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_push, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "reset", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_reset, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "skipSym", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_skipSym, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "timeAdd", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeAdd, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "timeAddFinal", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeAddFinal, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "timeExpects", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeExpects, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "tokenize", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_tokenize, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "tzSet", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_tzSet, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M1_TsnDateFormat)) { if (key.len == 6 && memcmp(tsn_sdata(&key), "locale", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_locale); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "zone", 4) == 0) { *out = tsn_dyn_num(((struct C_M1_TsnDateFormat *)p)->f_zone); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pat", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_pat); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "patFmt", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_patFmt); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "dateStyle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_dateStyle); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "timeStyle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_timeStyle); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "hourCycle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_hourCycle); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "weekday", 7) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_weekday); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "year", 4) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_year); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "month", 5) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_month); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "day", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_day); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "hour", 4) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_hour); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "minute", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_minute); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "second", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_second); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "fsd", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_TsnDateFormat *)p)->f_fsd); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "tzn", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_tzn); return true; } return false; }
if (tsn_cls_same(c, &cls_lit0)) { if (key.len == 9 && memcmp(tsn_sdata(&key), "terminate", 9) == 0) { *out = tsn_dyn_fn(((struct C_lit0 *)p)->f_terminate); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "postMessage", 11) == 0) { *out = tsn_dyn_fn(((struct C_lit0 *)p)->f_postMessage); return true; } return false; }
if (tsn_cls_same(c, &cls_lit1)) { if (key.len == 1 && memcmp(tsn_sdata(&key), "p", 1) == 0) { *out = tsn_dyn_fn(((struct C_lit1 *)p)->f_p); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "d", 1) == 0) { *out = tsn_dyn_fn(((struct C_lit1 *)p)->f_d); return true; } return false; }
if (tsn_cls_same(c, &cls_lit2)) { if (key.len == 1 && memcmp(tsn_sdata(&key), "p", 1) == 0) { *out = tsn_dyn_fn(((struct C_lit2 *)p)->f_p); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "d", 1) == 0) { *out = tsn_dyn_fn(((struct C_lit2 *)p)->f_d); return true; } return false; }
if (tsn_cls_same(c, &cls_lit3)) { if (key.len == 6 && memcmp(tsn_sdata(&key), "ondata", 6) == 0) { *out = tsn_dyn_fn(((struct C_lit3 *)p)->f_ondata); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "name", 4) == 0) { *out = tsn_dyn_str(((struct C_lit3 *)p)->f_name); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "compression", 11) == 0) { *out = tsn_dyn_num(((struct C_lit3 *)p)->f_compression); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "size", 4) == 0) { *out = ({ double od_ = ((struct C_lit3 *)p)->f_size; int ok_ = tsn_nil_num(od_); ok_ ? tsn_dyn_nil(ok_) : tsn_dyn_num(od_); }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "originalSize", 12) == 0) { *out = ({ double od_ = ((struct C_lit3 *)p)->f_originalSize; int ok_ = tsn_nil_num(od_); ok_ ? tsn_dyn_nil(ok_) : tsn_dyn_num(od_); }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "start", 5) == 0) { *out = tsn_dyn_fn(((struct C_lit3 *)p)->f_start); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "terminate", 9) == 0) { *out = tsn_dyn_fn(((struct C_lit3 *)p)->f_terminate); return true; } return false; }
return false;
}
int main(int argc, char **argv) {
tsn_node_init(argc, argv);
tsn_gc_init();
tsn_add_root(&tsn_exc, sizeof tsn_exc);
tsn_cls_to_str = tsn_cls_to_str_all;
tsn_cls_to_num = tsn_cls_to_num_all;
tsn_bin_init();
tsn_bin_err_cls[0] = &cls_RangeError;
tsn_bin_err_cls[1] = &cls_TypeError;
tsn_rt_range_cls = &cls_RangeError;
tsn_big_err_cls[0] = &cls_RangeError;
tsn_cls_get_hook = tsn_cls_get_impl;
tsn_add_root(&v_M0_DATE_PAT, sizeof v_M0_DATE_PAT);
v_M0_DATE_PAT = tsn_lit1;
tsn_add_root(&v_M0_DATE_JOIN, sizeof v_M0_DATE_JOIN);
v_M0_DATE_JOIN = tsn_lit2;
tsn_add_root(&v_M0_TIME_PAT, sizeof v_M0_TIME_PAT);
v_M0_TIME_PAT = tsn_lit3;
tsn_add_root(&v_M0_EXCEPT_PAT, sizeof v_M0_EXCEPT_PAT);
v_M0_EXCEPT_PAT = tsn_lit4;
tsn_add_root(&v_M0_STYLE_PAT, sizeof v_M0_STYLE_PAT);
v_M0_STYLE_PAT = tsn_lit5;
v_M1_MS_DAY = 86400000LL;
v_M1_MAX_TIME = 8640000000000000LL;
v_M1_MAX_LOCAL = (8640000000000000LL + 2592000000LL);
tsn_add_root(&v_M1_DAY_NAMES, sizeof v_M1_DAY_NAMES);
v_M1_DAY_NAMES = ({ TsnArr *a1 = tsn_arr_new(2); TSN_PUSH(a1, TsnStr, tsn_lit6); TSN_PUSH(a1, TsnStr, tsn_lit7); TSN_PUSH(a1, TsnStr, tsn_lit8); TSN_PUSH(a1, TsnStr, tsn_lit9); TSN_PUSH(a1, TsnStr, tsn_lit10); TSN_PUSH(a1, TsnStr, tsn_lit11); TSN_PUSH(a1, TsnStr, tsn_lit12); a1; });
tsn_add_root(&v_M1_MONTH_NAMES, sizeof v_M1_MONTH_NAMES);
v_M1_MONTH_NAMES = ({ TsnArr *a2 = tsn_arr_new(2); TSN_PUSH(a2, TsnStr, tsn_lit13); TSN_PUSH(a2, TsnStr, tsn_lit14); TSN_PUSH(a2, TsnStr, tsn_lit15); TSN_PUSH(a2, TsnStr, tsn_lit16); TSN_PUSH(a2, TsnStr, tsn_lit17); TSN_PUSH(a2, TsnStr, tsn_lit18); TSN_PUSH(a2, TsnStr, tsn_lit19); TSN_PUSH(a2, TsnStr, tsn_lit20); TSN_PUSH(a2, TsnStr, tsn_lit21); TSN_PUSH(a2, TsnStr, tsn_lit22); TSN_PUSH(a2, TsnStr, tsn_lit23); TSN_PUSH(a2, TsnStr, tsn_lit24); a2; });
tsn_add_root(&v_M1_CUM, sizeof v_M1_CUM);
v_M1_CUM = ({ TsnArr *a3 = tsn_arr_new(2); TSN_PUSH(a3, double, 0.0); TSN_PUSH(a3, double, 31.0); TSN_PUSH(a3, double, 59.0); TSN_PUSH(a3, double, 90.0); TSN_PUSH(a3, double, 120.0); TSN_PUSH(a3, double, 151.0); TSN_PUSH(a3, double, 181.0); TSN_PUSH(a3, double, 212.0); TSN_PUSH(a3, double, 243.0); TSN_PUSH(a3, double, 273.0); TSN_PUSH(a3, double, 304.0); TSN_PUSH(a3, double, 334.0); a3; });
tsn_add_root(&v_M1_CUM_LEAP, sizeof v_M1_CUM_LEAP);
v_M1_CUM_LEAP = ({ TsnArr *a4 = tsn_arr_new(2); TSN_PUSH(a4, double, 0.0); TSN_PUSH(a4, double, 31.0); TSN_PUSH(a4, double, 60.0); TSN_PUSH(a4, double, 91.0); TSN_PUSH(a4, double, 121.0); TSN_PUSH(a4, double, 152.0); TSN_PUSH(a4, double, 182.0); TSN_PUSH(a4, double, 213.0); TSN_PUSH(a4, double, 244.0); TSN_PUSH(a4, double, 274.0); TSN_PUSH(a4, double, 305.0); TSN_PUSH(a4, double, 335.0); a4; });
v_M1_cy = 1970.0;
v_M1_cm = 0.0;
vi_M1_cm = 0LL;
v_M1_cd = 1.0;
v_M1_civKey = NAN;
v_M1_offSec = NAN;
v_M1_offVal = 0.0;
tsn_add_root(&v_M1_tzNames, sizeof v_M1_tzNames);
v_M1_tzNames = ({ TsnArr *a14 = tsn_arr_new(2); a14; });
v_M1_tzNamesLoaded = false;
v_M1_tzNameFrom = 0.0;
tsn_add_root(&v_M1_fmtTables, sizeof v_M1_fmtTables);
v_M1_fmtTables = ({ TsnArr *a29 = tsn_arr_new(2); a29; });
tsn_add_root(&v_M1_WEEKDAY_LONG, sizeof v_M1_WEEKDAY_LONG);
v_M1_WEEKDAY_LONG = ({ TsnArr *a61 = tsn_arr_new(2); TSN_PUSH(a61, TsnStr, tsn_lit46); TSN_PUSH(a61, TsnStr, tsn_lit47); TSN_PUSH(a61, TsnStr, tsn_lit48); TSN_PUSH(a61, TsnStr, tsn_lit49); TSN_PUSH(a61, TsnStr, tsn_lit50); TSN_PUSH(a61, TsnStr, tsn_lit51); TSN_PUSH(a61, TsnStr, tsn_lit52); a61; });
tsn_add_root(&v_M1_MONTH_LONG, sizeof v_M1_MONTH_LONG);
v_M1_MONTH_LONG = ({ TsnArr *a62 = tsn_arr_new(2); TSN_PUSH(a62, TsnStr, tsn_lit53); TSN_PUSH(a62, TsnStr, tsn_lit54); TSN_PUSH(a62, TsnStr, tsn_lit55); TSN_PUSH(a62, TsnStr, tsn_lit56); TSN_PUSH(a62, TsnStr, tsn_lit17); TSN_PUSH(a62, TsnStr, tsn_lit57); TSN_PUSH(a62, TsnStr, tsn_lit58); TSN_PUSH(a62, TsnStr, tsn_lit59); TSN_PUSH(a62, TsnStr, tsn_lit60); TSN_PUSH(a62, TsnStr, tsn_lit61); TSN_PUSH(a62, TsnStr, tsn_lit62); TSN_PUSH(a62, TsnStr, tsn_lit63); a62; });
tsn_add_root(&v_M1_NUM2, sizeof v_M1_NUM2);
v_M1_NUM2 = ({ TsnArr *a69 = tsn_arr_new(2); TSN_PUSH(a69, TsnStr, tsn_lit66); TSN_PUSH(a69, TsnStr, tsn_lit67); a69; });
tsn_add_root(&v_M1_STYLES, sizeof v_M1_STYLES);
v_M1_STYLES = ({ TsnArr *a70 = tsn_arr_new(2); TSN_PUSH(a70, TsnStr, tsn_lit68); TSN_PUSH(a70, TsnStr, tsn_lit69); TSN_PUSH(a70, TsnStr, tsn_lit70); TSN_PUSH(a70, TsnStr, tsn_lit71); a70; });
v_M1_T_END = 0LL;
v_M1_T_NUM = 1LL;
v_M1_T_SYM = 2LL;
v_M1_T_WS = 3LL;
v_M1_T_WORD = 4LL;
v_M1_T_OTHER = 5LL;
v_M1_K_NONE = 0LL;
v_M1_K_MONTH = 1LL;
v_M1_K_AMPM = 2LL;
v_M1_K_ZONE = 3LL;
v_M1_K_T = 4LL;
tsn_add_root(&v_M1_WORDS, sizeof v_M1_WORDS);
v_M1_WORDS = ({ TsnArr *a213 = tsn_arr_new(2); TSN_PUSH(a213, double, 106.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 110.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 1.0); TSN_PUSH(a213, double, 102.0); TSN_PUSH(a213, double, 101.0); TSN_PUSH(a213, double, 98.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 2.0); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 114.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 3.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 112.0); TSN_PUSH(a213, double, 114.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 4.0); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 121.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 5.0); TSN_PUSH(a213, double, 106.0); TSN_PUSH(a213, double, 117.0); TSN_PUSH(a213, double, 110.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 6.0); TSN_PUSH(a213, double, 106.0); TSN_PUSH(a213, double, 117.0); TSN_PUSH(a213, double, 108.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 7.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 117.0); TSN_PUSH(a213, double, 103.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 8.0); TSN_PUSH(a213, double, 115.0); TSN_PUSH(a213, double, 101.0); TSN_PUSH(a213, double, 112.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 9.0); TSN_PUSH(a213, double, 111.0); TSN_PUSH(a213, double, 99.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 10.0); TSN_PUSH(a213, double, 110.0); TSN_PUSH(a213, double, 111.0); TSN_PUSH(a213, double, 118.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 11.0); TSN_PUSH(a213, double, 100.0); TSN_PUSH(a213, double, 101.0); TSN_PUSH(a213, double, 99.0); TSN_PUSH(a213, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a213, double, 12.0); TSN_PUSH(a213, double, 97.0); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, ((double)v_M1_K_AMPM)); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 112.0); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, ((double)v_M1_K_AMPM)); TSN_PUSH(a213, double, 12.0); TSN_PUSH(a213, double, 117.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 117.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, 99.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 122.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 103.0); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 99.0); TSN_PUSH(a213, double, 100.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-5.0)); TSN_PUSH(a213, double, 99.0); TSN_PUSH(a213, double, 115.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-6.0)); TSN_PUSH(a213, double, 101.0); TSN_PUSH(a213, double, 100.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-4.0)); TSN_PUSH(a213, double, 101.0); TSN_PUSH(a213, double, 115.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-5.0)); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 100.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-6.0)); TSN_PUSH(a213, double, 109.0); TSN_PUSH(a213, double, 115.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-7.0)); TSN_PUSH(a213, double, 112.0); TSN_PUSH(a213, double, 100.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-7.0)); TSN_PUSH(a213, double, 112.0); TSN_PUSH(a213, double, 115.0); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a213, double, (-8.0)); TSN_PUSH(a213, double, 116.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, 0.0); TSN_PUSH(a213, double, ((double)v_M1_K_T)); TSN_PUSH(a213, double, 0.0); a213; });
v_M1_NONE = (-1LL);
tsn_add_root(&v_M1_theParser, sizeof v_M1_theParser);
v_M1_theParser = ({ struct C_M1_DateParser * gx390 = (struct C_M1_DateParser *)({ struct C_M1_DateParser *nw389 = tsn_alloc(1, sizeof(struct C_M1_DateParser)); nw389->cls = &cls_M1_DateParser; ctor_M1_DateParser(nw389); nw389; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx390; });
v_M1_blankNew = false;
tsn_add_root(&v_M2_default, sizeof v_M2_default);
v_M2_default = ((TsnFn){ (void *)lam_1, NULL });
tsn_add_root(&v_M3_fleb, sizeof v_M3_fleb);
v_M3_fleb = ({ struct C_Uint8Array * gx498 = (struct C_Uint8Array *)tsn_ta_new_arr(1, ({ TsnArr *a497 = tsn_arr_new(2); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 1.0); TSN_PUSH(a497, double, 1.0); TSN_PUSH(a497, double, 1.0); TSN_PUSH(a497, double, 1.0); TSN_PUSH(a497, double, 2.0); TSN_PUSH(a497, double, 2.0); TSN_PUSH(a497, double, 2.0); TSN_PUSH(a497, double, 2.0); TSN_PUSH(a497, double, 3.0); TSN_PUSH(a497, double, 3.0); TSN_PUSH(a497, double, 3.0); TSN_PUSH(a497, double, 3.0); TSN_PUSH(a497, double, 4.0); TSN_PUSH(a497, double, 4.0); TSN_PUSH(a497, double, 4.0); TSN_PUSH(a497, double, 4.0); TSN_PUSH(a497, double, 5.0); TSN_PUSH(a497, double, 5.0); TSN_PUSH(a497, double, 5.0); TSN_PUSH(a497, double, 5.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); TSN_PUSH(a497, double, 0.0); a497; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx498; });
tsn_add_root(&v_M3_fdeb, sizeof v_M3_fdeb);
v_M3_fdeb = ({ struct C_Uint8Array * gx500 = (struct C_Uint8Array *)tsn_ta_new_arr(1, ({ TsnArr *a499 = tsn_arr_new(2); TSN_PUSH(a499, double, 0.0); TSN_PUSH(a499, double, 0.0); TSN_PUSH(a499, double, 0.0); TSN_PUSH(a499, double, 0.0); TSN_PUSH(a499, double, 1.0); TSN_PUSH(a499, double, 1.0); TSN_PUSH(a499, double, 2.0); TSN_PUSH(a499, double, 2.0); TSN_PUSH(a499, double, 3.0); TSN_PUSH(a499, double, 3.0); TSN_PUSH(a499, double, 4.0); TSN_PUSH(a499, double, 4.0); TSN_PUSH(a499, double, 5.0); TSN_PUSH(a499, double, 5.0); TSN_PUSH(a499, double, 6.0); TSN_PUSH(a499, double, 6.0); TSN_PUSH(a499, double, 7.0); TSN_PUSH(a499, double, 7.0); TSN_PUSH(a499, double, 8.0); TSN_PUSH(a499, double, 8.0); TSN_PUSH(a499, double, 9.0); TSN_PUSH(a499, double, 9.0); TSN_PUSH(a499, double, 10.0); TSN_PUSH(a499, double, 10.0); TSN_PUSH(a499, double, 11.0); TSN_PUSH(a499, double, 11.0); TSN_PUSH(a499, double, 12.0); TSN_PUSH(a499, double, 12.0); TSN_PUSH(a499, double, 13.0); TSN_PUSH(a499, double, 13.0); TSN_PUSH(a499, double, 0.0); TSN_PUSH(a499, double, 0.0); a499; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx500; });
tsn_add_root(&v_M3_clim, sizeof v_M3_clim);
v_M3_clim = ({ struct C_Uint8Array * gx502 = (struct C_Uint8Array *)tsn_ta_new_arr(1, ({ TsnArr *a501 = tsn_arr_new(2); TSN_PUSH(a501, double, 16.0); TSN_PUSH(a501, double, 17.0); TSN_PUSH(a501, double, 18.0); TSN_PUSH(a501, double, 0.0); TSN_PUSH(a501, double, 8.0); TSN_PUSH(a501, double, 7.0); TSN_PUSH(a501, double, 9.0); TSN_PUSH(a501, double, 6.0); TSN_PUSH(a501, double, 10.0); TSN_PUSH(a501, double, 5.0); TSN_PUSH(a501, double, 11.0); TSN_PUSH(a501, double, 4.0); TSN_PUSH(a501, double, 12.0); TSN_PUSH(a501, double, 3.0); TSN_PUSH(a501, double, 13.0); TSN_PUSH(a501, double, 2.0); TSN_PUSH(a501, double, 14.0); TSN_PUSH(a501, double, 1.0); TSN_PUSH(a501, double, 15.0); a501; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx502; });
tsn_add_root(&v_M3_freb, sizeof v_M3_freb);
v_M3_freb = ((TsnFn){ (void *)lamc_M3_freb, NULL });
struct S14 d516 = ({ struct S14 gx515 = ({ struct S14 gx514 = lamc_M3_freb(NULL, v_M3_fleb, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx514; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx515; });
tsn_add_root(&v_M3_fl, sizeof v_M3_fl);
v_M3_fl = (d516).f_b;
tsn_add_root(&v_M3_revfl, sizeof v_M3_revfl);
v_M3_revfl = (d516).f_r;
(({ TsnView *bv517 = (TsnView *)(v_M3_fl); double bd517 = 258.0; tsn_ta_put_i(bv517, (int64_t)(28LL), 4, bd517); }), ({ TsnView *bv518 = (TsnView *)(v_M3_revfl); double bd518 = 28.0; tsn_ta_put_i(bv518, (int64_t)(258LL), 5, bd518); }));
struct S14 d521 = ({ struct S14 gx520 = ({ struct S14 gx519 = lamc_M3_freb(NULL, v_M3_fdeb, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx519; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx520; });
tsn_add_root(&v_M3_fd, sizeof v_M3_fd);
v_M3_fd = (d521).f_b;
tsn_add_root(&v_M3_revfd, sizeof v_M3_revfd);
v_M3_revfd = (d521).f_r;
tsn_add_root(&v_M3_rev, sizeof v_M3_rev);
v_M3_rev = ({ struct C_Uint16Array * gx522 = (struct C_Uint16Array *)tsn_ta_new_len(4, 32768.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx522; });
{
int64_t v_i = 0LL;
uint8_t *tp523 = tsn_view_ptr((TsnView *)(v_M3_rev)); size_t tp523n = ((TsnView *)(v_M3_rev))->len; (void)tp523n;
for (; (v_i < 32768LL); ((double)(v_i += 1))) {
{
int64_t v_x = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)v_i) & ((int32_t)43690LL)))) >> ((uint32_t)((int32_t)1LL) & 31)))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)((int64_t)(((int32_t)v_i) & ((int32_t)21845LL)))) << ((uint32_t)((int32_t)1LL) & 31))))));
((double)(v_x = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)52428LL)))) >> ((uint32_t)((int32_t)2LL) & 31)))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)13107LL)))) << ((uint32_t)((int32_t)2LL) & 31))))))));
((double)(v_x = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)61680LL)))) >> ((uint32_t)((int32_t)4LL) & 31)))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)3855LL)))) << ((uint32_t)((int32_t)4LL) & 31))))))));
({ int64_t bd525 = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)65280LL)))) >> ((uint32_t)((int32_t)8LL) & 31)))) | ((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)255LL)))) << ((uint32_t)((int32_t)8LL) & 31))))))) >> ((uint32_t)((int32_t)1LL) & 31))); tsn_ta_puti_h(tp523, v_i, 4, bd525); (double)bd525; });
}
}
}
tsn_add_root(&v_M3_hMap, sizeof v_M3_hMap);
v_M3_hMap = (((TsnFn){ (void *)lamc_M3_hMap, NULL }));
tsn_add_root(&v_M3_flt, sizeof v_M3_flt);
v_M3_flt = ({ struct C_Uint8Array * gx556 = (struct C_Uint8Array *)tsn_ta_new_len(1, 288.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx556; });
{
int64_t v_i = 0LL;
uint8_t *tp557 = tsn_view_ptr((TsnView *)(v_M3_flt)); size_t tp557n = ((TsnView *)(v_M3_flt))->len; (void)tp557n;
for (; (v_i < 144LL); ((double)(v_i += 1))) {
({ int64_t bd559 = 8LL; tsn_ta_puti_h(tp557, v_i, 1, bd559); (double)bd559; });
}
}
{
int64_t v_i = 144LL;
uint8_t *tp560 = tsn_view_ptr((TsnView *)(v_M3_flt)); size_t tp560n = ((TsnView *)(v_M3_flt))->len; (void)tp560n;
for (; (v_i < 256LL); ((double)(v_i += 1))) {
({ int64_t bd562 = 9LL; tsn_ta_puti_h(tp560, v_i, 1, bd562); (double)bd562; });
}
}
{
int64_t v_i = 256LL;
uint8_t *tp563 = tsn_view_ptr((TsnView *)(v_M3_flt)); size_t tp563n = ((TsnView *)(v_M3_flt))->len; (void)tp563n;
for (; (v_i < 280LL); ((double)(v_i += 1))) {
({ int64_t bd565 = 7LL; tsn_ta_puti_h(tp563, v_i, 1, bd565); (double)bd565; });
}
}
{
int64_t v_i = 280LL;
uint8_t *tp566 = tsn_view_ptr((TsnView *)(v_M3_flt)); size_t tp566n = ((TsnView *)(v_M3_flt))->len; (void)tp566n;
for (; (v_i < 288LL); ((double)(v_i += 1))) {
({ int64_t bd568 = 8LL; tsn_ta_puti_h(tp566, v_i, 1, bd568); (double)bd568; });
}
}
tsn_add_root(&v_M3_fdt, sizeof v_M3_fdt);
v_M3_fdt = ({ struct C_Uint8Array * gx569 = (struct C_Uint8Array *)tsn_ta_new_len(1, 32.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx569; });
{
int64_t v_i = 0LL;
uint8_t *tp570 = tsn_view_ptr((TsnView *)(v_M3_fdt)); size_t tp570n = ((TsnView *)(v_M3_fdt))->len; (void)tp570n;
for (; (v_i < 32LL); ((double)(v_i += 1))) {
({ int64_t bd572 = 5LL; tsn_ta_puti_h(tp570, v_i, 1, bd572); (double)bd572; });
}
}
tsn_add_root(&v_M3_flm, sizeof v_M3_flm);
v_M3_flm = ({ struct C_Uint16Array * gx574 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx573 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_M3_flt, 9.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx573; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx574; });
tsn_add_root(&v_M3_flrm, sizeof v_M3_flrm);
v_M3_flrm = ({ struct C_Uint16Array * gx576 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx575 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_M3_flt, 9.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx575; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx576; });
tsn_add_root(&v_M3_fdm, sizeof v_M3_fdm);
v_M3_fdm = ({ struct C_Uint16Array * gx578 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx577 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_M3_fdt, 5.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx577; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx578; });
tsn_add_root(&v_M3_fdrm, sizeof v_M3_fdrm);
v_M3_fdrm = ({ struct C_Uint16Array * gx580 = (struct C_Uint16Array *)({ struct C_Uint16Array * gx579 = (struct C_Uint16Array *)lamc_M3_hMap(NULL, v_M3_fdt, 5.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx579; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx580; });
tsn_add_root(&v_M3_max, sizeof v_M3_max);
v_M3_max = ((TsnFn){ (void *)lamc_M3_max, NULL });
tsn_add_root(&v_M3_bits, sizeof v_M3_bits);
v_M3_bits = ((TsnFn){ (void *)lamc_M3_bits, NULL });
tsn_add_root(&v_M3_bits16, sizeof v_M3_bits16);
v_M3_bits16 = ((TsnFn){ (void *)lamc_M3_bits16, NULL });
tsn_add_root(&v_M3_shft, sizeof v_M3_shft);
v_M3_shft = ((TsnFn){ (void *)lamc_M3_shft, NULL });
tsn_add_root(&v_M3_slc, sizeof v_M3_slc);
v_M3_slc = ((TsnFn){ (void *)lamc_M3_slc, NULL });
tsn_add_root(&v_M3_ec, sizeof v_M3_ec);
v_M3_ec = ({ TsnArr *a585 = tsn_arr_new(2); TSN_PUSH(a585, TsnStr, tsn_lit184); TSN_PUSH(a585, TsnStr, tsn_lit185); TSN_PUSH(a585, TsnStr, tsn_lit186); TSN_PUSH(a585, TsnStr, tsn_lit187); TSN_PUSH(a585, TsnStr, tsn_lit188); TSN_PUSH(a585, TsnStr, tsn_lit189); TSN_PUSH(a585, TsnStr, TSN_UNDEF_STR); TSN_PUSH(a585, TsnStr, tsn_lit190); TSN_PUSH(a585, TsnStr, tsn_lit191); TSN_PUSH(a585, TsnStr, tsn_lit192); TSN_PUSH(a585, TsnStr, tsn_lit193); TSN_PUSH(a585, TsnStr, tsn_lit194); TSN_PUSH(a585, TsnStr, tsn_lit195); TSN_PUSH(a585, TsnStr, tsn_lit196); a585; });
tsn_add_root(&v_M3_err, sizeof v_M3_err);
v_M3_err = ((TsnFn){ (void *)lamc_M3_err, NULL });
tsn_add_root(&v_M3_inflt, sizeof v_M3_inflt);
v_M3_inflt = ((TsnFn){ (void *)lamc_M3_inflt, NULL });
tsn_add_root(&v_M3_wbits, sizeof v_M3_wbits);
v_M3_wbits = ((TsnFn){ (void *)lamc_M3_wbits, NULL });
tsn_add_root(&v_M3_wbits16, sizeof v_M3_wbits16);
v_M3_wbits16 = ((TsnFn){ (void *)lamc_M3_wbits16, NULL });
tsn_add_root(&v_M3_hTree, sizeof v_M3_hTree);
v_M3_hTree = ((TsnFn){ (void *)lamc_M3_hTree, NULL });
tsn_add_root(&v_M3_ln, sizeof v_M3_ln);
v_M3_ln = ((TsnFn){ (void *)lamc_M3_ln, NULL });
tsn_add_root(&v_M3_lc, sizeof v_M3_lc);
v_M3_lc = ((TsnFn){ (void *)lamc_M3_lc, NULL });
tsn_add_root(&v_M3_clen, sizeof v_M3_clen);
v_M3_clen = ((TsnFn){ (void *)lamc_M3_clen, NULL });
tsn_add_root(&v_M3_wfblk, sizeof v_M3_wfblk);
v_M3_wfblk = ((TsnFn){ (void *)lamc_M3_wfblk, NULL });
tsn_add_root(&v_M3_wblk, sizeof v_M3_wblk);
v_M3_wblk = ((TsnFn){ (void *)lamc_M3_wblk, NULL });
tsn_add_root(&v_M3_deo, sizeof v_M3_deo);
v_M3_deo = ({ struct C_Int32Array * gx845 = (struct C_Int32Array *)tsn_ta_new_arr(5, ({ TsnArr *a844 = tsn_arr_new(2); TSN_PUSH(a844, double, 65540.0); TSN_PUSH(a844, double, 131080.0); TSN_PUSH(a844, double, 131088.0); TSN_PUSH(a844, double, 131104.0); TSN_PUSH(a844, double, 262176.0); TSN_PUSH(a844, double, 1048704.0); TSN_PUSH(a844, double, 1048832.0); TSN_PUSH(a844, double, 2114560.0); TSN_PUSH(a844, double, 2117632.0); a844; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx845; });
tsn_add_root(&v_M3_et, sizeof v_M3_et);
v_M3_et = ({ struct C_Uint8Array * gx846 = (struct C_Uint8Array *)tsn_ta_new_len(1, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx846; });
tsn_add_root(&v_M3_dflt, sizeof v_M3_dflt);
v_M3_dflt = ((TsnFn){ (void *)lamc_M3_dflt, NULL });
tsn_add_root(&v_M3_crct, sizeof v_M3_crct);
v_M3_crct = ({ struct C_Int32Array * gx917 = (struct C_Int32Array *)({ struct C_Int32Array * gx916 = (struct C_Int32Array *)({ TsnFn fn915 = (((TsnFn){ (void *)lam_27, NULL })); ((struct C_Int32Array * (*)(void *))fn915.code)(fn915.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx916; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx917; });
tsn_add_root(&v_M3_dopt, sizeof v_M3_dopt);
v_M3_dopt = ((TsnFn){ (void *)lamc_M3_dopt, NULL });
tsn_add_root(&v_M3_te, sizeof v_M3_te);
v_M3_te = ({ struct C_TextEncoder * gx932 = (struct C_TextEncoder *)tsn_text_encoder_new(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx932; });
tsn_add_root(&v_M3_td, sizeof v_M3_td);
v_M3_td = ({ struct C_TextDecoder * gx934 = (struct C_TextDecoder *)({ TsnStr bq933_0 = TSN_UNDEF_STR; bool bq933_1 = false; bool bq933_2 = false; tsn_text_decoder_new(bq933_0, bq933_1, bq933_2); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx934; });
v_M3_tds = 0LL;
{
({ TsnStr gx937 = ({ struct C_TextDecoder * bq936_0 = v_M3_td; void * bq936_1 = (void *)(v_M3_et); int bq936_2 = true; tsn_text_decode_s(bq936_0, bq936_1, bq936_2); }); if (__builtin_expect(tsn_exc_pending, 0)) goto catch935; gx937; });
((double)(v_M3_tds = 1LL));
goto fin935;
catch935: {
TsnDyn v_e = tsn_exc;
tsn_exc_pending = 0;
}
goto fin935;
fin935: ;
}
v_M4_N = ((4LL * 1024LL) * 1024LL);
tsn_add_root(&v_bin, sizeof v_bin);
v_bin = ({ struct C_Uint8Array * gx951 = (struct C_Uint8Array *)f_M3_deflateSync(({ struct C_Uint8Array * gx950 = (struct C_Uint8Array *)f_M4_makeBin(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx950; }), ((struct S5 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx951; });
tsn_add_root(&v_txt, sizeof v_txt);
v_txt = ({ struct C_Uint8Array * gx953 = (struct C_Uint8Array *)f_M3_deflateSync(({ struct C_Uint8Array * gx952 = (struct C_Uint8Array *)f_M4_makeTxt(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx952; }), ((struct S5 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx953; });
({ struct C_Uint8Array * gx955 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx954 = (struct C_Uint8Array *)f_M3_inflateSync(v_bin, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx954; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx955; });
({ struct C_Uint8Array * gx957 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx956 = (struct C_Uint8Array *)f_M3_inflateSync(v_txt, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx956; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx957; });
double v_sa = 0.0;
double v_sb = 0.0;
double v_t0 = ({ double gx958 = sm_M1_Date_now(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx958; });
{
int64_t v_k = 0LL;
for (; (v_k < 4LL); ((double)(v_k += 1))) {
{
struct C_Uint8Array * v_a = ({ struct C_Uint8Array * gx961 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx960 = (struct C_Uint8Array *)f_M3_inflateSync(v_bin, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx960; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx961; });
struct C_Uint8Array * v_b = ({ struct C_Uint8Array * gx963 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx962 = (struct C_Uint8Array *)f_M3_inflateSync(v_txt, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx962; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx963; });
(v_sa = tsn_mod(((v_sa + (v_a)->f_length)), 1000000007.0));
(v_sb = tsn_mod(((v_sb + (v_b)->f_length)), 1000000007.0));
}
}
}
double v_dt = (({ double gx964 = sm_M1_Date_now(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx964; }) - v_t0);
tsn_add_root(&v_a, sizeof v_a);
v_a = ({ struct C_Uint8Array * gx966 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx965 = (struct C_Uint8Array *)f_M3_inflateSync(v_bin, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx965; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx966; });
tsn_add_root(&v_b, sizeof v_b);
v_b = ({ struct C_Uint8Array * gx968 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx967 = (struct C_Uint8Array *)f_M3_inflateSync(v_txt, ((struct S17 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx967; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx968; });
({ ({ TsnStr cl969 = tsn_lit206; double cl970 = v_sa; double cl971 = v_sb; double cl972 = f_M4_sum32(v_a); double cl973 = f_M4_sum32(v_b); int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl969); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl970); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl971); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl972); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_num(cl973); fputc('\n', stdout); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); });
({ tsn_eprint_line(({ TsnStr el_ = tsn_s_make("", 0); int pn_ = 0; { TsnStr es_ = tsn_concat_sn(tsn_lit207, v_dt); if (pn_) el_ = tsn_concat(el_, tsn_s_make(" ", 1)); pn_ = 1; el_ = tsn_concat(el_, es_); } el_; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); });
tsn_run_loop();
tsn_report();
return 0;
}
