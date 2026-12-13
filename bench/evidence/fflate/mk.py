#!/usr/bin/env python3
"""从 deflate_wperf.c / inflate_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 fflate 的消融变体：python3 mk.py
fflate 生成的 C 有 4500 多行，这里的消融大多是“在 #include 之后用宏把运行时的某一类函数换成不带那类开销的版本”，
只影响生成的代码（运行时头文件里的函数先定义，不受宏影响）。"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))

TA_NOCHK = r'''/* 消融 b：类型化数组的读写不查界（下标按整数直接算地址） */
#define TA_K(v,k) ((k) == 12 ? ((TsnView *)(v))->kind : (k))
#define TA_P(v,i,k) (tsn_view_ptr((TsnView *)(v)) + (size_t)(int64_t)(i) * tsn_k_size[TA_K(v,k)])
#define tsn_ta_get_opt(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_get_nan(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_get_strict(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_get_opt_i(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_get_nan_i(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_get_strict_i(v,i,k) tsn_el_get(TA_P(v,i,k), TA_K(v,k))
#define tsn_ta_put(v,i,k,d) ({ double d_ = (d); tsn_el_set(TA_P(v,i,k), TA_K(v,k), d_); d_; })
#define tsn_ta_put_i(v,i,k,d) ({ double d_ = (d); tsn_el_set(TA_P(v,i,k), TA_K(v,k), d_); d_; })
#define tsn_ta_geti_strict(v,i,k) tsn_el_get_int(TA_P(v,i,k), k)
#define tsn_ta_geti_z(v,i,k) tsn_el_get_int(TA_P(v,i,k), k)
#define tsn_ta_geti_hs(p,n,v,i,k) tsn_el_get_int((p) + (size_t)(i) * tsn_k_size[k], k)
#define tsn_ta_geti_hs_z(p,n,v,i,k) tsn_el_get_int((p) + (size_t)(i) * tsn_k_size[k], k)
'''
# The equality-comparison reads (out-of-bounds yields INT64_MIN as undefined) really do go out of bounds in fflate (when matching reaches the end of the input); removing the check would read other memory and change the result, so it is kept:
TA_NOCHK_EQ = r'''#define tsn_ta_geti_eq(v,i,k) tsn_el_get_int(TA_P(v,i,k), k)
#define tsn_ta_geti_hs_eq(p,n,v,i,k) tsn_el_get_int((p) + (size_t)(i) * tsn_k_size[k], k)
'''

NUM_GUARD = r'''/* 消融 a：数值表示带的检查——ToInt32 的范围判断、推断为整数的值换算时的核对、位置型整数的 ±2^50 检查 */
#define tsn_i32(d) ((int32_t)(int64_t)(d))
#define tsn_f2i(d) ((int64_t)(d))
#define tsn_f2i_elem(d) ((int64_t)(d))
#define tsn_poschk(x,n,l) (x)
#define tsn_shl(a,b) ((double)(int32_t)((uint32_t)(int64_t)(a) << ((uint32_t)(int64_t)(b) & 31)))
#define tsn_shr(a,b) ((double)((int32_t)(int64_t)(a) >> ((uint32_t)(int64_t)(b) & 31)))
#define tsn_ushr(a,b) ((double)((uint32_t)(int64_t)(a) >> ((uint32_t)(int64_t)(b) & 31)))
'''
NO_MARK = '/* 消融 f：每个函数进出时的区域 mark/release */\n#define tsn_mark() ((TsnMark){0})\n#define tsn_release(m) ((void)(m))\n'
# h: the check on "a number that may be undefined" before it is used as definitely having a value (tsn_ck_num: stop if it is undefined).
# Tried also replacing tsn_nil_num (the undefined/null check) with 0: deflate's output changed (the fields of the state object st really are undefined on the first call,
# `st.r` and the like rely on it to become 0/NaN), which shows that part is semantically required, not removable overhead; so only tsn_ck_num is removed here.
NO_NIL = '/* 消融 h：tsn_ck_num（可能 undefined 的数字当一定有值用之前的核对） */\n#define tsn_ck_num(d) (d)\n'

def no_exc(s):
    """d：调用后的 tsn_exc_pending 判断——生成的代码里读它的地方一律换成 0（写它的抛出点不动）。"""
    i = include_end(s)
    body = re.sub(r'\btsn_exc_pending\b(?!\s*=[^=])', '0', s[i:])
    return s[:i] + body

def inline_small(s):
    """e：几个热的小函数（wbits/wbits16/bits/bits16/shft、闭包 hsh 等 lami_*）没被 gcc 内联；强制内联。"""
    s2 = re.sub(r'^static (inline )?(void|double|int64_t) (lamc_M3_(?:wbits|wbits16|bits|bits16|shft)|lami_\d+)\(',
                r'static inline __attribute__((always_inline)) \2 \3(', s, flags=re.M)
    return s2

def mac(s, *texts):
    return after_include(s, '\n'.join(texts))

for name in ('deflate', 'inflate'):
    src = open(f'{name}_wperf.c').read()
    V = {
      'a_numguard': mac(no_intguard(src), NUM_GUARD),
      'b_ta_nochk': mac(src, TA_NOCHK),
      'b_ta_nochk_eq': mac(src, TA_NOCHK, TA_NOCHK_EQ),
      'd_noexc': no_exc(src),
      'e_inline': inline_small(src),
      'f_nomark': mac(src, NO_MARK),
      'h_nonil': mac(src, NO_NIL),
      'all': mac(no_exc(inline_small(no_intguard(src))), NUM_GUARD, TA_NOCHK, NO_MARK, NO_NIL),
    }
    for k, v in V.items():
        open(f'v_{name}_{k}.c', 'w').write(v)
    print(name, '写了', ', '.join(f'v_{name}_{k}.c' for k in V))
