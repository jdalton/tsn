#if defined(__GNUC__) && !defined(__clang__)
#pragma GCC optimize("fp-contract=off")
#pragma GCC optimize("tree-loop-vectorize")
#else
#pragma STDC FP_CONTRACT OFF
#endif
#include "tsn_map.h"

#include "tsn_async.h"

#include "tsn_bytes.h"

#include "tsn_json.h"

#include "tsn_node.h"
/* ablation a: the checks carried by the numeric representation — ToInt32 range checks, the verify-on-conversion for values inferred as integers, and the ±2^50 check on position-based integers */
#define tsn_i32(d) ((int32_t)(int64_t)(d))
#define tsn_f2i(d) ((int64_t)(d))
#define tsn_f2i_elem(d) ((int64_t)(d))
#define tsn_poschk(x,n,l) (x)
#define tsn_shl(a,b) ((double)(int32_t)((uint32_t)(int64_t)(a) << ((uint32_t)(int64_t)(b) & 31)))
#define tsn_shr(a,b) ((double)((int32_t)(int64_t)(a) >> ((uint32_t)(int64_t)(b) & 31)))
#define tsn_ushr(a,b) ((double)((uint32_t)(int64_t)(a) >> ((uint32_t)(int64_t)(b) & 31)))


struct C_M1_TsnDateFormat;
struct C_M1_DateParser;
struct C_M1_Date;
struct C_M5_SHA1;
struct C_M5_MD5;
struct C_M5_RIPEMD160;
struct C_HashMD_g0;
struct C_Hash_g1;
struct C_HashMD_g2;
struct C_Hash_g3;
struct C_HashMD_g4;
struct C_Hash_g5;
struct C_Hash_g6;
struct C_Hash_g7;
struct S0;
struct S1;
struct Env4;
struct Env5;
struct Env8;
struct Env9;
struct Env21;
struct Env23;
struct Env24;
struct Env25;
struct S0 { TsnStr f_calendar;TsnStr f_dateStyle;TsnStr f_day;TsnStr f_dayPeriod;TsnStr f_era;TsnStr f_formatMatcher;double f_fractionalSecondDigits;TsnStr f_hour;uint8_t f_hour12;TsnStr f_hourCycle;TsnStr f_localeMatcher;TsnStr f_minute;TsnStr f_month;TsnStr f_numberingSystem;TsnStr f_second;TsnStr f_timeStyle;TsnStr f_timeZone;TsnStr f_timeZoneName;TsnStr f_weekday;TsnStr f_year; };
struct S1 { TsnFn f___call;double f_blockLen;TsnFn f_create;double f_outputLen; };
struct C_HashMD_g4 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; };
struct C_Hash_g5 { const TsnClass *cls; double f_blockLen; double f_outputLen; };
struct C_HashMD_g2 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; };
struct C_Hash_g3 { const TsnClass *cls; double f_blockLen; double f_outputLen; };
struct C_HashMD_g0 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; };
struct C_Hash_g1 { const TsnClass *cls; double f_blockLen; double f_outputLen; };
struct C_M1_TsnDateFormat { const TsnClass *cls; TsnStr f_locale; double f_zone; TsnArr * f_info; TsnStr f_pat; TsnStr f_patFmt; TsnStr f_dateStyle; TsnStr f_timeStyle; TsnStr f_hourCycle; TsnStr f_weekday; TsnStr f_year; TsnStr f_month; TsnStr f_day; TsnStr f_hour; TsnStr f_minute; TsnStr f_second; double f_fsd; TsnStr f_tzn; };
struct C_M1_DateParser { const TsnClass *cls; TsnArr * f_kind; TsnArr * f_a; TsnArr * f_b; TsnArr * f_len; double f_pos; TsnArr * f_day; double f_namedMonth; bool f_iso; TsnArr * f_time; double f_hourOffset; double f_tzSign; double f_tzHour; double f_tzMin; };
struct C_M1_Date { const TsnClass *cls; double f___t; };
struct C_M5_SHA1 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; double f_A; double f_B; double f_C; double f_D; double f_E; };
struct C_Hash_g7 { const TsnClass *cls; double f_blockLen; double f_outputLen; };
struct C_Hash_g6 { const TsnClass *cls; double f_blockLen; double f_outputLen; };
struct C_M5_MD5 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; double f_A; double f_B; double f_C; double f_D; };
struct C_M5_RIPEMD160 { const TsnClass *cls; double f_blockLen; double f_outputLen; double f_padOffset; bool f_isLE; struct C_Uint8Array * f_buffer; struct C_DataView * f_view; bool f_finished; double f_length; double f_pos; bool f_destroyed; double f_h0; double f_h1; double f_h2; double f_h3; double f_h4; };
struct Env4 { TsnFn v_hashCons; };
struct Env5 { TsnFn v_hashCons; };
struct Env8 { TsnFn v_hashCons; };
struct Env9 { TsnFn v_hashCons; };
struct Env21 { double v_i; };
struct Env23 { double v_i; };
struct Env24 { TsnFn v_hashCons; };
struct Env25 { TsnFn v_hashCons; };

static const TsnStr tsn_lit0 = { .ptr = "-222\011{M2}/{D2}/{Y2}\n-22-\011{M2}/{Y2}\n-22n\011{M2}/{Dn}/{Y2}\n-2-2\011{Y2} (day: {D2})\n-2--\011{Y2}\n-2-n\011{Dn} {Y2}\n-2n2\011{Mn}/{D2}/{Y2}\n-2n-\011{Mn}/{Y2}\n-2nn\011{Mn}/{Dn}/{Y2}\n-2l2\011{Ml} {D2}, {Y2}\n-2l-\011{Ml} {Y2}\n-2ln\011{Ml} {Dn}, {Y2}\n-2s2\011{Ms} {D2}, {Y2}\n-2s-\011{Ms} {Y2}\n-2sn\011{Ms} {Dn}, {Y2}\n-2x2\011{Mx} {D2}, {Y2}\n-2x-\011{Mx} {Y2}\n-2xn\011{Mx} {Dn}, {Y2}\n--22\011{M2}/{D2}\n--2-\011{M2}\n--2n\011{M2}/{Dn}\n---2\011{D2}\n---n\011{Dn}\n--n2\011{Mn}/{D2}\n--n-\011{Mn}\n--nn\011{Mn}/{Dn}\n--l2\011{Ml} {D2}\n--l-\011{Ml}\n--ln\011{Ml} {Dn}\n--s2\011{Ms} {D2}\n--s-\011{Ms}\n--sn\011{Ms} {Dn}\n--x2\011{Mx} {D2}\n--x-\011{Mx}\n--xn\011{Mx} {Dn}\n-n22\011{M2}/{D2}/{Yn}\n-n2-\011{M2}/{Yn}\n-n2n\011{M2}/{Dn}/{Yn}\n-n-2\011{Yn} (day: {D2})\n-n--\011{Yn}\n-n-n\011{Yn} (day: {Dn})\n-nn2\011{Mn}/{D2}/{Yn}\n-nn-\011{Mn}/{Yn}\n-nnn\011{Mn}/{Dn}/{Yn}\n-nl2\011{Ml} {D2}, {Yn}\n-nl-\011{Ml} {Yn}\n-nln\011{Ml} {Dn}, {Yn}\n-ns2\011{Ms} {D2}, {Yn}\n-ns-\011{Ms} {Yn}\n-nsn\011{Ms} {Dn}, {Yn}\n-nx2\011{Mx} {D2}, {Yn}\n-nx-\011{Mx} {Yn}\n-nxn\011{Mx} {Dn}, {Yn}\nl222\011{Wl}, {M2}/{D2}/{Y2}\nl22-\011{M2}/{Y2} {Wl}\nl22n\011{Wl}, {M2}/{Dn}/{Y2}\nl2-2\011{D2} {Wl} {Y2}\nl2--\011{Y2} {Wl}\nl2-n\011{Dn} {Wl} {Y2}\nl2n2\011{Wl}, {Mn}/{D2}/{Y2}\nl2n-\011{Mn}/{Y2} {Wl}\nl2nn\011{Wl}, {Mn}/{Dn}/{Y2}\nl2l2\011{Wl}, {Ml} {D2}, {Y2}\nl2l-\011{Ml} {Y2} {Wl}\nl2ln\011{Wl}, {Ml} {Dn}, {Y2}\nl2s2\011{Wl}, {Ms} {D2}, {Y2}\nl2s-\011{Ms} {Y2} {Wl}\nl2sn\011{Wl}, {Ms} {Dn}, {Y2}\nl2x2\011{Wl}, {Mx} {D2}, {Y2}\nl2x-\011{Mx} {Y2} {Wl}\nl2xn\011{Wl}, {Mx} {Dn}, {Y2}\nl-22\011{Wl}, {M2}/{D2}\nl-2-\011{M2} {Wl}\nl-2n\011{Wl}, {M2}/{Dn}\nl--2\011{D2} {Wl}\nl---\011{Wl}\nl--n\011{Dn} {Wl}\nl-n2\011{Wl}, {Mn}/{D2}\nl-n-\011{Mn} {Wl}\nl-nn\011{Wl}, {Mn}/{Dn}\nl-l2\011{Wl}, {Ml} {D2}\nl-l-\011{Ml} {Wl}\nl-ln\011{Wl}, {Ml} {Dn}\nl-s2\011{Wl}, {Ms} {D2}\nl-s-\011{Ms} {Wl}\nl-sn\011{Wl}, {Ms} {Dn}\nl-x2\011{Wl}, {Mx} {D2}\nl-x-\011{Wl} (month: {Mx})\nl-xn\011{Wl}, {Mx} {Dn}\nln22\011{Wl}, {M2}/{D2}/{Yn}\nln2-\011{M2}/{Yn} {Wl}\nln2n\011{Wl}, {M2}/{Dn}/{Yn}\nln-2\011{D2} {Wl} {Yn}\nln--\011{Yn} {Wl}\nln-n\011{Dn} {Wl} {Yn}\nlnn2\011{Wl}, {Mn}/{D2}/{Yn}\nlnn-\011{Mn}/{Yn} {Wl}\nlnnn\011{Wl}, {Mn}/{Dn}/{Yn}\nlnl2\011{Wl}, {Ml} {D2}, {Yn}\nlnl-\011{Ml} {Yn} {Wl}\nlnln\011{Wl}, {Ml} {Dn}, {Yn}\nlns2\011{Wl}, {Ms} {D2}, {Yn}\nlns-\011{Ms} {Yn} {Wl}\nlnsn\011{Wl}, {Ms} {Dn}, {Yn}\nlnx2\011{Wl}, {Mx} {D2}, {Yn}\nlnx-\011{Mx} {Yn} {Wl}\nlnxn\011{Wl}, {Mx} {Dn}, {Yn}\ns222\011{Ws}, {M2}/{D2}/{Y2}\ns22-\011{M2}/{Y2} {Ws}\ns22n\011{Ws}, {M2}/{Dn}/{Y2}\ns2-2\011{D2} {Ws} {Y2}\ns2--\011{Ws} {Y2}\ns2-n\011{Dn} {Ws} {Y2}\ns2n2\011{Ws}, {Mn}/{D2}/{Y2}\ns2n-\011{Mn}/{Y2} {Ws}\ns2nn\011{Ws}, {Mn}/{Dn}/{Y2}\ns2l2\011{Ws}, {Ml} {D2}, {Y2}\ns2l-\011{Ml} {Y2} {Ws}\ns2ln\011{Ws}, {Ml} {Dn}, {Y2}\ns2s2\011{Ws}, {Ms} {D2}, {Y2}\ns2s-\011{Ms} {Y2} {Ws}\ns2sn\011{Ws}, {Ms} {Dn}, {Y2}\ns2x2\011{Ws}, {Mx} {D2}, {Y2}\ns2x-\011{Mx} {Y2} {Ws}\ns2xn\011{Ws}, {Mx} {Dn}, {Y2}\ns-22\011{Ws}, {M2}/{D2}\ns-2-\011{Ws} (month: {M2})\ns-2n\011{Ws}, {M2}/{Dn}\ns--2\011{D2} {Ws}\ns---\011{Ws}\ns--n\011{Dn} {Ws}\ns-n2\011{Ws}, {Mn}/{D2}\ns-n-\011{Mn} {Ws}\ns-nn\011{Ws}, {Mn}/{Dn}\ns-l2\011{Ws}, {Ml} {D2}\ns-l-\011{Ws} (month: {Ml})\ns-ln\011{Ws}, {Ml} {Dn}\ns-s2\011{Ws}, {Ms} {D2}\ns-s-\011{Ms} {Ws}\ns-sn\011{Ws}, {Ms} {Dn}\ns-x2\011{Ws}, {Mx} {D2}\ns-x-\011{Ws} (month: {Mx})\ns-xn\011{Ws}, {Mx} {Dn}\nsn22\011{Ws}, {M2}/{D2}/{Yn}\nsn2-\011{M2}/{Yn} {Ws}\nsn2n\011{Ws}, {M2}/{Dn}/{Yn}\nsn-2\011{D2} {Ws} {Yn}\nsn--\011{Yn} {Ws}\nsn-n\011{Dn} {Ws} {Yn}\nsnn2\011{Ws}, {Mn}/{D2}/{Yn}\nsnn-\011{Mn}/{Yn} {Ws}\nsnnn\011{Ws}, {Mn}/{Dn}/{Yn}\nsnl2\011{Ws}, {Ml} {D2}, {Yn}\nsnl-\011{Ml} {Yn} {Ws}\nsnln\011{Ws}, {Ml} {Dn}, {Yn}\nsns2\011{Ws}, {Ms} {D2}, {Yn}\nsns-\011{Ms} {Yn} {Ws}\nsnsn\011{Ws}, {Ms} {Dn}, {Yn}\nsnx2\011{Ws}, {Mx} {D2}, {Yn}\nsnx-\011{Mx} {Yn} {Ws}\nsnxn\011{Ws}, {Mx} {Dn}, {Yn}\nn222\011{Wn}, {M2}/{D2}/{Y2}\nn22-\011{M2}/{Y2} {Wn}\nn22n\011{Wn}, {M2}/{Dn}/{Y2}\nn2-2\011{D2} {Wn} {Y2}\nn2--\011{Y2} {Wn}\nn2-n\011{Dn} {Wn} {Y2}\nn2n2\011{Wn}, {Mn}/{D2}/{Y2}\nn2n-\011{Mn}/{Y2} {Wn}\nn2nn\011{Wn}, {Mn}/{Dn}/{Y2}\nn2l2\011{Wn}, {Ml} {D2}, {Y2}\nn2l-\011{Ml} {Y2} {Wn}\nn2ln\011{Wn}, {Ml} {Dn}, {Y2}\nn2s2\011{Wn}, {Ms} {D2}, {Y2}\nn2s-\011{Ms} {Y2} {Wn}\nn2sn\011{Wn}, {Ms} {Dn}, {Y2}\nn2x2\011{Wn}, {Mx} {D2}, {Y2}\nn2x-\011{Mx} {Y2} {Wn}\nn2xn\011{Wn}, {Mx} {Dn}, {Y2}\nn-22\011{Wn}, {M2}/{D2}\nn-2-\011{M2} {Wn}\nn-2n\011{Wn}, {M2}/{Dn}\nn--2\011{D2} {Wn}\nn---\011{Wn}\nn--n\011{Dn} {Wn}\nn-n2\011{Wn}, {Mn}/{D2}\nn-n-\011{Mn} {Wn}\nn-nn\011{Wn}, {Mn}/{Dn}\nn-l2\011{Wn}, {Ml} {D2}\nn-l-\011{Ml} {Wn}\nn-ln\011{Wn}, {Ml} {Dn}\nn-s2\011{Wn}, {Ms} {D2}\nn-s-\011{Ms} {Wn}\nn-sn\011{Wn}, {Ms} {Dn}\nn-x2\011{Wn}, {Mx} {D2}\nn-x-\011{Mx} {Wn}\nn-xn\011{Wn}, {Mx} {Dn}\nnn22\011{Wn}, {M2}/{D2}/{Yn}\nnn2-\011{M2}/{Yn} {Wn}\nnn2n\011{Wn}, {M2}/{Dn}/{Yn}\nnn-2\011{D2} {Wn} {Yn}\nnn--\011{Yn} {Wn}\nnn-n\011{Dn} {Wn} {Yn}\nnnn2\011{Wn}, {Mn}/{D2}/{Yn}\nnnn-\011{Mn}/{Yn} {Wn}\nnnnn\011{Wn}, {Mn}/{Dn}/{Yn}\nnnl2\011{Wn}, {Ml} {D2}, {Yn}\nnnl-\011{Ml} {Yn} {Wn}\nnnln\011{Wn}, {Ml} {Dn}, {Yn}\nnns2\011{Wn}, {Ms} {D2}, {Yn}\nnns-\011{Ms} {Yn} {Wn}\nnnsn\011{Wn}, {Ms} {Dn}, {Yn}\nnnx2\011{Wn}, {Mx} {D2}, {Yn}\nnnx-\011{Mx} {Yn} {Wn}\nnnxn\011{Wn}, {Mx} {Dn}, {Yn}", .u16 = 4419, .len = 4419 };
static const TsnStr tsn_lit1 = { .ptr = "_sha2: outputLen should be aligned to 32bit", .u16 = 43, .len = 43 };
static const TsnStr tsn_lit2 = { .ptr = "_sha2: outputLen bigger than state", .u16 = 34, .len = 34 };
static const TsnStr tsn_lit3 = { .ptr = "-222\011, \n-22-\011, \n-22n\011, \n-2-2\011, \n-2--\011, \n-2-n\011, \n-2n2\011, \n-2n-\011, \n-2nn\011, \n-2l2\011 at \n-2l-\011 at \n-2ln\011 at \n-2s2\011, \n-2s-\011, \n-2sn\011, \n-2x2\011, \n-2x-\011, \n-2xn\011, \n--22\011, \n--2-\011, \n--2n\011, \n---2\011, \n---n\011, \n--n2\011, \n--n-\011, \n--nn\011, \n--l2\011 at \n--l-\011 at \n--ln\011 at \n--s2\011, \n--s-\011, \n--sn\011, \n--x2\011, \n--x-\011, \n--xn\011, \n-n22\011, \n-n2-\011, \n-n2n\011, \n-n-2\011, \n-n--\011, \n-n-n\011, \n-nn2\011, \n-nn-\011, \n-nnn\011, \n-nl2\011 at \n-nl-\011 at \n-nln\011 at \n-ns2\011, \n-ns-\011, \n-nsn\011, \n-nx2\011, \n-nx-\011, \n-nxn\011, \nl222\011, \nl22-\011, \nl22n\011, \nl2-2\011, \nl2--\011, \nl2-n\011, \nl2n2\011, \nl2n-\011, \nl2nn\011, \nl2l2\011 at \nl2l-\011 at \nl2ln\011 at \nl2s2\011, \nl2s-\011, \nl2sn\011, \nl2x2\011, \nl2x-\011, \nl2xn\011, \nl-22\011, \nl-2-\011, \nl-2n\011, \nl--2\011, \nl---\011, \nl--n\011, \nl-n2\011, \nl-n-\011, \nl-nn\011, \nl-l2\011 at \nl-l-\011 at \nl-ln\011 at \nl-s2\011, \nl-s-\011, \nl-sn\011, \nl-x2\011, \nl-x-\011, \nl-xn\011, \nln22\011, \nln2-\011, \nln2n\011, \nln-2\011, \nln--\011, \nln-n\011, \nlnn2\011, \nlnn-\011, \nlnnn\011, \nlnl2\011 at \nlnl-\011 at \nlnln\011 at \nlns2\011, \nlns-\011, \nlnsn\011, \nlnx2\011, \nlnx-\011, \nlnxn\011, \ns222\011, \ns22-\011, \ns22n\011, \ns2-2\011, \ns2--\011, \ns2-n\011, \ns2n2\011, \ns2n-\011, \ns2nn\011, \ns2l2\011 at \ns2l-\011 at \ns2ln\011 at \ns2s2\011, \ns2s-\011, \ns2sn\011, \ns2x2\011, \ns2x-\011, \ns2xn\011, \ns-22\011, \ns-2-\011, \ns-2n\011, \ns--2\011, \ns---\011, \ns--n\011, \ns-n2\011, \ns-n-\011, \ns-nn\011, \ns-l2\011 at \ns-l-\011 at \ns-ln\011 at \ns-s2\011, \ns-s-\011, \ns-sn\011, \ns-x2\011, \ns-x-\011, \ns-xn\011, \nsn22\011, \nsn2-\011, \nsn2n\011, \nsn-2\011, \nsn--\011, \nsn-n\011, \nsnn2\011, \nsnn-\011, \nsnnn\011, \nsnl2\011 at \nsnl-\011 at \nsnln\011 at \nsns2\011, \nsns-\011, \nsnsn\011, \nsnx2\011, \nsnx-\011, \nsnxn\011, \nn222\011, \nn22-\011, \nn22n\011, \nn2-2\011, \nn2--\011, \nn2-n\011, \nn2n2\011, \nn2n-\011, \nn2nn\011, \nn2l2\011 at \nn2l-\011 at \nn2ln\011 at \nn2s2\011, \nn2s-\011, \nn2sn\011, \nn2x2\011, \nn2x-\011, \nn2xn\011, \nn-22\011, \nn-2-\011, \nn-2n\011, \nn--2\011, \nn---\011, \nn--n\011, \nn-n2\011, \nn-n-\011, \nn-nn\011, \nn-l2\011 at \nn-l-\011 at \nn-ln\011 at \nn-s2\011, \nn-s-\011, \nn-sn\011, \nn-x2\011, \nn-x-\011, \nn-xn\011, \nnn22\011, \nnn2-\011, \nnn2n\011, \nnn-2\011, \nnn--\011, \nnn-n\011, \nnnn2\011, \nnnn-\011, \nnnnn\011, \nnnl2\011 at \nnnl-\011 at \nnnln\011 at \nnns2\011, \nnns-\011, \nnnsn\011, \nnnx2\011, \nnnx-\011, \nnnxn\011, ", .u16 = 1791, .len = 1791 };
static char tsn_litd4[TSN_S_WIDE_SIZE(18428)] __attribute__((aligned(8))) = "2221h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2221hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2221hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2221H-\011{H2}:{m2}:{s2}.{f1}\n2221Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2221Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2222h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2222hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2222hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2222H-\011{H2}:{m2}:{s2}.{f2}\n2222Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2222Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2223h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2223hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2223hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2223H-\011{H2}:{m2}:{s2}.{f3}\n2223Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2223Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n222-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n222-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n222-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n222-H-\011{H2}:{m2}:{s2}\n222-Hs\011{H2}:{m2}:{s2} {zs}\n222-Hl\011{H2}:{m2}:{s2} {zl}\n22-1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n22-1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n22-1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n22-1H-\011{H2}:{m2}:{s2}.{f1}\n22-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n22-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n22-2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n22-2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n22-2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n22-2H-\011{H2}:{m2}:{s2}.{f2}\n22-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n22-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n22-3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n22-3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n22-3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n22-3H-\011{H2}:{m2}:{s2}.{f3}\n22-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n22-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n22--h-\011{h2}:{m2}\342\200\257{a}\n22--hs\011{h2}:{m2}\342\200\257{a} {zs}\n22--hl\011{h2}:{m2}\342\200\257{a} {zl}\n22--H-\011{H2}:{m2}\n22--Hs\011{H2}:{m2} {zs}\n22--Hl\011{H2}:{m2} {zl}\n22n1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n22n1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n22n1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n22n1H-\011{H2}:{m2}:{s2}.{f1}\n22n1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n22n1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n22n2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n22n2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n22n2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n22n2H-\011{H2}:{m2}:{s2}.{f2}\n22n2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n22n2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n22n3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n22n3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n22n3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n22n3H-\011{H2}:{m2}:{s2}.{f3}\n22n3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n22n3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n22n-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n22n-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n22n-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n22n-H-\011{H2}:{m2}:{s2}\n22n-Hs\011{H2}:{m2}:{s2} {zs}\n22n-Hl\011{H2}:{m2}:{s2} {zl}\n2-21h-\011{h2}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\n2-21hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\n2-21hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\n2-21H-\011{f1} (hour: {H2})\n2-21Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\n2-21Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\n2-22h-\011{h2}\342\200\257{a} (second: {sn})\n2-22hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-22hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-22H-\011{H2} (second: {sn})\n2-22Hs\011{H2} {zs} (second: {sn})\n2-22Hl\011{H2} {zl} (second: {sn})\n2-23h-\011{h2}\342\200\257{a} (second: {sn})\n2-23hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-23hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-23H-\011{H2} (second: {sn})\n2-23Hs\011{H2} {zs} (second: {sn})\n2-23Hl\011{H2} {zl} (second: {sn})\n2-2-h-\011{h2}\342\200\257{a} (second: {sn})\n2-2-hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-2-hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-2-H-\011{H2} (second: {sn})\n2-2-Hs\011{H2} {zs} (second: {sn})\n2-2-Hl\011{H2} {zl} (second: {sn})\n2--1h-\011{h2}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\n2--1hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\n2--1hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\n2--1H-\011{f1} (hour: {H2})\n2--1Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\n2--1Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\n2--2h-\011{h2}\342\200\257{a} \342\224\234F14: {f2}\342\224\244\n2--2hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f2}\342\224\244\n2--2hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f2}\342\224\244\n2--2H-\011{H2} \342\224\234F14: {f2}\342\224\244\n2--2Hs\011{H2} {zs} \342\224\234F14: {f2}\342\224\244\n2--2Hl\011{H2} {zl} \342\224\234F14: {f2}\342\224\244\n2--3h-\011{h2}\342\200\257{a} \342\224\234F14: {f3}\342\224\244\n2--3hs\011{h2}\342\200\257{a} {zs} \342\224\234F14: {f3}\342\224\244\n2--3hl\011{h2}\342\200\257{a} {zl} \342\224\234F14: {f3}\342\224\244\n2--3H-\011{H2} \342\224\234F14: {f3}\342\224\244\n2--3Hs\011{H2} {zs} \342\224\234F14: {f3}\342\224\244\n2--3Hl\011{H2} {zl} \342\224\234F14: {f3}\342\224\244\n2---h-\011{h2}\342\200\257{a}\n2---hs\011{h2}\342\200\257{a} {zs}\n2---hl\011{h2}\342\200\257{a} {zl}\n2---H-\011{H2}\n2---Hs\011{H2} {zs}\n2---Hl\011{H2} {zl}\n2-n1h-\011{h2}\342\200\257{a} (second: {sn})\n2-n1hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n1hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n1H-\011{sn}.{f1} (hour: {H2})\n2-n1Hs\011{H2} {zs} (second: {sn})\n2-n1Hl\011{H2} {zl} (second: {sn})\n2-n2h-\011{h2}\342\200\257{a} (second: {sn})\n2-n2hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n2hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n2H-\011{sn}.{f2} (hour: {H2})\n2-n2Hs\011{H2} {zs} (second: {sn})\n2-n2Hl\011{H2} {zl} (second: {sn})\n2-n3h-\011{h2}\342\200\257{a} (second: {sn})\n2-n3hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n3hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n3H-\011{sn}.{f3} (hour: {H2})\n2-n3Hs\011{H2} {zs} (second: {sn})\n2-n3Hl\011{H2} {zl} (second: {sn})\n2-n-h-\011{h2}\342\200\257{a} (second: {sn})\n2-n-hs\011{h2}\342\200\257{a} {zs} (second: {sn})\n2-n-hl\011{h2}\342\200\257{a} {zl} (second: {sn})\n2-n-H-\011{sn} (hour: {H2})\n2-n-Hs\011{H2} {zs} (second: {sn})\n2-n-Hl\011{H2} {zl} (second: {sn})\n2n21h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2n21hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2n21hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2n21H-\011{H2}:{m2}:{s2}.{f1}\n2n21Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2n21Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2n22h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2n22hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2n22hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2n22H-\011{H2}:{m2}:{s2}.{f2}\n2n22Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2n22Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2n23h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2n23hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2n23hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2n23H-\011{H2}:{m2}:{s2}.{f3}\n2n23Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2n23Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2n2-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n2n2-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n2n2-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n2n2-H-\011{H2}:{m2}:{s2}\n2n2-Hs\011{H2}:{m2}:{s2} {zs}\n2n2-Hl\011{H2}:{m2}:{s2} {zl}\n2n-1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2n-1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2n-1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2n-1H-\011{H2}:{m2}:{s2}.{f1}\n2n-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2n-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2n-2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2n-2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2n-2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2n-2H-\011{H2}:{m2}:{s2}.{f2}\n2n-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2n-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2n-3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2n-3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2n-3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2n-3H-\011{H2}:{m2}:{s2}.{f3}\n2n-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2n-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2n--h-\011{h2}:{m2}\342\200\257{a}\n2n--hs\011{h2}:{m2}\342\200\257{a} {zs}\n2n--hl\011{h2}:{m2}\342\200\257{a} {zl}\n2n--H-\011{H2}:{m2}\n2n--Hs\011{H2}:{m2} {zs}\n2n--Hl\011{H2}:{m2} {zl}\n2nn1h-\011{h2}:{m2}:{s2}.{f1}\342\200\257{a}\n2nn1hs\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\n2nn1hl\011{h2}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\n2nn1H-\011{H2}:{m2}:{s2}.{f1}\n2nn1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\n2nn1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\n2nn2h-\011{h2}:{m2}:{s2}.{f2}\342\200\257{a}\n2nn2hs\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\n2nn2hl\011{h2}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\n2nn2H-\011{H2}:{m2}:{s2}.{f2}\n2nn2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\n2nn2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\n2nn3h-\011{h2}:{m2}:{s2}.{f3}\342\200\257{a}\n2nn3hs\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\n2nn3hl\011{h2}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\n2nn3H-\011{H2}:{m2}:{s2}.{f3}\n2nn3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\n2nn3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\n2nn-h-\011{h2}:{m2}:{s2}\342\200\257{a}\n2nn-hs\011{h2}:{m2}:{s2}\342\200\257{a} {zs}\n2nn-hl\011{h2}:{m2}:{s2}\342\200\257{a} {zl}\n2nn-H-\011{H2}:{m2}:{s2}\n2nn-Hs\011{H2}:{m2}:{s2} {zs}\n2nn-Hl\011{H2}:{m2}:{s2} {zl}\n-221h-\011{m2}:{s2}.{f1}\n-221hs\011{m2}:{s2}.{f1} {zs}\n-221hl\011{m2}:{s2}.{f1} {zl}\n-221H-\011{m2}:{s2}.{f1}\n-221Hs\011{m2}:{s2}.{f1} {zs}\n-221Hl\011{m2}:{s2}.{f1} {zl}\n-222h-\011{m2}:{s2}.{f2}\n-222hs\011{m2}:{s2}.{f2} {zs}\n-222hl\011{m2}:{s2}.{f2} {zl}\n-222H-\011{m2}:{s2}.{f2}\n-222Hs\011{m2}:{s2}.{f2} {zs}\n-222Hl\011{m2}:{s2}.{f2} {zl}\n-223h-\011{m2}:{s2}.{f3}\n-223hs\011{m2}:{s2}.{f3} {zs}\n-223hl\011{m2}:{s2}.{f3} {zl}\n-223H-\011{m2}:{s2}.{f3}\n-223Hs\011{m2}:{s2}.{f3} {zs}\n-223Hl\011{m2}:{s2}.{f3} {zl}\n-22-h-\011{m2}:{s2}\n-22-hs\011{m2}:{s2} {zs}\n-22-hl\011{m2}:{s2} {zl}\n-22-H-\011{m2}:{s2}\n-22-Hs\011{m2}:{s2} {zs}\n-22-Hl\011{m2}:{s2} {zl}\n-2-1h-\011{m2}:{s2}.{f1}\n-2-1hs\011{m2}:{s2}.{f1} {zs}\n-2-1hl\011{m2}:{s2}.{f1} {zl}\n-2-1H-\011{m2}:{s2}.{f1}\n-2-1Hs\011{m2}:{s2}.{f1} {zs}\n-2-1Hl\011{m2}:{s2}.{f1} {zl}\n-2-2h-\011{m2}:{s2}.{f2}\n-2-2hs\011{m2}:{s2}.{f2} {zs}\n-2-2hl\011{m2}:{s2}.{f2} {zl}\n-2-2H-\011{m2}:{s2}.{f2}\n-2-2Hs\011{m2}:{s2}.{f2} {zs}\n-2-2Hl\011{m2}:{s2}.{f2} {zl}\n-2-3h-\011{m2}:{s2}.{f3}\n-2-3hs\011{m2}:{s2}.{f3} {zs}\n-2-3hl\011{m2}:{s2}.{f3} {zl}\n-2-3H-\011{m2}:{s2}.{f3}\n-2-3Hs\011{m2}:{s2}.{f3} {zs}\n-2-3Hl\011{m2}:{s2}.{f3} {zl}\n-2--h-\011{mn}\n-2--hs\011{mn} {zs}\n-2--hl\011{mn} {zl}\n-2--H-\011{mn}\n-2--Hs\011{mn} {zs}\n-2--Hl\011{mn} {zl}\n-2n1h-\011{m2}:{s2}.{f1}\n-2n1hs\011{m2}:{s2}.{f1} {zs}\n-2n1hl\011{m2}:{s2}.{f1} {zl}\n-2n1H-\011{m2}:{s2}.{f1}\n-2n1Hs\011{m2}:{s2}.{f1} {zs}\n-2n1Hl\011{m2}:{s2}.{f1} {zl}\n-2n2h-\011{m2}:{s2}.{f2}\n-2n2hs\011{m2}:{s2}.{f2} {zs}\n-2n2hl\011{m2}:{s2}.{f2} {zl}\n-2n2H-\011{m2}:{s2}.{f2}\n-2n2Hs\011{m2}:{s2}.{f2} {zs}\n-2n2Hl\011{m2}:{s2}.{f2} {zl}\n-2n3h-\011{m2}:{s2}.{f3}\n-2n3hs\011{m2}:{s2}.{f3} {zs}\n-2n3hl\011{m2}:{s2}.{f3} {zl}\n-2n3H-\011{m2}:{s2}.{f3}\n-2n3Hs\011{m2}:{s2}.{f3} {zs}\n-2n3Hl\011{m2}:{s2}.{f3} {zl}\n-2n-h-\011{m2}:{s2}\n-2n-hs\011{m2}:{s2} {zs}\n-2n-hl\011{m2}:{s2} {zl}\n-2n-H-\011{m2}:{s2}\n-2n-Hs\011{m2}:{s2} {zs}\n-2n-Hl\011{m2}:{s2} {zl}\n--21h-\011{f1} (second: {sn})\n--21hs\011{f1} (second: {sn})\n--21hl\011{f1} (second: {sn})\n--21H-\011{f1} (second: {sn})\n--21Hs\011{f1} (second: {sn})\n--21Hl\011{f1} (second: {sn})\n--22h-\011{sn}.{f2}\n--22hs\011{sn}.{f2} {zs}\n--22hl\011{sn}.{f2} {zl}\n--22H-\011{sn}.{f2}\n--22Hs\011{sn}.{f2} {zs}\n--22Hl\011{sn}.{f2} {zl}\n--23h-\011{sn}.{f3}\n--23hs\011{sn}.{f3} {zs}\n--23hl\011{sn}.{f3} {zl}\n--23H-\011{sn}.{f3}\n--23Hs\011{sn}.{f3} {zs}\n--23Hl\011{sn}.{f3} {zl}\n--2-h-\011{sn}\n--2-hs\011{sn} {zs}\n--2-hl\011{sn} {zl}\n--2-H-\011{sn}\n--2-Hs\011{sn} {zs}\n--2-Hl\011{sn} {zl}\n---1h-\011{f1}\n---1hs\011{f1} {zs}\n---1hl\011{f1} {zl}\n---1H-\011{f1}\n---1Hs\011{f1} {zs}\n---1Hl\011{f1} {zl}\n---2h-\011{f2}\n---2hs\011{f2} {zs}\n---2hl\011{f2} {zl}\n---2H-\011{f2}\n---2Hs\011{f2} {zs}\n---2Hl\011{f2} {zl}\n---3h-\011{f3}\n---3hs\011{f3} {zs}\n---3hl\011{f3} {zl}\n---3H-\011{f3}\n---3Hs\011{f3} {zs}\n---3Hl\011{f3} {zl}\n--n1h-\011{sn}.{f1}\n--n1hs\011{sn}.{f1} {zs}\n--n1hl\011{sn}.{f1} {zl}\n--n1H-\011{sn}.{f1}\n--n1Hs\011{sn}.{f1} {zs}\n--n1Hl\011{sn}.{f1} {zl}\n--n2h-\011{sn}.{f2}\n--n2hs\011{sn}.{f2} {zs}\n--n2hl\011{sn}.{f2} {zl}\n--n2H-\011{sn}.{f2}\n--n2Hs\011{sn}.{f2} {zs}\n--n2Hl\011{sn}.{f2} {zl}\n--n3h-\011{sn}.{f3}\n--n3hs\011{sn}.{f3} {zs}\n--n3hl\011{sn}.{f3} {zl}\n--n3H-\011{sn}.{f3}\n--n3Hs\011{sn}.{f3} {zs}\n--n3Hl\011{sn}.{f3} {zl}\n--n-h-\011{sn}\n--n-hs\011{sn} {zs}\n--n-hl\011{sn} {zl}\n--n-H-\011{sn}\n--n-Hs\011{sn} {zs}\n--n-Hl\011{sn} {zl}\n-n21h-\011{m2}:{s2}.{f1}\n-n21hs\011{m2}:{s2}.{f1} {zs}\n-n21hl\011{m2}:{s2}.{f1} {zl}\n-n21H-\011{m2}:{s2}.{f1}\n-n21Hs\011{m2}:{s2}.{f1} {zs}\n-n21Hl\011{m2}:{s2}.{f1} {zl}\n-n22h-\011{m2}:{s2}.{f2}\n-n22hs\011{m2}:{s2}.{f2} {zs}\n-n22hl\011{m2}:{s2}.{f2} {zl}\n-n22H-\011{m2}:{s2}.{f2}\n-n22Hs\011{m2}:{s2}.{f2} {zs}\n-n22Hl\011{m2}:{s2}.{f2} {zl}\n-n23h-\011{m2}:{s2}.{f3}\n-n23hs\011{m2}:{s2}.{f3} {zs}\n-n23hl\011{m2}:{s2}.{f3} {zl}\n-n23H-\011{m2}:{s2}.{f3}\n-n23Hs\011{m2}:{s2}.{f3} {zs}\n-n23Hl\011{m2}:{s2}.{f3} {zl}\n-n2-h-\011{m2}:{s2}\n-n2-hs\011{m2}:{s2} {zs}\n-n2-hl\011{m2}:{s2} {zl}\n-n2-H-\011{m2}:{s2}\n-n2-Hs\011{m2}:{s2} {zs}\n-n2-Hl\011{m2}:{s2} {zl}\n-n-1h-\011{m2}:{s2}.{f1}\n-n-1hs\011{m2}:{s2}.{f1} {zs}\n-n-1hl\011{m2}:{s2}.{f1} {zl}\n-n-1H-\011{m2}:{s2}.{f1}\n-n-1Hs\011{m2}:{s2}.{f1} {zs}\n-n-1Hl\011{m2}:{s2}.{f1} {zl}\n-n-2h-\011{m2}:{s2}.{f2}\n-n-2hs\011{m2}:{s2}.{f2} {zs}\n-n-2hl\011{m2}:{s2}.{f2} {zl}\n-n-2H-\011{m2}:{s2}.{f2}\n-n-2Hs\011{m2}:{s2}.{f2} {zs}\n-n-2Hl\011{m2}:{s2}.{f2} {zl}\n-n-3h-\011{m2}:{s2}.{f3}\n-n-3hs\011{m2}:{s2}.{f3} {zs}\n-n-3hl\011{m2}:{s2}.{f3} {zl}\n-n-3H-\011{m2}:{s2}.{f3}\n-n-3Hs\011{m2}:{s2}.{f3} {zs}\n-n-3Hl\011{m2}:{s2}.{f3} {zl}\n-n--h-\011{mn}\n-n--hs\011{mn} {zs}\n-n--hl\011{mn} {zl}\n-n--H-\011{mn}\n-n--Hs\011{mn} {zs}\n-n--Hl\011{mn} {zl}\n-nn1h-\011{m2}:{s2}.{f1}\n-nn1hs\011{m2}:{s2}.{f1} {zs}\n-nn1hl\011{m2}:{s2}.{f1} {zl}\n-nn1H-\011{m2}:{s2}.{f1}\n-nn1Hs\011{m2}:{s2}.{f1} {zs}\n-nn1Hl\011{m2}:{s2}.{f1} {zl}\n-nn2h-\011{m2}:{s2}.{f2}\n-nn2hs\011{m2}:{s2}.{f2} {zs}\n-nn2hl\011{m2}:{s2}.{f2} {zl}\n-nn2H-\011{m2}:{s2}.{f2}\n-nn2Hs\011{m2}:{s2}.{f2} {zs}\n-nn2Hl\011{m2}:{s2}.{f2} {zl}\n-nn3h-\011{m2}:{s2}.{f3}\n-nn3hs\011{m2}:{s2}.{f3} {zs}\n-nn3hl\011{m2}:{s2}.{f3} {zl}\n-nn3H-\011{m2}:{s2}.{f3}\n-nn3Hs\011{m2}:{s2}.{f3} {zs}\n-nn3Hl\011{m2}:{s2}.{f3} {zl}\n-nn-h-\011{m2}:{s2}\n-nn-hs\011{m2}:{s2} {zs}\n-nn-hl\011{m2}:{s2} {zl}\n-nn-H-\011{m2}:{s2}\n-nn-Hs\011{m2}:{s2} {zs}\n-nn-Hl\011{m2}:{s2} {zl}\nn221h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn221hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn221hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn221H-\011{H2}:{m2}:{s2}.{f1}\nn221Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn221Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn222h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn222hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn222hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn222H-\011{H2}:{m2}:{s2}.{f2}\nn222Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn222Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn223h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn223hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn223hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn223H-\011{H2}:{m2}:{s2}.{f3}\nn223Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn223Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn22-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nn22-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nn22-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nn22-H-\011{H2}:{m2}:{s2}\nn22-Hs\011{H2}:{m2}:{s2} {zs}\nn22-Hl\011{H2}:{m2}:{s2} {zl}\nn2-1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn2-1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn2-1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn2-1H-\011{H2}:{m2}:{s2}.{f1}\nn2-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn2-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn2-2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn2-2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn2-2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn2-2H-\011{H2}:{m2}:{s2}.{f2}\nn2-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn2-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn2-3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn2-3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn2-3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn2-3H-\011{H2}:{m2}:{s2}.{f3}\nn2-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn2-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn2--h-\011{hn}:{m2}\342\200\257{a}\nn2--hs\011{hn}:{m2}\342\200\257{a} {zs}\nn2--hl\011{hn}:{m2}\342\200\257{a} {zl}\nn2--H-\011{H2}:{m2}\nn2--Hs\011{H2}:{m2} {zs}\nn2--Hl\011{H2}:{m2} {zl}\nn2n1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nn2n1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nn2n1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nn2n1H-\011{H2}:{m2}:{s2}.{f1}\nn2n1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nn2n1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nn2n2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nn2n2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nn2n2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nn2n2H-\011{H2}:{m2}:{s2}.{f2}\nn2n2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nn2n2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nn2n3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nn2n3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nn2n3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nn2n3H-\011{H2}:{m2}:{s2}.{f3}\nn2n3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nn2n3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nn2n-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nn2n-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nn2n-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nn2n-H-\011{H2}:{m2}:{s2}\nn2n-Hs\011{H2}:{m2}:{s2} {zs}\nn2n-Hl\011{H2}:{m2}:{s2} {zl}\nn-21h-\011{hn}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\nn-21hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\nn-21hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\nn-21H-\011{H2} \342\224\234F14: {f1}\342\224\244\nn-21Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\nn-21Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\nn-22h-\011{hn}\342\200\257{a} (second: {sn})\nn-22hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-22hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-22H-\011{H2} (second: {sn})\nn-22Hs\011{H2} {zs} (second: {sn})\nn-22Hl\011{H2} {zl} (second: {sn})\nn-23h-\011{hn}\342\200\257{a} (second: {sn})\nn-23hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-23hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-23H-\011{H2} (second: {sn})\nn-23Hs\011{H2} {zs} (second: {sn})\nn-23Hl\011{H2} {zl} (second: {sn})\nn-2-h-\011{hn}\342\200\257{a} (second: {sn})\nn-2-hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-2-hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-2-H-\011{H2} (second: {sn})\nn-2-Hs\011{H2} {zs} (second: {sn})\nn-2-Hl\011{H2} {zl} (second: {sn})\nn--1h-\011{hn}\342\200\257{a} \342\224\234F14: {f1}\342\224\244\nn--1hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f1}\342\224\244\nn--1hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f1}\342\224\244\nn--1H-\011{H2} \342\224\234F14: {f1}\342\224\244\nn--1Hs\011{H2} {zs} \342\224\234F14: {f1}\342\224\244\nn--1Hl\011{H2} {zl} \342\224\234F14: {f1}\342\224\244\nn--2h-\011{hn}\342\200\257{a} \342\224\234F14: {f2}\342\224\244\nn--2hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f2}\342\224\244\nn--2hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f2}\342\224\244\nn--2H-\011{H2} \342\224\234F14: {f2}\342\224\244\nn--2Hs\011{H2} {zs} \342\224\234F14: {f2}\342\224\244\nn--2Hl\011{H2} {zl} \342\224\234F14: {f2}\342\224\244\nn--3h-\011{hn}\342\200\257{a} \342\224\234F14: {f3}\342\224\244\nn--3hs\011{hn}\342\200\257{a} {zs} \342\224\234F14: {f3}\342\224\244\nn--3hl\011{hn}\342\200\257{a} {zl} \342\224\234F14: {f3}\342\224\244\nn--3H-\011{H2} \342\224\234F14: {f3}\342\224\244\nn--3Hs\011{H2} {zs} \342\224\234F14: {f3}\342\224\244\nn--3Hl\011{H2} {zl} \342\224\234F14: {f3}\342\224\244\nn---h-\011{hn}\342\200\257{a}\nn---hs\011{hn}\342\200\257{a} {zs}\nn---hl\011{hn}\342\200\257{a} {zl}\nn---H-\011{H2}\nn---Hs\011{H2} {zs}\nn---Hl\011{H2} {zl}\nn-n1h-\011{hn}\342\200\257{a} (second: {sn})\nn-n1hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n1hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n1H-\011{H2} (second: {sn})\nn-n1Hs\011{H2} {zs} (second: {sn})\nn-n1Hl\011{H2} {zl} (second: {sn})\nn-n2h-\011{hn}\342\200\257{a} (second: {sn})\nn-n2hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n2hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n2H-\011{H2} (second: {sn})\nn-n2Hs\011{H2} {zs} (second: {sn})\nn-n2Hl\011{H2} {zl} (second: {sn})\nn-n3h-\011{hn}\342\200\257{a} (second: {sn})\nn-n3hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n3hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n3H-\011{H2} (second: {sn})\nn-n3Hs\011{H2} {zs} (second: {sn})\nn-n3Hl\011{H2} {zl} (second: {sn})\nn-n-h-\011{hn}\342\200\257{a} (second: {sn})\nn-n-hs\011{hn}\342\200\257{a} {zs} (second: {sn})\nn-n-hl\011{hn}\342\200\257{a} {zl} (second: {sn})\nn-n-H-\011{H2} (second: {sn})\nn-n-Hs\011{H2} {zs} (second: {sn})\nn-n-Hl\011{H2} {zl} (second: {sn})\nnn21h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnn21hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnn21hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnn21H-\011{H2}:{m2}:{s2}.{f1}\nnn21Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnn21Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnn22h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnn22hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnn22hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnn22H-\011{H2}:{m2}:{s2}.{f2}\nnn22Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnn22Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnn23h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnn23hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnn23hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnn23H-\011{H2}:{m2}:{s2}.{f3}\nnn23Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnn23Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnn2-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nnn2-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nnn2-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nnn2-H-\011{H2}:{m2}:{s2}\nnn2-Hs\011{H2}:{m2}:{s2} {zs}\nnn2-Hl\011{H2}:{m2}:{s2} {zl}\nnn-1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnn-1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnn-1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnn-1H-\011{H2}:{m2}:{s2}.{f1}\nnn-1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnn-1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnn-2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnn-2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnn-2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnn-2H-\011{H2}:{m2}:{s2}.{f2}\nnn-2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnn-2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnn-3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnn-3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnn-3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnn-3H-\011{H2}:{m2}:{s2}.{f3}\nnn-3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnn-3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnn--h-\011{hn}:{m2}\342\200\257{a}\nnn--hs\011{hn}:{m2}\342\200\257{a} {zs}\nnn--hl\011{hn}:{m2}\342\200\257{a} {zl}\nnn--H-\011{H2}:{m2}\nnn--Hs\011{H2}:{m2} {zs}\nnn--Hl\011{H2}:{m2} {zl}\nnnn1h-\011{hn}:{m2}:{s2}.{f1}\342\200\257{a}\nnnn1hs\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zs}\nnnn1hl\011{hn}:{m2}:{s2}.{f1}\342\200\257{a} {zl}\nnnn1H-\011{H2}:{m2}:{s2}.{f1}\nnnn1Hs\011{H2}:{m2}:{s2}.{f1} {zs}\nnnn1Hl\011{H2}:{m2}:{s2}.{f1} {zl}\nnnn2h-\011{hn}:{m2}:{s2}.{f2}\342\200\257{a}\nnnn2hs\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zs}\nnnn2hl\011{hn}:{m2}:{s2}.{f2}\342\200\257{a} {zl}\nnnn2H-\011{H2}:{m2}:{s2}.{f2}\nnnn2Hs\011{H2}:{m2}:{s2}.{f2} {zs}\nnnn2Hl\011{H2}:{m2}:{s2}.{f2} {zl}\nnnn3h-\011{hn}:{m2}:{s2}.{f3}\342\200\257{a}\nnnn3hs\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zs}\nnnn3hl\011{hn}:{m2}:{s2}.{f3}\342\200\257{a} {zl}\nnnn3H-\011{H2}:{m2}:{s2}.{f3}\nnnn3Hs\011{H2}:{m2}:{s2}.{f3} {zs}\nnnn3Hl\011{H2}:{m2}:{s2}.{f3} {zl}\nnnn-h-\011{hn}:{m2}:{s2}\342\200\257{a}\nnnn-hs\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\nnnn-hl\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\nnnn-H-\011{H2}:{m2}:{s2}\nnnn-Hs\011{H2}:{m2}:{s2} {zs}\nnnn-Hl\011{H2}:{m2}:{s2} {zl}";
static const TsnStr tsn_lit4 = { .ptr = tsn_litd4, .u16 = 17812, .len = 18428 };
static char tsn_litd5[TSN_S_WIDE_SIZE(2489)] __attribute__((aligned(8))) = "l---222-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---222-H-\011{Wl} {H2}:{m2}:{s2}\nl---22--h-\011{Wl} {h2}:{m2}\342\200\257{a}\nl---22--H-\011{Wl} {H2}:{m2}\nl---22n-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---22n-H-\011{Wl} {H2}:{m2}:{s2}\nl---2---h-\011{Wl} {h2}\342\200\257{a}\nl---2n2-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---2n2-H-\011{Wl} {H2}:{m2}:{s2}\nl---2n--h-\011{Wl} {h2}:{m2}\342\200\257{a}\nl---2n--H-\011{Wl} {H2}:{m2}\nl---2nn-h-\011{Wl} {h2}:{m2}:{s2}\342\200\257{a}\nl---2nn-H-\011{Wl} {H2}:{m2}:{s2}\nl---n22-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---n22-H-\011{Wl} {H2}:{m2}:{s2}\nl---n2--h-\011{Wl} {hn}:{m2}\342\200\257{a}\nl---n2--H-\011{Wl} {H2}:{m2}\nl---n2n-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---n2n-H-\011{Wl} {H2}:{m2}:{s2}\nl---n---h-\011{Wl} {hn}\342\200\257{a}\nl---nn2-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---nn2-H-\011{Wl} {H2}:{m2}:{s2}\nl---nn--h-\011{Wl} {hn}:{m2}\342\200\257{a}\nl---nn--H-\011{Wl} {H2}:{m2}\nl---nnn-h-\011{Wl} {hn}:{m2}:{s2}\342\200\257{a}\nl---nnn-H-\011{Wl} {H2}:{m2}:{s2}\ns---222-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---222-H-\011{Ws} {H2}:{m2}:{s2}\ns---22--h-\011{Ws} {h2}:{m2}\342\200\257{a}\ns---22--H-\011{Ws} {H2}:{m2}\ns---22n-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---22n-H-\011{Ws} {H2}:{m2}:{s2}\ns---2---h-\011{Ws} {h2}\342\200\257{a}\ns---2n2-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---2n2-H-\011{Ws} {H2}:{m2}:{s2}\ns---2n--h-\011{Ws} {h2}:{m2}\342\200\257{a}\ns---2n--H-\011{Ws} {H2}:{m2}\ns---2nn-h-\011{Ws} {h2}:{m2}:{s2}\342\200\257{a}\ns---2nn-H-\011{Ws} {H2}:{m2}:{s2}\ns---n22-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---n22-H-\011{Ws} {H2}:{m2}:{s2}\ns---n2--h-\011{Ws} {hn}:{m2}\342\200\257{a}\ns---n2--H-\011{Ws} {H2}:{m2}\ns---n2n-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---n2n-H-\011{Ws} {H2}:{m2}:{s2}\ns---n---h-\011{Ws} {hn}\342\200\257{a}\ns---nn2-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---nn2-H-\011{Ws} {H2}:{m2}:{s2}\ns---nn--h-\011{Ws} {hn}:{m2}\342\200\257{a}\ns---nn--H-\011{Ws} {H2}:{m2}\ns---nnn-h-\011{Ws} {hn}:{m2}:{s2}\342\200\257{a}\ns---nnn-H-\011{Ws} {H2}:{m2}:{s2}\nn---222-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---222-H-\011{Wn} {H2}:{m2}:{s2}\nn---22--h-\011{Wn} {h2}:{m2}\342\200\257{a}\nn---22--H-\011{Wn} {H2}:{m2}\nn---22n-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---22n-H-\011{Wn} {H2}:{m2}:{s2}\nn---2---h-\011{Wn} {h2}\342\200\257{a}\nn---2n2-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---2n2-H-\011{Wn} {H2}:{m2}:{s2}\nn---2n--h-\011{Wn} {h2}:{m2}\342\200\257{a}\nn---2n--H-\011{Wn} {H2}:{m2}\nn---2nn-h-\011{Wn} {h2}:{m2}:{s2}\342\200\257{a}\nn---2nn-H-\011{Wn} {H2}:{m2}:{s2}\nn---n22-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---n22-H-\011{Wn} {H2}:{m2}:{s2}\nn---n2--h-\011{Wn} {hn}:{m2}\342\200\257{a}\nn---n2--H-\011{Wn} {H2}:{m2}\nn---n2n-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---n2n-H-\011{Wn} {H2}:{m2}:{s2}\nn---n---h-\011{Wn} {hn}\342\200\257{a}\nn---nn2-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---nn2-H-\011{Wn} {H2}:{m2}:{s2}\nn---nn--h-\011{Wn} {hn}:{m2}\342\200\257{a}\nn---nn--H-\011{Wn} {H2}:{m2}\nn---nnn-h-\011{Wn} {hn}:{m2}:{s2}\342\200\257{a}\nn---nnn-H-\011{Wn} {H2}:{m2}:{s2}";
static const TsnStr tsn_lit5 = { .ptr = tsn_litd5, .u16 = 2405, .len = 2489 };
static char tsn_litd6[TSN_S_WIDE_SIZE(1715)] __attribute__((aligned(8))) = "-fh\011{hn}:{m2}:{s2}\342\200\257{a} {zl}\n-fH\011{H2}:{m2}:{s2} {zl}\n-lh\011{hn}:{m2}:{s2}\342\200\257{a} {zs}\n-lH\011{H2}:{m2}:{s2} {zs}\n-mh\011{hn}:{m2}:{s2}\342\200\257{a}\n-mH\011{H2}:{m2}:{s2}\n-sh\011{hn}:{m2}\342\200\257{a}\n-sH\011{H2}:{m2}\nf-h\011{Wl}, {Ml} {Dn}, {Yn}\nf-H\011{Wl}, {Ml} {Dn}, {Yn}\nffh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zl}\nffH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zl}\nflh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zs}\nflH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zs}\nfmh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a}\nfmH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}:{s2}\nfsh\011{Wl}, {Ml} {Dn}, {Yn} at {hn}:{m2}\342\200\257{a}\nfsH\011{Wl}, {Ml} {Dn}, {Yn} at {H2}:{m2}\nl-h\011{Ml} {Dn}, {Yn}\nl-H\011{Ml} {Dn}, {Yn}\nlfh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zl}\nlfH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zl}\nllh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a} {zs}\nllH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2} {zs}\nlmh\011{Ml} {Dn}, {Yn} at {hn}:{m2}:{s2}\342\200\257{a}\nlmH\011{Ml} {Dn}, {Yn} at {H2}:{m2}:{s2}\nlsh\011{Ml} {Dn}, {Yn} at {hn}:{m2}\342\200\257{a}\nlsH\011{Ml} {Dn}, {Yn} at {H2}:{m2}\nm-h\011{Ms} {Dn}, {Yn}\nm-H\011{Ms} {Dn}, {Yn}\nmfh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a} {zl}\nmfH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2} {zl}\nmlh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a} {zs}\nmlH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2} {zs}\nmmh\011{Ms} {Dn}, {Yn}, {hn}:{m2}:{s2}\342\200\257{a}\nmmH\011{Ms} {Dn}, {Yn}, {H2}:{m2}:{s2}\nmsh\011{Ms} {Dn}, {Yn}, {hn}:{m2}\342\200\257{a}\nmsH\011{Ms} {Dn}, {Yn}, {H2}:{m2}\ns-h\011{Mn}/{Dn}/{Y2}\ns-H\011{Mn}/{Dn}/{Y2}\nsfh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a} {zl}\nsfH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2} {zl}\nslh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a} {zs}\nslH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2} {zs}\nsmh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}:{s2}\342\200\257{a}\nsmH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}:{s2}\nssh\011{Mn}/{Dn}/{Y2}, {hn}:{m2}\342\200\257{a}\nssH\011{Mn}/{Dn}/{Y2}, {H2}:{m2}";
static const TsnStr tsn_lit6 = { .ptr = tsn_litd6, .u16 = 1675, .len = 1715 };
static const TsnStr tsn_lit7 = { .in = "Sun", .len = 3 };
static const TsnStr tsn_lit8 = { .in = "Mon", .len = 3 };
static const TsnStr tsn_lit9 = { .in = "Tue", .len = 3 };
static const TsnStr tsn_lit10 = { .in = "Wed", .len = 3 };
static const TsnStr tsn_lit11 = { .in = "Thu", .len = 3 };
static const TsnStr tsn_lit12 = { .in = "Fri", .len = 3 };
static const TsnStr tsn_lit13 = { .in = "Sat", .len = 3 };
static const TsnStr tsn_lit14 = { .in = "Jan", .len = 3 };
static const TsnStr tsn_lit15 = { .in = "Feb", .len = 3 };
static const TsnStr tsn_lit16 = { .in = "Mar", .len = 3 };
static const TsnStr tsn_lit17 = { .in = "Apr", .len = 3 };
static const TsnStr tsn_lit18 = { .in = "May", .len = 3 };
static const TsnStr tsn_lit19 = { .in = "Jun", .len = 3 };
static const TsnStr tsn_lit20 = { .in = "Jul", .len = 3 };
static const TsnStr tsn_lit21 = { .in = "Aug", .len = 3 };
static const TsnStr tsn_lit22 = { .in = "Sep", .len = 3 };
static const TsnStr tsn_lit23 = { .in = "Oct", .len = 3 };
static const TsnStr tsn_lit24 = { .in = "Nov", .len = 3 };
static const TsnStr tsn_lit25 = { .in = "Dec", .len = 3 };
static char tsn_litd26[TSN_S_WIDE_SIZE(116)] __attribute__((aligned(8))) = "Date \347\232\204 toString / toTimeString\357\274\232\350\277\231\344\270\252\346\227\266\345\214\272\345\234\250\350\277\231\344\270\200\345\271\264\347\232\204\345\205\250\345\220\215\357\274\210\345\244\217\344\273\244\346\227\266\347\232\204\347\211\271\346\256\212\346\203\205\345\206\265\357\274\211\345\222\214 Node \345\257\271\344\270\215\344\270\212";
static const TsnStr tsn_lit26 = { .ptr = tsn_litd26, .u16 = 62, .len = 116 };
static const TsnStr tsn_lit27 = { .in = "", .len = 0 };
static char tsn_litd28[TSN_S_WIDE_SIZE(121)] __attribute__((aligned(8))) = "Date \347\232\204 toString / toTimeString\357\274\232\344\270\215\347\237\245\351\201\223\350\277\231\344\270\252\346\227\266\345\214\272\347\232\204\345\205\250\345\220\215\357\274\210\347\234\213 TZ \347\216\257\345\242\203\345\217\230\351\207\217\346\210\226 /etc/localtime \346\214\207\347\232\204\346\227\266\345\214\272\357\274\211";
static const TsnStr tsn_lit28 = { .ptr = tsn_litd28, .u16 = 73, .len = 121 };
static const TsnStr tsn_lit29 = { .in = "0", .len = 1 };
static const TsnStr tsn_lit30 = { .in = "00", .len = 2 };
static const TsnStr tsn_lit31 = { .in = "-", .len = 1 };
static const TsnStr tsn_lit32 = { .in = " ", .len = 1 };
static const TsnStr tsn_lit33 = { .in = ":", .len = 1 };
static const TsnStr tsn_lit34 = { .in = "+", .len = 1 };
static const TsnStr tsn_lit35 = { .in = "GMT", .len = 3 };
static const TsnStr tsn_lit36 = { .in = " (", .len = 2 };
static const TsnStr tsn_lit37 = { .in = ")", .len = 1 };
static const TsnStr tsn_lit38 = { .in = "Date \347\232\204 ", .len = 9 };
static char tsn_litd39[TSN_S_WIDE_SIZE(97)] __attribute__((aligned(8))) = "\357\274\232\351\273\230\350\256\244\350\257\255\350\250\200\344\270\215\346\230\257 en-US\357\274\210\347\234\213 LC_ALL / LC_MESSAGES / LANG\357\274\211\357\274\214\345\210\253\347\232\204\350\257\255\350\250\200\347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211";
static const TsnStr tsn_lit39 = { .ptr = tsn_litd39, .u16 = 55, .len = 97 };
static const TsnStr tsn_lit40 = { .in = "/", .len = 1 };
static const TsnStr tsn_lit41 = { .in = " AM", .len = 3 };
static const TsnStr tsn_lit42 = { .in = " PM", .len = 3 };
static const TsnStr tsn_lit43 = { .in = "\n", .len = 1 };
static const TsnStr tsn_lit44 = { .in = "\011", .len = 1 };
static char tsn_litd45[TSN_S_WIDE_SIZE(37)] __attribute__((aligned(8))) = "Intl.DateTimeFormat\357\274\232\350\277\231\347\273\204\351\200\211\351\241\271\357\274\210";
static const TsnStr tsn_lit45 = { .ptr = tsn_litd45, .u16 = 25, .len = 37 };
static char tsn_litd46[TSN_S_WIDE_SIZE(24)] __attribute__((aligned(8))) = "\357\274\211\347\232\204\346\240\274\345\274\217\350\241\250\351\207\214\346\262\241\346\234\211";
static const TsnStr tsn_lit46 = { .ptr = tsn_litd46, .u16 = 8, .len = 24 };
static const TsnStr tsn_lit47 = { .in = "Sunday", .len = 6 };
static const TsnStr tsn_lit48 = { .in = "Monday", .len = 6 };
static const TsnStr tsn_lit49 = { .in = "Tuesday", .len = 7 };
static const TsnStr tsn_lit50 = { .in = "Wednesday", .len = 9 };
static const TsnStr tsn_lit51 = { .in = "Thursday", .len = 8 };
static const TsnStr tsn_lit52 = { .in = "Friday", .len = 6 };
static const TsnStr tsn_lit53 = { .in = "Saturday", .len = 8 };
static const TsnStr tsn_lit54 = { .in = "January", .len = 7 };
static const TsnStr tsn_lit55 = { .in = "February", .len = 8 };
static const TsnStr tsn_lit56 = { .in = "March", .len = 5 };
static const TsnStr tsn_lit57 = { .in = "April", .len = 5 };
static const TsnStr tsn_lit58 = { .in = "June", .len = 4 };
static const TsnStr tsn_lit59 = { .in = "July", .len = 4 };
static const TsnStr tsn_lit60 = { .in = "August", .len = 6 };
static const TsnStr tsn_lit61 = { .in = "September", .len = 9 };
static const TsnStr tsn_lit62 = { .in = "October", .len = 7 };
static const TsnStr tsn_lit63 = { .in = "November", .len = 8 };
static const TsnStr tsn_lit64 = { .in = "December", .len = 8 };
static const TsnStr tsn_lit65 = { .in = "Value ", .len = 6 };
static const TsnStr tsn_lit66 = { .ptr = " out of range for Intl.DateTimeFormat options property ", .u16 = 55, .len = 55 };
static const TsnStr tsn_lit67 = { .in = "2-digit", .len = 7 };
static const TsnStr tsn_lit68 = { .in = "numeric", .len = 7 };
static const TsnStr tsn_lit69 = { .in = "full", .len = 4 };
static const TsnStr tsn_lit70 = { .in = "long", .len = 4 };
static const TsnStr tsn_lit71 = { .in = "medium", .len = 6 };
static const TsnStr tsn_lit72 = { .in = "short", .len = 5 };
static char tsn_litd73[TSN_S_WIDE_SIZE(124)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\351\273\230\350\256\244\350\257\255\350\250\200\344\270\215\346\230\257 en-US\357\274\210\347\234\213 LC_ALL / LC_MESSAGES / LANG\357\274\211\357\274\214\345\210\253\347\232\204\350\257\255\350\250\200\347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211";
static const TsnStr tsn_lit73 = { .ptr = tsn_litd73, .u16 = 64, .len = 124 };
static const TsnStr tsn_lit74 = { .in = "en-US", .len = 5 };
static const TsnStr tsn_lit75 = { .in = "en-us", .len = 5 };
static const TsnStr tsn_lit76 = { .in = "en", .len = 2 };
static char tsn_litd77[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\350\257\255\350\250\200 \"";
static const TsnStr tsn_lit77 = { .ptr = tsn_litd77, .u16 = 14, .len = 38 };
static char tsn_litd78[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\" \347\232\204\346\240\274\345\274\217\350\277\230\346\262\241\346\234\211\357\274\210\345\217\252\346\234\211 en-US\357\274\211";
static const TsnStr tsn_lit78 = { .ptr = tsn_litd78, .u16 = 18, .len = 38 };
static const TsnStr tsn_lit79 = { .in = "EEEEE", .len = 5 };
static const TsnStr tsn_lit80 = { .in = "EEEE", .len = 4 };
static const TsnStr tsn_lit81 = { .in = "EEE", .len = 3 };
static const TsnStr tsn_lit82 = { .in = "narrow", .len = 6 };
static const TsnStr tsn_lit83 = { .in = "yy", .len = 2 };
static const TsnStr tsn_lit84 = { .in = "y", .len = 1 };
static const TsnStr tsn_lit85 = { .in = "MMMMM", .len = 5 };
static const TsnStr tsn_lit86 = { .in = "MMMM", .len = 4 };
static const TsnStr tsn_lit87 = { .in = "MMM", .len = 3 };
static const TsnStr tsn_lit88 = { .in = "MM", .len = 2 };
static const TsnStr tsn_lit89 = { .in = "M", .len = 1 };
static const TsnStr tsn_lit90 = { .in = "dd", .len = 2 };
static const TsnStr tsn_lit91 = { .in = "d", .len = 1 };
static const TsnStr tsn_lit92 = { .in = "HH", .len = 2 };
static const TsnStr tsn_lit93 = { .in = "H", .len = 1 };
static const TsnStr tsn_lit94 = { .in = "hh", .len = 2 };
static const TsnStr tsn_lit95 = { .in = "h", .len = 1 };
static const TsnStr tsn_lit96 = { .in = "mm", .len = 2 };
static const TsnStr tsn_lit97 = { .in = "m", .len = 1 };
static const TsnStr tsn_lit98 = { .in = "ss", .len = 2 };
static const TsnStr tsn_lit99 = { .in = "s", .len = 1 };
static const TsnStr tsn_lit100 = { .in = "SSS", .len = 3 };
static const TsnStr tsn_lit101 = { .in = "SS", .len = 2 };
static const TsnStr tsn_lit102 = { .in = "S", .len = 1 };
static const TsnStr tsn_lit103 = { .in = "3", .len = 1 };
static const TsnStr tsn_lit104 = { .in = "2", .len = 1 };
static const TsnStr tsn_lit105 = { .in = "1", .len = 1 };
static const TsnStr tsn_lit106 = { .in = "h23", .len = 3 };
static const TsnStr tsn_lit107 = { .in = "h12", .len = 3 };
static const TsnStr tsn_lit108 = { .in = "zzzz", .len = 4 };
static const TsnStr tsn_lit109 = { .in = "z", .len = 1 };
static char tsn_litd110[TSN_S_WIDE_SIZE(142)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\350\256\244\344\270\215\345\207\272\346\234\254\345\234\260\346\227\266\345\214\272\347\232\204\345\220\215\345\255\227\357\274\210TZ \347\216\257\345\242\203\345\217\230\351\207\217\346\210\226 /etc/localtime \346\214\207\347\232\204\346\227\266\345\214\272\344\270\215\345\234\250\346\240\270\345\257\271\350\277\207\347\232\204\346\227\266\345\214\272\350\241\250\351\207\214\357\274\211";
static const TsnStr tsn_lit110 = { .ptr = tsn_litd110, .u16 = 60, .len = 142 };
static const TsnStr tsn_lit111 = { .in = "{", .len = 1 };
static const TsnStr tsn_lit112 = { .in = "}", .len = 1 };
static const TsnStr tsn_lit113 = { .in = "W", .len = 1 };
static const TsnStr tsn_lit114 = { .in = "l", .len = 1 };
static const TsnStr tsn_lit115 = { .in = "Y", .len = 1 };
static const TsnStr tsn_lit116 = { .in = "n", .len = 1 };
static const TsnStr tsn_lit117 = { .in = "D", .len = 1 };
static const TsnStr tsn_lit118 = { .in = "f", .len = 1 };
static const TsnStr tsn_lit119 = { .in = "a", .len = 1 };
static const TsnStr tsn_lit120 = { .in = "gregory", .len = 7 };
static char tsn_litd121[TSN_S_WIDE_SIZE(35)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 calendar: \"";
static const TsnStr tsn_lit121 = { .ptr = tsn_litd121, .u16 = 33, .len = 35 };
static char tsn_litd122[TSN_S_WIDE_SIZE(21)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 gregory\357\274\211";
static const TsnStr tsn_lit122 = { .ptr = tsn_litd122, .u16 = 13, .len = 21 };
static const TsnStr tsn_lit123 = { .in = "latn", .len = 4 };
static char tsn_litd124[TSN_S_WIDE_SIZE(42)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 numberingSystem: \"";
static const TsnStr tsn_lit124 = { .ptr = tsn_litd124, .u16 = 40, .len = 42 };
static char tsn_litd125[TSN_S_WIDE_SIZE(18)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 latn\357\274\211";
static const TsnStr tsn_lit125 = { .ptr = tsn_litd125, .u16 = 10, .len = 18 };
static char tsn_litd126[TSN_S_WIDE_SIZE(36)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 hourCycle: \"";
static const TsnStr tsn_lit126 = { .ptr = tsn_litd126, .u16 = 34, .len = 36 };
static char tsn_litd127[TSN_S_WIDE_SIZE(23)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 h12\343\200\201h23\357\274\211";
static const TsnStr tsn_lit127 = { .ptr = tsn_litd127, .u16 = 13, .len = 23 };
static const TsnStr tsn_lit128 = { .in = "weekday", .len = 7 };
static const TsnStr tsn_lit129 = { .in = "nsl", .len = 3 };
static char tsn_litd130[TSN_S_WIDE_SIZE(34)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 era \351\200\211\351\241\271";
static const TsnStr tsn_lit130 = { .ptr = tsn_litd130, .u16 = 28, .len = 34 };
static const TsnStr tsn_lit131 = { .in = "year", .len = 4 };
static const TsnStr tsn_lit132 = { .in = "2n", .len = 2 };
static const TsnStr tsn_lit133 = { .in = "month", .len = 5 };
static const TsnStr tsn_lit134 = { .in = "2nxsl", .len = 5 };
static const TsnStr tsn_lit135 = { .in = "day", .len = 3 };
static char tsn_litd136[TSN_S_WIDE_SIZE(40)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 dayPeriod \351\200\211\351\241\271";
static const TsnStr tsn_lit136 = { .ptr = tsn_litd136, .u16 = 34, .len = 40 };
static const TsnStr tsn_lit137 = { .in = "hour", .len = 4 };
static const TsnStr tsn_lit138 = { .in = "minute", .len = 6 };
static const TsnStr tsn_lit139 = { .in = "second", .len = 6 };
static const TsnStr tsn_lit140 = { .ptr = "fractionalSecondDigits value is out of range.", .u16 = 45, .len = 45 };
static const TsnStr tsn_lit141 = { .in = "shortOffset", .len = 11 };
static const TsnStr tsn_lit142 = { .in = "longOffset", .len = 10 };
static const TsnStr tsn_lit143 = { .in = "shortGeneric", .len = 12 };
static const TsnStr tsn_lit144 = { .in = "longGeneric", .len = 11 };
static char tsn_litd145[TSN_S_WIDE_SIZE(39)] __attribute__((aligned(8))) = "Intl.DateTimeFormat \347\232\204 timeZoneName: \"";
static const TsnStr tsn_lit145 = { .ptr = tsn_litd145, .u16 = 37, .len = 39 };
static char tsn_litd146[TSN_S_WIDE_SIZE(26)] __attribute__((aligned(8))) = "\"\357\274\210\345\217\252\346\234\211 short\343\200\201long\357\274\211";
static const TsnStr tsn_lit146 = { .ptr = tsn_litd146, .u16 = 16, .len = 26 };
static const TsnStr tsn_lit147 = { .in = "timeZoneName", .len = 12 };
static const TsnStr tsn_lit148 = { .in = "sl", .len = 2 };
static const TsnStr tsn_lit149 = { .in = "dateStyle", .len = 9 };
static const TsnStr tsn_lit150 = { .in = "flms", .len = 4 };
static const TsnStr tsn_lit151 = { .in = "timeStyle", .len = 9 };
static char tsn_litd152[TSN_S_WIDE_SIZE(38)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\346\227\266\345\214\272 \"";
static const TsnStr tsn_lit152 = { .ptr = tsn_litd152, .u16 = 14, .len = 38 };
static char tsn_litd153[TSN_S_WIDE_SIZE(32)] __attribute__((aligned(8))) = "\" \344\270\215\345\234\250\346\240\270\345\257\271\350\277\207\347\232\204\346\227\266\345\214\272\350\241\250\351\207\214";
static const TsnStr tsn_lit153 = { .ptr = tsn_litd153, .u16 = 12, .len = 32 };
static const TsnStr tsn_lit154 = { .ptr = "Invalid option : timeStyle", .u16 = 26, .len = 26 };
static const TsnStr tsn_lit155 = { .ptr = "Invalid option : dateStyle", .u16 = 26, .len = 26 };
static const TsnStr tsn_lit156 = { .in = "---------", .len = 9 };
static const TsnStr tsn_lit157 = { .ptr = "Invalid option : option", .u16 = 23, .len = 23 };
static const TsnStr tsn_lit158 = { .in = "\342\200\257", .len = 3 };
static const TsnStr tsn_lit159 = { .in = "----", .len = 4 };
static const TsnStr tsn_lit160 = { .in = "{z", .len = 2 };
static const TsnStr tsn_lit161 = { .in = "literal", .len = 7 };
static const TsnStr tsn_lit162 = { .ptr = "fractionalSecond", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit163 = { .in = "dayPeriod", .len = 9 };
static const TsnStr tsn_lit164 = { .in = "AM", .len = 2 };
static const TsnStr tsn_lit165 = { .in = "PM", .len = 2 };
static char tsn_litd166[TSN_S_WIDE_SIZE(37)] __attribute__((aligned(8))) = "\346\227\245\346\234\237\347\232\204\346\214\211\350\257\255\350\250\200\346\240\274\345\274\217\345\214\226\357\274\232\346\227\266\345\214\272 ";
static const TsnStr tsn_lit166 = { .ptr = tsn_litd166, .u16 = 13, .len = 37 };
static char tsn_litd167[TSN_S_WIDE_SIZE(43)] __attribute__((aligned(8))) = " \345\234\250\350\277\231\344\270\252\346\227\266\345\200\231\347\232\204\345\220\215\345\255\227\345\222\214 Node \345\257\271\344\270\215\344\270\212";
static const TsnStr tsn_lit167 = { .ptr = tsn_litd167, .u16 = 19, .len = 43 };
static char tsn_litd168[TSN_S_WIDE_SIZE(25)] __attribute__((aligned(8))) = " \347\232\204\345\244\217\344\273\244\346\227\266\346\262\241\346\234\211\345\220\215\345\255\227";
static const TsnStr tsn_lit168 = { .ptr = tsn_litd168, .u16 = 9, .len = 25 };
static const TsnStr tsn_lit169 = { .in = "\000", .len = 1 };
static char tsn_litd170[TSN_S_WIDE_SIZE(75)] __attribute__((aligned(8))) = "\351\235\236\346\263\225\346\227\245\346\234\237\347\232\204 toJSON()\357\274\210\347\273\223\346\236\234\346\230\257 null\357\274\214\345\243\260\346\230\216\347\232\204\347\261\273\345\236\213\345\215\264\346\230\257 string\357\274\211";
static const TsnStr tsn_lit170 = { .ptr = tsn_litd170, .u16 = 39, .len = 75 };
static const TsnStr tsn_lit171 = { .in = "Invalid Date", .len = 12 };
static const TsnStr tsn_lit172 = { .ptr = "toLocaleDateString()", .u16 = 20, .len = 20 };
static const TsnStr tsn_lit173 = { .ptr = "Invalid time value", .u16 = 18, .len = 18 };
static const TsnStr tsn_lit174 = { .in = "T", .len = 1 };
static const TsnStr tsn_lit175 = { .in = ".", .len = 1 };
static const TsnStr tsn_lit176 = { .in = "Z", .len = 1 };
static const TsnStr tsn_lit177 = { .in = ", ", .len = 2 };
static const TsnStr tsn_lit178 = { .in = " GMT", .len = 4 };
static const TsnStr tsn_lit179 = { .ptr = "toLocaleTimeString()", .u16 = 20, .len = 20 };
static const TsnStr tsn_lit180 = { .ptr = "toLocaleString()", .u16 = 16, .len = 16 };
static const TsnStr tsn_lit181 = { .in = "number", .len = 6 };
static const TsnStr tsn_lit182 = { .in = "string", .len = 6 };
static const TsnStr tsn_lit183 = { .in = "Uint8Array", .len = 10 };
static const TsnStr tsn_lit184 = { .ptr = "Uint8Array expected", .u16 = 19, .len = 19 };
static const TsnStr tsn_lit185 = { .ptr = "Uint8Array expected of length ", .u16 = 30, .len = 30 };
static const TsnStr tsn_lit186 = { .ptr = ", got length=", .u16 = 13, .len = 13 };
static const TsnStr tsn_lit187 = { .in = "destroyed", .len = 9 };
static const TsnStr tsn_lit188 = { .ptr = "Hash instance has been destroyed", .u16 = 32, .len = 32 };
static const TsnStr tsn_lit189 = { .in = "finished", .len = 8 };
static const TsnStr tsn_lit190 = { .ptr = "Hash#digest() has already been called", .u16 = 37, .len = 37 };
static const TsnStr tsn_lit191 = { .in = "outputLen", .len = 9 };
static const TsnStr tsn_lit192 = { .in = "length", .len = 6 };
static const TsnStr tsn_lit193 = { .ptr = "digestInto() expects output buffer of length at least ", .u16 = 54, .len = 54 };
static const TsnStr tsn_lit194 = { .in = "undefined", .len = 9 };
static const TsnStr tsn_lit195 = { .in = "function", .len = 8 };
static const TsnStr tsn_lit196 = { .ptr = "string expected", .u16 = 15, .len = 15 };
static const TsnStr tsn_lit197 = { .in = "sha1", .len = 4 };
static const TsnStr tsn_lit198 = { .in = "ms ", .len = 3 };
static TsnStr v_M0_DATE_PAT;
static TsnStr v_M0_DATE_JOIN;
static TsnStr v_M0_TIME_PAT;
static TsnStr v_M0_EXCEPT_PAT;
static TsnStr v_M0_STYLE_PAT;
static int32_t v_M1_MS_DAY;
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
static int32_t v_M1_T_END;
static int32_t v_M1_T_NUM;
static int32_t v_M1_T_SYM;
static int32_t v_M1_T_WS;
static int32_t v_M1_T_WORD;
static int32_t v_M1_T_OTHER;
static int32_t v_M1_K_NONE;
static int32_t v_M1_K_MONTH;
static int32_t v_M1_K_AMPM;
static int32_t v_M1_K_ZONE;
static int32_t v_M1_K_T;
static TsnArr * v_M1_WORDS;
static int64_t v_M1_NONE;
static struct C_M1_DateParser * v_M1_theParser;
static bool v_M1_blankNew;
static struct C_Crypto * v_M2_crypto;
static bool v_M3_isLE;
static bool v_M3_hasHexBuiltin;
static TsnArr * v_M3_hexes;
static struct C_Uint32Array * v_M4_SHA256_IV;
static struct C_Uint32Array * v_M4_SHA224_IV;
static struct C_Uint32Array * v_M4_SHA384_IV;
static struct C_Uint32Array * v_M4_SHA512_IV;
static struct C_Uint32Array * v_M5_SHA1_IV;
static struct C_Uint32Array * v_M5_SHA1_W;
static struct S1 * v_M5_sha1;
static double v_M5_p32;
static TsnArr * v_M5_K;
static struct C_Uint32Array * v_M5_MD5_IV;
static struct C_Uint32Array * v_M5_MD5_W;
static struct S1 * v_M5_md5;
static struct C_Uint8Array * v_M5_Rho160;
static struct C_Uint8Array * v_M5_Id160;
static struct C_Uint8Array * v_M5_Pi160;
static TsnArr * v_M5_idxLR;
static TsnArr * v_M5_idxL;
static TsnArr * v_M5_idxR;
static TsnArr * v_M5_shifts160;
static TsnArr * v_M5_shiftsL160;
static TsnArr * v_M5_shiftsR160;
static struct C_Uint32Array * v_M5_Kl160;
static struct C_Uint32Array * v_M5_Kr160;
static struct C_Uint32Array * v_M5_BUF_160;
static struct S1 * v_M5_ripemd160;
static struct C_Uint8Array * v_data;
static struct C_Uint8Array * v_h;
static void ctor_HashMD_g4(struct C_HashMD_g4 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE);
static void m_HashMD_g4_digestInto(struct C_HashMD_g4 *this_, struct C_Uint8Array * v_out);
static inline struct C_M5_RIPEMD160 * m_HashMD_g4_clone(struct C_HashMD_g4 *this_);
static struct C_HashMD_g4 * m_HashMD_g4_update(struct C_HashMD_g4 *this_, TsnDyn v_data);
static struct C_Uint8Array * m_HashMD_g4_digest(struct C_HashMD_g4 *this_);
static struct C_M5_RIPEMD160 * m_HashMD_g4__cloneInto(struct C_HashMD_g4 *this_, struct C_M5_RIPEMD160 * v_to);
static struct C_Hash_g5 * va_HashMD_g4_update_HashMD_g4(void *o, TsnDyn a0);
static void ctor_Hash_g5(struct C_Hash_g5 *this_);
static void ctor_HashMD_g2(struct C_HashMD_g2 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE);
static void m_HashMD_g2_digestInto(struct C_HashMD_g2 *this_, struct C_Uint8Array * v_out);
static inline struct C_M5_MD5 * m_HashMD_g2_clone(struct C_HashMD_g2 *this_);
static struct C_HashMD_g2 * m_HashMD_g2_update(struct C_HashMD_g2 *this_, TsnDyn v_data);
static struct C_Uint8Array * m_HashMD_g2_digest(struct C_HashMD_g2 *this_);
static struct C_M5_MD5 * m_HashMD_g2__cloneInto(struct C_HashMD_g2 *this_, struct C_M5_MD5 * v_to);
static struct C_Hash_g3 * va_HashMD_g2_update_HashMD_g2(void *o, TsnDyn a0);
static void ctor_Hash_g3(struct C_Hash_g3 *this_);
static void ctor_HashMD_g0(struct C_HashMD_g0 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE);
static void m_HashMD_g0_digestInto(struct C_HashMD_g0 *this_, struct C_Uint8Array * v_out);
static inline struct C_M5_SHA1 * m_HashMD_g0_clone(struct C_HashMD_g0 *this_);
static struct C_HashMD_g0 * m_HashMD_g0_update(struct C_HashMD_g0 *this_, TsnDyn v_data);
static struct C_Uint8Array * m_HashMD_g0_digest(struct C_HashMD_g0 *this_);
static struct C_M5_SHA1 * m_HashMD_g0__cloneInto(struct C_HashMD_g0 *this_, struct C_M5_SHA1 * v_to);
static struct C_Hash_g1 * va_HashMD_g0_update_HashMD_g0(void *o, TsnDyn a0);
static void ctor_Hash_g1(struct C_Hash_g1 *this_);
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
static inline bool f_M3_isBytes(TsnDyn v_a);
static inline void f_M3_abytes(struct C_Uint8Array * v_b, TsnArr * v_lengths);
static inline void f_M3_aexists(TsnDyn v_instance, uint8_t p_checkFinished);
static void f_M3_aoutput(TsnDyn v_out, TsnDyn v_instance);
static void f_M3_clean(TsnArr * v_arrays);
static inline struct C_DataView * f_M3_createView(struct C_TypedArray * v_arr);
static inline double f_M3_rotl(double v_word, double v_shift);
static inline int64_t fi_M3_rotl(int64_t v_word, int64_t v_shift);
static inline bool lam_1(void *env);
static inline bool lam_2(void *env);
static inline TsnStr lam_3(void *env, TsnDyn v__, double v_i);
static TsnStr f_M3_bytesToHex(struct C_Uint8Array * v_bytes);
static inline struct C_Uint8Array * f_M3_utf8ToBytes(TsnStr v_str);
static struct C_Uint8Array * f_M3_toBytes(TsnDyn v_data);
static void f_M4_setBigUint64(struct C_DataView * v_view, double v_byteOffset, TsnBig v_value, bool v_isLE);
static inline double f_M4_Chi(double v_a, double v_b, double v_c);
static inline int64_t fi_M4_Chi(int64_t v_a, int64_t v_b, int64_t v_c);
static inline double f_M4_Maj(double v_a, double v_b, double v_c);
static inline int64_t fi_M4_Maj(int64_t v_a, int64_t v_b, int64_t v_c);
static inline void ctor_M5_SHA1(struct C_M5_SHA1 *this_);
static inline void m_M5_SHA1_destroy(struct C_M5_SHA1 *this_);
static void m_M5_SHA1_set(struct C_M5_SHA1 *this_, double v_A, double v_B, double v_C, double v_D, double v_E);
static void m_M5_SHA1_process(struct C_M5_SHA1 *this_, struct C_DataView * v_view, double v_offset);
static inline TsnArr * m_M5_SHA1_get(struct C_M5_SHA1 *this_);
static inline void m_M5_SHA1_roundClean(struct C_M5_SHA1 *this_);
static struct C_Hash_g1 * va_HashMD_g0_update_M5_SHA1(void *o, TsnDyn a0);
static struct S1 * f_M3_createHasher_g0(TsnFn v_hashCons);
static inline struct C_Uint8Array * lam_4(struct Env4 *env, TsnDyn v_msg);
static inline struct C_Hash_g1 * lam_5(struct Env5 *env);
static inline struct C_M5_SHA1 * lam_6(void *env);
static void ctor_Hash_g7(struct C_Hash_g7 *this_);
static void ctor_Hash_g6(struct C_Hash_g6 *this_);
static inline double lam_7(void *env, TsnDyn v__, double v_i);
static inline void ctor_M5_MD5(struct C_M5_MD5 *this_);
static inline void m_M5_MD5_destroy(struct C_M5_MD5 *this_);
static void m_M5_MD5_set(struct C_M5_MD5 *this_, double v_A, double v_B, double v_C, double v_D);
static void m_M5_MD5_process(struct C_M5_MD5 *this_, struct C_DataView * v_view, double v_offset);
static inline TsnArr * m_M5_MD5_get(struct C_M5_MD5 *this_);
static inline void m_M5_MD5_roundClean(struct C_M5_MD5 *this_);
static struct C_Hash_g3 * va_HashMD_g2_update_M5_MD5(void *o, TsnDyn a0);
static struct S1 * f_M3_createHasher_g1(TsnFn v_hashCons);
static inline struct C_Uint8Array * lam_8(struct Env8 *env, TsnDyn v_msg);
static inline struct C_Hash_g3 * lam_9(struct Env9 *env);
static inline struct C_M5_MD5 * lam_10(void *env);
static inline struct C_Uint8Array * lam_11(void *env);
static inline double lam_12(void *env, TsnDyn v__, double v_i);
static inline struct C_Uint8Array * lam_13(void *env);
static inline double lam_14(void *env, double v_i);
static TsnArr * lam_15(void *env);
static inline double lam_16(void *env, double v_k);
static inline TsnArr * lam_17(void *env);
static inline TsnArr * lam_18(void *env);
static inline struct C_Uint8Array * lam_19(void *env, TsnArr * v_i);
static inline struct C_Uint8Array * lam_20(void *env, struct C_Uint8Array * v_idx, double v_i);
static inline double lam_21(struct Env21 *env, double v_j);
static inline struct C_Uint8Array * lam_22(void *env, struct C_Uint8Array * v_idx, double v_i);
static inline double lam_23(struct Env23 *env, double v_j);
static double f_M5_ripemd_f(double v_group, double v_x, double v_y, double v_z);
static int64_t fi_M5_ripemd_f(int64_t v_group, int64_t v_x, int64_t v_y, int64_t v_z);
static inline void ctor_M5_RIPEMD160(struct C_M5_RIPEMD160 *this_);
static void m_M5_RIPEMD160_destroy(struct C_M5_RIPEMD160 *this_);
static void m_M5_RIPEMD160_set(struct C_M5_RIPEMD160 *this_, double v_h0, double v_h1, double v_h2, double v_h3, double v_h4);
static void m_M5_RIPEMD160_process(struct C_M5_RIPEMD160 *this_, struct C_DataView * v_view, double v_offset);
static inline TsnArr * m_M5_RIPEMD160_get(struct C_M5_RIPEMD160 *this_);
static inline void m_M5_RIPEMD160_roundClean(struct C_M5_RIPEMD160 *this_);
static struct C_Hash_g5 * va_HashMD_g4_update_M5_RIPEMD160(void *o, TsnDyn a0);
static struct S1 * f_M3_createHasher_g2(TsnFn v_hashCons);
static inline struct C_Uint8Array * lam_24(struct Env24 *env, TsnDyn v_msg);
static inline struct C_Hash_g5 * lam_25(struct Env25 *env);
static inline struct C_M5_RIPEMD160 * lam_26(void *env);
static const TsnClass cls_Hash_g5 = { NULL, "Hash", NULL, NULL, { NULL, NULL, NULL, NULL, NULL, NULL } };
static const TsnClass cls_HashMD_g4 = { &cls_Hash_g5, "HashMD", NULL, NULL, { (void *)va_HashMD_g4_update_HashMD_g4, (void *)m_HashMD_g4_digestInto, (void *)m_HashMD_g4_digest, NULL, (void *)m_HashMD_g4__cloneInto, (void *)m_HashMD_g4_clone, NULL, NULL, NULL, NULL } };
static const TsnClass cls_Hash_g3 = { NULL, "Hash", NULL, NULL, { NULL, NULL, NULL, NULL, NULL, NULL } };
static const TsnClass cls_HashMD_g2 = { &cls_Hash_g3, "HashMD", NULL, NULL, { (void *)va_HashMD_g2_update_HashMD_g2, (void *)m_HashMD_g2_digestInto, (void *)m_HashMD_g2_digest, NULL, (void *)m_HashMD_g2__cloneInto, (void *)m_HashMD_g2_clone, NULL, NULL, NULL, NULL } };
static const TsnClass cls_Hash_g1 = { NULL, "Hash", NULL, NULL, { NULL, NULL, NULL, NULL, NULL, NULL } };
static const TsnClass cls_HashMD_g0 = { &cls_Hash_g1, "HashMD", NULL, NULL, { (void *)va_HashMD_g0_update_HashMD_g0, (void *)m_HashMD_g0_digestInto, (void *)m_HashMD_g0_digest, NULL, (void *)m_HashMD_g0__cloneInto, (void *)m_HashMD_g0_clone, NULL, NULL, NULL, NULL } };
static const TsnClass cls_M1_TsnDateFormat = { NULL, "TsnDateFormat", NULL, NULL, { (void *)m_M1_TsnDateFormat___info, (void *)m_M1_TsnDateFormat___zoneId, (void *)m_M1_TsnDateFormat___resolve } };
static const TsnClass cls_M1_DateParser = { NULL, "DateParser", NULL, NULL, { (void *)m_M1_DateParser_reset, (void *)m_M1_DateParser_push, (void *)m_M1_DateParser_tokenize, (void *)m_M1_DateParser_next, (void *)m_M1_DateParser_isNum, (void *)m_M1_DateParser_isFixed, (void *)m_M1_DateParser_num, (void *)m_M1_DateParser_isSym, (void *)m_M1_DateParser_isSign, (void *)m_M1_DateParser_isEnd, (void *)m_M1_DateParser_isZ, (void *)m_M1_DateParser_skipSym, (void *)m_M1_DateParser_millis, (void *)m_M1_DateParser_timeAdd, (void *)m_M1_DateParser_timeAddFinal, (void *)m_M1_DateParser_timeExpects, (void *)m_M1_DateParser_tzSet, (void *)m_M1_DateParser_es5, (void *)m_M1_DateParser_legacy, (void *)m_M1_DateParser_finish } };
static const TsnClass cls_M1_Date = { NULL, "Date", NULL, NULL, { (void *)m_M1_Date_getTime, (void *)m_M1_Date_valueOf, (void *)m_M1_Date_getUTCFullYear, (void *)m_M1_Date_getUTCMonth, (void *)m_M1_Date_getUTCDate, (void *)m_M1_Date_getUTCDay, (void *)m_M1_Date_getUTCHours, (void *)m_M1_Date_getUTCMinutes, (void *)m_M1_Date_getUTCSeconds, (void *)m_M1_Date_getUTCMilliseconds, (void *)m_M1_Date_getFullYear, (void *)m_M1_Date_getMonth, (void *)m_M1_Date_getDate, (void *)m_M1_Date_getDay, (void *)m_M1_Date_getHours, (void *)m_M1_Date_getMinutes, (void *)m_M1_Date_getSeconds, (void *)m_M1_Date_getMilliseconds, (void *)m_M1_Date_getTimezoneOffset, (void *)m_M1_Date_setTime, (void *)m_M1_Date___setClock, (void *)m_M1_Date_setMilliseconds, (void *)m_M1_Date_setUTCMilliseconds, (void *)m_M1_Date_setSeconds, (void *)m_M1_Date_setSeconds__2, (void *)m_M1_Date_setUTCSeconds, (void *)m_M1_Date_setUTCSeconds__2, (void *)m_M1_Date_setMinutes, (void *)m_M1_Date_setMinutes__2, (void *)m_M1_Date_setMinutes__3, (void *)m_M1_Date_setUTCMinutes, (void *)m_M1_Date_setUTCMinutes__2, (void *)m_M1_Date_setUTCMinutes__3, (void *)m_M1_Date_setHours, (void *)m_M1_Date_setHours__2, (void *)m_M1_Date_setHours__3, (void *)m_M1_Date_setHours__4, (void *)m_M1_Date_setUTCHours, (void *)m_M1_Date_setUTCHours__2, (void *)m_M1_Date_setUTCHours__3, (void *)m_M1_Date_setUTCHours__4, (void *)m_M1_Date___setDay, (void *)m_M1_Date_setDate, (void *)m_M1_Date_setUTCDate, (void *)m_M1_Date_setMonth, (void *)m_M1_Date_setMonth__2, (void *)m_M1_Date_setUTCMonth, (void *)m_M1_Date_setUTCMonth__2, (void *)m_M1_Date_setFullYear, (void *)m_M1_Date_setFullYear__2, (void *)m_M1_Date_setFullYear__3, (void *)m_M1_Date_setUTCFullYear, (void *)m_M1_Date_setUTCFullYear__2, (void *)m_M1_Date_setUTCFullYear__3, (void *)m_M1_Date_toISOString, (void *)m_M1_Date_toJSON, (void *)m_M1_Date___json, (void *)m_M1_Date___inspect, (void *)m_M1_Date_toUTCString, (void *)m_M1_Date_toString, (void *)m_M1_Date_toDateString, (void *)m_M1_Date_toTimeString, (void *)m_M1_Date_toLocaleString, (void *)m_M1_Date_toLocaleString__l, (void *)m_M1_Date_toLocaleDateString, (void *)m_M1_Date_toLocaleDateString__l, (void *)m_M1_Date_toLocaleTimeString, (void *)m_M1_Date_toLocaleTimeString__l } };
static const TsnClass cls_M5_SHA1 = { &cls_HashMD_g0, "SHA1", NULL, NULL, { (void *)va_HashMD_g0_update_M5_SHA1, (void *)m_HashMD_g0_digestInto, (void *)m_HashMD_g0_digest, (void *)m_M5_SHA1_destroy, (void *)m_HashMD_g0__cloneInto, (void *)m_HashMD_g0_clone, (void *)m_M5_SHA1_process, (void *)m_M5_SHA1_get, (void *)m_M5_SHA1_set, (void *)m_M5_SHA1_roundClean } };
static const TsnClass cls_Hash_g7 = { NULL, "Hash", NULL, NULL, { NULL, NULL, NULL, NULL, NULL, NULL } };
static const TsnClass cls_Hash_g6 = { NULL, "Hash", NULL, NULL, { NULL, NULL, NULL, NULL, NULL, NULL } };
static const TsnClass cls_M5_MD5 = { &cls_HashMD_g2, "MD5", NULL, NULL, { (void *)va_HashMD_g2_update_M5_MD5, (void *)m_HashMD_g2_digestInto, (void *)m_HashMD_g2_digest, (void *)m_M5_MD5_destroy, (void *)m_HashMD_g2__cloneInto, (void *)m_HashMD_g2_clone, (void *)m_M5_MD5_process, (void *)m_M5_MD5_get, (void *)m_M5_MD5_set, (void *)m_M5_MD5_roundClean } };
static const TsnClass cls_M5_RIPEMD160 = { &cls_HashMD_g4, "RIPEMD160", NULL, NULL, { (void *)va_HashMD_g4_update_M5_RIPEMD160, (void *)m_HashMD_g4_digestInto, (void *)m_HashMD_g4_digest, (void *)m_M5_RIPEMD160_destroy, (void *)m_HashMD_g4__cloneInto, (void *)m_HashMD_g4_clone, (void *)m_M5_RIPEMD160_process, (void *)m_M5_RIPEMD160_get, (void *)m_M5_RIPEMD160_set, (void *)m_M5_RIPEMD160_roundClean } };

static void ctor_HashMD_g4(struct C_HashMD_g4 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE) {
TsnMark tsn_m = tsn_mark();
({ ctor_Hash_g5((struct C_Hash_g5 *)this_); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_blockLen = 0;
this_->f_outputLen = 0;
this_->f_padOffset = 0;
this_->f_isLE = 0;
this_->f_buffer = ((struct C_Uint8Array *){0});
this_->f_view = ((struct C_DataView *){0});
this_->f_finished = false;
this_->f_length = 0.0;
this_->f_pos = 0.0;
this_->f_destroyed = false;
((this_)->f_blockLen = v_blockLen);
((this_)->f_outputLen = v_outputLen);
((this_)->f_padOffset = v_padOffset);
((this_)->f_isLE = v_isLE);
((this_)->f_buffer = ({ struct C_Uint8Array * gx1 = (struct C_Uint8Array *)tsn_ta_new_len(1, v_blockLen); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx1; }));
((this_)->f_view = ({ struct C_DataView * gx2 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)((this_)->f_buffer))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx2; }));
tsn_release(tsn_m);
}

static void m_HashMD_g4_digestInto(struct C_HashMD_g4 *this_, struct C_Uint8Array * v_out) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ f_M3_aoutput(tsn_dyn_obj(v_out), tsn_dyn_obj(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
((this_)->f_finished = true);
struct C_HashMD_g4 * d3 = this_;
struct C_Uint8Array * v_buffer = (d3)->f_buffer;
struct C_DataView * v_view = (d3)->f_view;
double v_blockLen = (d3)->f_blockLen;
bool v_isLE = (d3)->f_isLE;
struct C_HashMD_g4 * d4 = this_;
double v_pos = (d4)->f_pos;
({ TsnView *bv5 = (TsnView *)(v_buffer); double bi5 = (v_pos++); double bd5 = 128.0; tsn_ta_put(bv5, bi5, 1, bd5); });
({ f_M3_clean(({ TsnArr *ra6 = tsn_arr_new(1); TSN_PUSH(ra6, struct C_TypedArray *, ((struct C_TypedArray *)(({ struct C_Uint8Array * gx8 = (struct C_Uint8Array *)({ TsnView * bq7_0 = (TsnView *)((this_)->f_buffer); double bq7_1 = v_pos; double bq7_2 = TSN_UNDEF_NUM; (struct C_Uint8Array *)tsn_ta_subarray(bq7_0, bq7_1, bq7_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx8; })))); ra6; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
if (((this_)->f_padOffset > (v_blockLen - v_pos))) {
{
({ ({ struct C_HashMD_g4 *vo9 = this_; ((void (*)(void *, struct C_DataView *, double))vo9->cls->vt[6])((void *)vo9, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
(v_pos = 0.0);
}
}
{
double v_i = v_pos;
for (; (v_i < v_blockLen); (v_i++)) {
({ TsnView *bv11 = (TsnView *)(v_buffer); double bi11 = v_i; double bd11 = 0.0; tsn_ta_put(bv11, bi11, 1, bd11); });
}
}
({ ({ double sq12 = (v_blockLen - 8.0); f_M4_setBigUint64(v_view, sq12, ({ TsnBig gx13 = tsn_big_from_num(((this_)->f_length * 8.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx13; }), v_isLE); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ ({ struct C_HashMD_g4 *vo14 = this_; ((void (*)(void *, struct C_DataView *, double))vo14->cls->vt[6])((void *)vo14, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
struct C_DataView * v_oview = ({ struct C_DataView * gx15 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(v_out))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx15; });
double v_len = (this_)->f_outputLen;
if (({ double tr_ = tsn_mod(v_len, 4.0); tr_ != 0 && tr_ == tr_; })) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx17 = (struct C_Error *)({ struct C_Error *nw16 = tsn_alloc(1, sizeof(struct C_Error)); nw16->cls = &cls_Error; ctor_Error(nw16, tsn_lit1); nw16; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx17; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
double v_outLen = (v_len / 4.0);
TsnArr * v_state = ({ TsnArr * gx19 = (TsnArr *)({ struct C_HashMD_g4 *vo18 = this_; ((TsnArr * (*)(void *))vo18->cls->vt[7])((void *)vo18); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx19; });
if ((v_outLen > ((double)(v_state)->len))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx21 = (struct C_Error *)({ struct C_Error *nw20 = tsn_alloc(1, sizeof(struct C_Error)); nw20->cls = &cls_Error; ctor_Error(nw20, tsn_lit2); nw20; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx21; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
{
int64_t v_i = 0LL;
for (; (((double)v_i) < v_outLen); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ ({ TsnView * bq23_0 = (TsnView *)(v_oview); double bq23_1 = (4.0 * ((double)v_i)); double bq23_2 = (*(double *)tsn_arr_at_i(v_state, v_i, sizeof(double), tsn_undef_cell_num())); bool bq23_3 = v_isLE; tsn_dv_set(bq23_0, bq23_1, 6, bq23_2, bq23_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
tsn_release(tsn_m);
}

static inline struct C_M5_RIPEMD160 * m_HashMD_g4_clone(struct C_HashMD_g4 *this_) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_RIPEMD160 * tsn_ret = ({ struct C_M5_RIPEMD160 * gx25 = (struct C_M5_RIPEMD160 *)m_HashMD_g4__cloneInto((struct C_HashMD_g4 *)(this_), ((struct C_M5_RIPEMD160 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } gx25; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_HashMD_g4 * m_HashMD_g4_update(struct C_HashMD_g4 *this_, TsnDyn v_data) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
(v_data = tsn_dyn_obj(({ struct C_Uint8Array * gx26 = (struct C_Uint8Array *)f_M3_toBytes(v_data); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } gx26; })));
({ f_M3_abytes(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")), ({ TsnArr *ra27 = tsn_arr_new(1); ra27; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
struct C_HashMD_g4 * d28 = this_;
struct C_DataView * v_view = (d28)->f_view;
struct C_Uint8Array * v_buffer = (d28)->f_buffer;
double v_blockLen = (d28)->f_blockLen;
int64_t v_len = ((int64_t)((((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length));
{
double v_pos = 0.0;
for (; (v_pos < ((double)v_len)); ) {
{
double v_take = tsn_min((v_blockLen - (this_)->f_pos), (((double)v_len) - v_pos));
if ((v_take == v_blockLen)) {
{
struct C_DataView * v_dataView = ({ struct C_DataView * gx30 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } gx30; });
{
for (; (v_blockLen <= (((double)v_len) - v_pos)); (v_pos += v_blockLen)) {
({ ({ struct C_HashMD_g4 *vo32 = this_; ((void (*)(void *, struct C_DataView *, double))vo32->cls->vt[6])((void *)vo32, v_dataView, v_pos); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
}
}
continue;
}
}
({ ({ struct C_Uint8Array * sq36 = ({ struct C_Uint8Array * gx35 = (struct C_Uint8Array *)({ TsnView * bq34_0 = (TsnView *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))); double bq34_1 = v_pos; double bq34_2 = (v_pos + v_take); (struct C_Uint8Array *)tsn_ta_subarray(bq34_0, bq34_1, bq34_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } gx35; }); ({ TsnView * bq33_0 = (TsnView *)(v_buffer); TsnView * bq33_1 = (TsnView *)(sq36); double bq33_2 = (this_)->f_pos; tsn_ta_set_view(bq33_0, bq33_1, bq33_2); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
((this_)->f_pos += v_take);
(v_pos += v_take);
if (((this_)->f_pos == v_blockLen)) {
{
({ ({ struct C_HashMD_g4 *vo37 = this_; ((void (*)(void *, struct C_DataView *, double))vo37->cls->vt[6])((void *)vo37, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
((this_)->f_pos = 0.0);
}
}
}
}
}
((this_)->f_length += (((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length);
({ ({ struct C_HashMD_g4 *vo38 = this_; ((void (*)(void *))vo38->cls->vt[9])((void *)vo38); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g4 *){0}; } });
{ struct C_HashMD_g4 * tsn_ret = this_; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * m_HashMD_g4_digest(struct C_HashMD_g4 *this_) {
TsnMark tsn_m = tsn_mark();
struct C_HashMD_g4 * d39 = this_;
struct C_Uint8Array * v_buffer = (d39)->f_buffer;
double v_outputLen = (d39)->f_outputLen;
({ m_HashMD_g4_digestInto((struct C_HashMD_g4 *)(this_), v_buffer); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
struct C_Uint8Array * v_res = ({ struct C_Uint8Array * gx41 = (struct C_Uint8Array *)({ TsnView * bq40_0 = (TsnView *)(v_buffer); double bq40_1 = 0.0; double bq40_2 = v_outputLen; (struct C_Uint8Array *)tsn_ta_slice(bq40_0, bq40_1, bq40_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx41; });
({ ({ struct C_HashMD_g4 *vo42 = this_; ((void (*)(void *))vo42->cls->vt[3])((void *)vo42); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
{ struct C_Uint8Array * tsn_ret = v_res; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M5_RIPEMD160 * m_HashMD_g4__cloneInto(struct C_HashMD_g4 *this_, struct C_M5_RIPEMD160 * v_to) {
TsnMark tsn_m = tsn_mark();
({ if (!({ struct C_M5_RIPEMD160 * to_ = v_to; !tsn_nil_ptr(to_) && ((to_) != NULL); })) v_to = ((struct C_M5_RIPEMD160 *)((({ struct C_HashMD_g4 * gx44 = (struct C_HashMD_g4 *)({ const TsnClass *nc43 = (this_)->cls; void *nr43 = NULL; if (tsn_cls_same(nc43, &cls_M5_RIPEMD160)) { struct C_M5_RIPEMD160 *nw43 = tsn_alloc(1, sizeof(struct C_M5_RIPEMD160)); nw43->cls = nc43; ctor_M5_RIPEMD160(nw43); nr43 = nw43; } else abort(); (struct C_HashMD_g4 *)nr43; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } gx44; })))); v_to; });
({ ({ struct C_M5_RIPEMD160 * sq45 = v_to; ({ TsnArr * sph48 = ({ TsnArr * gx47 = (TsnArr *)({ struct C_HashMD_g4 *vo46 = this_; ((TsnArr * (*)(void *))vo46->cls->vt[7])((void *)vo46); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } gx47; }); m_M5_RIPEMD160_set((struct C_M5_RIPEMD160 *)(sq45), (*(double *)tsn_arr_at(sph48, 0, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph48, 1, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph48, 2, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph48, 3, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph48, 4, sizeof(double), tsn_undef_cell_num()))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } });
struct C_HashMD_g4 * d54 = this_;
double v_blockLen = (d54)->f_blockLen;
struct C_Uint8Array * v_buffer = (d54)->f_buffer;
double v_length = (d54)->f_length;
bool v_finished = (d54)->f_finished;
bool v_destroyed = (d54)->f_destroyed;
double v_pos = (d54)->f_pos;
((v_to)->f_destroyed = v_destroyed);
((v_to)->f_finished = v_finished);
((v_to)->f_length = v_length);
((v_to)->f_pos = v_pos);
if (({ double tr_ = tsn_mod(v_length, v_blockLen); tr_ != 0 && tr_ == tr_; })) {
({ ({ TsnView * bq55_0 = (TsnView *)((v_to)->f_buffer); TsnView * bq55_1 = (TsnView *)(v_buffer); double bq55_2 = TSN_UNDEF_NUM; tsn_ta_set_view(bq55_0, bq55_1, bq55_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } });
}
{ struct C_M5_RIPEMD160 * tsn_ret = v_to; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Hash_g5 * va_HashMD_g4_update_HashMD_g4(void *o, TsnDyn a0) { return ((struct C_Hash_g5 *)(m_HashMD_g4_update((struct C_HashMD_g4 *)o, a0))); }
static void ctor_Hash_g5(struct C_Hash_g5 *this_) {
this_->f_blockLen = 0;
this_->f_outputLen = 0;
}

static void ctor_HashMD_g2(struct C_HashMD_g2 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE) {
TsnMark tsn_m = tsn_mark();
({ ctor_Hash_g3((struct C_Hash_g3 *)this_); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_blockLen = 0;
this_->f_outputLen = 0;
this_->f_padOffset = 0;
this_->f_isLE = 0;
this_->f_buffer = ((struct C_Uint8Array *){0});
this_->f_view = ((struct C_DataView *){0});
this_->f_finished = false;
this_->f_length = 0.0;
this_->f_pos = 0.0;
this_->f_destroyed = false;
((this_)->f_blockLen = v_blockLen);
((this_)->f_outputLen = v_outputLen);
((this_)->f_padOffset = v_padOffset);
((this_)->f_isLE = v_isLE);
((this_)->f_buffer = ({ struct C_Uint8Array * gx56 = (struct C_Uint8Array *)tsn_ta_new_len(1, v_blockLen); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx56; }));
((this_)->f_view = ({ struct C_DataView * gx57 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)((this_)->f_buffer))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx57; }));
tsn_release(tsn_m);
}

static void m_HashMD_g2_digestInto(struct C_HashMD_g2 *this_, struct C_Uint8Array * v_out) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ f_M3_aoutput(tsn_dyn_obj(v_out), tsn_dyn_obj(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
((this_)->f_finished = true);
struct C_HashMD_g2 * d58 = this_;
struct C_Uint8Array * v_buffer = (d58)->f_buffer;
struct C_DataView * v_view = (d58)->f_view;
double v_blockLen = (d58)->f_blockLen;
bool v_isLE = (d58)->f_isLE;
struct C_HashMD_g2 * d59 = this_;
double v_pos = (d59)->f_pos;
({ TsnView *bv60 = (TsnView *)(v_buffer); double bi60 = (v_pos++); double bd60 = 128.0; tsn_ta_put(bv60, bi60, 1, bd60); });
({ f_M3_clean(({ TsnArr *ra61 = tsn_arr_new(1); TSN_PUSH(ra61, struct C_TypedArray *, ((struct C_TypedArray *)(({ struct C_Uint8Array * gx63 = (struct C_Uint8Array *)({ TsnView * bq62_0 = (TsnView *)((this_)->f_buffer); double bq62_1 = v_pos; double bq62_2 = TSN_UNDEF_NUM; (struct C_Uint8Array *)tsn_ta_subarray(bq62_0, bq62_1, bq62_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx63; })))); ra61; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
if (((this_)->f_padOffset > (v_blockLen - v_pos))) {
{
({ ({ struct C_HashMD_g2 *vo64 = this_; ((void (*)(void *, struct C_DataView *, double))vo64->cls->vt[6])((void *)vo64, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
(v_pos = 0.0);
}
}
{
double v_i = v_pos;
for (; (v_i < v_blockLen); (v_i++)) {
({ TsnView *bv66 = (TsnView *)(v_buffer); double bi66 = v_i; double bd66 = 0.0; tsn_ta_put(bv66, bi66, 1, bd66); });
}
}
({ ({ double sq67 = (v_blockLen - 8.0); f_M4_setBigUint64(v_view, sq67, ({ TsnBig gx68 = tsn_big_from_num(((this_)->f_length * 8.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx68; }), v_isLE); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ ({ struct C_HashMD_g2 *vo69 = this_; ((void (*)(void *, struct C_DataView *, double))vo69->cls->vt[6])((void *)vo69, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
struct C_DataView * v_oview = ({ struct C_DataView * gx70 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(v_out))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx70; });
double v_len = (this_)->f_outputLen;
if (({ double tr_ = tsn_mod(v_len, 4.0); tr_ != 0 && tr_ == tr_; })) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx72 = (struct C_Error *)({ struct C_Error *nw71 = tsn_alloc(1, sizeof(struct C_Error)); nw71->cls = &cls_Error; ctor_Error(nw71, tsn_lit1); nw71; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx72; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
double v_outLen = (v_len / 4.0);
TsnArr * v_state = ({ TsnArr * gx74 = (TsnArr *)({ struct C_HashMD_g2 *vo73 = this_; ((TsnArr * (*)(void *))vo73->cls->vt[7])((void *)vo73); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx74; });
if ((v_outLen > ((double)(v_state)->len))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx76 = (struct C_Error *)({ struct C_Error *nw75 = tsn_alloc(1, sizeof(struct C_Error)); nw75->cls = &cls_Error; ctor_Error(nw75, tsn_lit2); nw75; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx76; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
{
int64_t v_i = 0LL;
for (; (((double)v_i) < v_outLen); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ ({ TsnView * bq78_0 = (TsnView *)(v_oview); double bq78_1 = (4.0 * ((double)v_i)); double bq78_2 = (*(double *)tsn_arr_at_i(v_state, v_i, sizeof(double), tsn_undef_cell_num())); bool bq78_3 = v_isLE; tsn_dv_set(bq78_0, bq78_1, 6, bq78_2, bq78_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
tsn_release(tsn_m);
}

static inline struct C_M5_MD5 * m_HashMD_g2_clone(struct C_HashMD_g2 *this_) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_MD5 * tsn_ret = ({ struct C_M5_MD5 * gx80 = (struct C_M5_MD5 *)m_HashMD_g2__cloneInto((struct C_HashMD_g2 *)(this_), ((struct C_M5_MD5 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } gx80; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_HashMD_g2 * m_HashMD_g2_update(struct C_HashMD_g2 *this_, TsnDyn v_data) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
(v_data = tsn_dyn_obj(({ struct C_Uint8Array * gx81 = (struct C_Uint8Array *)f_M3_toBytes(v_data); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } gx81; })));
({ f_M3_abytes(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")), ({ TsnArr *ra82 = tsn_arr_new(1); ra82; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
struct C_HashMD_g2 * d83 = this_;
struct C_DataView * v_view = (d83)->f_view;
struct C_Uint8Array * v_buffer = (d83)->f_buffer;
double v_blockLen = (d83)->f_blockLen;
int64_t v_len = ((int64_t)((((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length));
{
double v_pos = 0.0;
for (; (v_pos < ((double)v_len)); ) {
{
double v_take = tsn_min((v_blockLen - (this_)->f_pos), (((double)v_len) - v_pos));
if ((v_take == v_blockLen)) {
{
struct C_DataView * v_dataView = ({ struct C_DataView * gx85 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } gx85; });
{
for (; (v_blockLen <= (((double)v_len) - v_pos)); (v_pos += v_blockLen)) {
({ ({ struct C_HashMD_g2 *vo87 = this_; ((void (*)(void *, struct C_DataView *, double))vo87->cls->vt[6])((void *)vo87, v_dataView, v_pos); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
}
}
continue;
}
}
({ ({ struct C_Uint8Array * sq91 = ({ struct C_Uint8Array * gx90 = (struct C_Uint8Array *)({ TsnView * bq89_0 = (TsnView *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))); double bq89_1 = v_pos; double bq89_2 = (v_pos + v_take); (struct C_Uint8Array *)tsn_ta_subarray(bq89_0, bq89_1, bq89_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } gx90; }); ({ TsnView * bq88_0 = (TsnView *)(v_buffer); TsnView * bq88_1 = (TsnView *)(sq91); double bq88_2 = (this_)->f_pos; tsn_ta_set_view(bq88_0, bq88_1, bq88_2); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
((this_)->f_pos += v_take);
(v_pos += v_take);
if (((this_)->f_pos == v_blockLen)) {
{
({ ({ struct C_HashMD_g2 *vo92 = this_; ((void (*)(void *, struct C_DataView *, double))vo92->cls->vt[6])((void *)vo92, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
((this_)->f_pos = 0.0);
}
}
}
}
}
((this_)->f_length += (((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length);
({ ({ struct C_HashMD_g2 *vo93 = this_; ((void (*)(void *))vo93->cls->vt[9])((void *)vo93); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g2 *){0}; } });
{ struct C_HashMD_g2 * tsn_ret = this_; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * m_HashMD_g2_digest(struct C_HashMD_g2 *this_) {
TsnMark tsn_m = tsn_mark();
struct C_HashMD_g2 * d94 = this_;
struct C_Uint8Array * v_buffer = (d94)->f_buffer;
double v_outputLen = (d94)->f_outputLen;
({ m_HashMD_g2_digestInto((struct C_HashMD_g2 *)(this_), v_buffer); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
struct C_Uint8Array * v_res = ({ struct C_Uint8Array * gx96 = (struct C_Uint8Array *)({ TsnView * bq95_0 = (TsnView *)(v_buffer); double bq95_1 = 0.0; double bq95_2 = v_outputLen; (struct C_Uint8Array *)tsn_ta_slice(bq95_0, bq95_1, bq95_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx96; });
({ ({ struct C_HashMD_g2 *vo97 = this_; ((void (*)(void *))vo97->cls->vt[3])((void *)vo97); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
{ struct C_Uint8Array * tsn_ret = v_res; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M5_MD5 * m_HashMD_g2__cloneInto(struct C_HashMD_g2 *this_, struct C_M5_MD5 * v_to) {
TsnMark tsn_m = tsn_mark();
({ if (!({ struct C_M5_MD5 * to_ = v_to; !tsn_nil_ptr(to_) && ((to_) != NULL); })) v_to = ((struct C_M5_MD5 *)((({ struct C_HashMD_g2 * gx99 = (struct C_HashMD_g2 *)({ const TsnClass *nc98 = (this_)->cls; void *nr98 = NULL; if (tsn_cls_same(nc98, &cls_M5_MD5)) { struct C_M5_MD5 *nw98 = tsn_alloc(1, sizeof(struct C_M5_MD5)); nw98->cls = nc98; ctor_M5_MD5(nw98); nr98 = nw98; } else abort(); (struct C_HashMD_g2 *)nr98; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } gx99; })))); v_to; });
({ ({ struct C_M5_MD5 * sq100 = v_to; ({ TsnArr * sph103 = ({ TsnArr * gx102 = (TsnArr *)({ struct C_HashMD_g2 *vo101 = this_; ((TsnArr * (*)(void *))vo101->cls->vt[7])((void *)vo101); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } gx102; }); m_M5_MD5_set((struct C_M5_MD5 *)(sq100), (*(double *)tsn_arr_at(sph103, 0, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph103, 1, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph103, 2, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph103, 3, sizeof(double), tsn_undef_cell_num()))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } });
struct C_HashMD_g2 * d108 = this_;
double v_blockLen = (d108)->f_blockLen;
struct C_Uint8Array * v_buffer = (d108)->f_buffer;
double v_length = (d108)->f_length;
bool v_finished = (d108)->f_finished;
bool v_destroyed = (d108)->f_destroyed;
double v_pos = (d108)->f_pos;
((v_to)->f_destroyed = v_destroyed);
((v_to)->f_finished = v_finished);
((v_to)->f_length = v_length);
((v_to)->f_pos = v_pos);
if (({ double tr_ = tsn_mod(v_length, v_blockLen); tr_ != 0 && tr_ == tr_; })) {
({ ({ TsnView * bq109_0 = (TsnView *)((v_to)->f_buffer); TsnView * bq109_1 = (TsnView *)(v_buffer); double bq109_2 = TSN_UNDEF_NUM; tsn_ta_set_view(bq109_0, bq109_1, bq109_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } });
}
{ struct C_M5_MD5 * tsn_ret = v_to; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Hash_g3 * va_HashMD_g2_update_HashMD_g2(void *o, TsnDyn a0) { return ((struct C_Hash_g3 *)(m_HashMD_g2_update((struct C_HashMD_g2 *)o, a0))); }
static void ctor_Hash_g3(struct C_Hash_g3 *this_) {
this_->f_blockLen = 0;
this_->f_outputLen = 0;
}

static void ctor_HashMD_g0(struct C_HashMD_g0 *this_, double v_blockLen, double v_outputLen, double v_padOffset, bool v_isLE) {
TsnMark tsn_m = tsn_mark();
({ ctor_Hash_g1((struct C_Hash_g1 *)this_); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_blockLen = 0;
this_->f_outputLen = 0;
this_->f_padOffset = 0;
this_->f_isLE = 0;
this_->f_buffer = ((struct C_Uint8Array *){0});
this_->f_view = ((struct C_DataView *){0});
this_->f_finished = false;
this_->f_length = 0.0;
this_->f_pos = 0.0;
this_->f_destroyed = false;
((this_)->f_blockLen = v_blockLen);
((this_)->f_outputLen = v_outputLen);
((this_)->f_padOffset = v_padOffset);
((this_)->f_isLE = v_isLE);
((this_)->f_buffer = ({ struct C_Uint8Array * gx110 = (struct C_Uint8Array *)tsn_ta_new_len(1, v_blockLen); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx110; }));
((this_)->f_view = ({ struct C_DataView * gx111 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)((this_)->f_buffer))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx111; }));
tsn_release(tsn_m);
}

static void m_HashMD_g0_digestInto(struct C_HashMD_g0 *this_, struct C_Uint8Array * v_out) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ f_M3_aoutput(tsn_dyn_obj(v_out), tsn_dyn_obj(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
((this_)->f_finished = true);
struct C_HashMD_g0 * d112 = this_;
struct C_Uint8Array * v_buffer = (d112)->f_buffer;
struct C_DataView * v_view = (d112)->f_view;
double v_blockLen = (d112)->f_blockLen;
bool v_isLE = (d112)->f_isLE;
struct C_HashMD_g0 * d113 = this_;
double v_pos = (d113)->f_pos;
({ TsnView *bv114 = (TsnView *)(v_buffer); double bi114 = (v_pos++); double bd114 = 128.0; tsn_ta_put(bv114, bi114, 1, bd114); });
({ f_M3_clean(({ TsnArr *ra115 = tsn_arr_new(1); TSN_PUSH(ra115, struct C_TypedArray *, ((struct C_TypedArray *)(({ struct C_Uint8Array * gx117 = (struct C_Uint8Array *)({ TsnView * bq116_0 = (TsnView *)((this_)->f_buffer); double bq116_1 = v_pos; double bq116_2 = TSN_UNDEF_NUM; (struct C_Uint8Array *)tsn_ta_subarray(bq116_0, bq116_1, bq116_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx117; })))); ra115; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
if (((this_)->f_padOffset > (v_blockLen - v_pos))) {
{
({ ({ struct C_HashMD_g0 *vo118 = this_; ((void (*)(void *, struct C_DataView *, double))vo118->cls->vt[6])((void *)vo118, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
(v_pos = 0.0);
}
}
{
double v_i = v_pos;
for (; (v_i < v_blockLen); (v_i++)) {
({ TsnView *bv120 = (TsnView *)(v_buffer); double bi120 = v_i; double bd120 = 0.0; tsn_ta_put(bv120, bi120, 1, bd120); });
}
}
({ ({ double sq121 = (v_blockLen - 8.0); f_M4_setBigUint64(v_view, sq121, ({ TsnBig gx122 = tsn_big_from_num(((this_)->f_length * 8.0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx122; }), v_isLE); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ ({ struct C_HashMD_g0 *vo123 = this_; ((void (*)(void *, struct C_DataView *, double))vo123->cls->vt[6])((void *)vo123, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
struct C_DataView * v_oview = ({ struct C_DataView * gx124 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(v_out))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx124; });
double v_len = (this_)->f_outputLen;
if (({ double tr_ = tsn_mod(v_len, 4.0); tr_ != 0 && tr_ == tr_; })) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx126 = (struct C_Error *)({ struct C_Error *nw125 = tsn_alloc(1, sizeof(struct C_Error)); nw125->cls = &cls_Error; ctor_Error(nw125, tsn_lit1); nw125; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx126; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
double v_outLen = (v_len / 4.0);
TsnArr * v_state = ({ TsnArr * gx128 = (TsnArr *)({ struct C_HashMD_g0 *vo127 = this_; ((TsnArr * (*)(void *))vo127->cls->vt[7])((void *)vo127); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx128; });
if ((v_outLen > ((double)(v_state)->len))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx130 = (struct C_Error *)({ struct C_Error *nw129 = tsn_alloc(1, sizeof(struct C_Error)); nw129->cls = &cls_Error; ctor_Error(nw129, tsn_lit2); nw129; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx130; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
{
int64_t v_i = 0LL;
for (; (((double)v_i) < v_outLen); ((double)(v_i += (v_i < 9007199254740992LL)))) {
({ ({ TsnView * bq132_0 = (TsnView *)(v_oview); double bq132_1 = (4.0 * ((double)v_i)); double bq132_2 = (*(double *)tsn_arr_at_i(v_state, v_i, sizeof(double), tsn_undef_cell_num())); bool bq132_3 = v_isLE; tsn_dv_set(bq132_0, bq132_1, 6, bq132_2, bq132_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
}
tsn_release(tsn_m);
}

static inline struct C_M5_SHA1 * m_HashMD_g0_clone(struct C_HashMD_g0 *this_) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_SHA1 * tsn_ret = ({ struct C_M5_SHA1 * gx134 = (struct C_M5_SHA1 *)m_HashMD_g0__cloneInto((struct C_HashMD_g0 *)(this_), ((struct C_M5_SHA1 *)0)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } gx134; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_HashMD_g0 * m_HashMD_g0_update(struct C_HashMD_g0 *this_, TsnDyn v_data) {
TsnMark tsn_m = tsn_mark();
({ f_M3_aexists(tsn_dyn_obj(this_), ((uint8_t)2)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
(v_data = tsn_dyn_obj(({ struct C_Uint8Array * gx135 = (struct C_Uint8Array *)f_M3_toBytes(v_data); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } gx135; })));
({ f_M3_abytes(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")), ({ TsnArr *ra136 = tsn_arr_new(1); ra136; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
struct C_HashMD_g0 * d137 = this_;
struct C_DataView * v_view = (d137)->f_view;
struct C_Uint8Array * v_buffer = (d137)->f_buffer;
double v_blockLen = (d137)->f_blockLen;
int64_t v_len = ((int64_t)((((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length));
{
double v_pos = 0.0;
for (; (v_pos < ((double)v_len)); ) {
{
double v_take = tsn_min((v_blockLen - (this_)->f_pos), (((double)v_len) - v_pos));
if ((v_take == v_blockLen)) {
{
struct C_DataView * v_dataView = ({ struct C_DataView * gx139 = (struct C_DataView *)f_M3_createView(((struct C_TypedArray *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } gx139; });
{
for (; (v_blockLen <= (((double)v_len) - v_pos)); (v_pos += v_blockLen)) {
({ ({ struct C_HashMD_g0 *vo141 = this_; ((void (*)(void *, struct C_DataView *, double))vo141->cls->vt[6])((void *)vo141, v_dataView, v_pos); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
}
}
continue;
}
}
({ ({ struct C_Uint8Array * sq145 = ({ struct C_Uint8Array * gx144 = (struct C_Uint8Array *)({ TsnView * bq143_0 = (TsnView *)(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例"))); double bq143_1 = v_pos; double bq143_2 = (v_pos + v_take); (struct C_Uint8Array *)tsn_ta_subarray(bq143_0, bq143_1, bq143_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } gx144; }); ({ TsnView * bq142_0 = (TsnView *)(v_buffer); TsnView * bq142_1 = (TsnView *)(sq145); double bq142_2 = (this_)->f_pos; tsn_ta_set_view(bq142_0, bq142_1, bq142_2); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
((this_)->f_pos += v_take);
(v_pos += v_take);
if (((this_)->f_pos == v_blockLen)) {
{
({ ({ struct C_HashMD_g0 *vo146 = this_; ((void (*)(void *, struct C_DataView *, double))vo146->cls->vt[6])((void *)vo146, v_view, 0.0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
((this_)->f_pos = 0.0);
}
}
}
}
}
((this_)->f_length += (((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")))->f_length);
({ ({ struct C_HashMD_g0 *vo147 = this_; ((void (*)(void *))vo147->cls->vt[9])((void *)vo147); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_HashMD_g0 *){0}; } });
{ struct C_HashMD_g0 * tsn_ret = this_; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * m_HashMD_g0_digest(struct C_HashMD_g0 *this_) {
TsnMark tsn_m = tsn_mark();
struct C_HashMD_g0 * d148 = this_;
struct C_Uint8Array * v_buffer = (d148)->f_buffer;
double v_outputLen = (d148)->f_outputLen;
({ m_HashMD_g0_digestInto((struct C_HashMD_g0 *)(this_), v_buffer); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
struct C_Uint8Array * v_res = ({ struct C_Uint8Array * gx150 = (struct C_Uint8Array *)({ TsnView * bq149_0 = (TsnView *)(v_buffer); double bq149_1 = 0.0; double bq149_2 = v_outputLen; (struct C_Uint8Array *)tsn_ta_slice(bq149_0, bq149_1, bq149_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx150; });
({ ({ struct C_HashMD_g0 *vo151 = this_; ((void (*)(void *))vo151->cls->vt[3])((void *)vo151); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } });
{ struct C_Uint8Array * tsn_ret = v_res; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M5_SHA1 * m_HashMD_g0__cloneInto(struct C_HashMD_g0 *this_, struct C_M5_SHA1 * v_to) {
TsnMark tsn_m = tsn_mark();
({ if (!({ struct C_M5_SHA1 * to_ = v_to; !tsn_nil_ptr(to_) && ((to_) != NULL); })) v_to = ((struct C_M5_SHA1 *)((({ struct C_HashMD_g0 * gx153 = (struct C_HashMD_g0 *)({ const TsnClass *nc152 = (this_)->cls; void *nr152 = NULL; if (tsn_cls_same(nc152, &cls_M5_SHA1)) { struct C_M5_SHA1 *nw152 = tsn_alloc(1, sizeof(struct C_M5_SHA1)); nw152->cls = nc152; ctor_M5_SHA1(nw152); nr152 = nw152; } else abort(); (struct C_HashMD_g0 *)nr152; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } gx153; })))); v_to; });
({ ({ struct C_M5_SHA1 * sq154 = v_to; ({ TsnArr * sph157 = ({ TsnArr * gx156 = (TsnArr *)({ struct C_HashMD_g0 *vo155 = this_; ((TsnArr * (*)(void *))vo155->cls->vt[7])((void *)vo155); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } gx156; }); m_M5_SHA1_set((struct C_M5_SHA1 *)(sq154), (*(double *)tsn_arr_at(sph157, 0, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph157, 1, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph157, 2, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph157, 3, sizeof(double), tsn_undef_cell_num())), (*(double *)tsn_arr_at(sph157, 4, sizeof(double), tsn_undef_cell_num()))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } });
struct C_HashMD_g0 * d163 = this_;
double v_blockLen = (d163)->f_blockLen;
struct C_Uint8Array * v_buffer = (d163)->f_buffer;
double v_length = (d163)->f_length;
bool v_finished = (d163)->f_finished;
bool v_destroyed = (d163)->f_destroyed;
double v_pos = (d163)->f_pos;
((v_to)->f_destroyed = v_destroyed);
((v_to)->f_finished = v_finished);
((v_to)->f_length = v_length);
((v_to)->f_pos = v_pos);
if (({ double tr_ = tsn_mod(v_length, v_blockLen); tr_ != 0 && tr_ == tr_; })) {
({ ({ TsnView * bq164_0 = (TsnView *)((v_to)->f_buffer); TsnView * bq164_1 = (TsnView *)(v_buffer); double bq164_2 = TSN_UNDEF_NUM; tsn_ta_set_view(bq164_0, bq164_1, bq164_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } });
}
{ struct C_M5_SHA1 * tsn_ret = v_to; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Hash_g1 * va_HashMD_g0_update_HashMD_g0(void *o, TsnDyn a0) { return ((struct C_Hash_g1 *)(m_HashMD_g0_update((struct C_HashMD_g0 *)o, a0))); }
static void ctor_Hash_g1(struct C_Hash_g1 *this_) {
this_->f_blockLen = 0;
this_->f_outputLen = 0;
}

static inline double f_M1_toInt(double v_x) {
if ((v_x != v_x)) {
{ double tsn_ret = 0.0; return tsn_ret; }
}
{ double tsn_ret = (tsn_trunc(v_x) + 0.0); return tsn_ret; }
abort();
}

static inline double f_M1_timeClip(double v_t) {
if ((!((v_t >= (-((double)v_M1_MAX_TIME))) && (v_t <= ((double)v_M1_MAX_TIME))))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = (tsn_trunc(v_t) + 0.0); return tsn_ret; }
abort();
}

static inline bool f_M1_isLeap(double v_y) {
{ bool tsn_ret = ((tsn_mod(v_y, 4.0) == 0.0) && (((tsn_mod(v_y, 100.0) != 0.0) || (tsn_mod(v_y, 400.0) == 0.0)))); return tsn_ret; }
abort();
}

static double f_M1_daysFromYearMonth(double v_y, double v_m) {
double v_yd = (v_y + 399999.0);
int32_t v_base = 146816162LL;
double v_d = (((((365.0 * v_yd) + tsn_trunc((v_yd / 4.0))) - tsn_trunc((v_yd / 100.0))) + tsn_trunc((v_yd / 400.0))) - ((double)v_base));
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
double v_y = tsn_trunc(v_year);
double v_m = tsn_trunc(v_month);
int64_t vi_m = tsn_d2s(v_m);
(v_y += tsn_trunc((v_m / 12.0)));
({ int gok171 = 1; uint64_t gbad171 = 0;
int64_t g173 = vi_m; gbad171 |= (uint64_t)g173 + 9007199254740991ULL;
int64_t g174 = 12LL;
gok171 &= (gbad171 >> 54) == 0; int64_t g172 = (gok171 && g174 != 0) ? g173 % g174 : 0; gok171 &= (g173 >= 0) | (g172 != 0);
if (TSN_RARE(!gok171 | ((gbad171 >> 54) != 0))) { (v_m = tsn_mod(v_m, 12.0)); vi_m = tsn_d2s(v_m); } else { v_m = (double)g172; vi_m = g172; } });
if ((v_m < 0.0)) {
{
({ (v_m += 12.0); vi_m = tsn_sh_add(vi_m, 12LL, v_m); });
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
double v_era = tsn_floor((v_z / 146097.0));
double v_doe = (v_z - (v_era * 146097.0));
double v_yoe = tsn_floor((((((v_doe - tsn_floor((v_doe / 1460.0))) + tsn_floor((v_doe / 36524.0))) - tsn_floor((v_doe / 146096.0)))) / 365.0));
double v_doy = (v_doe - ((((365.0 * v_yoe) + tsn_floor((v_yoe / 4.0))) - tsn_floor((v_yoe / 100.0)))));
double v_mp = tsn_floor(((((5.0 * v_doy) + 2.0)) / 153.0));
(v_M1_cd = ((v_doy - tsn_floor(((((153.0 * v_mp) + 2.0)) / 5.0))) + 1.0));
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
double v_sec = tsn_floor((v_c / 1000.0));
if ((v_sec != v_M1_offSec)) {
{
(v_M1_offVal = (({ double gx175 = __tsn_tz_offset(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx175; }) * 1000.0));
(v_M1_offSec = v_sec);
}
}
{ double tsn_ret = v_M1_offVal; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double f_M1_toLocal(double v_t) {
{ double tsn_ret = (v_t + ({ double gx176 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx176; })); return tsn_ret; }
abort();
}

static double f_M1_toUtc(double v_tl) {
double v_a = ({ double gx177 = f_M1_offsetAt((v_tl - ((double)v_M1_MS_DAY))); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx177; });
double v_b = ({ double gx178 = f_M1_offsetAt((v_tl + ((double)v_M1_MS_DAY))); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx178; });
double v_u1 = (v_tl - v_a);
if ((v_a == v_b)) {
{ double tsn_ret = v_u1; return tsn_ret; }
}
if ((({ double gx179 = f_M1_offsetAt(v_u1); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx179; }) == v_a)) {
{ double tsn_ret = v_u1; return tsn_ret; }
}
double v_u2 = (v_tl - v_b);
if ((({ double gx180 = f_M1_offsetAt(v_u2); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx180; }) == v_b)) {
{ double tsn_ret = v_u2; return tsn_ret; }
}
{ double tsn_ret = v_u1; return tsn_ret; }
abort();
}

static inline double f_M1_localToTime(double v_tl) {
if ((!((v_tl >= (-((double)v_M1_MAX_LOCAL))) && (v_tl <= ((double)v_M1_MAX_LOCAL))))) {
{ double tsn_ret = NAN; return tsn_ret; }
}
{ double tsn_ret = f_M1_timeClip(({ double gx181 = f_M1_toUtc(tsn_trunc(v_tl)); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx181; })); return tsn_ret; }
abort();
}

static double f_M1_equivalentTime(double v_t) {
double v_days = tsn_floor((v_t / ((double)v_M1_MS_DAY)));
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
(v_M1_tzNames = ({ TsnArr * gx183 = (TsnArr *)__tsn_tz_names(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx183; }));
(v_M1_tzNameFrom = ({ double gx184 = __tsn_tz_name_from(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx184; }));
(v_M1_tzNamesLoaded = true);
}
}
double v_q = v_t;
if (((v_q < 0.0) || (v_q > 2147483647000.0))) {
(v_q = f_M1_equivalentTime(v_q));
}
double v_sec = tsn_floor((v_q / 1000.0));
if ((v_sec < v_M1_tzNameFrom)) {
({ __tsn_unsupported(tsn_lit26); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
TsnStr v_name = ((((int64_t)(v_M1_tzNames)->len) < 2LL) ? tsn_lit27 : (({ bool gx185 = __tsn_tz_isdst(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx185; }) ? (*(TsnStr *)tsn_arr_at_i(v_M1_tzNames, 1LL, sizeof(TsnStr), tsn_undef_cell_str())) : (*(TsnStr *)tsn_arr_at_i(v_M1_tzNames, 0LL, sizeof(TsnStr), tsn_undef_cell_str()))));
if ((tsn_s_length_i(v_name) == 0LL)) {
({ __tsn_unsupported(tsn_lit28); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = v_name; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnStr f_M1_pad2(double v_n) {
{ TsnStr tsn_ret = ((v_n < 10.0) ? tsn_concat_sn(tsn_lit29, v_n) : tsn_concat_sn(tsn_lit27, v_n)); return tsn_ret; }
abort();
}

static inline TsnStr f_M1_pad3(double v_n) {
{ TsnStr tsn_ret = ((v_n < 10.0) ? tsn_concat_sn(tsn_lit30, v_n) : ((v_n < 100.0) ? tsn_concat_sn(tsn_lit29, v_n) : tsn_concat_sn(tsn_lit27, v_n))); return tsn_ret; }
abort();
}

static TsnStr f_M1_padN(double v_n, double v_width) {
TsnStr v_s = tsn_concat_sn(tsn_lit27, v_n);
while ((tsn_s_length(v_s) < v_width)) {
(v_s = tsn_concat(tsn_lit29, v_s));
}
{ TsnStr tsn_ret = v_s; return tsn_ret; }
abort();
}

static inline TsnStr f_M1_yearText(double v_y) {
{ TsnStr tsn_ret = ((v_y < 0.0) ? tsn_concat(tsn_lit31, f_M1_padN((-v_y), 4.0)) : f_M1_padN(v_y, 4.0)); return tsn_ret; }
abort();
}

static inline TsnStr f_M1_dateText(double v_days) {
f_M1_civil(v_days);
{ TsnStr tsn_ret = tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(({ TsnStr ts_ = ({ TsnStr *ip188 = (TsnStr *)tsn_arr_opt(v_M1_DAY_NAMES, f_M1_weekday(v_days), sizeof(TsnStr)); ip188 ? (*ip188) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; }), tsn_lit32), ({ TsnStr ts_ = ({ TsnStr *ip189 = (TsnStr *)tsn_arr_opt_sh(v_M1_MONTH_NAMES, vi_M1_cm, v_M1_cm, sizeof(TsnStr)); ip189 ? (*ip189) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit32), f_M1_pad2(v_M1_cd)), tsn_lit32), f_M1_yearText(v_M1_cy)); return tsn_ret; }
abort();
}

static TsnStr f_M1_clockText(double v_inDay) {
double v_h = tsn_floor((v_inDay / 3600000.0));
double v_m = tsn_mod(tsn_floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(tsn_floor((v_inDay / 1000.0)), 60.0);
{ TsnStr tsn_ret = ({ TsnStr cp190[5]; cp190[0] = f_M1_pad2(v_h); cp190[1] = tsn_lit33; cp190[2] = f_M1_pad2(v_m); cp190[3] = tsn_lit33; cp190[4] = f_M1_pad2(v_s); tsn_concat_arr(cp190, 5); }); return tsn_ret; }
abort();
}

static TsnStr f_M1_zoneText(double v_t, double v_off) {
double v_mins = tsn_trunc((v_off / 60000.0));
TsnStr v_sign = tsn_lit34;
if ((v_mins < 0.0)) {
{
(v_sign = tsn_lit31);
(v_mins = (-v_mins));
}
}
{ TsnStr tsn_ret = ({ TsnStr cp192[7]; cp192[0] = tsn_lit35; cp192[1] = v_sign; cp192[2] = f_M1_pad2(tsn_floor((v_mins / 60.0))); cp192[3] = f_M1_pad2(tsn_mod(v_mins, 60.0)); cp192[4] = tsn_lit36; cp192[5] = ({ TsnStr gx191 = f_M1_tzName(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { return (TsnStr){0}; } gx191; }); cp192[6] = tsn_lit37; tsn_concat_arr(cp192, 7); }); return tsn_ret; }
abort();
}

static inline void f_M1_needEnUs(TsnStr v_what) {
TsnMark tsn_m = tsn_mark();
if ((!({ bool gx193 = __tsn_locale_en_us(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx193; }))) {
({ __tsn_unsupported(({ TsnStr cp194[3]; cp194[0] = tsn_lit38; cp194[1] = v_what; cp194[2] = tsn_lit39; tsn_concat_arr(cp194, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
}
tsn_release(tsn_m);
}

static TsnStr f_M1_localeDateText(double v_days) {
f_M1_civil(v_days);
double v_y = ((v_M1_cy > 0.0) ? v_M1_cy : (1.0 - v_M1_cy));
{ TsnStr tsn_ret = ({ TsnStr cp195[5]; cp195[0] = tsn_num_str((v_M1_cm + 1.0)); cp195[1] = tsn_lit40; cp195[2] = tsn_num_str(v_M1_cd); cp195[3] = tsn_lit40; cp195[4] = tsn_num_str(v_y); tsn_concat_arr(cp195, 5); }); return tsn_ret; }
abort();
}

static TsnStr f_M1_localeTimeText(double v_inDay) {
double v_h = tsn_floor((v_inDay / 3600000.0));
double v_m = tsn_mod(tsn_floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(tsn_floor((v_inDay / 1000.0)), 60.0);
double v_h12 = ((tsn_mod(v_h, 12.0) == 0.0) ? 12.0 : tsn_mod(v_h, 12.0));
{ TsnStr tsn_ret = ({ TsnStr cp196[6]; cp196[0] = tsn_num_str(v_h12); cp196[1] = tsn_lit33; cp196[2] = f_M1_pad2(v_m); cp196[3] = tsn_lit33; cp196[4] = f_M1_pad2(v_s); cp196[5] = ((v_h < 12.0) ? tsn_lit41 : tsn_lit42); tsn_concat_arr(cp196, 6); }); return tsn_ret; }
abort();
}

static inline TsnMap * f_M1_fmtTable(double v_i) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)(v_M1_fmtTables)->len) == 0LL)) {
{
TsnArr * v_srcs = ({ TsnArr *a198 = tsn_arr_new(0); TSN_PUSH(a198, TsnStr, v_M0_DATE_PAT); TSN_PUSH(a198, TsnStr, v_M0_DATE_JOIN); TSN_PUSH(a198, TsnStr, v_M0_TIME_PAT); TSN_PUSH(a198, TsnStr, v_M0_EXCEPT_PAT); TSN_PUSH(a198, TsnStr, v_M0_STYLE_PAT); a198; });
{
int64_t v_j = 0LL;
for (; (v_j < ((int64_t)(v_srcs)->len)); ((double)(v_j += 1))) {
{
TsnMap * v_m = ({ TsnMap * gx201 = (TsnMap *)({ TsnMap *nm200 = tsn_map_new(1, TSN_KEY_STR, sizeof(TsnStr)); nm200; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx201; });
TsnArr * v_lines = ({ TsnArr * gx203 = (TsnArr *)tsn_s_split((*(TsnStr *)tsn_arr_at_i(v_srcs, v_j, sizeof(TsnStr), tsn_undef_cell_str())), tsn_lit43, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx203; });
{
int64_t v_k = 0LL;
for (; (v_k < ((int64_t)(v_lines)->len)); ((double)(v_k += 1))) {
{
TsnStr v_line = (*(TsnStr *)tsn_arr_at_i(v_lines, v_k, sizeof(TsnStr), tsn_undef_cell_str()));
int64_t v_tab = tsn_s_index_of_i(v_line, tsn_lit44, 0LL);
({ TsnMap * gx209 = (TsnMap *)({ TsnMap *cm206 = v_m; TsnStr ck206 = ({ TsnStr gx207 = tsn_s_slice_i(v_line, 0LL, v_tab); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx207; }); TsnStr cv206 = ({ TsnStr gx208 = tsn_s_slice_i(v_line, (v_tab + 1LL), INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx208; }); tsn_map_set_k(cm206, tsn_key_s(ck206), &cv206); cm206; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx209; });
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
TsnArr * v_srcs = ({ TsnArr *a211 = tsn_arr_new(0); TSN_PUSH(a211, TsnStr, v_M0_DATE_PAT); TSN_PUSH(a211, TsnStr, v_M0_DATE_JOIN); TSN_PUSH(a211, TsnStr, v_M0_TIME_PAT); TSN_PUSH(a211, TsnStr, v_M0_EXCEPT_PAT); TSN_PUSH(a211, TsnStr, v_M0_STYLE_PAT); a211; });
{
int64_t v_j = 0LL;
for (; (v_j < ((int64_t)(v_srcs)->len)); ((double)(v_j += 1))) {
{
TsnMap * v_m = ({ TsnMap * gx214 = (TsnMap *)({ TsnMap *nm213 = tsn_map_new(1, TSN_KEY_STR, sizeof(TsnStr)); nm213; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx214; });
TsnArr * v_lines = ({ TsnArr * gx216 = (TsnArr *)tsn_s_split((*(TsnStr *)tsn_arr_at_i(v_srcs, v_j, sizeof(TsnStr), tsn_undef_cell_str())), tsn_lit43, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx216; });
{
int64_t v_k = 0LL;
for (; (v_k < ((int64_t)(v_lines)->len)); ((double)(v_k += 1))) {
{
TsnStr v_line = (*(TsnStr *)tsn_arr_at_i(v_lines, v_k, sizeof(TsnStr), tsn_undef_cell_str()));
int64_t v_tab = tsn_s_index_of_i(v_line, tsn_lit44, 0LL);
({ TsnMap * gx222 = (TsnMap *)({ TsnMap *cm219 = v_m; TsnStr ck219 = ({ TsnStr gx220 = tsn_s_slice_i(v_line, 0LL, v_tab); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx220; }); TsnStr cv219 = ({ TsnStr gx221 = tsn_s_slice_i(v_line, (v_tab + 1LL), INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx221; }); tsn_map_set_k(cm219, tsn_key_s(ck219), &cv219); cm219; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnMap *){0}; } gx222; });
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
TsnStr v_p = ({ TsnStr gx227 = ({ TsnMap * sq225 = ({ TsnMap * gx224 = (TsnMap *)f_M1_fmtTable(v_table); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx224; }); ({ void *cp226 = tsn_map_get_k(sq225, tsn_key_s(v_key)); cp226 ? (*(TsnStr *)cp226) : TSN_UNDEF_STR; }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx227; });
if ((tsn_nil_str(v_p) == 1)) {
({ __tsn_unsupported(({ TsnStr cp228[3]; cp228[0] = tsn_lit45; cp228[1] = v_key; cp228[2] = tsn_lit46; tsn_concat_arr(cp228, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
abort();
}
{ TsnStr tsn_ret = v_p; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_optChar(TsnStr v_v, TsnStr v_prop, TsnArr * v_names, TsnStr v_chars) {
TsnMark tsn_m = tsn_mark();
if ((tsn_nil_str(v_v) == 1)) {
{ TsnStr tsn_ret = tsn_lit31; tsn_release(tsn_m); return tsn_ret; }
}
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)(v_names)->len)); ((double)(v_i += 1))) {
if (tsn_str_eq(({ TsnStr *ip232 = (TsnStr *)tsn_arr_opt_i(v_names, v_i, sizeof(TsnStr)); ip232 ? (*ip232) : TSN_UNDEF_STR; }), v_v)) {
{ TsnStr tsn_ret = ({ TsnStr gx233 = tsn_s_char_at(v_chars, ((double)v_i)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx233; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx236 = (struct C_RangeError *)({ struct C_RangeError *nw235 = tsn_alloc(1, sizeof(struct C_RangeError)); nw235->cls = &cls_RangeError; ctor_RangeError(nw235, ({ TsnStr cp234[4]; cp234[0] = tsn_lit65; cp234[1] = v_v; cp234[2] = tsn_lit66; cp234[3] = v_prop; tsn_concat_arr(cp234, 4); })); nw235; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx236; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return (TsnStr){0}; } }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_fmtLocale(TsnStr v_locales) {
TsnMark tsn_m = tsn_mark();
if ((tsn_nil_str(v_locales) == 1)) {
{
if ((!({ bool gx239 = __tsn_locale_en_us(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx239; }))) {
({ __tsn_unsupported(tsn_lit73); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = tsn_lit74; tsn_release(tsn_m); return tsn_ret; }
}
}
TsnStr v_low = ({ TsnStr gx240 = tsn_s_case(v_locales, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx240; });
if (tsn_str_eq(v_low, tsn_lit75)) {
{ TsnStr tsn_ret = tsn_lit74; tsn_release(tsn_m); return tsn_ret; }
}
if (tsn_str_eq(v_low, tsn_lit76)) {
{ TsnStr tsn_ret = tsn_lit76; tsn_release(tsn_m); return tsn_ret; }
}
({ __tsn_unsupported(({ TsnStr cp241[3]; cp241[0] = tsn_lit77; cp241[1] = v_locales; cp241[2] = tsn_lit78; tsn_concat_arr(cp241, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
abort();
tsn_release(tsn_m);
abort();
}

static void ctor_M1_TsnDateFormat(struct C_M1_TsnDateFormat *this_) {
this_->f_locale = tsn_lit74;
this_->f_zone = (-1.0);
this_->f_info = ({ TsnArr *a242 = tsn_arr_new(2); a242; });
this_->f_pat = tsn_lit27;
this_->f_patFmt = tsn_lit27;
this_->f_dateStyle = tsn_lit27;
this_->f_timeStyle = tsn_lit27;
this_->f_hourCycle = tsn_lit27;
this_->f_weekday = tsn_lit27;
this_->f_year = tsn_lit27;
this_->f_month = tsn_lit27;
this_->f_day = tsn_lit27;
this_->f_hour = tsn_lit27;
this_->f_minute = tsn_lit27;
this_->f_second = tsn_lit27;
this_->f_fsd = 0.0;
this_->f_tzn = tsn_lit27;
}

static void m_M1_TsnDateFormat___resolve(struct C_M1_TsnDateFormat *this_, bool v_reqHour) {
TsnMark tsn_m = tsn_mark();
TsnStr v_p = ({ TsnStr gx243 = f_M1_icuPattern((this_)->f_pat); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx243; });
((this_)->f_weekday = ({ TsnStr gx246 = f_M1_firstSub(v_p, ({ TsnArr *a244 = tsn_arr_new(0); TSN_PUSH(a244, TsnStr, tsn_lit79); TSN_PUSH(a244, TsnStr, tsn_lit80); TSN_PUSH(a244, TsnStr, tsn_lit81); a244; }), ({ TsnArr *a245 = tsn_arr_new(0); TSN_PUSH(a245, TsnStr, tsn_lit82); TSN_PUSH(a245, TsnStr, tsn_lit70); TSN_PUSH(a245, TsnStr, tsn_lit72); a245; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx246; }));
((this_)->f_year = ({ TsnStr gx248 = f_M1_firstSub(v_p, ({ TsnArr *a247 = tsn_arr_new(0); TSN_PUSH(a247, TsnStr, tsn_lit83); TSN_PUSH(a247, TsnStr, tsn_lit84); a247; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx248; }));
((this_)->f_month = ({ TsnStr gx251 = f_M1_firstSub(v_p, ({ TsnArr *a249 = tsn_arr_new(0); TSN_PUSH(a249, TsnStr, tsn_lit85); TSN_PUSH(a249, TsnStr, tsn_lit86); TSN_PUSH(a249, TsnStr, tsn_lit87); TSN_PUSH(a249, TsnStr, tsn_lit88); TSN_PUSH(a249, TsnStr, tsn_lit89); a249; }), ({ TsnArr *a250 = tsn_arr_new(0); TSN_PUSH(a250, TsnStr, tsn_lit82); TSN_PUSH(a250, TsnStr, tsn_lit70); TSN_PUSH(a250, TsnStr, tsn_lit72); TSN_PUSH(a250, TsnStr, tsn_lit67); TSN_PUSH(a250, TsnStr, tsn_lit68); a250; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx251; }));
((this_)->f_day = ({ TsnStr gx253 = f_M1_firstSub(v_p, ({ TsnArr *a252 = tsn_arr_new(0); TSN_PUSH(a252, TsnStr, tsn_lit90); TSN_PUSH(a252, TsnStr, tsn_lit91); a252; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx253; }));
((this_)->f_hour = ({ TsnStr gx256 = f_M1_firstSub(v_p, ({ TsnArr *a254 = tsn_arr_new(0); TSN_PUSH(a254, TsnStr, tsn_lit92); TSN_PUSH(a254, TsnStr, tsn_lit93); TSN_PUSH(a254, TsnStr, tsn_lit94); TSN_PUSH(a254, TsnStr, tsn_lit95); a254; }), ({ TsnArr *a255 = tsn_arr_new(0); TSN_PUSH(a255, TsnStr, tsn_lit67); TSN_PUSH(a255, TsnStr, tsn_lit68); TSN_PUSH(a255, TsnStr, tsn_lit67); TSN_PUSH(a255, TsnStr, tsn_lit68); a255; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx256; }));
((this_)->f_minute = ({ TsnStr gx258 = f_M1_firstSub(v_p, ({ TsnArr *a257 = tsn_arr_new(0); TSN_PUSH(a257, TsnStr, tsn_lit96); TSN_PUSH(a257, TsnStr, tsn_lit97); a257; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx258; }));
((this_)->f_second = ({ TsnStr gx260 = f_M1_firstSub(v_p, ({ TsnArr *a259 = tsn_arr_new(0); TSN_PUSH(a259, TsnStr, tsn_lit98); TSN_PUSH(a259, TsnStr, tsn_lit99); a259; }), v_M1_NUM2); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx260; }));
TsnStr v_fs = ({ TsnStr gx263 = f_M1_firstSub(v_p, ({ TsnArr *a261 = tsn_arr_new(0); TSN_PUSH(a261, TsnStr, tsn_lit100); TSN_PUSH(a261, TsnStr, tsn_lit101); TSN_PUSH(a261, TsnStr, tsn_lit102); a261; }), ({ TsnArr *a262 = tsn_arr_new(0); TSN_PUSH(a262, TsnStr, tsn_lit103); TSN_PUSH(a262, TsnStr, tsn_lit104); TSN_PUSH(a262, TsnStr, tsn_lit105); a262; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx263; });
((this_)->f_fsd = (tsn_str_eq(v_fs, tsn_lit27) ? 0.0 : (tsn_str_eq(v_fs, tsn_lit105) ? 1.0 : (tsn_str_eq(v_fs, tsn_lit104) ? 2.0 : 3.0))));
((this_)->f_hourCycle = (v_reqHour ? ({ TsnStr gx266 = f_M1_firstSub(v_p, ({ TsnArr *a264 = tsn_arr_new(0); TSN_PUSH(a264, TsnStr, tsn_lit93); TSN_PUSH(a264, TsnStr, tsn_lit95); a264; }), ({ TsnArr *a265 = tsn_arr_new(0); TSN_PUSH(a265, TsnStr, tsn_lit106); TSN_PUSH(a265, TsnStr, tsn_lit107); a265; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx266; }) : tsn_lit27));
((this_)->f_tzn = ({ TsnStr gx269 = f_M1_firstSub(v_p, ({ TsnArr *a267 = tsn_arr_new(0); TSN_PUSH(a267, TsnStr, tsn_lit108); TSN_PUSH(a267, TsnStr, tsn_lit109); a267; }), ({ TsnArr *a268 = tsn_arr_new(0); TSN_PUSH(a268, TsnStr, tsn_lit70); TSN_PUSH(a268, TsnStr, tsn_lit72); a268; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx269; }));
tsn_release(tsn_m);
}

static inline TsnArr * m_M1_TsnDateFormat___info(struct C_M1_TsnDateFormat *this_) {
TsnMark tsn_m = tsn_mark();
if ((((int64_t)((this_)->f_info)->len) == 0LL)) {
{
((this_)->f_info = ({ TsnArr * gx270 = (TsnArr *)__tsn_tz_info((this_)->f_zone); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } gx270; }));
if ((((int64_t)((this_)->f_info)->len) < 5LL)) {
({ __tsn_unsupported(tsn_lit110); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } });
}
}
}
{ TsnArr * tsn_ret = (this_)->f_info; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnStr m_M1_TsnDateFormat___zoneId(struct C_M1_TsnDateFormat *this_) {
TsnMark tsn_m = tsn_mark();
{ TsnStr tsn_ret = (*(TsnStr *)tsn_arr_at_i(({ TsnArr * gx271 = (TsnArr *)m_M1_TsnDateFormat___info((struct C_M1_TsnDateFormat *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx271; }), 0LL, sizeof(TsnStr), tsn_undef_cell_str())); tsn_release(tsn_m); return tsn_ret; }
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
{ TsnStr tsn_ret = tsn_lit27; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_icuPattern(TsnStr v_pat) {
TsnMark tsn_m = tsn_mark();
TsnStr v_out = tsn_lit27;
int64_t v_i = 0LL;
while ((v_i < tsn_s_length_i(v_pat))) {
{
int64_t v_open = tsn_s_index_of_i(v_pat, tsn_lit111, v_i);
if ((v_open < 0LL)) {
{
({ TsnStr *al276 = &(v_out); TsnStr ap276 = *al276; ap276 = tsn_append(ap276, ({ TsnStr gx277 = tsn_s_slice_i(v_pat, v_i, INT64_MAX); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx277; })); *al276 = ap276; ap276; });
break;
}
}
({ TsnStr *al278 = &(v_out); TsnStr ap278 = *al278; ap278 = tsn_append(ap278, ({ TsnStr gx279 = tsn_s_slice_i(v_pat, v_i, v_open); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx279; })); *al278 = ap278; ap278; });
int64_t v_close = tsn_s_index_of_i(v_pat, tsn_lit112, v_open);
TsnStr v_t = ({ TsnStr gx280 = tsn_s_slice_i(v_pat, (v_open + 1LL), v_close); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx280; });
TsnStr v_a = ({ TsnStr gx281 = tsn_s_char_at(v_t, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx281; });
TsnStr v_b = ((tsn_s_length_i(v_t) > 1LL) ? ({ TsnStr gx282 = tsn_s_char_at(v_t, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx282; }) : tsn_lit27);
bool v_two = tsn_str_eq(v_b, tsn_lit104);
if (tsn_str_eq(v_a, tsn_lit113)) {
({ TsnStr *al283 = &(v_out); TsnStr ap283 = *al283; ap283 = tsn_append(ap283, (tsn_str_eq(v_b, tsn_lit114) ? tsn_lit80 : (tsn_str_eq(v_b, tsn_lit99) ? tsn_lit81 : tsn_lit79))); *al283 = ap283; ap283; });
}
else {
if (tsn_str_eq(v_a, tsn_lit115)) {
({ TsnStr *al284 = &(v_out); TsnStr ap284 = *al284; ap284 = tsn_append(ap284, (v_two ? tsn_lit83 : tsn_lit84)); *al284 = ap284; ap284; });
}
else {
if (tsn_str_eq(v_a, tsn_lit89)) {
({ TsnStr *al285 = &(v_out); TsnStr ap285 = *al285; ap285 = tsn_append(ap285, (tsn_str_eq(v_b, tsn_lit116) ? tsn_lit89 : (v_two ? tsn_lit88 : (tsn_str_eq(v_b, tsn_lit99) ? tsn_lit87 : (tsn_str_eq(v_b, tsn_lit114) ? tsn_lit86 : tsn_lit85))))); *al285 = ap285; ap285; });
}
else {
if (tsn_str_eq(v_a, tsn_lit117)) {
({ TsnStr *al286 = &(v_out); TsnStr ap286 = *al286; ap286 = tsn_append(ap286, (v_two ? tsn_lit90 : tsn_lit91)); *al286 = ap286; ap286; });
}
else {
if (tsn_str_eq(v_a, tsn_lit95)) {
({ TsnStr *al287 = &(v_out); TsnStr ap287 = *al287; ap287 = tsn_append(ap287, (v_two ? tsn_lit94 : tsn_lit95)); *al287 = ap287; ap287; });
}
else {
if (tsn_str_eq(v_a, tsn_lit93)) {
({ TsnStr *al288 = &(v_out); TsnStr ap288 = *al288; ap288 = tsn_append(ap288, (v_two ? tsn_lit92 : tsn_lit93)); *al288 = ap288; ap288; });
}
else {
if (tsn_str_eq(v_a, tsn_lit97)) {
({ TsnStr *al289 = &(v_out); TsnStr ap289 = *al289; ap289 = tsn_append(ap289, (v_two ? tsn_lit96 : tsn_lit97)); *al289 = ap289; ap289; });
}
else {
if (tsn_str_eq(v_a, tsn_lit99)) {
({ TsnStr *al290 = &(v_out); TsnStr ap290 = *al290; ap290 = tsn_append(ap290, (v_two ? tsn_lit98 : tsn_lit99)); *al290 = ap290; ap290; });
}
else {
if (tsn_str_eq(v_a, tsn_lit118)) {
({ TsnStr *al291 = &(v_out); TsnStr ap291 = *al291; ap291 = tsn_append(ap291, (tsn_str_eq(v_b, tsn_lit105) ? tsn_lit102 : (tsn_str_eq(v_b, tsn_lit104) ? tsn_lit101 : tsn_lit100))); *al291 = ap291; ap291; });
}
else {
if (tsn_str_eq(v_a, tsn_lit119)) {
({ TsnStr *al292 = &(v_out); TsnStr ap292 = *al292; ap292 = tsn_append(ap292, tsn_lit119); *al292 = ap292; ap292; });
}
else {
({ TsnStr *al293 = &(v_out); TsnStr ap293 = *al293; ap293 = tsn_append(ap293, (tsn_str_eq(v_b, tsn_lit114) ? tsn_lit108 : tsn_lit109)); *al293 = ap293; ap293; });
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
struct C_M1_TsnDateFormat * v_f = ({ struct C_M1_TsnDateFormat * gx295 = (struct C_M1_TsnDateFormat *)({ struct C_M1_TsnDateFormat *nw294 = tsn_alloc(1, sizeof(struct C_M1_TsnDateFormat)); nw294->cls = &cls_M1_TsnDateFormat; ctor_M1_TsnDateFormat(nw294); nw294; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx295; });
((v_f)->f_locale = ({ TsnStr gx296 = f_M1_fmtLocale(v_locales); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx296; }));
TsnStr v_w = tsn_lit31;
TsnStr v_y = tsn_lit31;
TsnStr v_mo = tsn_lit31;
TsnStr v_d = tsn_lit31;
TsnStr v_h = tsn_lit31;
TsnStr v_mi = tsn_lit31;
TsnStr v_s = tsn_lit31;
TsnStr v_fs = tsn_lit31;
TsnStr v_z = tsn_lit31;
TsnStr v_ds = tsn_lit31;
TsnStr v_ts = tsn_lit31;
TsnStr v_cyc = tsn_lit95;
TsnStr v_tz = TSN_UNDEF_STR;
if ((!(tsn_nil_ptr(v_o) == 1))) {
{
TsnStr v_cal = (v_o)->f_calendar;
if (((!(tsn_nil_str(v_cal) == 1)) && (!tsn_str_eq(v_cal, tsn_lit120)))) {
({ __tsn_unsupported(({ TsnStr cp297[3]; cp297[0] = tsn_lit121; cp297[1] = v_cal; cp297[2] = tsn_lit122; tsn_concat_arr(cp297, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
TsnStr v_ns = (v_o)->f_numberingSystem;
if (((!(tsn_nil_str(v_ns) == 1)) && (!tsn_str_eq(v_ns, tsn_lit123)))) {
({ __tsn_unsupported(({ TsnStr cp298[3]; cp298[0] = tsn_lit124; cp298[1] = v_ns; cp298[2] = tsn_lit125; tsn_concat_arr(cp298, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
uint8_t v_hour12 = (v_o)->f_hour12;
TsnStr v_hc = (v_o)->f_hourCycle;
if ((!(tsn_nil_str(v_hc) == 1))) {
{
if (((!tsn_str_eq(v_hc, tsn_lit107)) && (!tsn_str_eq(v_hc, tsn_lit106)))) {
({ __tsn_unsupported(({ TsnStr cp299[3]; cp299[0] = tsn_lit126; cp299[1] = v_hc; cp299[2] = tsn_lit127; tsn_concat_arr(cp299, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_cyc = (tsn_str_eq(v_hc, tsn_lit106) ? tsn_lit93 : tsn_lit95));
}
}
if ((!(tsn_nil_bool(v_hour12) == 1))) {
(v_cyc = (((v_hour12) == 1) ? tsn_lit95 : tsn_lit93));
}
(v_tz = (v_o)->f_timeZone);
(v_w = ({ TsnStr gx301 = f_M1_optChar((v_o)->f_weekday, tsn_lit128, ({ TsnArr *a300 = tsn_arr_new(0); TSN_PUSH(a300, TsnStr, tsn_lit82); TSN_PUSH(a300, TsnStr, tsn_lit72); TSN_PUSH(a300, TsnStr, tsn_lit70); a300; }), tsn_lit129); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx301; }));
if ((!(tsn_nil_str((v_o)->f_era) == 1))) {
({ __tsn_unsupported(tsn_lit130); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_y = ({ TsnStr gx302 = f_M1_optChar((v_o)->f_year, tsn_lit131, v_M1_NUM2, tsn_lit132); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx302; }));
(v_mo = ({ TsnStr gx304 = f_M1_optChar((v_o)->f_month, tsn_lit133, ({ TsnArr *a303 = tsn_arr_new(0); TSN_PUSH(a303, TsnStr, tsn_lit67); TSN_PUSH(a303, TsnStr, tsn_lit68); TSN_PUSH(a303, TsnStr, tsn_lit82); TSN_PUSH(a303, TsnStr, tsn_lit72); TSN_PUSH(a303, TsnStr, tsn_lit70); a303; }), tsn_lit134); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx304; }));
(v_d = ({ TsnStr gx305 = f_M1_optChar((v_o)->f_day, tsn_lit135, v_M1_NUM2, tsn_lit132); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx305; }));
if ((!(tsn_nil_str((v_o)->f_dayPeriod) == 1))) {
({ __tsn_unsupported(tsn_lit136); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_h = ({ TsnStr gx306 = f_M1_optChar((v_o)->f_hour, tsn_lit137, v_M1_NUM2, tsn_lit132); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx306; }));
(v_mi = ({ TsnStr gx307 = f_M1_optChar((v_o)->f_minute, tsn_lit138, v_M1_NUM2, tsn_lit132); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx307; }));
(v_s = ({ TsnStr gx308 = f_M1_optChar((v_o)->f_second, tsn_lit139, v_M1_NUM2, tsn_lit132); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx308; }));
double v_fv = (v_o)->f_fractionalSecondDigits;
if ((!(tsn_nil_num(v_fv) == 1))) {
{
if ((((v_fv != 1.0) && (v_fv != 2.0)) && (v_fv != 3.0))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx310 = (struct C_RangeError *)({ struct C_RangeError *nw309 = tsn_alloc(1, sizeof(struct C_RangeError)); nw309->cls = &cls_RangeError; ctor_RangeError(nw309, tsn_lit140); nw309; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx310; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
(v_fs = tsn_concat_sn(tsn_lit27, v_fv));
}
}
TsnStr v_zn = (v_o)->f_timeZoneName;
if ((((tsn_str_eq(v_zn, tsn_lit141) || tsn_str_eq(v_zn, tsn_lit142)) || tsn_str_eq(v_zn, tsn_lit143)) || tsn_str_eq(v_zn, tsn_lit144))) {
({ __tsn_unsupported(({ TsnStr cp311[3]; cp311[0] = tsn_lit145; cp311[1] = v_zn; cp311[2] = tsn_lit146; tsn_concat_arr(cp311, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
(v_z = ({ TsnStr gx313 = f_M1_optChar(v_zn, tsn_lit147, ({ TsnArr *a312 = tsn_arr_new(0); TSN_PUSH(a312, TsnStr, tsn_lit72); TSN_PUSH(a312, TsnStr, tsn_lit70); a312; }), tsn_lit148); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx313; }));
(v_ds = ({ TsnStr gx314 = f_M1_optChar((v_o)->f_dateStyle, tsn_lit149, v_M1_STYLES, tsn_lit150); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx314; }));
(v_ts = ({ TsnStr gx315 = f_M1_optChar((v_o)->f_timeStyle, tsn_lit151, v_M1_STYLES, tsn_lit150); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx315; }));
}
}
if ((!(tsn_nil_str(v_tz) == 1))) {
{
double v_zi = ({ double gx316 = __tsn_tz_find(v_tz); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx316; });
if ((v_zi < 0.0)) {
({ __tsn_unsupported(({ TsnStr cp317[3]; cp317[0] = tsn_lit152; cp317[1] = v_tz; cp317[2] = tsn_lit153; tsn_concat_arr(cp317, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
}
((v_f)->f_zone = v_zi);
}
}
if (((!tsn_str_eq(v_ds, tsn_lit31)) || (!tsn_str_eq(v_ts, tsn_lit31)))) {
{
if (((v_required == 1.0) && (!tsn_str_eq(v_ts, tsn_lit31)))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx319 = (struct C_TypeError *)({ struct C_TypeError *nw318 = tsn_alloc(1, sizeof(struct C_TypeError)); nw318->cls = &cls_TypeError; ctor_TypeError(nw318, tsn_lit154); nw318; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx319; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
if (((v_required == 2.0) && (!tsn_str_eq(v_ds, tsn_lit31)))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx321 = (struct C_TypeError *)({ struct C_TypeError *nw320 = tsn_alloc(1, sizeof(struct C_TypeError)); nw320->cls = &cls_TypeError; ctor_TypeError(nw320, tsn_lit155); nw320; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx321; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
if ((!tsn_str_eq((({ TsnStr cp322[9]; cp322[0] = v_w; cp322[1] = v_y; cp322[2] = v_mo; cp322[3] = v_d; cp322[4] = v_h; cp322[5] = v_mi; cp322[6] = v_s; cp322[7] = v_fs; cp322[8] = v_z; tsn_concat_arr(cp322, 9); })), tsn_lit156))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_TypeError * gx324 = (struct C_TypeError *)({ struct C_TypeError *nw323 = tsn_alloc(1, sizeof(struct C_TypeError)); nw323->cls = &cls_TypeError; ctor_TypeError(nw323, tsn_lit157); nw323; }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx324; })); tsn_exc_pending = 1; { return (struct C_M1_TsnDateFormat *){0}; } }
}
((v_f)->f_pat = ({ TsnStr gx326 = f_M1_fmtPat(4.0, ({ TsnStr cp325[3]; cp325[0] = v_ds; cp325[1] = v_ts; cp325[2] = v_cyc; tsn_concat_arr(cp325, 3); })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx326; }));
((v_f)->f_patFmt = ({ TsnStr gx329 = ({ TsnArr * sq328 = ({ TsnArr * gx327 = (TsnArr *)tsn_s_split((v_f)->f_pat, tsn_lit158, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx327; }); tsn_join_str(sq328, tsn_lit32); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx329; }));
if ((!tsn_str_eq(v_ds, tsn_lit31))) {
((v_f)->f_dateStyle = (*(TsnStr *)tsn_arr_at_i(v_M1_STYLES, tsn_f2i(f_M1_optIndex(v_ds)), sizeof(TsnStr), tsn_undef_cell_str())));
}
if ((!tsn_str_eq(v_ts, tsn_lit31))) {
{
((v_f)->f_timeStyle = (*(TsnStr *)tsn_arr_at_i(v_M1_STYLES, tsn_f2i(f_M1_optIndex(v_ts)), sizeof(TsnStr), tsn_undef_cell_str())));
((v_f)->f_hourCycle = (tsn_str_eq(v_cyc, tsn_lit95) ? tsn_lit107 : tsn_lit106));
}
}
return v_f;
}
}
bool v_need = true;
if (((v_required != 2.0) && (!tsn_str_eq((({ TsnStr cp332[4]; cp332[0] = v_w; cp332[1] = v_y; cp332[2] = v_mo; cp332[3] = v_d; tsn_concat_arr(cp332, 4); })), tsn_lit159)))) {
(v_need = false);
}
if (((v_required != 1.0) && (!tsn_str_eq((({ TsnStr cp333[4]; cp333[0] = v_h; cp333[1] = v_mi; cp333[2] = v_s; cp333[3] = v_fs; tsn_concat_arr(cp333, 4); })), tsn_lit159)))) {
(v_need = false);
}
if ((v_need && (((int64_t)(tsn_i32(v_defaults) & ((int32_t)1LL))) != 0LL))) {
{
(v_y = tsn_lit116);
(v_mo = tsn_lit116);
(v_d = tsn_lit116);
}
}
if ((v_need && (((int64_t)(tsn_i32(v_defaults) & ((int32_t)2LL))) != 0LL))) {
{
(v_h = tsn_lit116);
(v_mi = tsn_lit116);
(v_s = tsn_lit116);
}
}
TsnStr v_dk = ({ TsnStr cp334[4]; cp334[0] = v_w; cp334[1] = v_y; cp334[2] = v_mo; cp334[3] = v_d; tsn_concat_arr(cp334, 4); });
TsnStr v_tk = ({ TsnStr cp335[6]; cp335[0] = v_h; cp335[1] = v_mi; cp335[2] = v_s; cp335[3] = v_fs; cp335[4] = v_cyc; cp335[5] = v_z; tsn_concat_arr(cp335, 6); });
TsnStr v_exc = ({ TsnStr gx340 = ({ TsnMap * sq337 = ({ TsnMap * gx336 = (TsnMap *)fi_M1_fmtTable(3LL); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx336; }); TsnStr sq339 = tsn_concat(v_dk, v_tk); ({ void *cp338 = tsn_map_get_k(sq337, tsn_key_s(sq339)); cp338 ? (*(TsnStr *)cp338) : TSN_UNDEF_STR; }); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx340; });
if ((!(tsn_nil_str(v_exc) == 1))) {
((v_f)->f_pat = v_exc);
}
else {
if (tsn_str_eq(v_dk, tsn_lit159)) {
((v_f)->f_pat = ({ TsnStr gx341 = f_M1_fmtPat(2.0, v_tk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx341; }));
}
else {
if (tsn_str_eq(({ TsnStr gx342 = tsn_s_slice_i(v_tk, 0LL, 4LL); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx342; }), tsn_lit159)) {
((v_f)->f_pat = (tsn_str_eq(v_z, tsn_lit31) ? ({ TsnStr gx343 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx343; }) : ({ TsnStr cp346[5]; cp346[0] = ({ TsnStr gx344 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx344; }); cp346[1] = ({ TsnStr gx345 = f_M1_fmtPat(1.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx345; }); cp346[2] = tsn_lit160; cp346[3] = v_z; cp346[4] = tsn_lit112; tsn_concat_arr(cp346, 5); })));
}
else {
((v_f)->f_pat = ({ TsnStr cp350[3]; cp350[0] = ({ TsnStr gx347 = f_M1_fmtPat(0.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx347; }); cp350[1] = ({ TsnStr gx348 = f_M1_fmtPat(1.0, v_dk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx348; }); cp350[2] = ({ TsnStr gx349 = f_M1_fmtPat(2.0, v_tk); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx349; }); tsn_concat_arr(cp350, 3); }));
}
}
}
((v_f)->f_patFmt = ({ TsnStr gx353 = ({ TsnArr * sq352 = ({ TsnArr * gx351 = (TsnArr *)tsn_s_split((v_f)->f_pat, tsn_lit158, -1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx351; }); tsn_join_str(sq352, tsn_lit32); }); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } gx353; }));
({ m_M1_TsnDateFormat___resolve((struct C_M1_TsnDateFormat *)(v_f), (!tsn_str_eq(v_h, tsn_lit31))); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_M1_TsnDateFormat *){0}; } });
return v_f;
abort();
}

static inline double f_M1_optIndex(TsnStr v_c) {
{ double tsn_ret = (tsn_str_eq(v_c, tsn_lit118) ? 0.0 : (tsn_str_eq(v_c, tsn_lit114) ? 1.0 : (tsn_str_eq(v_c, tsn_lit97) ? 2.0 : 3.0))); return tsn_ret; }
abort();
}

static TsnStr f_M1_formatDate(struct C_M1_TsnDateFormat * v_f, double v_t, TsnArr * v_parts) {
TsnMark tsn_m = tsn_mark();
double v_off = 0.0;
if (((v_f)->f_zone < 0.0)) {
(v_off = ({ double gx354 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx354; }));
}
else {
(v_off = (({ double gx355 = __tsn_tz_offset_in((v_f)->f_zone, tsn_floor((v_t / 1000.0))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx355; }) * 1000.0));
}
double v_l = (v_t + v_off);
double v_days = tsn_floor((v_l / ((double)v_M1_MS_DAY)));
double v_inDay = (v_l - (v_days * ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
double v_y = v_M1_cy;
double v_mo = v_M1_cm;
int64_t vi_mo = vi_M1_cm;
double v_d = v_M1_cd;
double v_wd = f_M1_weekday(v_days);
double v_h = tsn_floor((v_inDay / 3600000.0));
double v_mi = tsn_mod(tsn_floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(tsn_floor((v_inDay / 1000.0)), 60.0);
double v_ms = tsn_mod(v_inDay, 1000.0);
TsnStr v_p = ((tsn_nil_ptr(v_parts) == 2) ? (v_f)->f_patFmt : (v_f)->f_pat);
TsnStr v_out = tsn_lit27;
int64_t v_i = 0LL;
while ((v_i < tsn_s_length_i(v_p))) {
{
int64_t v_open = tsn_s_index_of_i(v_p, tsn_lit111, v_i);
int64_t v_litEnd = ((v_open < 0LL) ? tsn_s_length_i(v_p) : v_open);
if ((v_litEnd > v_i)) {
{
TsnStr v_lit = ({ TsnStr gx356 = tsn_s_slice_i(v_p, v_i, v_litEnd); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx356; });
({ TsnStr *al357 = &(v_out); TsnStr ap357 = *al357; ap357 = tsn_append(ap357, v_lit); *al357 = ap357; ap357; });
if ((!(tsn_nil_ptr(v_parts) == 2))) {
({ double gx359 = ({ TsnArr *am358 = v_parts; TSN_PUSH(am358, TsnStr, tsn_lit161); TSN_PUSH(am358, TsnStr, v_lit); (double)am358->len; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx359; });
}
}
}
if ((v_open < 0LL)) {
break;
}
TsnStr v_a = ({ TsnStr gx360 = tsn_s_char_at(v_p, ((double)(v_open + 1LL))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx360; });
TsnStr v_b = ({ TsnStr gx361 = tsn_s_char_at(v_p, ((double)(v_open + 2LL))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx361; });
TsnStr v_type = tsn_lit27;
TsnStr v_v = tsn_lit27;
if (tsn_str_eq(v_a, tsn_lit113)) {
{
(v_type = tsn_lit128);
(v_v = (tsn_str_eq(v_b, tsn_lit114) ? (*(TsnStr *)tsn_arr_at(v_M1_WEEKDAY_LONG, v_wd, sizeof(TsnStr), tsn_undef_cell_str())) : (tsn_str_eq(v_b, tsn_lit99) ? (*(TsnStr *)tsn_arr_at(v_M1_DAY_NAMES, v_wd, sizeof(TsnStr), tsn_undef_cell_str())) : ({ TsnStr gx365 = tsn_s_char_at((*(TsnStr *)tsn_arr_at(v_M1_WEEKDAY_LONG, v_wd, sizeof(TsnStr), tsn_undef_cell_str())), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx365; }))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit115)) {
{
(v_type = tsn_lit131);
double v_yoe = ((v_y > 0.0) ? v_y : (1.0 - v_y));
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(tsn_mod(v_yoe, 100.0)) : tsn_concat_sn(tsn_lit27, v_yoe)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit89)) {
{
(v_type = tsn_lit133);
(v_v = (tsn_str_eq(v_b, tsn_lit116) ? tsn_concat_sn(tsn_lit27, ((v_mo + 1.0))) : (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2((v_mo + 1.0)) : (tsn_str_eq(v_b, tsn_lit114) ? (*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_LONG, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())) : (tsn_str_eq(v_b, tsn_lit99) ? (*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_NAMES, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())) : ({ TsnStr gx369 = tsn_s_char_at((*(TsnStr *)tsn_arr_at_sh(v_M1_MONTH_LONG, vi_mo, v_mo, sizeof(TsnStr), tsn_undef_cell_str())), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx369; }))))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit117)) {
{
(v_type = tsn_lit135);
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(v_d) : tsn_concat_sn(tsn_lit27, v_d)));
}
}
else {
if ((tsn_str_eq(v_a, tsn_lit95) || tsn_str_eq(v_a, tsn_lit93))) {
{
(v_type = tsn_lit137);
double v_hv = (tsn_str_eq(v_a, tsn_lit93) ? v_h : ((tsn_mod(v_h, 12.0) == 0.0) ? 12.0 : tsn_mod(v_h, 12.0)));
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(v_hv) : tsn_concat_sn(tsn_lit27, v_hv)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit97)) {
{
(v_type = tsn_lit138);
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(v_mi) : tsn_concat_sn(tsn_lit27, v_mi)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit99)) {
{
(v_type = tsn_lit139);
(v_v = (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(v_s) : tsn_concat_sn(tsn_lit27, v_s)));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit118)) {
{
(v_type = tsn_lit162);
(v_v = (tsn_str_eq(v_b, tsn_lit105) ? tsn_concat_sn(tsn_lit27, tsn_floor((v_ms / 100.0))) : (tsn_str_eq(v_b, tsn_lit104) ? f_M1_pad2(tsn_floor((v_ms / 10.0))) : f_M1_pad3(v_ms))));
}
}
else {
if (tsn_str_eq(v_a, tsn_lit119)) {
{
(v_type = tsn_lit163);
(v_v = ((v_h < 12.0) ? tsn_lit164 : tsn_lit165));
}
}
else {
{
(v_type = tsn_lit147);
(v_v = ({ TsnStr gx370 = f_M1_fmtZoneName(v_f, v_t, tsn_str_eq(v_b, tsn_lit114)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx370; }));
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
({ TsnStr *al371 = &(v_out); TsnStr ap371 = *al371; ap371 = tsn_append(ap371, v_v); *al371 = ap371; ap371; });
if ((!(tsn_nil_ptr(v_parts) == 2))) {
({ double gx373 = ({ TsnArr *am372 = v_parts; TSN_PUSH(am372, TsnStr, v_type); TSN_PUSH(am372, TsnStr, v_v); (double)am372->len; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx373; });
}
((double)(v_i = (tsn_s_index_of_i(v_p, tsn_lit112, v_open) + 1LL)));
}
}
{ TsnStr tsn_ret = v_out; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M1_fmtZoneName(struct C_M1_TsnDateFormat * v_f, double v_t, bool v_long) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_info = ({ TsnArr * gx374 = (TsnArr *)m_M1_TsnDateFormat___info((struct C_M1_TsnDateFormat *)(v_f)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx374; });
double v_sec = tsn_floor((v_t / 1000.0));
if (((v_sec < ({ double gx375 = __tsn_tz_name_from_in((v_f)->f_zone); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx375; })) || (v_sec >= 253402300800.0))) {
({ __tsn_unsupported(tsn_concat(tsn_concat(tsn_lit166, ({ TsnStr ts_ = ({ TsnStr *ip376 = (TsnStr *)tsn_arr_opt_i(v_info, 0LL, sizeof(TsnStr)); ip376 ? (*ip376) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit167)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
bool v_dst = (((v_f)->f_zone < 0.0) ? ({ bool gx377 = __tsn_tz_isdst(v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx377; }) : ({ bool gx378 = __tsn_tz_isdst_in((v_f)->f_zone, v_sec); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx378; }));
TsnStr v_name = (*(TsnStr *)tsn_arr_at_i(v_info, ((v_dst ? 2LL : 1LL) + (v_long ? 0LL : 2LL)), sizeof(TsnStr), tsn_undef_cell_str()));
if ((tsn_s_length_i(v_name) == 0LL)) {
({ __tsn_unsupported(tsn_concat(tsn_concat(tsn_lit166, ({ TsnStr ts_ = ({ TsnStr *ip380 = (TsnStr *)tsn_arr_opt_i(v_info, 0LL, sizeof(TsnStr)); ip380 ? (*ip380) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit168)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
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
this_->f_kind = ({ TsnArr *a382 = tsn_arr_new(2); a382; });
this_->f_a = ({ TsnArr *a383 = tsn_arr_new(2); a383; });
this_->f_b = ({ TsnArr *a384 = tsn_arr_new(2); a384; });
this_->f_len = ({ TsnArr *a385 = tsn_arr_new(2); a385; });
this_->f_pos = 0.0;
this_->f_day = ({ TsnArr *a386 = tsn_arr_new(2); a386; });
this_->f_namedMonth = ((double)v_M1_NONE);
this_->f_iso = false;
this_->f_time = ({ TsnArr *a387 = tsn_arr_new(2); a387; });
this_->f_hourOffset = ((double)v_M1_NONE);
this_->f_tzSign = 0.0;
this_->f_tzHour = ((double)v_M1_NONE);
this_->f_tzMin = ((double)v_M1_NONE);
}

static double m_M1_DateParser_es5(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
if (({ bool gx388 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx388; })) {
{
double v_signAt = ({ double gx389 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx389; });
if ((!({ bool gx390 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 6.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx390; }))) {
{ double tsn_ret = v_signAt; tsn_release(tsn_m); return tsn_ret; }
}
double v_sign = (({ double ea_ = ({ double *ip391 = (double *)tsn_arr_opt((this_)->f_a, v_signAt, sizeof(double)); ip391 ? (*ip391) : TSN_UNDEF_NUM; }); double eb_ = 43.0; ea_ == eb_; }) ? 1.0 : (-1.0));
double v_year = ({ TsnArr * sq392 = (this_)->f_a; ({ double *ip394 = (double *)tsn_arr_opt(sq392, ({ double gx393 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx393; }), sizeof(double)); ip394 ? (*ip394) : TSN_UNDEF_NUM; }); });
if (((v_sign < 0.0) && ({ double ea_ = v_year; double eb_ = 0.0; ea_ == eb_; }))) {
{ double tsn_ret = v_signAt; tsn_release(tsn_m); return tsn_ret; }
}
({ TSN_PUSH((this_)->f_day, double, (v_sign * tsn_ck_num(v_year))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
if (({ bool gx395 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx395; })) {
{
({ ({ TsnArr * sq396 = (this_)->f_day; double sq400 = ({ TsnArr * sq397 = (this_)->f_a; (*(double *)tsn_arr_at(sq397, ({ double gx398 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx398; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq396, double, sq400); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
{
{ double tsn_ret = ({ double gx401 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx401; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
if (({ bool gx402 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx402; })) {
{
if ((((!({ bool gx403 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx403; })) || (({ double gx404 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx404; }) < 1.0)) || (({ double gx405 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx405; }) > 12.0))) {
{ double tsn_ret = ({ double gx406 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx406; }); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq407 = (this_)->f_day; double sq411 = ({ TsnArr * sq408 = (this_)->f_a; (*(double *)tsn_arr_at(sq408, ({ double gx409 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx409; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq407, double, sq411); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx412 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx412; })) {
{
if ((((!({ bool gx413 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx413; })) || (({ double gx414 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx414; }) < 1.0)) || (({ double gx415 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx415; }) > 31.0))) {
{ double tsn_ret = ({ double gx416 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx416; }); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq417 = (this_)->f_day; double sq421 = ({ TsnArr * sq418 = (this_)->f_a; (*(double *)tsn_arr_at(sq418, ({ double gx419 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx419; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq417, double, sq421); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
}
}
if ((!(({ double ea_ = ({ double *ip422 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip422 ? (*ip422) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_WORD); ea_ == eb_; }) && ({ double ea_ = ({ double *ip423 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip423 ? (*ip423) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_T); ea_ == eb_; })))) {
{
if ((!({ bool gx424 = m_M1_DateParser_isEnd((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx424; }))) {
{ double tsn_ret = ({ double gx425 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx425; }); tsn_release(tsn_m); return tsn_ret; }
}
}
}
else {
{
({ double gx426 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx426; });
if (((!({ bool gx427 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx427; })) || (({ double gx428 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx428; }) > 24.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
bool v_is24 = (({ double gx429 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx429; }) == 24.0);
({ ({ TsnArr * sq430 = (this_)->f_time; double sq434 = ({ TsnArr * sq431 = (this_)->f_a; (*(double *)tsn_arr_at(sq431, ({ double gx432 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx432; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq430, double, sq434); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if ((!({ bool gx435 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx435; }))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
if ((((!({ bool gx436 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx436; })) || (({ double gx437 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx437; }) > 59.0)) || (v_is24 && (({ double gx438 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx438; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq439 = (this_)->f_time; double sq443 = ({ TsnArr * sq440 = (this_)->f_a; (*(double *)tsn_arr_at(sq440, ({ double gx441 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx441; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq439, double, sq443); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx444 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx444; })) {
{
if ((((!({ bool gx445 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx445; })) || (({ double gx446 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx446; }) > 59.0)) || (v_is24 && (({ double gx447 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx447; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq448 = (this_)->f_time; double sq452 = ({ TsnArr * sq449 = (this_)->f_a; (*(double *)tsn_arr_at(sq449, ({ double gx450 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx450; }), sizeof(double), tsn_undef_cell_num())); }); TSN_PUSH(sq448, double, sq452); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
if (({ bool gx453 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx453; })) {
{
if (((!({ bool gx454 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx454; })) || (v_is24 && (({ double gx455 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx455; }) > 0.0)))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
({ ({ TsnArr * sq456 = (this_)->f_time; double sq459 = ({ double gx458 = m_M1_DateParser_millis((struct C_M1_DateParser *)(this_), ({ double gx457 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx457; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx458; }); TSN_PUSH(sq456, double, sq459); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
}
}
if (({ bool gx460 = m_M1_DateParser_isZ((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx460; })) {
{
({ double gx461 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx461; });
({ m_M1_DateParser_tzSet((struct C_M1_DateParser *)(this_), 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } });
}
}
else {
if (({ bool gx462 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx462; })) {
{
((this_)->f_tzSign = (({ double ea_ = ({ TsnArr * sq463 = (this_)->f_a; ({ double *ip465 = (double *)tsn_arr_opt(sq463, ({ double gx464 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx464; }), sizeof(double)); ip465 ? (*ip465) : TSN_UNDEF_NUM; }); }); double eb_ = 43.0; ea_ == eb_; }) ? 1.0 : (-1.0)));
if (({ bool gx466 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx466; })) {
{
double v_hm = ({ TsnArr * sq467 = (this_)->f_a; (*(double *)tsn_arr_at(sq467, ({ double gx468 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx468; }), sizeof(double), tsn_undef_cell_num())); });
double v_h = tsn_floor((v_hm / 100.0));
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
if (((!({ bool gx470 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx470; })) || (({ double gx471 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx471; }) > 23.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
((this_)->f_tzHour = ({ TsnArr * sq472 = (this_)->f_a; (*(double *)tsn_arr_at(sq472, ({ double gx473 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx473; }), sizeof(double), tsn_undef_cell_num())); }));
if ((!({ bool gx475 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx475; }))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
if (((!({ bool gx476 = m_M1_DateParser_isFixed((struct C_M1_DateParser *)(this_), 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx476; })) || (({ double gx477 = m_M1_DateParser_num((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx477; }) > 59.0))) {
{ double tsn_ret = (-1.0); tsn_release(tsn_m); return tsn_ret; }
}
((this_)->f_tzMin = ({ TsnArr * sq478 = (this_)->f_a; (*(double *)tsn_arr_at(sq478, ({ double gx479 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx479; }), sizeof(double), tsn_undef_cell_num())); }));
}
}
}
}
}
if ((!({ bool gx481 = m_M1_DateParser_isEnd((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx481; }))) {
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
{ bool tsn_ret = ((({ double ea_ = ({ double *ip482 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip482 ? (*ip482) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_WORD); ea_ == eb_; }) && ({ double ea_ = ({ double *ip483 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip483 ? (*ip483) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_ZONE); ea_ == eb_; })) && ({ double ea_ = ({ double *ip484 = (double *)tsn_arr_opt((this_)->f_len, (this_)->f_pos, sizeof(double)); ip484 ? (*ip484) : TSN_UNDEF_NUM; }); double eb_ = 1.0; ea_ == eb_; })); tsn_release(tsn_m); return tsn_ret; }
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
double v_hour = ({ double *ip488 = (double *)tsn_arr_opt_i((this_)->f_time, 0LL, sizeof(double)); ip488 ? (*ip488) : TSN_UNDEF_NUM; });
double v_minute = ({ double *ip489 = (double *)tsn_arr_opt_i((this_)->f_time, 1LL, sizeof(double)); ip489 ? (*ip489) : TSN_UNDEF_NUM; });
double v_second = ({ double *ip490 = (double *)tsn_arr_opt_i((this_)->f_time, 2LL, sizeof(double)); ip490 ? (*ip490) : TSN_UNDEF_NUM; });
double v_ms = ({ double *ip491 = (double *)tsn_arr_opt_i((this_)->f_time, 3LL, sizeof(double)); ip491 ? (*ip491) : TSN_UNDEF_NUM; });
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
if (((((!({ double ea_ = v_hour; double eb_ = 24.0; ea_ == eb_; })) || (!({ double ea_ = v_minute; double eb_ = 0.0; ea_ == eb_; }))) || (!({ double ea_ = v_second; double eb_ = 0.0; ea_ == eb_; }))) || (!({ double ea_ = v_ms; double eb_ = 0.0; ea_ == eb_; })))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
}
}
double v_date = f_M1_makeDate(f_M1_makeDay(v_year, (v_month - 1.0), v_day), f_M1_makeTime(tsn_ck_num(v_hour), tsn_ck_num(v_minute), tsn_ck_num(v_second), tsn_ck_num(v_ms)));
if ((tsn_f2i((this_)->f_tzSign) == 0LL)) {
{ double tsn_ret = ({ double gx492 = f_M1_localToTime(v_date); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx492; }); tsn_release(tsn_m); return tsn_ret; }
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
{ bool tsn_ret = (({ double ea_ = ({ double *ip493 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip493 ? (*ip493) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_SYM); ea_ == eb_; }) && ((({ double ea_ = ({ double *ip494 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip494 ? (*ip494) : TSN_UNDEF_NUM; }); double eb_ = 43.0; ea_ == eb_; }) || ({ double ea_ = ({ double *ip495 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip495 ? (*ip495) : TSN_UNDEF_NUM; }); double eb_ = 45.0; ea_ == eb_; })))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_DateParser_next(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
double v_p = (this_)->f_pos;
if ((!({ double ea_ = ({ double *ip496 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip496 ? (*ip496) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); ea_ == eb_; }))) {
((this_)->f_pos = (v_p + 1.0));
}
{ double tsn_ret = v_p; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isSym(struct C_M1_DateParser *this_, double v_c) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (({ double ea_ = ({ double *ip497 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip497 ? (*ip497) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_SYM); ea_ == eb_; }) && ({ double ea_ = ({ double *ip498 = (double *)tsn_arr_opt((this_)->f_a, (this_)->f_pos, sizeof(double)); ip498 ? (*ip498) : TSN_UNDEF_NUM; }); double eb_ = v_c; ea_ == eb_; })); tsn_release(tsn_m); return tsn_ret; }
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
{ bool tsn_ret = (({ double ea_ = ({ double *ip499 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip499 ? (*ip499) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_NUM); ea_ == eb_; }) && ({ double ea_ = ({ double *ip500 = (double *)tsn_arr_opt((this_)->f_len, (this_)->f_pos, sizeof(double)); ip500 ? (*ip500) : TSN_UNDEF_NUM; }); double eb_ = v_n; ea_ == eb_; })); tsn_release(tsn_m); return tsn_ret; }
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
(v_v = tsn_trunc((v_v / v_factor)));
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
while ((!({ double ea_ = ({ double *ip503 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip503 ? (*ip503) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); ea_ == eb_; }))) {
{
double v_kind = ({ double *ip504 = (double *)tsn_arr_opt((this_)->f_kind, v_p, sizeof(double)); ip504 ? (*ip504) : TSN_UNDEF_NUM; });
if (({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_NUM); ea_ == eb_; })) {
{
(v_hasNumber = true);
double v_n = (*(double *)tsn_arr_at((this_)->f_a, v_p, sizeof(double), tsn_undef_cell_num()));
if (({ bool gx506 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx506; })) {
{
if (({ bool gx507 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx507; })) {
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
if ((!({ bool gx508 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx508; }))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
if (({ bool gx509 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx509; })) {
({ double gx510 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx510; });
}
}
}
}
}
else {
if ((({ bool gx511 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 46.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx511; }) && ({ bool gx512 = m_M1_DateParser_timeExpects((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx512; }))) {
{
({ bool gx513 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx513; });
if ((!({ bool gx514 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx514; }))) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
double v_ms = ({ double gx516 = m_M1_DateParser_millis((struct C_M1_DateParser *)(this_), ({ double gx515 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx515; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx516; });
({ bool gx517 = m_M1_DateParser_timeAddFinal((struct C_M1_DateParser *)(this_), v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx517; });
}
}
else {
if ((((((this_)->f_tzHour != ((double)v_M1_NONE)) && ((this_)->f_tzMin == ((double)v_M1_NONE))) && (v_n >= 0.0)) && (v_n <= 59.0))) {
{
((this_)->f_tzMin = v_n);
}
}
else {
if (({ bool gx518 = m_M1_DateParser_timeExpects((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx518; })) {
{
({ bool gx519 = m_M1_DateParser_timeAddFinal((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx519; });
double v_k = ({ double *ip520 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip520 ? (*ip520) : TSN_UNDEF_NUM; });
if ((!(((({ double ea_ = v_k; double eb_ = ((double)v_M1_T_END); ea_ == eb_; }) || ({ double ea_ = v_k; double eb_ = ((double)v_M1_T_WS); ea_ == eb_; })) || ({ bool gx521 = m_M1_DateParser_isZ((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx521; })) || ({ bool gx522 = m_M1_DateParser_isSign((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx522; })))) {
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
({ bool gx523 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx523; });
}
}
}
}
}
}
}
else {
if (({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_WORD); ea_ == eb_; })) {
{
double v_type = ({ double *ip524 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip524 ? (*ip524) : TSN_UNDEF_NUM; });
double v_value = (*(double *)tsn_arr_at((this_)->f_b, v_p, sizeof(double), tsn_undef_cell_num()));
if ((({ double ea_ = v_type; double eb_ = ((double)v_M1_K_AMPM); ea_ == eb_; }) && (((int64_t)((this_)->f_time)->len) != 0LL))) {
{
((this_)->f_hourOffset = v_value);
}
}
else {
if (({ double ea_ = v_type; double eb_ = ((double)v_M1_K_MONTH); ea_ == eb_; })) {
{
((this_)->f_namedMonth = v_value);
({ bool gx526 = m_M1_DateParser_skipSym((struct C_M1_DateParser *)(this_), 45.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx526; });
}
}
else {
if ((({ double ea_ = v_type; double eb_ = ((double)v_M1_K_ZONE); ea_ == eb_; }) && v_hasNumber)) {
{
({ m_M1_DateParser_tzSet((struct C_M1_DateParser *)(this_), v_value); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } });
}
}
else {
{
if (v_hasNumber) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
if (({ bool gx527 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx527; })) {
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
}
}
}
}
else {
if (((({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_SYM); ea_ == eb_; }) && (({ double ea_ = ({ double *ip528 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip528 ? (*ip528) : TSN_UNDEF_NUM; }); double eb_ = 43.0; ea_ == eb_; }) || ({ double ea_ = ({ double *ip529 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip529 ? (*ip529) : TSN_UNDEF_NUM; }); double eb_ = 45.0; ea_ == eb_; }))) && ((((this_)->f_tzHour == 0.0) && ((this_)->f_tzMin == 0.0)) || (((int64_t)((this_)->f_time)->len) != 0LL)))) {
{
((this_)->f_tzSign = (({ double ea_ = ({ double *ip530 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip530 ? (*ip530) : TSN_UNDEF_NUM; }); double eb_ = 43.0; ea_ == eb_; }) ? 1.0 : (-1.0)));
double v_n = 0.0;
double v_length = 0.0;
if (({ bool gx531 = m_M1_DateParser_isNum((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx531; })) {
{
double v_q = ({ double gx532 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx532; });
(v_length = (*(double *)tsn_arr_at((this_)->f_len, v_q, sizeof(double), tsn_undef_cell_num())));
(v_n = (*(double *)tsn_arr_at((this_)->f_a, v_q, sizeof(double), tsn_undef_cell_num())));
}
}
(v_hasNumber = true);
if (({ bool gx535 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), 58.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx535; })) {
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
((this_)->f_tzHour = tsn_floor((v_n / 100.0)));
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
if (((({ double ea_ = v_kind; double eb_ = ((double)v_M1_T_SYM); ea_ == eb_; }) && ((({ double ea_ = ({ double *ip536 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip536 ? (*ip536) : TSN_UNDEF_NUM; }); double eb_ = 43.0; ea_ == eb_; }) || ({ double ea_ = ({ double *ip537 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip537 ? (*ip537) : TSN_UNDEF_NUM; }); double eb_ = 45.0; ea_ == eb_; })) || ({ double ea_ = ({ double *ip538 = (double *)tsn_arr_opt((this_)->f_a, v_p, sizeof(double)); ip538 ? (*ip538) : TSN_UNDEF_NUM; }); double eb_ = 41.0; ea_ == eb_; }))) && v_hasNumber)) {
{
{ bool tsn_ret = false; tsn_release(tsn_m); return tsn_ret; }
}
}
}
}
}
(v_p = ({ double gx539 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx539; }));
}
}
{ bool tsn_ret = true; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool m_M1_DateParser_isEnd(struct C_M1_DateParser *this_) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = ({ double ea_ = ({ double *ip540 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip540 ? (*ip540) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_END); ea_ == eb_; }); tsn_release(tsn_m); return tsn_ret; }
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
if (({ bool gx541 = m_M1_DateParser_isSym((struct C_M1_DateParser *)(this_), v_c); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx541; })) {
{
({ double gx542 = m_M1_DateParser_next((struct C_M1_DateParser *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx542; });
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
int64_t v_nul = tsn_s_index_of_i(v_s, tsn_lit169, 0LL);
if ((v_nul >= 0LL)) {
((double)(v_n = v_nul));
}
int64_t v_i = 0LL;
while ((v_i < v_n)) {
{
double v_c = ({ double gx543 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx543; });
if (((v_c >= 48.0) && (v_c <= 57.0))) {
{
int64_t v_start = v_i;
while (((v_i < v_n) && (({ double gx544 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx544; }) == 48.0))) {
((double)(v_i += (v_i < 9007199254740992LL)));
}
double v_v = 0.0;
int64_t v_k = 0LL;
while ((v_i < v_n)) {
{
double v_d = ({ double gx545 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx545; });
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
int32_t v_p0 = 0LL;
int32_t v_p1 = 0LL;
int32_t v_p2 = 0LL;
int64_t v_len = 0LL;
while ((v_i < v_n)) {
{
double v_d = ({ double gx546 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx546; });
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
int32_t v_type = ((int64_t)v_M1_K_NONE);
int32_t v_value = 0LL;
{
int64_t v_w = 0LL;
for (; (v_w < ((int64_t)(v_M1_WORDS)->len)); ((double)(v_w = v_w + 5LL))) {
{
if ((((((*(double *)((char *)&((double *)(v_M1_WORDS)->data)[v_w])) == ((double)v_p0)) && ({ double ea_ = ({ double *ip548 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 1LL), sizeof(double)); ip548 ? (*ip548) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_p1); ea_ == eb_; })) && ({ double ea_ = ({ double *ip549 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 2LL), sizeof(double)); ip549 ? (*ip549) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_p2); ea_ == eb_; })) && ((v_len <= 3LL) || ({ double ea_ = ({ double *ip550 = (double *)tsn_arr_opt_i(v_M1_WORDS, (v_w + 3LL), sizeof(double)); ip550 ? (*ip550) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_K_MONTH); ea_ == eb_; })))) {
{
((double)(v_type = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_M1_WORDS, (v_w + 3LL), sizeof(double), tsn_undef_cell_num())))));
((double)(v_value = tsn_f2i_elem((*(double *)tsn_arr_at_i(v_M1_WORDS, (v_w + 4LL), sizeof(double), tsn_undef_cell_num())))));
break;
}
}
}
}
}
({ m_M1_DateParser_push((struct C_M1_DateParser *)(this_), ((double)v_M1_T_WORD), ((double)v_type), ((double)v_value), ((double)v_len)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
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
double v_d = ({ double gx553 = tsn_s_char_code_i(v_s, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx553; });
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
if ((!({ bool gx554 = m_M1_DateParser_timeAdd((struct C_M1_DateParser *)(this_), v_n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx554; }))) {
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
{ bool tsn_ret = ({ double ea_ = ({ double *ip555 = (double *)tsn_arr_opt((this_)->f_kind, (this_)->f_pos, sizeof(double)); ip555 ? (*ip555) : TSN_UNDEF_NUM; }); double eb_ = ((double)v_M1_T_NUM); ea_ == eb_; }); tsn_release(tsn_m); return tsn_ret; }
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
double v_r = ({ double gx559 = m_M1_DateParser_es5((struct C_M1_DateParser *)(v_p)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx559; });
if ((v_r == (-1.0))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
if (((v_r >= 0.0) && (!({ bool gx560 = m_M1_DateParser_legacy((struct C_M1_DateParser *)(v_p), v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx560; })))) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = ({ double gx561 = m_M1_DateParser_finish((struct C_M1_DateParser *)(v_p)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx561; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * f_M1_blank(void) {
TsnMark tsn_m = tsn_mark();
(v_M1_blankNew = true);
struct C_M1_Date * v_d = ({ struct C_M1_Date * gx563 = (struct C_M1_Date *)({ struct C_M1_Date *nw562 = tsn_alloc(1, sizeof(struct C_M1_Date)); nw562->cls = &cls_M1_Date; ctor_M1_Date(nw562); nw562; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx563; });
(v_M1_blankNew = false);
{ struct C_M1_Date * tsn_ret = v_d; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void ctor_M1_Date(struct C_M1_Date *this_) {
this_->f___t = 0;
TsnMark tsn_m = tsn_mark();
((this_)->f___t = (v_M1_blankNew ? NAN : ({ double gx564 = __tsn_now_ms(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx564; })));
tsn_release(tsn_m);
}

static double m_M1_Date_getUTCMonth(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(tsn_floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cm; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setDate(struct C_M1_Date *this_, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx565 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 2.0, v_d, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx565; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx566 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, v_s, v_ms, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx566; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx567 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 2.0, v_s, v_ms, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx567; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toJSON(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
({ __tsn_unsupported(tsn_lit170); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
}
{ TsnStr tsn_ret = ({ TsnStr gx568 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx568; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toDateString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = f_M1_dateText(({ double sq570 = (({ double gx569 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx569; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq570); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours(struct C_M1_Date *this_, double v_h) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx571 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx571; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear(struct C_M1_Date *this_, double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx572 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx572; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleDateString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit172); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = f_M1_localeDateText(({ double sq574 = (({ double gx573 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx573; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq574); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toISOString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ tsn_exc = tsn_dyn_obj(({ struct C_RangeError * gx576 = (struct C_RangeError *)({ struct C_RangeError *nw575 = tsn_alloc(1, sizeof(struct C_RangeError)); nw575->cls = &cls_RangeError; ctor_RangeError(nw575, tsn_lit173); nw575; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx576; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return (TsnStr){0}; } }
}
double v_days = tsn_floor((v_t / ((double)v_M1_MS_DAY)));
double v_inDay = (v_t - (v_days * ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
double v_y = v_M1_cy;
TsnStr v_ys = (((v_y >= 0.0) && (v_y <= 9999.0)) ? f_M1_padN(v_y, 4.0) : tsn_concat((((v_y < 0.0) ? tsn_lit31 : tsn_lit34)), f_M1_padN(((v_y < 0.0) ? (-v_y) : v_y), 6.0)));
{ TsnStr tsn_ret = ({ TsnStr cp577[10]; cp577[0] = v_ys; cp577[1] = tsn_lit31; cp577[2] = f_M1_pad2((v_M1_cm + 1.0)); cp577[3] = tsn_lit31; cp577[4] = f_M1_pad2(v_M1_cd); cp577[5] = tsn_lit174; cp577[6] = f_M1_clockText(v_inDay); cp577[7] = tsn_lit175; cp577[8] = f_M1_pad3(tsn_mod(v_inDay, 1000.0)); cp577[9] = tsn_lit176; tsn_concat_arr(cp577, 10); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCMinutes(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = tsn_floor((((v_t - (tsn_floor((v_t / 3600000.0)) * 3600000.0))) / 60000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setSeconds__2(struct C_M1_Date *this_, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx578 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 2.0, v_s, v_ms, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx578; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMonth(struct C_M1_Date *this_, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx579 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 1.0, v_mo, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx579; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMilliseconds(struct C_M1_Date *this_, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx580 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 3.0, v_ms, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx580; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes(struct C_M1_Date *this_, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx581 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx581; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx582 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, v_mo, v_d, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx582; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours(struct C_M1_Date *this_, double v_h) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx583 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx583; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx584 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, v_s, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx584; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getFullYear(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq586 = (({ double gx585 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx585; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq586); }));
{ double tsn_ret = v_M1_cy; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx587 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, v_mo, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx587; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date___setClock(struct C_M1_Date *this_, bool v_local, double v_which, double v_v0, double v_v1, double v_v2, double v_v3, double v_count) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = (v_local ? ({ double gx588 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx588; }) : v_t);
double v_day = tsn_floor((v_l / ((double)v_M1_MS_DAY)));
double v_inDay = (v_l - (v_day * ((double)v_M1_MS_DAY)));
double v_h = tsn_floor((v_inDay / 3600000.0));
double v_mi = tsn_mod(tsn_floor((v_inDay / 60000.0)), 60.0);
double v_s = tsn_mod(tsn_floor((v_inDay / 1000.0)), 60.0);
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
((this_)->f___t = (v_local ? ({ double gx589 = f_M1_localToTime(v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx589; }) : f_M1_timeClip(v_r)));
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx591 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx590 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx590; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx591; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes(struct C_M1_Date *this_, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx592 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx592; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getHours(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx593 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx593; });
{ double tsn_ret = tsn_floor((((v_l - (tsn_floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))) / 3600000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMonth__2(struct C_M1_Date *this_, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx594 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 1.0, v_mo, v_d, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx594; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCSeconds(struct C_M1_Date *this_, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx595 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 2.0, v_s, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx595; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear__3(struct C_M1_Date *this_, double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx596 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, v_mo, v_d, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx596; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCDay(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = f_M1_weekday(tsn_floor((v_t / ((double)v_M1_MS_DAY)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx597 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, v_s, v_ms, 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx597; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setSeconds(struct C_M1_Date *this_, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx598 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 2.0, v_s, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx598; }); tsn_release(tsn_m); return tsn_ret; }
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
{ double tsn_ret = ({ double gx599 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 1.0, v_mo, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx599; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getDate(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq601 = (({ double gx600 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx600; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq601); }));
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
{ TsnStr tsn_ret = ({ TsnStr gx602 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx602; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMonth(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(({ double sq604 = (({ double gx603 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx603; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq604); }));
{ double tsn_ret = v_M1_cm; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toUTCString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
double v_days = tsn_floor((v_t / ((double)v_M1_MS_DAY)));
f_M1_civil(v_days);
{ TsnStr tsn_ret = tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(tsn_concat(({ TsnStr ts_ = ({ TsnStr *ip605 = (TsnStr *)tsn_arr_opt(v_M1_DAY_NAMES, f_M1_weekday(v_days), sizeof(TsnStr)); ip605 ? (*ip605) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; }), tsn_lit177), f_M1_pad2(v_M1_cd)), tsn_lit32), ({ TsnStr ts_ = ({ TsnStr *ip606 = (TsnStr *)tsn_arr_opt_sh(v_M1_MONTH_NAMES, vi_M1_cm, v_M1_cm, sizeof(TsnStr)); ip606 ? (*ip606) : TSN_UNDEF_STR; }); int tk_ = tsn_nil_str(ts_); tk_ ? tsn_nil_name(tk_) : ts_; })), tsn_lit32), f_M1_yearText(v_M1_cy)), tsn_lit32), f_M1_clockText((v_t - (v_days * ((double)v_M1_MS_DAY))))), tsn_lit178); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes__3(struct C_M1_Date *this_, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx607 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, v_s, v_ms, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx607; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setFullYear__2(struct C_M1_Date *this_, double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx608 = m_M1_Date___setDay((struct C_M1_Date *)(this_), true, 0.0, v_y, v_mo, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx608; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCDate(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(tsn_floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cd; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setHours__2(struct C_M1_Date *this_, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx609 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 0.0, v_h, v_mi, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx609; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__2(struct C_M1_Date *this_, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx610 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx610; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__4(struct C_M1_Date *this_, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx611 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, v_s, v_ms, 4.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx611; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCMilliseconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (v_t - (tsn_floor((v_t / 1000.0)) * 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getSeconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx612 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx612; });
{ double tsn_ret = tsn_floor((((v_l - (tsn_floor((v_l / 60000.0)) * 60000.0))) / 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCHours(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = tsn_floor((((v_t - (tsn_floor((v_t / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))) / 3600000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx613 = m_M1_Date___setClock((struct C_M1_Date *)(this_), true, 1.0, v_mi, v_s, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx613; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCFullYear(struct C_M1_Date *this_, double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx614 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 0.0, v_y, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx614; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCSeconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = tsn_floor((((v_t - (tsn_floor((v_t / 60000.0)) * 60000.0))) / 1000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getTimezoneOffset(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (({ double sq616 = ((-({ double gx615 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx615; })) / 60000.0); tsn_trunc(sq616); }) + 0.0); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleDateString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx618 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx617 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 1.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx617; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx618; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleTimeString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit179); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx619 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx619; });
{ TsnStr tsn_ret = f_M1_localeTimeText((v_l - (tsn_floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMilliseconds(struct C_M1_Date *this_, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx620 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 3.0, v_ms, 0.0, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx620; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMinutes(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx621 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx621; });
{ double tsn_ret = tsn_floor((((v_l - (tsn_floor((v_l / 3600000.0)) * 3600000.0))) / 60000.0)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCHours__3(struct C_M1_Date *this_, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx622 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 0.0, v_h, v_mi, v_s, 0.0, 3.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx622; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCDate(struct C_M1_Date *this_, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx623 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 2.0, v_d, 0.0, 0.0, 1.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx623; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
double v_off = ({ double gx624 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx624; });
double v_l = (v_t + v_off);
double v_days = tsn_floor((v_l / ((double)v_M1_MS_DAY)));
{ TsnStr tsn_ret = ({ TsnStr cp626[5]; cp626[0] = f_M1_dateText(v_days); cp626[1] = tsn_lit32; cp626[2] = f_M1_clockText((v_l - (v_days * ((double)v_M1_MS_DAY)))); cp626[3] = tsn_lit32; cp626[4] = ({ TsnStr gx625 = f_M1_zoneText(v_t, v_off); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx625; }); tsn_concat_arr(cp626, 5); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getUTCFullYear(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
f_M1_civil(tsn_floor((v_t / ((double)v_M1_MS_DAY))));
{ double tsn_ret = v_M1_cy; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
({ f_M1_needEnUs(tsn_lit180); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
double v_l = ({ double gx627 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx627; });
double v_days = tsn_floor((v_l / ((double)v_M1_MS_DAY)));
{ TsnStr tsn_ret = ({ TsnStr cp628[3]; cp628[0] = f_M1_localeDateText(v_days); cp628[1] = tsn_lit177; cp628[2] = f_M1_localeTimeText((v_l - (v_days * ((double)v_M1_MS_DAY)))); tsn_concat_arr(cp628, 3); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMinutes__2(struct C_M1_Date *this_, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx629 = m_M1_Date___setClock((struct C_M1_Date *)(this_), false, 1.0, v_mi, v_s, 0.0, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx629; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getDay(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = f_M1_weekday(({ double sq631 = (({ double gx630 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx630; }) / ((double)v_M1_MS_DAY)); tsn_floor(sq631); })); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double m_M1_Date_getMilliseconds(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ double tsn_ret = NAN; tsn_release(tsn_m); return tsn_ret; }
}
{ double tsn_ret = (v_t - (tsn_floor((v_t / 1000.0)) * 1000.0)); tsn_release(tsn_m); return tsn_ret; }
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
double v_l = (v_local ? ({ double gx632 = f_M1_toLocal(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx632; }) : v_t);
(v_day = tsn_floor((v_l / ((double)v_M1_MS_DAY))));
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
((this_)->f___t = (v_local ? ({ double gx633 = f_M1_localToTime(v_r); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx633; }) : f_M1_timeClip(v_r)));
{ double tsn_ret = (this_)->f___t; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double m_M1_Date_setUTCMonth__2(struct C_M1_Date *this_, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx634 = m_M1_Date___setDay((struct C_M1_Date *)(this_), false, 1.0, v_mo, v_d, 0.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx634; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toLocaleTimeString__l(struct C_M1_Date *this_, TsnStr v_locales, struct S0 * v_options) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx636 = f_M1_formatDate(({ struct C_M1_TsnDateFormat * gx635 = (struct C_M1_TsnDateFormat *)f_M1_makeDateFormat(v_locales, v_options, 2.0, 2.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx635; }), v_t, ((TsnArr *)1)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx636; }); tsn_release(tsn_m); return tsn_ret; }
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
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
{ TsnStr tsn_ret = ({ TsnStr gx637 = m_M1_Date_toISOString((struct C_M1_Date *)(this_)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx637; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr m_M1_Date_toTimeString(struct C_M1_Date *this_) {
TsnMark tsn_m = tsn_mark();
double v_t = (this_)->f___t;
if ((v_t != v_t)) {
{ TsnStr tsn_ret = tsn_lit171; tsn_release(tsn_m); return tsn_ret; }
}
double v_off = ({ double gx638 = f_M1_offsetAt(v_t); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx638; });
double v_l = (v_t + v_off);
{ TsnStr tsn_ret = ({ TsnStr cp640[3]; cp640[0] = f_M1_clockText((v_l - (tsn_floor((v_l / ((double)v_M1_MS_DAY))) * ((double)v_M1_MS_DAY)))); cp640[1] = tsn_lit32; cp640[2] = ({ TsnStr gx639 = f_M1_zoneText(v_t, v_off); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx639; }); tsn_concat_arr(cp640, 3); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__2(double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx641 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx641; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * sm_M1_Date___local(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
struct C_M1_Date * v_r = ({ struct C_M1_Date * gx642 = (struct C_M1_Date *)f_M1_blank(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx642; });
double v_year = v_y;
if ((v_year == v_year)) {
{
double v_yi = f_M1_toInt(v_year);
if (((v_yi >= 0.0) && (v_yi <= 99.0))) {
(v_year = (1900.0 + v_yi));
}
}
}
((v_r)->f___t = ({ double gx643 = f_M1_localToTime(f_M1_makeDate(f_M1_makeDay(v_year, v_mo, v_d), f_M1_makeTime(v_h, v_mi, v_s, v_ms))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx643; }));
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
{ double tsn_ret = ({ double gx644 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx644; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__5(double v_y, double v_mo, double v_d, double v_h, double v_mi) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx645 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx645; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx646 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, v_s, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx646; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__6(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx647 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, v_s, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx647; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx648 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, v_mi, v_s, v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx648; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__7(double v_y, double v_mo, double v_d, double v_h, double v_mi, double v_s, double v_ms) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx649 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, v_mi, v_s, v_ms); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx649; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC__3(double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx650 = sm_M1_Date___utc(v_y, v_mo, v_d, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx650; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__4(double v_y, double v_mo, double v_d, double v_h) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx651 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, v_h, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx651; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_now(void) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx652 = __tsn_now_ms(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx652; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_UTC(double v_y) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx653 = sm_M1_Date___utc(v_y, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx653; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M1_Date * sm_M1_Date_new__3(double v_y, double v_mo, double v_d) {
TsnMark tsn_m = tsn_mark();
{ struct C_M1_Date * tsn_ret = ({ struct C_M1_Date * gx654 = (struct C_M1_Date *)sm_M1_Date___local(v_y, v_mo, v_d, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx654; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_M1_Date * sm_M1_Date_new__v(TsnDyn v_value) {
TsnMark tsn_m = tsn_mark();
struct C_M1_Date * v_d = ({ struct C_M1_Date * gx655 = (struct C_M1_Date *)f_M1_blank(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx655; });
if (tsn_str_eq(tsn_dyn_typeof(v_value), tsn_lit181)) {
((v_d)->f___t = f_M1_timeClip(tsn_dyn_as_num(v_value)));
}
else {
if (tsn_str_eq(tsn_dyn_typeof(v_value), tsn_lit182)) {
((v_d)->f___t = ({ double gx656 = f_M1_parseDate(tsn_dyn_as_str(v_value)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M1_Date *){0}; } gx656; }));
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
{ double tsn_ret = ({ double gx657 = sm_M1_Date___utc(v_y, v_mo, v_d, v_h, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx657; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double sm_M1_Date_parse(TsnStr v_s) {
{ double tsn_ret = ({ double gx658 = f_M1_parseDate(v_s); if (__builtin_expect(tsn_exc_pending, 0)) { return (double){0}; } gx658; }); return tsn_ret; }
abort();
}

static inline double sm_M1_Date_UTC__2(double v_y, double v_mo) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ double gx659 = sm_M1_Date___utc(v_y, v_mo, 1.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (double){0}; } gx659; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool f_M3_isBytes(TsnDyn v_a) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (({ TsnDyn io_ = v_a; io_.tag == 5 && tsn_isa(*(const TsnClass **)io_.p, &cls_Uint8Array); }) || ((({ bool gx660 = tsn_dyn_is_view(v_a); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx660; }) && tsn_str_eq(tsn_cls_name((const void *)(((struct C_ArrayBufferView *)tsn_dyn_as_ptr(v_a, 5, "要类的实例")))), tsn_lit183)))); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline void f_M3_abytes(struct C_Uint8Array * v_b, TsnArr * v_lengths) {
TsnMark tsn_m = tsn_mark();
if ((!({ bool gx661 = f_M3_isBytes(({ struct C_Uint8Array * od_ = v_b; int ok_ = tsn_nil_ptr(od_); ok_ ? tsn_dyn_nil(ok_) : tsn_dyn_obj(od_); })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx661; }))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx663 = (struct C_Error *)({ struct C_Error *nw662 = tsn_alloc(1, sizeof(struct C_Error)); nw662->cls = &cls_Error; ctor_Error(nw662, tsn_lit184); nw662; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx663; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
if (((((int64_t)(v_lengths)->len) > 0LL) && (!({ bool gx665 = ({ TsnArr *am664 = v_lengths; double av664 = (v_b)->f_length; tsn_arr_find_num(am664, av664, 0, 1) >= 0; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx665; })))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx667 = (struct C_Error *)({ struct C_Error *nw666 = tsn_alloc(1, sizeof(struct C_Error)); nw666->cls = &cls_Error; ctor_Error(nw666, tsn_concat_sn(tsn_concat(tsn_concat(tsn_lit185, tsn_join_num(v_lengths, tsn_s_make(",", 1))), tsn_lit186), (v_b)->f_length)); nw666; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx667; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
tsn_release(tsn_m);
}

static inline void f_M3_aexists(TsnDyn v_instance, uint8_t p_checkFinished) {
bool v_checkFinished = tsn_nil_bool(p_checkFinished) ? true : ((p_checkFinished) == 1);
TsnMark tsn_m = tsn_mark();
if (tsn_dyn_truthy(tsn_dyn_get(v_instance, tsn_lit187))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx669 = (struct C_Error *)({ struct C_Error *nw668 = tsn_alloc(1, sizeof(struct C_Error)); nw668->cls = &cls_Error; ctor_Error(nw668, tsn_lit188); nw668; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx669; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
if ((v_checkFinished && tsn_dyn_truthy(tsn_dyn_get(v_instance, tsn_lit189)))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx671 = (struct C_Error *)({ struct C_Error *nw670 = tsn_alloc(1, sizeof(struct C_Error)); nw670->cls = &cls_Error; ctor_Error(nw670, tsn_lit190); nw670; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx671; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
tsn_release(tsn_m);
}

static void f_M3_aoutput(TsnDyn v_out, TsnDyn v_instance) {
TsnMark tsn_m = tsn_mark();
({ f_M3_abytes(({ TsnDyn do_ = v_out; do_.tag <= 1 ? (do_.tag == 0 ? ((struct C_Uint8Array *)0) : ((struct C_Uint8Array *)1)) : ((struct C_Uint8Array *)tsn_dyn_as_ptr(do_, 5, "要类的实例")); }), ({ TsnArr *ra672 = tsn_arr_new(1); ra672; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
TsnDyn v_min = tsn_dyn_get(v_instance, tsn_lit191);
if (({ int dc_ = tsn_dyn_cmp(tsn_dyn_get(v_out, tsn_lit192), v_min); dc_ == -1; })) {
{
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx674 = (struct C_Error *)({ struct C_Error *nw673 = tsn_alloc(1, sizeof(struct C_Error)); nw673->cls = &cls_Error; ctor_Error(nw673, tsn_concat(tsn_lit193, tsn_dyn_prim_str(v_min))); nw673; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx674; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return; } }
}
}
tsn_release(tsn_m);
}

static void f_M3_clean(TsnArr * v_arrays) {
TsnMark tsn_m = tsn_mark();
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)(v_arrays)->len)); ((double)(v_i += 1))) {
{
({ struct C_TypedArray * gx678 = (struct C_TypedArray *)({ TsnView * bq677_0 = (TsnView *)((*(struct C_TypedArray * *)tsn_arr_at_i(v_arrays, v_i, sizeof(struct C_TypedArray *), tsn_undef_cell_ptr()))); double bq677_1 = 0.0; double bq677_2 = TSN_UNDEF_NUM; double bq677_3 = TSN_UNDEF_NUM; (struct C_TypedArray *)tsn_ta_fill(bq677_0, bq677_1, bq677_2, bq677_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx678; });
}
}
}
tsn_release(tsn_m);
}

static inline struct C_DataView * f_M3_createView(struct C_TypedArray * v_arr) {
TsnMark tsn_m = tsn_mark();
{ struct C_DataView * tsn_ret = ({ struct C_DataView * gx680 = (struct C_DataView *)({ TsnAB * bq679_0 = (v_arr)->f_buffer; double bq679_1 = tsn_view_byte_offset((TsnView *)(v_arr), 0); double bq679_2 = (v_arr)->f_byteLength; tsn_dv_new(bq679_0, bq679_1, bq679_2, 1); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_DataView *){0}; } gx680; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double f_M3_rotl(double v_word, double v_shift) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)tsn_i32(v_word) << ((uint32_t)tsn_i32(v_shift) & 31)))) | ((int32_t)(uint32_t)((int64_t)((uint32_t)((int32_t)(uint32_t)((int64_t)((uint32_t)tsn_i32(v_word) >> ((uint32_t)tsn_i32(((32.0 - v_shift))) & 31)))) >> ((uint32_t)((int32_t)0LL) & 31))))))); return tsn_ret; }
abort();
}

static inline int64_t fi_M3_rotl(int64_t v_word, int64_t v_shift) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(int32_t)((uint32_t)((int32_t)(uint32_t)v_word) << ((uint32_t)((int32_t)v_shift) & 31)))) | ((int32_t)(uint32_t)((int64_t)((uint32_t)((int32_t)(uint32_t)((int64_t)((uint32_t)((int32_t)(uint32_t)v_word) >> ((uint32_t)((int32_t)(32LL - v_shift)) & 31)))) >> ((uint32_t)((int32_t)0LL) & 31)))))); return tsn_ret; }
abort();
}

static inline bool lam_1(void *env) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = ({ double ea_ = ({ TsnView *bv685 = (TsnView *)(({ struct C_Uint8Array * gx684 = (struct C_Uint8Array *)({ TsnAB * bq681_0 = (({ struct C_Uint32Array * gx683 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a682 = tsn_arr_new(0); TSN_PUSH(a682, double, 287454020.0); a682; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx683; }))->f_buffer; double bq681_1 = TSN_UNDEF_NUM; double bq681_2 = TSN_UNDEF_NUM; tsn_ta_new_buf(1, bq681_0, bq681_1, bq681_2, 0); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx684; })); tsn_ta_get_opt_i(bv685, (int64_t)(0LL), 1); }); double eb_ = 68.0; ea_ == eb_; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline bool lam_2(void *env) {
TsnMark tsn_m = tsn_mark();
{ bool tsn_ret = (tsn_str_eq(({ ({ struct C_Uint8Array * gx689 = (struct C_Uint8Array *)tsn_ta_new_len(1, 0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (bool){0}; } gx689; }); tsn_lit194; }), tsn_lit195) && tsn_str_eq(tsn_lit194, tsn_lit195)); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnStr lam_3(void *env, TsnDyn v__, double v_i) {
TsnMark tsn_m = tsn_mark();
{ TsnStr tsn_ret = ({ TsnStr gx695 = tsn_s_pad(({ TsnStr gx694 = ({ TsnStr gx693 = tsn_num_radix(v_i, 16.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx693; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx694; }), 2.0, tsn_lit29, 1); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx695; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnStr f_M3_bytesToHex(struct C_Uint8Array * v_bytes) {
TsnMark tsn_m = tsn_mark();
({ f_M3_abytes(v_bytes, ({ TsnArr *ra700 = tsn_arr_new(1); ra700; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } });
if (v_M3_hasHexBuiltin) {
{ TsnStr tsn_ret = ({ TsnStr gx702 = ({ tsn_die("Uint8Array.prototype.toHex is not a function\357\274\210Node 24 \351\207\214\346\262\241\346\234\211\350\277\231\344\270\252\346\226\271\346\263\225\357\274\211"); (TsnStr){0}; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnStr){0}; } gx702; }); tsn_release(tsn_m); return tsn_ret; }
}
TsnStr v_hex = tsn_lit27;
{
int64_t v_i = 0LL;
for (; (v_i < ((int64_t)((v_bytes)->f_length))); ((double)(v_i += 1))) {
{
({ TsnStr *al704 = &(v_hex); TsnStr ap704 = *al704; ap704 = tsn_append(ap704, (*(TsnStr *)tsn_arr_at_i(v_M3_hexes, tsn_ta_geti_strict((TsnView *)(v_bytes), v_i, 1), sizeof(TsnStr), tsn_undef_cell_str()))); *al704 = ap704; ap704; });
}
}
}
{ TsnStr tsn_ret = v_hex; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * f_M3_utf8ToBytes(TsnStr v_str) {
TsnMark tsn_m = tsn_mark();
if ((!tsn_str_eq(tsn_lit182, tsn_lit182))) {
{ tsn_exc = tsn_dyn_obj(({ struct C_Error * gx708 = (struct C_Error *)({ struct C_Error *nw707 = tsn_alloc(1, sizeof(struct C_Error)); nw707->cls = &cls_Error; ctor_Error(nw707, tsn_lit196); nw707; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx708; })); tsn_exc_pending = 1; { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } }
}
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx711 = (struct C_Uint8Array *)tsn_ta_new_copy(1, (TsnView *)(({ struct C_Uint8Array * gx710 = (struct C_Uint8Array *)((void)(({ struct C_TextEncoder * gx709 = (struct C_TextEncoder *)tsn_text_encoder_new(); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx709; })), tsn_text_encode(v_str)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx710; }))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx711; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct C_Uint8Array * f_M3_toBytes(TsnDyn v_data) {
if (tsn_str_eq(tsn_dyn_typeof(v_data), tsn_lit182)) {
(v_data = tsn_dyn_obj(({ struct C_Uint8Array * gx712 = (struct C_Uint8Array *)f_M3_utf8ToBytes(tsn_dyn_as_str(v_data)); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_Uint8Array *){0}; } gx712; })));
}
({ f_M3_abytes(((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")), ({ TsnArr *ra713 = tsn_arr_new(1); ra713; })); if (__builtin_expect(tsn_exc_pending, 0)) { return (struct C_Uint8Array *){0}; } });
{ struct C_Uint8Array * tsn_ret = ((struct C_Uint8Array *)tsn_dyn_as_ptr(v_data, 5, "要类的实例")); return tsn_ret; }
abort();
}

static void f_M4_setBigUint64(struct C_DataView * v_view, double v_byteOffset, TsnBig v_value, bool v_isLE) {
TsnMark tsn_m = tsn_mark();
if (tsn_str_eq(tsn_lit195, tsn_lit195)) {
{ ({ ({ TsnView * bq714_0 = (TsnView *)(v_view); double bq714_1 = v_byteOffset; TsnBig bq714_2 = v_value; bool bq714_3 = v_isLE; tsn_dv_set_big(bq714_0, bq714_1, bq714_2, bq714_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } }); tsn_release(tsn_m); return; }
}
TsnBig v__32n = ({ TsnBig gx715 = tsn_big_from_num(32.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx715; });
TsnBig v__u32_max = ({ TsnBig gx716 = tsn_big_from_num(4294967295.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx716; });
double v_wh = ({ double gx718 = tsn_big_to_num(tsn_big_and((({ TsnBig gx717 = tsn_big_shr(v_value, v__32n); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx717; })), v__u32_max)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx718; });
double v_wl = ({ double gx719 = tsn_big_to_num(tsn_big_and(v_value, v__u32_max)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx719; });
double v_h = (v_isLE ? 4.0 : 0.0);
double v_l = (v_isLE ? 0.0 : 4.0);
({ ({ TsnView * bq720_0 = (TsnView *)(v_view); double bq720_1 = (v_byteOffset + v_h); double bq720_2 = v_wh; bool bq720_3 = v_isLE; tsn_dv_set(bq720_0, bq720_1, 6, bq720_2, bq720_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ ({ TsnView * bq721_0 = (TsnView *)(v_view); double bq721_1 = (v_byteOffset + v_l); double bq721_2 = v_wl; bool bq721_3 = v_isLE; tsn_dv_set(bq721_0, bq721_1, 6, bq721_2, bq721_3); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static inline double f_M4_Chi(double v_a, double v_b, double v_c) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_a) & tsn_i32(v_b)))) ^ ((int32_t)((int64_t)(((int32_t)((int64_t)(~tsn_i32(v_a)))) & tsn_i32(v_c))))))); return tsn_ret; }
abort();
}

static inline int64_t fi_M4_Chi(int64_t v_a, int64_t v_b, int64_t v_c) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)(uint32_t)v_a) & ((int32_t)(uint32_t)v_b)))) ^ ((int32_t)((int64_t)(((int32_t)((int64_t)(~((int32_t)(uint32_t)v_a)))) & ((int32_t)(uint32_t)v_c)))))); return tsn_ret; }
abort();
}

static inline double f_M4_Maj(double v_a, double v_b, double v_c) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_a) & tsn_i32(v_b)))) ^ ((int32_t)((int64_t)(tsn_i32(v_a) & tsn_i32(v_c))))))) ^ ((int32_t)((int64_t)(tsn_i32(v_b) & tsn_i32(v_c))))))); return tsn_ret; }
abort();
}

static inline int64_t fi_M4_Maj(int64_t v_a, int64_t v_b, int64_t v_c) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)v_a) & ((int32_t)v_b)))) ^ ((int32_t)((int64_t)(((int32_t)v_a) & ((int32_t)v_c))))))) ^ ((int32_t)((int64_t)(((int32_t)v_b) & ((int32_t)v_c)))))); return tsn_ret; }
abort();
}

static inline void ctor_M5_SHA1(struct C_M5_SHA1 *this_) {
TsnMark tsn_m = tsn_mark();
({ ctor_HashMD_g0((struct C_HashMD_g0 *)this_, 64.0, 20.0, 8.0, false); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_A = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_in((TsnView *)(v_M5_SHA1_IV), 0LL, 6)) | ((int32_t)0LL))));
this_->f_B = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_in((TsnView *)(v_M5_SHA1_IV), 1LL, 6)) | ((int32_t)0LL))));
this_->f_C = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_in((TsnView *)(v_M5_SHA1_IV), 2LL, 6)) | ((int32_t)0LL))));
this_->f_D = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_in((TsnView *)(v_M5_SHA1_IV), 3LL, 6)) | ((int32_t)0LL))));
this_->f_E = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_in((TsnView *)(v_M5_SHA1_IV), 4LL, 6)) | ((int32_t)0LL))));
tsn_release(tsn_m);
}

static inline void m_M5_SHA1_destroy(struct C_M5_SHA1 *this_) {
TsnMark tsn_m = tsn_mark();
({ m_M5_SHA1_set((struct C_M5_SHA1 *)(this_), 0.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ f_M3_clean(({ TsnArr *ra733 = tsn_arr_new(1); TSN_PUSH(ra733, struct C_TypedArray *, ((struct C_TypedArray *)((this_)->f_buffer))); ra733; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static void m_M5_SHA1_set(struct C_M5_SHA1 *this_, double v_A, double v_B, double v_C, double v_D, double v_E) {
TsnMark tsn_m = tsn_mark();
((this_)->f_A = ((double)((int64_t)(tsn_i32(v_A) | ((int32_t)0LL)))));
((this_)->f_B = ((double)((int64_t)(tsn_i32(v_B) | ((int32_t)0LL)))));
((this_)->f_C = ((double)((int64_t)(tsn_i32(v_C) | ((int32_t)0LL)))));
((this_)->f_D = ((double)((int64_t)(tsn_i32(v_D) | ((int32_t)0LL)))));
((this_)->f_E = ((double)((int64_t)(tsn_i32(v_E) | ((int32_t)0LL)))));
tsn_release(tsn_m);
}

static void m_M5_SHA1_process(struct C_M5_SHA1 *this_, struct C_DataView * v_view, double v_offset) {
TsnMark tsn_m = tsn_mark();
{
int64_t v_i = 0LL;
uint8_t *tp734 = tsn_view_ptr((TsnView *)(v_M5_SHA1_W)); size_t tp734n = ((TsnView *)(v_M5_SHA1_W))->len; (void)tp734n;
for (; (v_i < 16LL); (((double)(v_i += 1)), (v_offset += 4.0))) {
({ int64_t bd736 = ((int64_t)(({ double gx738 = ({ TsnView * bq737_0 = (TsnView *)(v_view); double bq737_1 = v_offset; bool bq737_2 = false; tsn_dv_get(bq737_0, bq737_1, 6, bq737_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx738; }))); tsn_ta_puti_h(tp734, v_i, 6, bd736); (double)bd736; });
}
}
{
int64_t v_i = 16LL;
uint8_t *tp739 = tsn_view_ptr((TsnView *)(v_M5_SHA1_W)); size_t tp739n = ((TsnView *)(v_M5_SHA1_W))->len; (void)tp739n;
for (; (v_i < 80LL); ((double)(v_i += 1))) {
({ int64_t bd741 = fi_M3_rotl(((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_h(tp739, (v_i - 3LL), 6)) ^ ((int32_t)(uint32_t)tsn_ta_geti_h(tp739, (v_i - 8LL), 6))))) ^ ((int32_t)(uint32_t)tsn_ta_geti_h(tp739, (v_i - 14LL), 6))))) ^ ((int32_t)(uint32_t)tsn_ta_geti_h(tp739, (v_i - 16LL), 6)))), 1LL); tsn_ta_puti_h(tp739, v_i, 6, bd741); (double)bd741; });
}
}
struct C_M5_SHA1 * d742 = this_;
int32_t v_A = tsn_f2i((d742)->f_A);
int32_t v_B = tsn_f2i((d742)->f_B);
int32_t v_C = tsn_f2i((d742)->f_C);
int32_t v_D = tsn_f2i((d742)->f_D);
int32_t v_E = tsn_f2i((d742)->f_E);
{
int64_t v_i = 0LL;
uint8_t *tp743 = tsn_view_ptr((TsnView *)(v_M5_SHA1_W)); size_t tp743n = ((TsnView *)(v_M5_SHA1_W))->len; (void)tp743n;
for (; (v_i < 80LL); ((double)(v_i += 1))) {
{
int32_t v_F = 0;
int64_t v_K = 0;
if ((v_i < 20LL)) {
{
((double)(v_F = fi_M4_Chi(((int64_t)v_B), ((int64_t)v_C), ((int64_t)v_D))));
((double)(v_K = 1518500249LL));
}
}
else {
if ((v_i < 40LL)) {
{
((double)(v_F = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)v_B)) ^ ((int32_t)((int64_t)v_C))))) ^ ((int32_t)((int64_t)v_D))))));
((double)(v_K = 1859775393LL));
}
}
else {
if ((v_i < 60LL)) {
{
((double)(v_F = fi_M4_Maj(((int64_t)v_B), ((int64_t)v_C), ((int64_t)v_D))));
((double)(v_K = 2400959708LL));
}
}
else {
{
((double)(v_F = ((int64_t)(((int32_t)((int64_t)(((int32_t)((int64_t)v_B)) ^ ((int32_t)((int64_t)v_C))))) ^ ((int32_t)((int64_t)v_D))))));
((double)(v_K = 3395469782LL));
}
}
}
}
int32_t v_T = ((int64_t)(((int32_t)(uint32_t)((((fi_M3_rotl(((int64_t)v_A), 5LL) + ((int64_t)v_F)) + ((int64_t)v_E)) + v_K) + tsn_ta_geti_h(tp743, v_i, 6))) | ((int32_t)0LL)));
((double)(v_E = ((int64_t)v_D)));
((double)(v_D = ((int64_t)v_C)));
((double)(v_C = fi_M3_rotl(((int64_t)v_B), 30LL)));
((double)(v_B = ((int64_t)v_A)));
((double)(v_A = ((int64_t)v_T)));
}
}
}
((double)(v_A = ((int64_t)(((int32_t)(uint32_t)(((int64_t)v_A) + tsn_f2i((this_)->f_A))) | ((int32_t)0LL)))));
((double)(v_B = ((int64_t)(((int32_t)(uint32_t)(((int64_t)v_B) + tsn_f2i((this_)->f_B))) | ((int32_t)0LL)))));
((double)(v_C = ((int64_t)(((int32_t)(uint32_t)(((int64_t)v_C) + tsn_f2i((this_)->f_C))) | ((int32_t)0LL)))));
((double)(v_D = ((int64_t)(((int32_t)(uint32_t)(((int64_t)v_D) + tsn_f2i((this_)->f_D))) | ((int32_t)0LL)))));
((double)(v_E = ((int64_t)(((int32_t)(uint32_t)(((int64_t)v_E) + tsn_f2i((this_)->f_E))) | ((int32_t)0LL)))));
({ m_M5_SHA1_set((struct C_M5_SHA1 *)(this_), ((double)v_A), ((double)v_B), ((double)v_C), ((double)v_D), ((double)v_E)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static inline TsnArr * m_M5_SHA1_get(struct C_M5_SHA1 *this_) {
struct C_M5_SHA1 * d745 = this_;
int32_t v_A = tsn_f2i((d745)->f_A);
int32_t v_B = tsn_f2i((d745)->f_B);
int32_t v_C = tsn_f2i((d745)->f_C);
int32_t v_D = tsn_f2i((d745)->f_D);
int32_t v_E = tsn_f2i((d745)->f_E);
{ TsnArr * tsn_ret = ({ TsnArr *a746 = tsn_arr_new(1); TSN_PUSH(a746, double, ((double)v_A)); TSN_PUSH(a746, double, ((double)v_B)); TSN_PUSH(a746, double, ((double)v_C)); TSN_PUSH(a746, double, ((double)v_D)); TSN_PUSH(a746, double, ((double)v_E)); a746; }); return tsn_ret; }
abort();
}

static inline void m_M5_SHA1_roundClean(struct C_M5_SHA1 *this_) {
({ f_M3_clean(({ TsnArr *ra747 = tsn_arr_new(1); TSN_PUSH(ra747, struct C_TypedArray *, ((struct C_TypedArray *)(v_M5_SHA1_W))); ra747; })); if (__builtin_expect(tsn_exc_pending, 0)) { return; } });
}

static struct C_Hash_g1 * va_HashMD_g0_update_M5_SHA1(void *o, TsnDyn a0) { return ((struct C_Hash_g1 *)(m_HashMD_g0_update((struct C_HashMD_g0 *)o, a0))); }
static inline struct C_Uint8Array * lam_4(struct Env4 *env, TsnDyn v_msg) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx756 = (struct C_Uint8Array *)({ struct C_Hash_g1 *vo755 = ({ struct C_Hash_g1 * gx754 = (struct C_Hash_g1 *)({ struct C_Hash_g1 * sq751 = ({ struct C_Hash_g1 * gx750 = (struct C_Hash_g1 *)({ struct C_Hash_g1 * gx749 = (struct C_Hash_g1 *)({ TsnFn fn748 = v_hashCons; ((struct C_Hash_g1 * (*)(void *))fn748.code)(fn748.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx749; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx750; }); ({ struct C_Hash_g1 *vo753 = sq751; ((struct C_Hash_g1 * (*)(void *, TsnDyn))vo753->cls->vt[0])((void *)vo753, tsn_dyn_obj(({ struct C_Uint8Array * gx752 = (struct C_Uint8Array *)f_M3_toBytes(v_msg); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx752; }))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx754; }); ((struct C_Uint8Array * (*)(void *))vo755->cls->vt[2])((void *)vo755); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx756; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Hash_g1 * lam_5(struct Env5 *env) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Hash_g1 * tsn_ret = ({ struct C_Hash_g1 * gx762 = (struct C_Hash_g1 *)({ struct C_Hash_g1 * gx761 = (struct C_Hash_g1 *)({ TsnFn fn760 = v_hashCons; ((struct C_Hash_g1 * (*)(void *))fn760.code)(fn760.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g1 *){0}; } gx761; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g1 *){0}; } gx762; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct S1 * f_M3_createHasher_g0(TsnFn v_hashCons) {
TsnMark tsn_m = tsn_mark();
struct S1 * v_hashC = ({ struct S1 *co_ = tsn_alloc(1, sizeof(struct S1)); co_->f___call = ({ struct Env4 *e = tsn_alloc(1, sizeof(struct Env4)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_4, e }; }); co_; });
struct C_Hash_g1 * v_tmp = ({ struct C_Hash_g1 * gx759 = (struct C_Hash_g1 *)({ struct C_Hash_g1 * gx758 = (struct C_Hash_g1 *)({ TsnFn fn757 = v_hashCons; ((struct C_Hash_g1 * (*)(void *))fn757.code)(fn757.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx758; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx759; });
((v_hashC)->f_outputLen = (v_tmp)->f_outputLen);
((v_hashC)->f_blockLen = (v_tmp)->f_blockLen);
((v_hashC)->f_create = ({ struct Env5 *e = tsn_alloc(1, sizeof(struct Env5)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_5, e }; }));
{ struct S1 * tsn_ret = v_hashC; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M5_SHA1 * lam_6(void *env) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_SHA1 * tsn_ret = ({ struct C_M5_SHA1 * gx764 = (struct C_M5_SHA1 *)({ struct C_M5_SHA1 *nw763 = tsn_alloc(1, sizeof(struct C_M5_SHA1)); nw763->cls = &cls_M5_SHA1; ctor_M5_SHA1(nw763); nw763; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_SHA1 *){0}; } gx764; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static void ctor_Hash_g7(struct C_Hash_g7 *this_) {
this_->f_blockLen = 0;
this_->f_outputLen = 0;
}

static void ctor_Hash_g6(struct C_Hash_g6 *this_) {
this_->f_blockLen = 0;
this_->f_outputLen = 0;
}

static inline double lam_7(void *env, TsnDyn v__, double v_i) {
{ double tsn_ret = tsn_floor((v_M5_p32 * fabs(sin((v_i + 1.0))))); return tsn_ret; }
abort();
}

static inline void ctor_M5_MD5(struct C_M5_MD5 *this_) {
TsnMark tsn_m = tsn_mark();
({ ctor_HashMD_g2((struct C_HashMD_g2 *)this_, 64.0, 16.0, 8.0, true); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_A = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_z((TsnView *)(v_M5_MD5_IV), 0LL, 6)) | ((int32_t)0LL))));
this_->f_B = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_z((TsnView *)(v_M5_MD5_IV), 1LL, 6)) | ((int32_t)0LL))));
this_->f_C = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_z((TsnView *)(v_M5_MD5_IV), 2LL, 6)) | ((int32_t)0LL))));
this_->f_D = ((double)((int64_t)(((int32_t)(uint32_t)tsn_ta_geti_z((TsnView *)(v_M5_MD5_IV), 3LL, 6)) | ((int32_t)0LL))));
tsn_release(tsn_m);
}

static inline void m_M5_MD5_destroy(struct C_M5_MD5 *this_) {
TsnMark tsn_m = tsn_mark();
({ m_M5_MD5_set((struct C_M5_MD5 *)(this_), 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ f_M3_clean(({ TsnArr *ra773 = tsn_arr_new(1); TSN_PUSH(ra773, struct C_TypedArray *, ((struct C_TypedArray *)((this_)->f_buffer))); ra773; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static void m_M5_MD5_set(struct C_M5_MD5 *this_, double v_A, double v_B, double v_C, double v_D) {
TsnMark tsn_m = tsn_mark();
((this_)->f_A = ((double)((int64_t)(tsn_i32(v_A) | ((int32_t)0LL)))));
((this_)->f_B = ((double)((int64_t)(tsn_i32(v_B) | ((int32_t)0LL)))));
((this_)->f_C = ((double)((int64_t)(tsn_i32(v_C) | ((int32_t)0LL)))));
((this_)->f_D = ((double)((int64_t)(tsn_i32(v_D) | ((int32_t)0LL)))));
tsn_release(tsn_m);
}

static void m_M5_MD5_process(struct C_M5_MD5 *this_, struct C_DataView * v_view, double v_offset) {
TsnMark tsn_m = tsn_mark();
{
int64_t v_i = 0LL;
uint8_t *tp774 = tsn_view_ptr((TsnView *)(v_M5_MD5_W)); size_t tp774n = ((TsnView *)(v_M5_MD5_W))->len; (void)tp774n;
for (; (v_i < 16LL); (((double)(v_i += 1)), (v_offset += 4.0))) {
({ int64_t bd776 = ((int64_t)(({ double gx778 = ({ TsnView * bq777_0 = (TsnView *)(v_view); double bq777_1 = v_offset; bool bq777_2 = true; tsn_dv_get(bq777_0, bq777_1, 6, bq777_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx778; }))); tsn_ta_puti_h(tp774, v_i, 6, bd776); (double)bd776; });
}
}
struct C_M5_MD5 * d779 = this_;
int64_t v_A = tsn_f2i((d779)->f_A);
int64_t v_B = tsn_f2i((d779)->f_B);
int64_t v_C = tsn_f2i((d779)->f_C);
int64_t v_D = tsn_f2i((d779)->f_D);
{
int64_t v_i = 0LL;
for (; (v_i < 64LL); ((double)(v_i += 1))) {
{
int64_t v_F = 0;
int64_t v_g = 0;
TsnArr * v_s = ((TsnArr *){0});
if ((v_i < 16LL)) {
{
((double)(v_F = fi_M4_Chi(v_B, v_C, v_D)));
((double)(v_g = v_i));
(v_s = ({ static double cad781[] = { 7.0, 12.0, 17.0, 22.0 }; static TsnArr ca781 = { 4, 4, (char *)cad781, NULL, 0, NULL }; &ca781; }));
}
}
else {
if ((v_i < 32LL)) {
{
((double)(v_F = fi_M4_Chi(v_D, v_B, v_C)));
((double)(v_g = ((int64_t)((uint32_t)((5LL * v_i) + 1LL) % (uint32_t)16LL))));
(v_s = ({ static double cad782[] = { 5.0, 9.0, 14.0, 20.0 }; static TsnArr ca782 = { 4, 4, (char *)cad782, NULL, 0, NULL }; &ca782; }));
}
}
else {
if ((v_i < 48LL)) {
{
((double)(v_F = ((int64_t)(((int32_t)((int64_t)(((int32_t)(uint32_t)v_B) ^ ((int32_t)(uint32_t)v_C)))) ^ ((int32_t)(uint32_t)v_D)))));
((double)(v_g = ((int64_t)((uint32_t)((3LL * v_i) + 5LL) % (uint32_t)16LL))));
(v_s = ({ static double cad783[] = { 4.0, 11.0, 16.0, 23.0 }; static TsnArr ca783 = { 4, 4, (char *)cad783, NULL, 0, NULL }; &ca783; }));
}
}
else {
{
((double)(v_F = ((int64_t)(((int32_t)(uint32_t)v_C) ^ ((int32_t)((int64_t)(((int32_t)(uint32_t)v_B) | ((int32_t)((int64_t)(~((int32_t)(uint32_t)v_D)))))))))));
((double)(v_g = ((int64_t)((uint32_t)(7LL * v_i) % (uint32_t)16LL))));
(v_s = ({ static double cad784[] = { 6.0, 10.0, 15.0, 21.0 }; static TsnArr ca784 = { 4, 4, (char *)cad784, NULL, 0, NULL }; &ca784; }));
}
}
}
}
((double)(v_F = (((v_F + v_A) + tsn_f2i_elem((*(double *)tsn_arr_at_i(v_M5_K, v_i, sizeof(double), tsn_undef_cell_num())))) + tsn_ta_geti_in((TsnView *)(v_M5_MD5_W), v_g, 6))));
((double)(v_A = v_D));
((double)(v_D = v_C));
((double)(v_C = v_B));
((double)(v_B = v_B + fi_M3_rotl(v_F, ((int64_t)((double *)(v_s)->data)[((int64_t)((uint32_t)v_i % (uint32_t)4LL))]))));
}
}
}
((double)(v_A = ((int64_t)(((int32_t)(uint32_t)(v_A + tsn_f2i((this_)->f_A))) | ((int32_t)0LL)))));
((double)(v_B = ((int64_t)(((int32_t)(uint32_t)(v_B + tsn_f2i((this_)->f_B))) | ((int32_t)0LL)))));
((double)(v_C = ((int64_t)(((int32_t)(uint32_t)(v_C + tsn_f2i((this_)->f_C))) | ((int32_t)0LL)))));
((double)(v_D = ((int64_t)(((int32_t)(uint32_t)(v_D + tsn_f2i((this_)->f_D))) | ((int32_t)0LL)))));
({ m_M5_MD5_set((struct C_M5_MD5 *)(this_), ((double)v_A), ((double)v_B), ((double)v_C), ((double)v_D)); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static inline TsnArr * m_M5_MD5_get(struct C_M5_MD5 *this_) {
struct C_M5_MD5 * d786 = this_;
int32_t v_A = tsn_f2i((d786)->f_A);
int32_t v_B = tsn_f2i((d786)->f_B);
int32_t v_C = tsn_f2i((d786)->f_C);
int32_t v_D = tsn_f2i((d786)->f_D);
{ TsnArr * tsn_ret = ({ TsnArr *a787 = tsn_arr_new(1); TSN_PUSH(a787, double, ((double)v_A)); TSN_PUSH(a787, double, ((double)v_B)); TSN_PUSH(a787, double, ((double)v_C)); TSN_PUSH(a787, double, ((double)v_D)); a787; }); return tsn_ret; }
abort();
}

static inline void m_M5_MD5_roundClean(struct C_M5_MD5 *this_) {
({ f_M3_clean(({ TsnArr *ra788 = tsn_arr_new(1); TSN_PUSH(ra788, struct C_TypedArray *, ((struct C_TypedArray *)(v_M5_MD5_W))); ra788; })); if (__builtin_expect(tsn_exc_pending, 0)) { return; } });
}

static struct C_Hash_g3 * va_HashMD_g2_update_M5_MD5(void *o, TsnDyn a0) { return ((struct C_Hash_g3 *)(m_HashMD_g2_update((struct C_HashMD_g2 *)o, a0))); }
static inline struct C_Uint8Array * lam_8(struct Env8 *env, TsnDyn v_msg) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx797 = (struct C_Uint8Array *)({ struct C_Hash_g3 *vo796 = ({ struct C_Hash_g3 * gx795 = (struct C_Hash_g3 *)({ struct C_Hash_g3 * sq792 = ({ struct C_Hash_g3 * gx791 = (struct C_Hash_g3 *)({ struct C_Hash_g3 * gx790 = (struct C_Hash_g3 *)({ TsnFn fn789 = v_hashCons; ((struct C_Hash_g3 * (*)(void *))fn789.code)(fn789.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx790; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx791; }); ({ struct C_Hash_g3 *vo794 = sq792; ((struct C_Hash_g3 * (*)(void *, TsnDyn))vo794->cls->vt[0])((void *)vo794, tsn_dyn_obj(({ struct C_Uint8Array * gx793 = (struct C_Uint8Array *)f_M3_toBytes(v_msg); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx793; }))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx795; }); ((struct C_Uint8Array * (*)(void *))vo796->cls->vt[2])((void *)vo796); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx797; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Hash_g3 * lam_9(struct Env9 *env) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Hash_g3 * tsn_ret = ({ struct C_Hash_g3 * gx803 = (struct C_Hash_g3 *)({ struct C_Hash_g3 * gx802 = (struct C_Hash_g3 *)({ TsnFn fn801 = v_hashCons; ((struct C_Hash_g3 * (*)(void *))fn801.code)(fn801.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g3 *){0}; } gx802; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g3 *){0}; } gx803; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct S1 * f_M3_createHasher_g1(TsnFn v_hashCons) {
TsnMark tsn_m = tsn_mark();
struct S1 * v_hashC = ({ struct S1 *co_ = tsn_alloc(1, sizeof(struct S1)); co_->f___call = ({ struct Env8 *e = tsn_alloc(1, sizeof(struct Env8)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_8, e }; }); co_; });
struct C_Hash_g3 * v_tmp = ({ struct C_Hash_g3 * gx800 = (struct C_Hash_g3 *)({ struct C_Hash_g3 * gx799 = (struct C_Hash_g3 *)({ TsnFn fn798 = v_hashCons; ((struct C_Hash_g3 * (*)(void *))fn798.code)(fn798.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx799; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx800; });
((v_hashC)->f_outputLen = (v_tmp)->f_outputLen);
((v_hashC)->f_blockLen = (v_tmp)->f_blockLen);
((v_hashC)->f_create = ({ struct Env9 *e = tsn_alloc(1, sizeof(struct Env9)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_9, e }; }));
{ struct S1 * tsn_ret = v_hashC; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M5_MD5 * lam_10(void *env) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_MD5 * tsn_ret = ({ struct C_M5_MD5 * gx805 = (struct C_M5_MD5 *)({ struct C_M5_MD5 *nw804 = tsn_alloc(1, sizeof(struct C_M5_MD5)); nw804->cls = &cls_M5_MD5; ctor_M5_MD5(nw804); nw804; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_MD5 *){0}; } gx805; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_12(void *env, TsnDyn v__, double v_i) {
{ double tsn_ret = v_i; return tsn_ret; }
abort();
}

static inline struct C_Uint8Array * lam_11(void *env) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx816 = (struct C_Uint8Array *)tsn_ta_new_arr(1, ({ TsnArr * gx815 = (TsnArr *)({ TsnArr * sq811 = ({ TsnArr * gx810 = (TsnArr *)({ size_t in809 = tsn_arr_len_new(16.0); TsnDyn iv809 = tsn_dyn_num(0.0); TsnArr *ia809 = tsn_arr_new(0); for (size_t ii809 = 0; ii809 < in809; ii809++) TSN_PUSH(ia809, TsnDyn, iv809); ia809; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx810; }); ({ TsnArr *hs812 = sq811; TsnFn hf812 = ((TsnFn){ (void *)lam_12, NULL }); TsnArr *ho812 = tsn_arr_new(0); for (size_t hi812 = 0; hi812 < hs812->len; hi812++) { TSN_PUSH(ho812, double, ({ double gx814 = ({ TsnFn fn813 = hf812; ((double (*)(void *, TsnDyn, double))fn813.code)(fn813.env, ((TsnDyn *)hs812->data)[hi812], (double)hi812); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx814; })); } ho812; }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx815; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx816; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_14(void *env, double v_i) {
{ double tsn_ret = tsn_mod((((9.0 * v_i) + 5.0)), 16.0); return tsn_ret; }
abort();
}

static inline struct C_Uint8Array * lam_13(void *env) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx824 = (struct C_Uint8Array *)({ TsnView *hs821 = (TsnView *)(v_M5_Id160); TsnFn hf821 = ((TsnFn){ (void *)lam_14, NULL }); TsnView *ho821 = tsn_ta_alloc_like(hs821, hs821->len); for (size_t hi821 = 0; hi821 < hs821->len; hi821++) { double hv821 = ({ double gx823 = ({ TsnFn fn822 = hf821; ((double (*)(void *, double))fn822.code)(fn822.env, tsn_ta_at_k(hs821, hi821)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx823; }); if (hi821 < ho821->len) tsn_ta_put_k(ho821, hi821, hv821); } (struct C_Uint8Array *)ho821; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx824; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_16(void *env, double v_k) {
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ TsnView *bv835 = (TsnView *)(v_M5_Rho160); double bi835 = v_k; tsn_ta_get_strict(bv835, bi835, 1); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static TsnArr * lam_15(void *env) {
TsnMark tsn_m = tsn_mark();
TsnArr * v_L = ({ TsnArr *a828 = tsn_arr_new(1); TSN_PUSH(a828, struct C_Uint8Array *, v_M5_Id160); a828; });
TsnArr * v_R = ({ TsnArr *a829 = tsn_arr_new(1); TSN_PUSH(a829, struct C_Uint8Array *, v_M5_Pi160); a829; });
TsnArr * v_res = ({ TsnArr *a830 = tsn_arr_new(1); TSN_PUSH(a830, TsnArr *, v_L); TSN_PUSH(a830, TsnArr *, v_R); a830; });
{
int64_t v_i = 0LL;
for (; (v_i < 4LL); ((double)(v_i += 1))) {
{ TsnArr *fa832 = v_res; for (size_t fi832 = 0; fi832 < fa832->len; fi832++) { TsnArr * v_j = ((TsnArr * *)fa832->data)[fi832];
({ ({ struct C_Uint8Array * sq840 = ({ struct C_Uint8Array * gx839 = (struct C_Uint8Array *)({ TsnView *hs836 = (TsnView *)((*(struct C_Uint8Array * *)tsn_arr_at_i(v_j, v_i, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()))); TsnFn hf836 = ((TsnFn){ (void *)lam_16, NULL }); TsnView *ho836 = tsn_ta_alloc_like(hs836, hs836->len); for (size_t hi836 = 0; hi836 < hs836->len; hi836++) { double hv836 = ({ double gx838 = ({ TsnFn fn837 = hf836; ((double (*)(void *, double))fn837.code)(fn837.env, tsn_ta_at_k(hs836, hi836)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } gx838; }); if (hi836 < ho836->len) tsn_ta_put_k(ho836, hi836, hv836); } (struct C_Uint8Array *)ho836; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } gx839; }); TSN_PUSH(v_j, struct C_Uint8Array *, sq840); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (TsnArr *){0}; } });
} }
}
}
{ TsnArr * tsn_ret = v_res; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline TsnArr * lam_17(void *env) {
{ TsnArr * tsn_ret = (*(TsnArr * *)tsn_arr_at_i(v_M5_idxLR, 0LL, sizeof(TsnArr *), tsn_undef_cell_ptr())); return tsn_ret; }
abort();
}

static inline TsnArr * lam_18(void *env) {
{ TsnArr * tsn_ret = (*(TsnArr * *)tsn_arr_at_i(v_M5_idxLR, 1LL, sizeof(TsnArr *), tsn_undef_cell_ptr())); return tsn_ret; }
abort();
}

static inline struct C_Uint8Array * lam_19(void *env, TsnArr * v_i) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx859 = (struct C_Uint8Array *)tsn_ta_new_arr(1, v_i); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx859; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_21(struct Env21 *env, double v_j) {
double v_i = env->v_i;
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ TsnView *bv865 = (TsnView *)((*(struct C_Uint8Array * *)tsn_arr_at(v_M5_shifts160, v_i, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()))); double bi865 = v_j; tsn_ta_get_strict(bv865, bi865, 1); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * lam_20(void *env, struct C_Uint8Array * v_idx, double v_i) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx869 = (struct C_Uint8Array *)({ TsnView *hs866 = (TsnView *)(v_idx); TsnFn hf866 = ({ struct Env21 *e = tsn_alloc(0, sizeof(struct Env21)); e->v_i = v_i; (TsnFn){ (void *)lam_21, e }; }); TsnView *ho866 = tsn_ta_alloc_like(hs866, hs866->len); for (size_t hi866 = 0; hi866 < hs866->len; hi866++) { double hv866 = ({ double gx868 = ({ TsnFn fn867 = hf866; ((double (*)(void *, double))fn867.code)(fn867.env, tsn_ta_at_k(hs866, hi866)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx868; }); if (hi866 < ho866->len) tsn_ta_put_k(ho866, hi866, hv866); } (struct C_Uint8Array *)ho866; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx869; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline double lam_23(struct Env23 *env, double v_j) {
double v_i = env->v_i;
TsnMark tsn_m = tsn_mark();
{ double tsn_ret = ({ TsnView *bv876 = (TsnView *)((*(struct C_Uint8Array * *)tsn_arr_at(v_M5_shifts160, v_i, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()))); double bi876 = v_j; tsn_ta_get_strict(bv876, bi876, 1); }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Uint8Array * lam_22(void *env, struct C_Uint8Array * v_idx, double v_i) {
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx880 = (struct C_Uint8Array *)({ TsnView *hs877 = (TsnView *)(v_idx); TsnFn hf877 = ({ struct Env23 *e = tsn_alloc(0, sizeof(struct Env23)); e->v_i = v_i; (TsnFn){ (void *)lam_23, e }; }); TsnView *ho877 = tsn_ta_alloc_like(hs877, hs877->len); for (size_t hi877 = 0; hi877 < hs877->len; hi877++) { double hv877 = ({ double gx879 = ({ TsnFn fn878 = hf877; ((double (*)(void *, double))fn878.code)(fn878.env, tsn_ta_at_k(hs877, hi877)); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx879; }); if (hi877 < ho877->len) tsn_ta_put_k(ho877, hi877, hv877); } (struct C_Uint8Array *)ho877; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx880; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static double f_M5_ripemd_f(double v_group, double v_x, double v_y, double v_z) {
if ((v_group == 0.0)) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_x) ^ tsn_i32(v_y)))) ^ tsn_i32(v_z)))); return tsn_ret; }
}
if ((v_group == 1.0)) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_x) & tsn_i32(v_y)))) | ((int32_t)((int64_t)(((int32_t)((int64_t)(~tsn_i32(v_x)))) & tsn_i32(v_z))))))); return tsn_ret; }
}
if ((v_group == 2.0)) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_x) | ((int32_t)((int64_t)(~tsn_i32(v_y))))))) ^ tsn_i32(v_z)))); return tsn_ret; }
}
if ((v_group == 3.0)) {
{ double tsn_ret = ((double)((int64_t)(((int32_t)((int64_t)(tsn_i32(v_x) & tsn_i32(v_z)))) | ((int32_t)((int64_t)(tsn_i32(v_y) & ((int32_t)((int64_t)(~tsn_i32(v_z)))))))))); return tsn_ret; }
}
{ double tsn_ret = ((double)((int64_t)(tsn_i32(v_x) ^ ((int32_t)((int64_t)(tsn_i32(v_y) | ((int32_t)((int64_t)(~tsn_i32(v_z)))))))))); return tsn_ret; }
abort();
}

static int64_t fi_M5_ripemd_f(int64_t v_group, int64_t v_x, int64_t v_y, int64_t v_z) {
if ((v_group == 0LL)) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) ^ ((int32_t)v_y)))) ^ ((int32_t)v_z))); return tsn_ret; }
}
if ((v_group == 1LL)) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)v_y)))) | ((int32_t)((int64_t)(((int32_t)((int64_t)(~((int32_t)v_x)))) & ((int32_t)v_z)))))); return tsn_ret; }
}
if ((v_group == 2LL)) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) | ((int32_t)((int64_t)(~((int32_t)v_y))))))) ^ ((int32_t)v_z))); return tsn_ret; }
}
if ((v_group == 3LL)) {
{ int64_t tsn_ret = ((int64_t)(((int32_t)((int64_t)(((int32_t)v_x) & ((int32_t)v_z)))) | ((int32_t)((int64_t)(((int32_t)v_y) & ((int32_t)((int64_t)(~((int32_t)v_z))))))))); return tsn_ret; }
}
{ int64_t tsn_ret = ((int64_t)(((int32_t)v_x) ^ ((int32_t)((int64_t)(((int32_t)v_y) | ((int32_t)((int64_t)(~((int32_t)v_z))))))))); return tsn_ret; }
abort();
}

static inline void ctor_M5_RIPEMD160(struct C_M5_RIPEMD160 *this_) {
TsnMark tsn_m = tsn_mark();
({ ctor_HashMD_g4((struct C_HashMD_g4 *)this_, 64.0, 20.0, 8.0, true); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
this_->f_h0 = ((double)((int64_t)(((int32_t)1732584193LL) | ((int32_t)0LL))));
this_->f_h1 = ((double)((int64_t)(((int32_t)(uint32_t)4023233417LL) | ((int32_t)0LL))));
this_->f_h2 = ((double)((int64_t)(((int32_t)(uint32_t)2562383102LL) | ((int32_t)0LL))));
this_->f_h3 = ((double)((int64_t)(((int32_t)271733878LL) | ((int32_t)0LL))));
this_->f_h4 = ((double)((int64_t)(((int32_t)(uint32_t)3285377520LL) | ((int32_t)0LL))));
tsn_release(tsn_m);
}

static void m_M5_RIPEMD160_destroy(struct C_M5_RIPEMD160 *this_) {
TsnMark tsn_m = tsn_mark();
((this_)->f_destroyed = true);
({ f_M3_clean(({ TsnArr *ra890 = tsn_arr_new(1); TSN_PUSH(ra890, struct C_TypedArray *, ((struct C_TypedArray *)((this_)->f_buffer))); ra890; })); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
({ m_M5_RIPEMD160_set((struct C_M5_RIPEMD160 *)(this_), 0.0, 0.0, 0.0, 0.0, 0.0); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static void m_M5_RIPEMD160_set(struct C_M5_RIPEMD160 *this_, double v_h0, double v_h1, double v_h2, double v_h3, double v_h4) {
TsnMark tsn_m = tsn_mark();
((this_)->f_h0 = ((double)((int64_t)(tsn_i32(v_h0) | ((int32_t)0LL)))));
((this_)->f_h1 = ((double)((int64_t)(tsn_i32(v_h1) | ((int32_t)0LL)))));
((this_)->f_h2 = ((double)((int64_t)(tsn_i32(v_h2) | ((int32_t)0LL)))));
((this_)->f_h3 = ((double)((int64_t)(tsn_i32(v_h3) | ((int32_t)0LL)))));
((this_)->f_h4 = ((double)((int64_t)(tsn_i32(v_h4) | ((int32_t)0LL)))));
tsn_release(tsn_m);
}

static void m_M5_RIPEMD160_process(struct C_M5_RIPEMD160 *this_, struct C_DataView * v_view, double v_offset) {
TsnMark tsn_m = tsn_mark();
{
int64_t v_i = 0LL;
uint8_t *tp891 = tsn_view_ptr((TsnView *)(v_M5_BUF_160)); size_t tp891n = ((TsnView *)(v_M5_BUF_160))->len; (void)tp891n;
for (; (v_i < 16LL); (((double)(v_i += 1)), (v_offset += 4.0))) {
({ int64_t bd893 = ((int64_t)(({ double gx895 = ({ TsnView * bq894_0 = (TsnView *)(v_view); double bq894_1 = v_offset; bool bq894_2 = true; tsn_dv_get(bq894_0, bq894_1, 6, bq894_2); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } gx895; }))); tsn_ta_puti_h(tp891, v_i, 6, bd893); (double)bd893; });
}
}
int32_t v_al = ((int64_t)(((int32_t)tsn_f2i((this_)->f_h0)) | ((int32_t)0LL)));
int32_t v_ar = ((int64_t)v_al);
int32_t v_bl = ((int64_t)(((int32_t)tsn_f2i((this_)->f_h1)) | ((int32_t)0LL)));
int32_t v_br = ((int64_t)v_bl);
int32_t v_cl = ((int64_t)(((int32_t)tsn_f2i((this_)->f_h2)) | ((int32_t)0LL)));
int32_t v_cr = ((int64_t)v_cl);
int32_t v_dl = ((int64_t)(((int32_t)tsn_f2i((this_)->f_h3)) | ((int32_t)0LL)));
int32_t v_dr = ((int64_t)v_dl);
int32_t v_el = ((int64_t)(((int32_t)tsn_f2i((this_)->f_h4)) | ((int32_t)0LL)));
int32_t v_er = ((int64_t)v_el);
{
int64_t v_group = 0LL;
uint8_t *tp896 = tsn_view_ptr((TsnView *)(v_M5_Kl160)); size_t tp896n = ((TsnView *)(v_M5_Kl160))->len; (void)tp896n;
uint8_t *tp897 = tsn_view_ptr((TsnView *)(v_M5_Kr160)); size_t tp897n = ((TsnView *)(v_M5_Kr160))->len; (void)tp897n;
for (; (v_group < 5LL); ((double)(v_group += 1))) {
{
int64_t v_rGroup = (4LL - v_group);
int64_t v_hbl = tsn_ta_geti_h(tp896, v_group, 6);
int64_t v_hbr = tsn_ta_geti_h(tp897, v_group, 6);
struct C_Uint8Array * v_rl = (*(struct C_Uint8Array * *)tsn_arr_at_i(v_M5_idxL, v_group, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()));
struct C_Uint8Array * v_rr = (*(struct C_Uint8Array * *)tsn_arr_at_i(v_M5_idxR, v_group, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()));
struct C_Uint8Array * v_sl = (*(struct C_Uint8Array * *)tsn_arr_at_i(v_M5_shiftsL160, v_group, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()));
struct C_Uint8Array * v_sr = (*(struct C_Uint8Array * *)tsn_arr_at_i(v_M5_shiftsR160, v_group, sizeof(struct C_Uint8Array *), tsn_undef_cell_ptr()));
{
int64_t v_i = 0LL;
for (; (v_i < 16LL); ((double)(v_i += 1))) {
{
int32_t v_tl = ((int64_t)(((int32_t)(uint32_t)(fi_M3_rotl(((int64_t)tsn_i32(((((double)(((int64_t)v_al) + fi_M5_ripemd_f(v_group, ((int64_t)v_bl), ((int64_t)v_cl), ((int64_t)v_dl)))) + ({ TsnView *bv905 = (TsnView *)(v_M5_BUF_160); tsn_ta_get_nan_i(bv905, (int64_t)(tsn_ta_geti_strict((TsnView *)(v_rl), v_i, 1)), 6); })) + ((double)v_hbl)))), tsn_ta_geti_strict((TsnView *)(v_sl), v_i, 1)) + ((int64_t)v_el))) | ((int32_t)0LL)));
((((((double)(v_al = ((int64_t)v_el))), ((double)(v_el = ((int64_t)v_dl)))), ((double)(v_dl = ((int64_t)(((int32_t)fi_M3_rotl(((int64_t)v_cl), 10LL)) | ((int32_t)0LL)))))), ((double)(v_cl = ((int64_t)v_bl)))), ((double)(v_bl = ((int64_t)v_tl))));
}
}
}
{
int64_t v_i = 0LL;
for (; (v_i < 16LL); ((double)(v_i += 1))) {
{
int32_t v_tr = ((int64_t)(((int32_t)(uint32_t)(fi_M3_rotl(((int64_t)tsn_i32(((((double)(((int64_t)v_ar) + fi_M5_ripemd_f(v_rGroup, ((int64_t)v_br), ((int64_t)v_cr), ((int64_t)v_dr)))) + ({ TsnView *bv908 = (TsnView *)(v_M5_BUF_160); tsn_ta_get_nan_i(bv908, (int64_t)(tsn_ta_geti_strict((TsnView *)(v_rr), v_i, 1)), 6); })) + ((double)v_hbr)))), tsn_ta_geti_strict((TsnView *)(v_sr), v_i, 1)) + ((int64_t)v_er))) | ((int32_t)0LL)));
((((((double)(v_ar = ((int64_t)v_er))), ((double)(v_er = ((int64_t)v_dr)))), ((double)(v_dr = ((int64_t)(((int32_t)fi_M3_rotl(((int64_t)v_cr), 10LL)) | ((int32_t)0LL)))))), ((double)(v_cr = ((int64_t)v_br)))), ((double)(v_br = ((int64_t)v_tr))));
}
}
}
}
}
}
({ m_M5_RIPEMD160_set((struct C_M5_RIPEMD160 *)(this_), ((double)((int64_t)(((int32_t)(uint32_t)((tsn_f2i((this_)->f_h1) + ((int64_t)v_cl)) + ((int64_t)v_dr))) | ((int32_t)0LL)))), ((double)((int64_t)(((int32_t)(uint32_t)((tsn_f2i((this_)->f_h2) + ((int64_t)v_dl)) + ((int64_t)v_er))) | ((int32_t)0LL)))), ((double)((int64_t)(((int32_t)(uint32_t)((tsn_f2i((this_)->f_h3) + ((int64_t)v_el)) + ((int64_t)v_ar))) | ((int32_t)0LL)))), ((double)((int64_t)(((int32_t)(uint32_t)((tsn_f2i((this_)->f_h4) + ((int64_t)v_al)) + ((int64_t)v_br))) | ((int32_t)0LL)))), ((double)((int64_t)(((int32_t)(uint32_t)((tsn_f2i((this_)->f_h0) + ((int64_t)v_bl)) + ((int64_t)v_cr))) | ((int32_t)0LL))))); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return; } });
tsn_release(tsn_m);
}

static inline TsnArr * m_M5_RIPEMD160_get(struct C_M5_RIPEMD160 *this_) {
struct C_M5_RIPEMD160 * d909 = this_;
int32_t v_h0 = tsn_f2i((d909)->f_h0);
int32_t v_h1 = tsn_f2i((d909)->f_h1);
int32_t v_h2 = tsn_f2i((d909)->f_h2);
int32_t v_h3 = tsn_f2i((d909)->f_h3);
int32_t v_h4 = tsn_f2i((d909)->f_h4);
{ TsnArr * tsn_ret = ({ TsnArr *a910 = tsn_arr_new(1); TSN_PUSH(a910, double, ((double)v_h0)); TSN_PUSH(a910, double, ((double)v_h1)); TSN_PUSH(a910, double, ((double)v_h2)); TSN_PUSH(a910, double, ((double)v_h3)); TSN_PUSH(a910, double, ((double)v_h4)); a910; }); return tsn_ret; }
abort();
}

static inline void m_M5_RIPEMD160_roundClean(struct C_M5_RIPEMD160 *this_) {
({ f_M3_clean(({ TsnArr *ra911 = tsn_arr_new(1); TSN_PUSH(ra911, struct C_TypedArray *, ((struct C_TypedArray *)(v_M5_BUF_160))); ra911; })); if (__builtin_expect(tsn_exc_pending, 0)) { return; } });
}

static struct C_Hash_g5 * va_HashMD_g4_update_M5_RIPEMD160(void *o, TsnDyn a0) { return ((struct C_Hash_g5 *)(m_HashMD_g4_update((struct C_HashMD_g4 *)o, a0))); }
static inline struct C_Uint8Array * lam_24(struct Env24 *env, TsnDyn v_msg) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Uint8Array * tsn_ret = ({ struct C_Uint8Array * gx920 = (struct C_Uint8Array *)({ struct C_Hash_g5 *vo919 = ({ struct C_Hash_g5 * gx918 = (struct C_Hash_g5 *)({ struct C_Hash_g5 * sq915 = ({ struct C_Hash_g5 * gx914 = (struct C_Hash_g5 *)({ struct C_Hash_g5 * gx913 = (struct C_Hash_g5 *)({ TsnFn fn912 = v_hashCons; ((struct C_Hash_g5 * (*)(void *))fn912.code)(fn912.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx913; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx914; }); ({ struct C_Hash_g5 *vo917 = sq915; ((struct C_Hash_g5 * (*)(void *, TsnDyn))vo917->cls->vt[0])((void *)vo917, tsn_dyn_obj(({ struct C_Uint8Array * gx916 = (struct C_Uint8Array *)f_M3_toBytes(v_msg); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx916; }))); }); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx918; }); ((struct C_Uint8Array * (*)(void *))vo919->cls->vt[2])((void *)vo919); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Uint8Array *){0}; } gx920; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_Hash_g5 * lam_25(struct Env25 *env) {
TsnFn v_hashCons = env->v_hashCons;
TsnMark tsn_m = tsn_mark();
{ struct C_Hash_g5 * tsn_ret = ({ struct C_Hash_g5 * gx926 = (struct C_Hash_g5 *)({ struct C_Hash_g5 * gx925 = (struct C_Hash_g5 *)({ TsnFn fn924 = v_hashCons; ((struct C_Hash_g5 * (*)(void *))fn924.code)(fn924.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g5 *){0}; } gx925; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_Hash_g5 *){0}; } gx926; }); tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static struct S1 * f_M3_createHasher_g2(TsnFn v_hashCons) {
TsnMark tsn_m = tsn_mark();
struct S1 * v_hashC = ({ struct S1 *co_ = tsn_alloc(1, sizeof(struct S1)); co_->f___call = ({ struct Env24 *e = tsn_alloc(1, sizeof(struct Env24)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_24, e }; }); co_; });
struct C_Hash_g5 * v_tmp = ({ struct C_Hash_g5 * gx923 = (struct C_Hash_g5 *)({ struct C_Hash_g5 * gx922 = (struct C_Hash_g5 *)({ TsnFn fn921 = v_hashCons; ((struct C_Hash_g5 * (*)(void *))fn921.code)(fn921.env); }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx922; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct S1 *){0}; } gx923; });
((v_hashC)->f_outputLen = (v_tmp)->f_outputLen);
((v_hashC)->f_blockLen = (v_tmp)->f_blockLen);
((v_hashC)->f_create = ({ struct Env25 *e = tsn_alloc(1, sizeof(struct Env25)); e->v_hashCons = v_hashCons; (TsnFn){ (void *)lam_25, e }; }));
{ struct S1 * tsn_ret = v_hashC; tsn_release(tsn_m); return tsn_ret; }
tsn_release(tsn_m);
abort();
}

static inline struct C_M5_RIPEMD160 * lam_26(void *env) {
TsnMark tsn_m = tsn_mark();
{ struct C_M5_RIPEMD160 * tsn_ret = ({ struct C_M5_RIPEMD160 * gx928 = (struct C_M5_RIPEMD160 *)({ struct C_M5_RIPEMD160 *nw927 = tsn_alloc(1, sizeof(struct C_M5_RIPEMD160)); nw927->cls = &cls_M5_RIPEMD160; ctor_M5_RIPEMD160(nw927); nw927; }); if (__builtin_expect(tsn_exc_pending, 0)) { tsn_release(tsn_m); return (struct C_M5_RIPEMD160 *){0}; } gx928; }); tsn_release(tsn_m); return tsn_ret; }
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

static void tsn_mstub_HashMD_g0__cloneInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 _cloneInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g0_clone(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 clone \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g0_digest(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digest \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g0_digestInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digestInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g0_update(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 update \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g2__cloneInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 _cloneInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g2_clone(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 clone \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g2_digest(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digest \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g2_digestInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digestInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g2_update(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 update \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g4__cloneInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 _cloneInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g4_clone(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 clone \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g4_digest(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digest \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g4_digestInto(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 digestInto \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_HashMD_g4_update(void) { tsn_die("\346\212\212\347\261\273 HashMD \347\232\204\346\226\271\346\263\225 update \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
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
static void tsn_mstub_M5_MD5_destroy(void) { tsn_die("\346\212\212\347\261\273 MD5 \347\232\204\346\226\271\346\263\225 destroy \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_MD5_get(void) { tsn_die("\346\212\212\347\261\273 MD5 \347\232\204\346\226\271\346\263\225 get \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_MD5_process(void) { tsn_die("\346\212\212\347\261\273 MD5 \347\232\204\346\226\271\346\263\225 process \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_MD5_roundClean(void) { tsn_die("\346\212\212\347\261\273 MD5 \347\232\204\346\226\271\346\263\225 roundClean \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_MD5_set(void) { tsn_die("\346\212\212\347\261\273 MD5 \347\232\204\346\226\271\346\263\225 set \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_RIPEMD160_destroy(void) { tsn_die("\346\212\212\347\261\273 RIPEMD160 \347\232\204\346\226\271\346\263\225 destroy \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_RIPEMD160_get(void) { tsn_die("\346\212\212\347\261\273 RIPEMD160 \347\232\204\346\226\271\346\263\225 get \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_RIPEMD160_process(void) { tsn_die("\346\212\212\347\261\273 RIPEMD160 \347\232\204\346\226\271\346\263\225 process \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_RIPEMD160_roundClean(void) { tsn_die("\346\212\212\347\261\273 RIPEMD160 \347\232\204\346\226\271\346\263\225 roundClean \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_RIPEMD160_set(void) { tsn_die("\346\212\212\347\261\273 RIPEMD160 \347\232\204\346\226\271\346\263\225 set \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_SHA1_destroy(void) { tsn_die("\346\212\212\347\261\273 SHA1 \347\232\204\346\226\271\346\263\225 destroy \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_SHA1_get(void) { tsn_die("\346\212\212\347\261\273 SHA1 \347\232\204\346\226\271\346\263\225 get \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_SHA1_process(void) { tsn_die("\346\212\212\347\261\273 SHA1 \347\232\204\346\226\271\346\263\225 process \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_SHA1_roundClean(void) { tsn_die("\346\212\212\347\261\273 SHA1 \347\232\204\346\226\271\346\263\225 roundClean \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static void tsn_mstub_M5_SHA1_set(void) { tsn_die("\346\212\212\347\261\273 SHA1 \347\232\204\346\226\271\346\263\225 set \344\273\216\345\212\250\346\200\201\345\200\274\351\207\214\350\257\273\345\207\272\346\235\245\345\275\223\345\207\275\346\225\260\350\260\203\347\224\250\350\277\230\344\270\215\346\224\257\346\214\201"); }
static bool tsn_cls_get_impl(void *p, TsnStr key, TsnDyn *out) {
const TsnClass *c = *(const TsnClass **)p;
if (tsn_cls_same(c, &cls_HashMD_g0)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g0 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g0 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g0 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g0 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g0 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g0 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g0 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g0 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g0 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g0 *)p)->f_destroyed); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_update, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_HashMD_g2)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g2 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g2 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g2 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g2 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g2 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g2 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g2 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g2 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g2 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g2 *)p)->f_destroyed); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_update, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_HashMD_g4)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g4 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g4 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g4 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g4 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g4 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_HashMD_g4 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g4 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g4 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_HashMD_g4 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_HashMD_g4 *)p)->f_destroyed); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_update, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_Hash_g1)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_Hash_g1 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_Hash_g1 *)p)->f_outputLen); return true; } return false; }
if (tsn_cls_same(c, &cls_Hash_g3)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_Hash_g3 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_Hash_g3 *)p)->f_outputLen); return true; } return false; }
if (tsn_cls_same(c, &cls_Hash_g5)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_Hash_g5 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_Hash_g5 *)p)->f_outputLen); return true; } return false; }
if (tsn_cls_same(c, &cls_Hash_g6)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_Hash_g6 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_Hash_g6 *)p)->f_outputLen); return true; } return false; }
if (tsn_cls_same(c, &cls_Hash_g7)) { if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_Hash_g7 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_Hash_g7 *)p)->f_outputLen); return true; } return false; }
if (tsn_cls_same(c, &cls_M1_Date)) { if (key.len == 3 && memcmp(tsn_sdata(&key), "__t", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_Date *)p)->f___t); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "getDate", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getDate, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "getDay", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getDay, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getFullYear", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getFullYear, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "getHours", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getHours, NULL }); return true; } if (key.len == 15 && memcmp(tsn_sdata(&key), "getMilliseconds", 15) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMilliseconds, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getMinutes", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMinutes, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "getMonth", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getMonth, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getSeconds", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getSeconds, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "getTime", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getTime, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "getTimezoneOffset", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getTimezoneOffset, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "getUTCDate", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCDate, NULL }); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "getUTCDay", 9) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCDay, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "getUTCFullYear", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCFullYear, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getUTCHours", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCHours, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "getUTCMilliseconds", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMilliseconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "getUTCMinutes", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMinutes, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "getUTCMonth", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCMonth, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "getUTCSeconds", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_getUTCSeconds, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "setDate", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setDate, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setFullYear", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setFullYear__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear__2, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setFullYear__3", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setFullYear__3, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "setHours", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__2", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__2, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__3", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setHours__4", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setHours__4, NULL }); return true; } if (key.len == 15 && memcmp(tsn_sdata(&key), "setMilliseconds", 15) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMilliseconds, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setMinutes", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setMinutes__2", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes__2, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setMinutes__3", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMinutes__3, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "setMonth", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMonth, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setMonth__2", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setMonth__2, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setSeconds", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setSeconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setSeconds__2", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setSeconds__2, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "setTime", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setTime, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "setUTCDate", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCDate, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCFullYear", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "setUTCFullYear__2", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear__2, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "setUTCFullYear__3", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCFullYear__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setUTCHours", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__2, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__3", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__3, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCHours__4", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCHours__4, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "setUTCMilliseconds", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMilliseconds, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setUTCMinutes", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCMinutes__2", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes__2, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCMinutes__3", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMinutes__3, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "setUTCMonth", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMonth, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "setUTCMonth__2", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCMonth__2, NULL }); return true; } if (key.len == 13 && memcmp(tsn_sdata(&key), "setUTCSeconds", 13) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCSeconds, NULL }); return true; } if (key.len == 16 && memcmp(tsn_sdata(&key), "setUTCSeconds__2", 16) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_setUTCSeconds__2, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "toDateString", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toDateString, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "toISOString", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toISOString, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "toJSON", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toJSON, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "toLocaleDateString", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleDateString, NULL }); return true; } if (key.len == 21 && memcmp(tsn_sdata(&key), "toLocaleDateString__l", 21) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleDateString__l, NULL }); return true; } if (key.len == 14 && memcmp(tsn_sdata(&key), "toLocaleString", 14) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleString, NULL }); return true; } if (key.len == 17 && memcmp(tsn_sdata(&key), "toLocaleString__l", 17) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleString__l, NULL }); return true; } if (key.len == 18 && memcmp(tsn_sdata(&key), "toLocaleTimeString", 18) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleTimeString, NULL }); return true; } if (key.len == 21 && memcmp(tsn_sdata(&key), "toLocaleTimeString__l", 21) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toLocaleTimeString__l, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "toString", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toString, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "toTimeString", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toTimeString, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "toUTCString", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_toUTCString, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "valueOf", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_Date_valueOf, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M1_DateParser)) { if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_pos); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "namedMonth", 10) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_namedMonth); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "iso", 3) == 0) { *out = tsn_dyn_bool(((struct C_M1_DateParser *)p)->f_iso); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "hourOffset", 10) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_hourOffset); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "tzSign", 6) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzSign); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "tzHour", 6) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzHour); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "tzMin", 5) == 0) { *out = tsn_dyn_num(((struct C_M1_DateParser *)p)->f_tzMin); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "es5", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_es5, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "finish", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_finish, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isEnd", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isEnd, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "isFixed", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isFixed, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isNum", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isNum, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "isSign", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isSign, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "isSym", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isSym, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "isZ", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_isZ, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "legacy", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_legacy, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "millis", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_millis, NULL }); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "next", 4) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_next, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "num", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_num, NULL }); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "push", 4) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_push, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "reset", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_reset, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "skipSym", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_skipSym, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "timeAdd", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeAdd, NULL }); return true; } if (key.len == 12 && memcmp(tsn_sdata(&key), "timeAddFinal", 12) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeAddFinal, NULL }); return true; } if (key.len == 11 && memcmp(tsn_sdata(&key), "timeExpects", 11) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_timeExpects, NULL }); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "tokenize", 8) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_tokenize, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "tzSet", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M1_DateParser_tzSet, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M1_TsnDateFormat)) { if (key.len == 6 && memcmp(tsn_sdata(&key), "locale", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_locale); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "zone", 4) == 0) { *out = tsn_dyn_num(((struct C_M1_TsnDateFormat *)p)->f_zone); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pat", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_pat); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "patFmt", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_patFmt); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "dateStyle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_dateStyle); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "timeStyle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_timeStyle); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "hourCycle", 9) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_hourCycle); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "weekday", 7) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_weekday); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "year", 4) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_year); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "month", 5) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_month); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "day", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_day); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "hour", 4) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_hour); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "minute", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_minute); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "second", 6) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_second); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "fsd", 3) == 0) { *out = tsn_dyn_num(((struct C_M1_TsnDateFormat *)p)->f_fsd); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "tzn", 3) == 0) { *out = tsn_dyn_str(((struct C_M1_TsnDateFormat *)p)->f_tzn); return true; } return false; }
if (tsn_cls_same(c, &cls_M5_MD5)) { if (key.len == 1 && memcmp(tsn_sdata(&key), "A", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_A); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "B", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_B); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "C", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_C); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "D", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_D); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_M5_MD5 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_M5_MD5 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_M5_MD5 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_M5_MD5 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_M5_MD5 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_M5_MD5 *)p)->f_destroyed); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "destroy", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_MD5_destroy, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "get", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_MD5_get, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "process", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_MD5_process, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "roundClean", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_MD5_roundClean, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "set", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_MD5_set, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g2_update, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M5_RIPEMD160)) { if (key.len == 2 && memcmp(tsn_sdata(&key), "h0", 2) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_h0); return true; } if (key.len == 2 && memcmp(tsn_sdata(&key), "h1", 2) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_h1); return true; } if (key.len == 2 && memcmp(tsn_sdata(&key), "h2", 2) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_h2); return true; } if (key.len == 2 && memcmp(tsn_sdata(&key), "h3", 2) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_h3); return true; } if (key.len == 2 && memcmp(tsn_sdata(&key), "h4", 2) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_h4); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_M5_RIPEMD160 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_M5_RIPEMD160 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_M5_RIPEMD160 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_M5_RIPEMD160 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_M5_RIPEMD160 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_M5_RIPEMD160 *)p)->f_destroyed); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "destroy", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_RIPEMD160_destroy, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "get", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_RIPEMD160_get, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "process", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_RIPEMD160_process, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "roundClean", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_RIPEMD160_roundClean, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "set", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_RIPEMD160_set, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g4_update, NULL }); return true; } return false; }
if (tsn_cls_same(c, &cls_M5_SHA1)) { if (key.len == 1 && memcmp(tsn_sdata(&key), "A", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_A); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "B", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_B); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "C", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_C); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "D", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_D); return true; } if (key.len == 1 && memcmp(tsn_sdata(&key), "E", 1) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_E); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "blockLen", 8) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_blockLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "outputLen", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_outputLen); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "padOffset", 9) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_padOffset); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "isLE", 4) == 0) { *out = tsn_dyn_bool(((struct C_M5_SHA1 *)p)->f_isLE); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "buffer", 6) == 0) { *out = tsn_dyn_obj(((struct C_M5_SHA1 *)p)->f_buffer); return true; } if (key.len == 4 && memcmp(tsn_sdata(&key), "view", 4) == 0) { *out = tsn_dyn_obj(((struct C_M5_SHA1 *)p)->f_view); return true; } if (key.len == 8 && memcmp(tsn_sdata(&key), "finished", 8) == 0) { *out = tsn_dyn_bool(((struct C_M5_SHA1 *)p)->f_finished); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "length", 6) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_length); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "pos", 3) == 0) { *out = tsn_dyn_num(((struct C_M5_SHA1 *)p)->f_pos); return true; } if (key.len == 9 && memcmp(tsn_sdata(&key), "destroyed", 9) == 0) { *out = tsn_dyn_bool(((struct C_M5_SHA1 *)p)->f_destroyed); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "destroy", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_SHA1_destroy, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "get", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_SHA1_get, NULL }); return true; } if (key.len == 7 && memcmp(tsn_sdata(&key), "process", 7) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_SHA1_process, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "roundClean", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_SHA1_roundClean, NULL }); return true; } if (key.len == 3 && memcmp(tsn_sdata(&key), "set", 3) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_M5_SHA1_set, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "_cloneInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0__cloneInto, NULL }); return true; } if (key.len == 5 && memcmp(tsn_sdata(&key), "clone", 5) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_clone, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "digest", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_digest, NULL }); return true; } if (key.len == 10 && memcmp(tsn_sdata(&key), "digestInto", 10) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_digestInto, NULL }); return true; } if (key.len == 6 && memcmp(tsn_sdata(&key), "update", 6) == 0) { *out = tsn_dyn_fn((TsnFn){ (void *)tsn_mstub_HashMD_g0_update, NULL }); return true; } return false; }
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
v_M0_DATE_PAT = tsn_lit0;
tsn_add_root(&v_M0_DATE_JOIN, sizeof v_M0_DATE_JOIN);
v_M0_DATE_JOIN = tsn_lit3;
tsn_add_root(&v_M0_TIME_PAT, sizeof v_M0_TIME_PAT);
v_M0_TIME_PAT = tsn_lit4;
tsn_add_root(&v_M0_EXCEPT_PAT, sizeof v_M0_EXCEPT_PAT);
v_M0_EXCEPT_PAT = tsn_lit5;
tsn_add_root(&v_M0_STYLE_PAT, sizeof v_M0_STYLE_PAT);
v_M0_STYLE_PAT = tsn_lit6;
v_M1_MS_DAY = 86400000LL;
v_M1_MAX_TIME = 8640000000000000LL;
v_M1_MAX_LOCAL = (8640000000000000LL + 2592000000LL);
tsn_add_root(&v_M1_DAY_NAMES, sizeof v_M1_DAY_NAMES);
v_M1_DAY_NAMES = ({ TsnArr *a165 = tsn_arr_new(2); TSN_PUSH(a165, TsnStr, tsn_lit7); TSN_PUSH(a165, TsnStr, tsn_lit8); TSN_PUSH(a165, TsnStr, tsn_lit9); TSN_PUSH(a165, TsnStr, tsn_lit10); TSN_PUSH(a165, TsnStr, tsn_lit11); TSN_PUSH(a165, TsnStr, tsn_lit12); TSN_PUSH(a165, TsnStr, tsn_lit13); a165; });
tsn_add_root(&v_M1_MONTH_NAMES, sizeof v_M1_MONTH_NAMES);
v_M1_MONTH_NAMES = ({ TsnArr *a166 = tsn_arr_new(2); TSN_PUSH(a166, TsnStr, tsn_lit14); TSN_PUSH(a166, TsnStr, tsn_lit15); TSN_PUSH(a166, TsnStr, tsn_lit16); TSN_PUSH(a166, TsnStr, tsn_lit17); TSN_PUSH(a166, TsnStr, tsn_lit18); TSN_PUSH(a166, TsnStr, tsn_lit19); TSN_PUSH(a166, TsnStr, tsn_lit20); TSN_PUSH(a166, TsnStr, tsn_lit21); TSN_PUSH(a166, TsnStr, tsn_lit22); TSN_PUSH(a166, TsnStr, tsn_lit23); TSN_PUSH(a166, TsnStr, tsn_lit24); TSN_PUSH(a166, TsnStr, tsn_lit25); a166; });
tsn_add_root(&v_M1_CUM, sizeof v_M1_CUM);
v_M1_CUM = ({ TsnArr *a167 = tsn_arr_new(2); TSN_PUSH(a167, double, 0.0); TSN_PUSH(a167, double, 31.0); TSN_PUSH(a167, double, 59.0); TSN_PUSH(a167, double, 90.0); TSN_PUSH(a167, double, 120.0); TSN_PUSH(a167, double, 151.0); TSN_PUSH(a167, double, 181.0); TSN_PUSH(a167, double, 212.0); TSN_PUSH(a167, double, 243.0); TSN_PUSH(a167, double, 273.0); TSN_PUSH(a167, double, 304.0); TSN_PUSH(a167, double, 334.0); a167; });
tsn_add_root(&v_M1_CUM_LEAP, sizeof v_M1_CUM_LEAP);
v_M1_CUM_LEAP = ({ TsnArr *a168 = tsn_arr_new(2); TSN_PUSH(a168, double, 0.0); TSN_PUSH(a168, double, 31.0); TSN_PUSH(a168, double, 60.0); TSN_PUSH(a168, double, 91.0); TSN_PUSH(a168, double, 121.0); TSN_PUSH(a168, double, 152.0); TSN_PUSH(a168, double, 182.0); TSN_PUSH(a168, double, 213.0); TSN_PUSH(a168, double, 244.0); TSN_PUSH(a168, double, 274.0); TSN_PUSH(a168, double, 305.0); TSN_PUSH(a168, double, 335.0); a168; });
v_M1_cy = 1970.0;
v_M1_cm = 0.0;
vi_M1_cm = 0LL;
v_M1_cd = 1.0;
v_M1_civKey = NAN;
v_M1_offSec = NAN;
v_M1_offVal = 0.0;
tsn_add_root(&v_M1_tzNames, sizeof v_M1_tzNames);
v_M1_tzNames = ({ TsnArr *a182 = tsn_arr_new(2); a182; });
v_M1_tzNamesLoaded = false;
v_M1_tzNameFrom = 0.0;
tsn_add_root(&v_M1_fmtTables, sizeof v_M1_fmtTables);
v_M1_fmtTables = ({ TsnArr *a197 = tsn_arr_new(2); a197; });
tsn_add_root(&v_M1_WEEKDAY_LONG, sizeof v_M1_WEEKDAY_LONG);
v_M1_WEEKDAY_LONG = ({ TsnArr *a229 = tsn_arr_new(2); TSN_PUSH(a229, TsnStr, tsn_lit47); TSN_PUSH(a229, TsnStr, tsn_lit48); TSN_PUSH(a229, TsnStr, tsn_lit49); TSN_PUSH(a229, TsnStr, tsn_lit50); TSN_PUSH(a229, TsnStr, tsn_lit51); TSN_PUSH(a229, TsnStr, tsn_lit52); TSN_PUSH(a229, TsnStr, tsn_lit53); a229; });
tsn_add_root(&v_M1_MONTH_LONG, sizeof v_M1_MONTH_LONG);
v_M1_MONTH_LONG = ({ TsnArr *a230 = tsn_arr_new(2); TSN_PUSH(a230, TsnStr, tsn_lit54); TSN_PUSH(a230, TsnStr, tsn_lit55); TSN_PUSH(a230, TsnStr, tsn_lit56); TSN_PUSH(a230, TsnStr, tsn_lit57); TSN_PUSH(a230, TsnStr, tsn_lit18); TSN_PUSH(a230, TsnStr, tsn_lit58); TSN_PUSH(a230, TsnStr, tsn_lit59); TSN_PUSH(a230, TsnStr, tsn_lit60); TSN_PUSH(a230, TsnStr, tsn_lit61); TSN_PUSH(a230, TsnStr, tsn_lit62); TSN_PUSH(a230, TsnStr, tsn_lit63); TSN_PUSH(a230, TsnStr, tsn_lit64); a230; });
tsn_add_root(&v_M1_NUM2, sizeof v_M1_NUM2);
v_M1_NUM2 = ({ TsnArr *a237 = tsn_arr_new(2); TSN_PUSH(a237, TsnStr, tsn_lit67); TSN_PUSH(a237, TsnStr, tsn_lit68); a237; });
tsn_add_root(&v_M1_STYLES, sizeof v_M1_STYLES);
v_M1_STYLES = ({ TsnArr *a238 = tsn_arr_new(2); TSN_PUSH(a238, TsnStr, tsn_lit69); TSN_PUSH(a238, TsnStr, tsn_lit70); TSN_PUSH(a238, TsnStr, tsn_lit71); TSN_PUSH(a238, TsnStr, tsn_lit72); a238; });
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
v_M1_WORDS = ({ TsnArr *a381 = tsn_arr_new(2); TSN_PUSH(a381, double, 106.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 110.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 1.0); TSN_PUSH(a381, double, 102.0); TSN_PUSH(a381, double, 101.0); TSN_PUSH(a381, double, 98.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 2.0); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 114.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 3.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 112.0); TSN_PUSH(a381, double, 114.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 4.0); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 121.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 5.0); TSN_PUSH(a381, double, 106.0); TSN_PUSH(a381, double, 117.0); TSN_PUSH(a381, double, 110.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 6.0); TSN_PUSH(a381, double, 106.0); TSN_PUSH(a381, double, 117.0); TSN_PUSH(a381, double, 108.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 7.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 117.0); TSN_PUSH(a381, double, 103.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 8.0); TSN_PUSH(a381, double, 115.0); TSN_PUSH(a381, double, 101.0); TSN_PUSH(a381, double, 112.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 9.0); TSN_PUSH(a381, double, 111.0); TSN_PUSH(a381, double, 99.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 10.0); TSN_PUSH(a381, double, 110.0); TSN_PUSH(a381, double, 111.0); TSN_PUSH(a381, double, 118.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 11.0); TSN_PUSH(a381, double, 100.0); TSN_PUSH(a381, double, 101.0); TSN_PUSH(a381, double, 99.0); TSN_PUSH(a381, double, ((double)v_M1_K_MONTH)); TSN_PUSH(a381, double, 12.0); TSN_PUSH(a381, double, 97.0); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, ((double)v_M1_K_AMPM)); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 112.0); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, ((double)v_M1_K_AMPM)); TSN_PUSH(a381, double, 12.0); TSN_PUSH(a381, double, 117.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 117.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, 99.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 122.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 103.0); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 99.0); TSN_PUSH(a381, double, 100.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-5.0)); TSN_PUSH(a381, double, 99.0); TSN_PUSH(a381, double, 115.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-6.0)); TSN_PUSH(a381, double, 101.0); TSN_PUSH(a381, double, 100.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-4.0)); TSN_PUSH(a381, double, 101.0); TSN_PUSH(a381, double, 115.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-5.0)); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 100.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-6.0)); TSN_PUSH(a381, double, 109.0); TSN_PUSH(a381, double, 115.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-7.0)); TSN_PUSH(a381, double, 112.0); TSN_PUSH(a381, double, 100.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-7.0)); TSN_PUSH(a381, double, 112.0); TSN_PUSH(a381, double, 115.0); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, ((double)v_M1_K_ZONE)); TSN_PUSH(a381, double, (-8.0)); TSN_PUSH(a381, double, 116.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, 0.0); TSN_PUSH(a381, double, ((double)v_M1_K_T)); TSN_PUSH(a381, double, 0.0); a381; });
v_M1_NONE = (-1LL);
tsn_add_root(&v_M1_theParser, sizeof v_M1_theParser);
v_M1_theParser = ({ struct C_M1_DateParser * gx558 = (struct C_M1_DateParser *)({ struct C_M1_DateParser *nw557 = tsn_alloc(1, sizeof(struct C_M1_DateParser)); nw557->cls = &cls_M1_DateParser; ctor_M1_DateParser(nw557); nw557; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx558; });
v_M1_blankNew = false;
tsn_add_root(&v_M2_crypto, sizeof v_M2_crypto);
v_M2_crypto = (&tsn_crypto_obj);
v_M3_isLE = ({ bool gx688 = ({ bool gx687 = ({ TsnFn fn686 = (((TsnFn){ (void *)lam_1, NULL })); ((bool (*)(void *))fn686.code)(fn686.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx687; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx688; });
v_M3_hasHexBuiltin = ({ bool gx692 = ({ bool gx691 = ({ TsnFn fn690 = (((TsnFn){ (void *)lam_2, NULL })); ((bool (*)(void *))fn690.code)(fn690.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx691; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx692; });
tsn_add_root(&v_M3_hexes, sizeof v_M3_hexes);
v_M3_hexes = ({ TsnArr * gx699 = (TsnArr *)({ size_t in696 = tsn_arr_len_from(256.0); TsnFn if696 = ((TsnFn){ (void *)lam_3, NULL }); TsnArr *ia696 = tsn_arr_new(1); for (size_t ii696 = 0; ii696 < in696; ii696++) { TsnStr iv696 = ({ TsnStr gx698 = ({ TsnFn fn697 = if696; ((TsnStr (*)(void *, TsnDyn, double))fn697.code)(fn697.env, tsn_dyn_nil(1), (double)ii696); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx698; }); TSN_PUSH(ia696, TsnStr, iv696); } ia696; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx699; });
tsn_add_root(&v_M4_SHA256_IV, sizeof v_M4_SHA256_IV);
v_M4_SHA256_IV = ({ struct C_Uint32Array * gx723 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a722 = tsn_arr_new(2); TSN_PUSH(a722, double, 1779033703.0); TSN_PUSH(a722, double, 3144134277.0); TSN_PUSH(a722, double, 1013904242.0); TSN_PUSH(a722, double, 2773480762.0); TSN_PUSH(a722, double, 1359893119.0); TSN_PUSH(a722, double, 2600822924.0); TSN_PUSH(a722, double, 528734635.0); TSN_PUSH(a722, double, 1541459225.0); a722; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx723; });
tsn_add_root(&v_M4_SHA224_IV, sizeof v_M4_SHA224_IV);
v_M4_SHA224_IV = ({ struct C_Uint32Array * gx725 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a724 = tsn_arr_new(2); TSN_PUSH(a724, double, 3238371032.0); TSN_PUSH(a724, double, 914150663.0); TSN_PUSH(a724, double, 812702999.0); TSN_PUSH(a724, double, 4144912697.0); TSN_PUSH(a724, double, 4290775857.0); TSN_PUSH(a724, double, 1750603025.0); TSN_PUSH(a724, double, 1694076839.0); TSN_PUSH(a724, double, 3204075428.0); a724; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx725; });
tsn_add_root(&v_M4_SHA384_IV, sizeof v_M4_SHA384_IV);
v_M4_SHA384_IV = ({ struct C_Uint32Array * gx727 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a726 = tsn_arr_new(2); TSN_PUSH(a726, double, 3418070365.0); TSN_PUSH(a726, double, 3238371032.0); TSN_PUSH(a726, double, 1654270250.0); TSN_PUSH(a726, double, 914150663.0); TSN_PUSH(a726, double, 2438529370.0); TSN_PUSH(a726, double, 812702999.0); TSN_PUSH(a726, double, 355462360.0); TSN_PUSH(a726, double, 4144912697.0); TSN_PUSH(a726, double, 1731405415.0); TSN_PUSH(a726, double, 4290775857.0); TSN_PUSH(a726, double, 2394180231.0); TSN_PUSH(a726, double, 1750603025.0); TSN_PUSH(a726, double, 3675008525.0); TSN_PUSH(a726, double, 1694076839.0); TSN_PUSH(a726, double, 1203062813.0); TSN_PUSH(a726, double, 3204075428.0); a726; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx727; });
tsn_add_root(&v_M4_SHA512_IV, sizeof v_M4_SHA512_IV);
v_M4_SHA512_IV = ({ struct C_Uint32Array * gx729 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a728 = tsn_arr_new(2); TSN_PUSH(a728, double, 1779033703.0); TSN_PUSH(a728, double, 4089235720.0); TSN_PUSH(a728, double, 3144134277.0); TSN_PUSH(a728, double, 2227873595.0); TSN_PUSH(a728, double, 1013904242.0); TSN_PUSH(a728, double, 4271175723.0); TSN_PUSH(a728, double, 2773480762.0); TSN_PUSH(a728, double, 1595750129.0); TSN_PUSH(a728, double, 1359893119.0); TSN_PUSH(a728, double, 2917565137.0); TSN_PUSH(a728, double, 2600822924.0); TSN_PUSH(a728, double, 725511199.0); TSN_PUSH(a728, double, 528734635.0); TSN_PUSH(a728, double, 4215389547.0); TSN_PUSH(a728, double, 1541459225.0); TSN_PUSH(a728, double, 327033209.0); a728; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx729; });
tsn_add_root(&v_M5_SHA1_IV, sizeof v_M5_SHA1_IV);
v_M5_SHA1_IV = ({ struct C_Uint32Array * gx731 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a730 = tsn_arr_new(2); TSN_PUSH(a730, double, 1732584193.0); TSN_PUSH(a730, double, 4023233417.0); TSN_PUSH(a730, double, 2562383102.0); TSN_PUSH(a730, double, 271733878.0); TSN_PUSH(a730, double, 3285377520.0); a730; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx731; });
tsn_add_root(&v_M5_SHA1_W, sizeof v_M5_SHA1_W);
v_M5_SHA1_W = ({ struct C_Uint32Array * gx732 = (struct C_Uint32Array *)tsn_ta_new_len(6, 80.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx732; });
tsn_add_root(&v_M5_sha1, sizeof v_M5_sha1);
v_M5_sha1 = ({ struct S1 * gx765 = (struct S1 *)f_M3_createHasher_g0(((TsnFn){ (void *)lam_6, NULL })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx765; });
v_M5_p32 = pow(2.0, 32.0);
tsn_add_root(&v_M5_K, sizeof v_M5_K);
v_M5_K = ({ TsnArr * gx769 = (TsnArr *)({ size_t in766 = tsn_arr_len_from(64.0); TsnFn if766 = ((TsnFn){ (void *)lam_7, NULL }); TsnArr *ia766 = tsn_arr_new(1); for (size_t ii766 = 0; ii766 < in766; ii766++) { double iv766 = ({ double gx768 = ({ TsnFn fn767 = if766; ((double (*)(void *, TsnDyn, double))fn767.code)(fn767.env, tsn_dyn_nil(1), (double)ii766); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx768; }); TSN_PUSH(ia766, double, iv766); } ia766; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx769; });
tsn_add_root(&v_M5_MD5_IV, sizeof v_M5_MD5_IV);
v_M5_MD5_IV = ({ struct C_Uint32Array * gx771 = (struct C_Uint32Array *)({ TsnView * bq770_0 = (TsnView *)(v_M5_SHA1_IV); double bq770_1 = 0.0; double bq770_2 = 4.0; (struct C_Uint32Array *)tsn_ta_slice(bq770_0, bq770_1, bq770_2); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx771; });
tsn_add_root(&v_M5_MD5_W, sizeof v_M5_MD5_W);
v_M5_MD5_W = ({ struct C_Uint32Array * gx772 = (struct C_Uint32Array *)tsn_ta_new_len(6, 16.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx772; });
tsn_add_root(&v_M5_md5, sizeof v_M5_md5);
v_M5_md5 = ({ struct S1 * gx806 = (struct S1 *)f_M3_createHasher_g1(((TsnFn){ (void *)lam_10, NULL })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx806; });
tsn_add_root(&v_M5_Rho160, sizeof v_M5_Rho160);
v_M5_Rho160 = ({ struct C_Uint8Array * gx808 = (struct C_Uint8Array *)tsn_ta_new_arr(1, ({ TsnArr *a807 = tsn_arr_new(2); TSN_PUSH(a807, double, 7.0); TSN_PUSH(a807, double, 4.0); TSN_PUSH(a807, double, 13.0); TSN_PUSH(a807, double, 1.0); TSN_PUSH(a807, double, 10.0); TSN_PUSH(a807, double, 6.0); TSN_PUSH(a807, double, 15.0); TSN_PUSH(a807, double, 3.0); TSN_PUSH(a807, double, 12.0); TSN_PUSH(a807, double, 0.0); TSN_PUSH(a807, double, 9.0); TSN_PUSH(a807, double, 5.0); TSN_PUSH(a807, double, 2.0); TSN_PUSH(a807, double, 14.0); TSN_PUSH(a807, double, 11.0); TSN_PUSH(a807, double, 8.0); a807; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx808; });
tsn_add_root(&v_M5_Id160, sizeof v_M5_Id160);
v_M5_Id160 = ({ struct C_Uint8Array * gx819 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx818 = (struct C_Uint8Array *)({ TsnFn fn817 = (((TsnFn){ (void *)lam_11, NULL })); ((struct C_Uint8Array * (*)(void *))fn817.code)(fn817.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx818; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx819; });
tsn_add_root(&v_M5_Pi160, sizeof v_M5_Pi160);
v_M5_Pi160 = ({ struct C_Uint8Array * gx827 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx826 = (struct C_Uint8Array *)({ TsnFn fn825 = (((TsnFn){ (void *)lam_13, NULL })); ((struct C_Uint8Array * (*)(void *))fn825.code)(fn825.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx826; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx827; });
tsn_add_root(&v_M5_idxLR, sizeof v_M5_idxLR);
v_M5_idxLR = ({ TsnArr * gx843 = (TsnArr *)({ TsnArr * gx842 = (TsnArr *)({ TsnFn fn841 = (((TsnFn){ (void *)lam_15, NULL })); ((TsnArr * (*)(void *))fn841.code)(fn841.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx842; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx843; });
tsn_add_root(&v_M5_idxL, sizeof v_M5_idxL);
v_M5_idxL = ({ TsnArr * gx847 = (TsnArr *)({ TsnArr * gx846 = (TsnArr *)({ TsnFn fn845 = (((TsnFn){ (void *)lam_17, NULL })); ((TsnArr * (*)(void *))fn845.code)(fn845.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx846; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx847; });
tsn_add_root(&v_M5_idxR, sizeof v_M5_idxR);
v_M5_idxR = ({ TsnArr * gx851 = (TsnArr *)({ TsnArr * gx850 = (TsnArr *)({ TsnFn fn849 = (((TsnFn){ (void *)lam_18, NULL })); ((TsnArr * (*)(void *))fn849.code)(fn849.env); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx850; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx851; });
tsn_add_root(&v_M5_shifts160, sizeof v_M5_shifts160);
v_M5_shifts160 = ({ TsnArr *ht858 = ({ TsnArr *a852 = tsn_arr_new(2); TSN_PUSH(a852, TsnArr *, ({ TsnArr *a853 = tsn_arr_new(2); TSN_PUSH(a853, double, 11.0); TSN_PUSH(a853, double, 14.0); TSN_PUSH(a853, double, 15.0); TSN_PUSH(a853, double, 12.0); TSN_PUSH(a853, double, 5.0); TSN_PUSH(a853, double, 8.0); TSN_PUSH(a853, double, 7.0); TSN_PUSH(a853, double, 9.0); TSN_PUSH(a853, double, 11.0); TSN_PUSH(a853, double, 13.0); TSN_PUSH(a853, double, 14.0); TSN_PUSH(a853, double, 15.0); TSN_PUSH(a853, double, 6.0); TSN_PUSH(a853, double, 7.0); TSN_PUSH(a853, double, 9.0); TSN_PUSH(a853, double, 8.0); a853; })); TSN_PUSH(a852, TsnArr *, ({ TsnArr *a854 = tsn_arr_new(2); TSN_PUSH(a854, double, 12.0); TSN_PUSH(a854, double, 13.0); TSN_PUSH(a854, double, 11.0); TSN_PUSH(a854, double, 15.0); TSN_PUSH(a854, double, 6.0); TSN_PUSH(a854, double, 9.0); TSN_PUSH(a854, double, 9.0); TSN_PUSH(a854, double, 7.0); TSN_PUSH(a854, double, 12.0); TSN_PUSH(a854, double, 15.0); TSN_PUSH(a854, double, 11.0); TSN_PUSH(a854, double, 13.0); TSN_PUSH(a854, double, 7.0); TSN_PUSH(a854, double, 8.0); TSN_PUSH(a854, double, 7.0); TSN_PUSH(a854, double, 7.0); a854; })); TSN_PUSH(a852, TsnArr *, ({ TsnArr *a855 = tsn_arr_new(2); TSN_PUSH(a855, double, 13.0); TSN_PUSH(a855, double, 15.0); TSN_PUSH(a855, double, 14.0); TSN_PUSH(a855, double, 11.0); TSN_PUSH(a855, double, 7.0); TSN_PUSH(a855, double, 7.0); TSN_PUSH(a855, double, 6.0); TSN_PUSH(a855, double, 8.0); TSN_PUSH(a855, double, 13.0); TSN_PUSH(a855, double, 14.0); TSN_PUSH(a855, double, 13.0); TSN_PUSH(a855, double, 12.0); TSN_PUSH(a855, double, 5.0); TSN_PUSH(a855, double, 5.0); TSN_PUSH(a855, double, 6.0); TSN_PUSH(a855, double, 9.0); a855; })); TSN_PUSH(a852, TsnArr *, ({ TsnArr *a856 = tsn_arr_new(2); TSN_PUSH(a856, double, 14.0); TSN_PUSH(a856, double, 11.0); TSN_PUSH(a856, double, 12.0); TSN_PUSH(a856, double, 14.0); TSN_PUSH(a856, double, 8.0); TSN_PUSH(a856, double, 6.0); TSN_PUSH(a856, double, 5.0); TSN_PUSH(a856, double, 5.0); TSN_PUSH(a856, double, 15.0); TSN_PUSH(a856, double, 12.0); TSN_PUSH(a856, double, 15.0); TSN_PUSH(a856, double, 14.0); TSN_PUSH(a856, double, 9.0); TSN_PUSH(a856, double, 9.0); TSN_PUSH(a856, double, 8.0); TSN_PUSH(a856, double, 6.0); a856; })); TSN_PUSH(a852, TsnArr *, ({ TsnArr *a857 = tsn_arr_new(2); TSN_PUSH(a857, double, 15.0); TSN_PUSH(a857, double, 12.0); TSN_PUSH(a857, double, 13.0); TSN_PUSH(a857, double, 13.0); TSN_PUSH(a857, double, 9.0); TSN_PUSH(a857, double, 5.0); TSN_PUSH(a857, double, 8.0); TSN_PUSH(a857, double, 6.0); TSN_PUSH(a857, double, 14.0); TSN_PUSH(a857, double, 11.0); TSN_PUSH(a857, double, 12.0); TSN_PUSH(a857, double, 11.0); TSN_PUSH(a857, double, 8.0); TSN_PUSH(a857, double, 6.0); TSN_PUSH(a857, double, 5.0); TSN_PUSH(a857, double, 5.0); a857; })); a852; }); TsnArr * hx858 = ({ TsnArr *hs860 = ht858; TsnFn hf860 = ((TsnFn){ (void *)lam_19, NULL }); TsnArr *ho860 = tsn_arr_new(1); for (size_t hi860 = 0; hi860 < hs860->len; hi860++) { TSN_PUSH(ho860, struct C_Uint8Array *, ({ struct C_Uint8Array * gx862 = (struct C_Uint8Array *)({ TsnFn fn861 = hf860; ((struct C_Uint8Array * (*)(void *, TsnArr *))fn861.code)(fn861.env, ((TsnArr * *)hs860->data)[hi860]); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx862; })); } ho860; }); tsn_arr_drop(ht858); hx858; });
tsn_add_root(&v_M5_shiftsL160, sizeof v_M5_shiftsL160);
v_M5_shiftsL160 = ({ TsnArr * gx873 = (TsnArr *)({ TsnArr *hs870 = v_M5_idxL; TsnFn hf870 = ((TsnFn){ (void *)lam_20, NULL }); TsnArr *ho870 = tsn_arr_new(1); for (size_t hi870 = 0; hi870 < hs870->len; hi870++) { TSN_PUSH(ho870, struct C_Uint8Array *, ({ struct C_Uint8Array * gx872 = (struct C_Uint8Array *)({ TsnFn fn871 = hf870; ((struct C_Uint8Array * (*)(void *, struct C_Uint8Array *, double))fn871.code)(fn871.env, ((struct C_Uint8Array * *)hs870->data)[hi870], (double)hi870); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx872; })); } ho870; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx873; });
tsn_add_root(&v_M5_shiftsR160, sizeof v_M5_shiftsR160);
v_M5_shiftsR160 = ({ TsnArr * gx884 = (TsnArr *)({ TsnArr *hs881 = v_M5_idxR; TsnFn hf881 = ((TsnFn){ (void *)lam_22, NULL }); TsnArr *ho881 = tsn_arr_new(1); for (size_t hi881 = 0; hi881 < hs881->len; hi881++) { TSN_PUSH(ho881, struct C_Uint8Array *, ({ struct C_Uint8Array * gx883 = (struct C_Uint8Array *)({ TsnFn fn882 = hf881; ((struct C_Uint8Array * (*)(void *, struct C_Uint8Array *, double))fn882.code)(fn882.env, ((struct C_Uint8Array * *)hs881->data)[hi881], (double)hi881); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx883; })); } ho881; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx884; });
tsn_add_root(&v_M5_Kl160, sizeof v_M5_Kl160);
v_M5_Kl160 = ({ struct C_Uint32Array * gx886 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a885 = tsn_arr_new(2); TSN_PUSH(a885, double, 0.0); TSN_PUSH(a885, double, 1518500249.0); TSN_PUSH(a885, double, 1859775393.0); TSN_PUSH(a885, double, 2400959708.0); TSN_PUSH(a885, double, 2840853838.0); a885; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx886; });
tsn_add_root(&v_M5_Kr160, sizeof v_M5_Kr160);
v_M5_Kr160 = ({ struct C_Uint32Array * gx888 = (struct C_Uint32Array *)tsn_ta_new_arr(6, ({ TsnArr *a887 = tsn_arr_new(2); TSN_PUSH(a887, double, 1352829926.0); TSN_PUSH(a887, double, 1548603684.0); TSN_PUSH(a887, double, 1836072691.0); TSN_PUSH(a887, double, 2053994217.0); TSN_PUSH(a887, double, 0.0); a887; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx888; });
tsn_add_root(&v_M5_BUF_160, sizeof v_M5_BUF_160);
v_M5_BUF_160 = ({ struct C_Uint32Array * gx889 = (struct C_Uint32Array *)tsn_ta_new_len(6, 16.0); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx889; });
tsn_add_root(&v_M5_ripemd160, sizeof v_M5_ripemd160);
v_M5_ripemd160 = ({ struct S1 * gx929 = (struct S1 *)f_M3_createHasher_g2(((TsnFn){ (void *)lam_26, NULL })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx929; });
int64_t v_N = ((32LL * 1024LL) * 1024LL);
tsn_add_root(&v_data, sizeof v_data);
v_data = ({ struct C_Uint8Array * gx930 = (struct C_Uint8Array *)tsn_ta_new_len(1, ((double)v_N)); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx930; });
int64_t v_x = 12345LL;
{
int64_t v_i = 0LL;
uint8_t *tp931 = tsn_view_ptr((TsnView *)(v_data)); size_t tp931n = ((TsnView *)(v_data))->len; (void)tp931n;
for (; (v_i < v_N); ((double)(v_i += 1))) {
{
((double)(v_x = ((int64_t)((uint64_t)(v_x * 48271LL) % (uint64_t)2147483647LL))));
({ TsnView *bv933 = (TsnView *)(v_data); double bd933 = ((double)((int64_t)(((int32_t)v_x) & ((int32_t)255LL)))); tsn_ta_put_i(bv933, (int64_t)(v_i), 1, bd933); });
}
}
}
({ struct C_Uint8Array * gx938 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx937 = (struct C_Uint8Array *)({ TsnFn fn936 = ((v_M5_sha1)->f___call); ((struct C_Uint8Array * (*)(void *, TsnDyn))fn936.code)(fn936.env, tsn_dyn_obj(({ struct C_Uint8Array * gx935 = (struct C_Uint8Array *)({ TsnView * bq934_0 = (TsnView *)(v_data); double bq934_1 = 0.0; double bq934_2 = (1024.0 * 1024.0); (struct C_Uint8Array *)tsn_ta_subarray(bq934_0, bq934_1, bq934_2); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx935; }))); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx937; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx938; });
double v_t0 = ({ double gx939 = sm_M1_Date_now(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx939; });
tsn_add_root(&v_h, sizeof v_h);
v_h = ({ struct C_Uint8Array * gx942 = (struct C_Uint8Array *)({ struct C_Uint8Array * gx941 = (struct C_Uint8Array *)({ TsnFn fn940 = ((v_M5_sha1)->f___call); ((struct C_Uint8Array * (*)(void *, TsnDyn))fn940.code)(fn940.env, tsn_dyn_obj(v_data)); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx941; }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx942; });
double v_dt = (({ double gx943 = sm_M1_Date_now(); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx943; }) - v_t0);
({ ({ TsnStr sq946 = ({ TsnStr gx945 = f_M3_bytesToHex(v_h); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); gx945; }); ({ TsnStr cl944 = tsn_lit197; TsnStr cl947 = sq946; int pn_ = 0; if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl944); if (pn_) fputc(' ', stdout); pn_ = 1; tsn_print_str(cl947); fputc('\n', stdout); }); }); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); });
({ tsn_eprint_line(({ TsnStr el_ = tsn_s_make("", 0); int pn_ = 0; { TsnStr es_ = tsn_concat_sn(tsn_lit198, v_dt); if (pn_) el_ = tsn_concat(el_, tsn_s_make(" ", 1)); pn_ = 1; el_ = tsn_concat(el_, es_); } el_; })); if (__builtin_expect(tsn_exc_pending, 0)) tsn_uncaught(); });
tsn_run_loop();
tsn_report();
return 0;
}
