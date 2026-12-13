#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 vm 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()
H = 'static double fi_run(TsnArr * v_prog, int64_t v_rounds) {'
ST_DECL = 'TsnArr * v_mem = ({ TsnArr *a46 = tsn_arr_new(0); a46; });'
assert ST_DECL in src

def h_opt(s):   # h: JNZ's `st[sp] !== 0` is read as "possibly undefined" (tsn_arr_opt_i + NULL test); changed to a normal read
    s2 = re.sub(r'\(\{ double \*(ip\d+) = \(double \*\)tsn_arr_opt_i\(v_st, v_sp, sizeof\(double\)\); \1 \? \(\*\1\) : TSN_UNDEF_NUM; \}\)',
                '(*(double *)tsn_arr_at_i(v_st, v_sp, sizeof(double), tsn_undef_cell_num()))', s)
    assert s2 != s; return s2

def c_elem(s):  # c: elements are double (Go is int) - change the elements of the three arrays to int64_t, reads no longer need f2i
    def f(b):
        b = b.replace('TSN_PUSH(v_st, double, 0.0)', 'TSN_PUSH(v_st, int64_t, 0)').replace('TSN_PUSH(v_mem, double, 0.0)', 'TSN_PUSH(v_mem, int64_t, 0)')
        b = b.replace('(double *)tsn_arr_', '(int64_t *)tsn_arr_').replace('sizeof(double)', 'sizeof(int64_t)')
        b = re.sub(r'double (av\d+|v_t) =', r'int64_t \1 =', b)
        b = b.replace('tsn_f2i_elem(', '(')
        b = re.sub(r'double \*(ip\d+) = \(int64_t \*\)', r'int64_t *\1 = (int64_t *)', b)
        b = re.sub(r'(ip\d+) \? \(\*\1\) :', r'\1 ? (double)(*\1) :', b)
        return b
    s = in_func(s, H, f)
    s2 = re.sub(r'TSN_PUSH\((a\d+), double, (\d+)\.0\)', r'TSN_PUSH(\1, int64_t, \2)', s)  # The code in main that builds prog
    return s2

def c_ind_fix(s, check=True):
    # The local variables must be placed after st and mem are filled (data changes while filling): put them before `double v_total = 0.0;`
    s = in_func(s, H, lambda b: local_arr(b, ['v_prog', 'v_st', 'v_mem'], check=check))
    decl = ''.join(f'char *{n}_d = {n}->data; size_t {n}_n = {n}->len; ' for n in ['v_prog', 'v_st', 'v_mem'])
    return in_func(s, H, lambda b: b.replace('double v_total = 0.0;', decl + '\ndouble v_total = 0.0;', 1))

V = {
  'a_intguard': no_intguard(src),
  'b_nobounds': no_bounds(src),
  'c_elem_int': c_elem(src),
  'c_indirect': c_ind_fix(src),
  'h_opt':      h_opt(src),
  'bc_local_nochk': c_ind_fix(src, check=False),   # Local data pointer + no check (elements still double)
  'all':        c_ind_fix(c_elem(h_opt(no_intguard(src))), check=False),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
