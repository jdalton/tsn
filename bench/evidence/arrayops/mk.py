#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181）和 out.c（master）做 arrayops 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()
msrc = open('out.c').read()

SHADOW = re.compile(r'\(\{ int gok4 = 1;.*?vi_idx = g5; \} \}\);', re.S)

def a_shadow(s):
    """a：idx 是 double + 整数影子（乘法查溢出、查 ±2^53、取余查除数和符号），acc 是 double。改成 Go 的 int64。"""
    assert SHADOW.search(s)
    s = SHADOW.sub('(vi_idx = (vi_idx * 48271LL) % v_n);', s)
    s = s.replace('tsn_arr_at_sh(v_a, vi_idx, v_idx,', 'tsn_arr_at_i(v_a, vi_idx,')
    s = s.replace('double ai11 = v_idx; int64_t ak11 = vi_idx;', 'int64_t ak11 = vi_idx;')
    s = s.replace('tsn_arr_slot_sh(aa11, ak11, ai11,', 'tsn_arr_slot_i(aa11, ak11,')
    s = s.replace('double v_acc = 0.0;', 'int64_t v_acc = 0LL;').replace('(v_acc += ((double)v_v));', '(v_acc += v_v);')
    s = s.replace('double cl15 = tsn_mod(v_acc, 1000000007.0);', 'double cl15 = (double)(v_acc % 1000000007LL);')
    s = s.replace('double v_idx = 12345.0;\n', '')
    assert 'v_idx' not in s[s.index('int main'):], 'double 的 idx 还在'
    return s

def c_elem(s):  # c: change the elements of a from double to int64 (Go uses []int); reads no longer need f2i
    b = s.index('int main')
    m = elem_int(s[b:], ['v_a']).replace('tsn_f2i_elem(', '(')
    m = re.sub(r'double \*(ip\d+) = \(int64_t \*\)', r'int64_t *\1 = (int64_t *)', m)
    m = re.sub(r'(ip\d+) \? \(\*\1\) :', r'\1 ? (double)(*\1) :', m)
    m = m.replace('double av11 = ((double)((int64_t)', 'int64_t av11 = (((int64_t)')
    return s[:b] + m

def master_a(s):  # Comparison: in master's out.c, idx is a plain double (each loop tsn_mod goes through an fmod branch, and the index needs a double-to-int conversion). Only idx is changed to int64
    old = '(v_idx = tsn_mod(((v_idx * 48271.0)), ((double)v_n)));'
    assert old in s
    s = s.replace('double v_idx = 12345.0;', 'int64_t v_idx = 12345LL;').replace(old, '(v_idx = (v_idx * 48271LL) % v_n);')
    s = s.replace('tsn_arr_at(v_a, v_idx,', 'tsn_arr_at_i(v_a, v_idx,').replace('double ai5 = v_idx;', 'int64_t ai5 = v_idx;').replace('tsn_arr_slot(aa5, ai5,', 'tsn_arr_slot_i(aa5, ai5,')
    return s

V = {
  'a_shadow': a_shadow(src),
  'b_nobounds': no_bounds(src),
  'c_elem_int': c_elem(src),
  'all': no_bounds(c_elem(a_shadow(src))),
  'master_a_idxint': master_a(msrc),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
