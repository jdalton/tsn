#!/usr/bin/env python3
"""从 sha1_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 sha1 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('sha1_wperf.c').read()
# The macro groups from fflate/mk.py (number guards, mark/release, tsn_ck_num) and the exception-check changes are reused as-is
FM = open('../fflate/mk.py').read()
NUM_GUARD = re.search(r"NUM_GUARD = r'''(.*?)'''", FM, re.S).group(1)
NO_MARK = eval(re.search(r"NO_MARK = ('.*?')\n", FM).group(1))

def no_exc(s):
    i = include_end(s)
    return s[:i] + re.sub(r'\btsn_exc_pending\b(?!\s*=[^=])', '0', s[i:])

PH = 'static void m_M5_SHA1_process(struct C_M5_SHA1 *this_, struct C_DataView * v_view, double v_offset) {'
DV = re.compile(r'\(\{ double gx(\d+) = \(\{ TsnView \* bq(\d+)_0 = \(TsnView \*\)\(v_view\); double bq\2_1 = v_offset; bool bq\2_2 = false; tsn_dv_get\(bq\2_0, bq\2_1, 6, bq\2_2\); \}\); if \(__builtin_expect\(tsn_exc_pending, 0\)\) \{ tsn_release\(tsn_m\); return; \} gx\1; \}\)')

def b_dv(s):
    """b：DataView.getUint32(offset, false) 走 tsn_dv_get（offset 是 double：查 ≥0、查 +4 ≤ 长度、查是整数），
    之后还查一次异常。换成直接按大端读 4 个字节（Go：binary.BigEndian.Uint32(view[offset:])，也查界）。"""
    def f(b):
        b2 = DV.sub('((double)__builtin_bswap32(*(const uint32_t *)(tsn_view_ptr((TsnView *)v_view) + (size_t)v_offset)))', b)
        assert b2 != b; return b2
    return in_func(s, PH, f)

def e_direct(s):
    """e：update 里每块一次的 this.process(...) 经虚表间接调用（vt[6]），改成直接调 SHA1 的 process（Go 是静态调用）；
    process 末尾的 this.set(A..E) 是不内联的函数、形参按 double 传，强制内联。"""
    old = '((void (*)(void *, struct C_DataView *, double))vo141->cls->vt[6])((void *)vo141, v_dataView, v_pos);'
    assert old in s
    s = s.replace(old, 'm_M5_SHA1_process((struct C_M5_SHA1 *)vo141, v_dataView, v_pos);')
    s = s.replace('static void m_M5_SHA1_set(', 'static inline __attribute__((always_inline)) void m_M5_SHA1_set(')
    return s

def a_fields(s):
    """a：状态 A..E 是对象里的 double 字段：每块开头 5 次 tsn_f2i（double→int 并核对）、结尾 5 次再读、set 里 5 次 tsn_i32 再存回 double。
    这里只去掉换算时的核对（字段仍是 double，见 NUM_GUARD）。"""
    return after_include(s, NUM_GUARD)

V = {
  'a_numguard': a_fields(src),
  'b_dv_direct': b_dv(src),
  'd_noexc': no_exc(src),
  'e_direct': e_direct(src),
  'f_nomark': after_include(src, NO_MARK),
  'all': after_include(e_direct(no_exc(b_dv(src))), NUM_GUARD + NO_MARK),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join(f'v_{k}.c' for k in V))
