#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 sieve 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()
OPT = '(!({ uint8_t to_ = ({ bool *ip4 = (bool *)tsn_arr_opt_i(v_comp, v_i, sizeof(bool)); ip4 ? ((uint8_t)((*ip4))) : ((uint8_t)2); }); !tsn_nil_bool(to_) && ((to_) == 1); }))'
assert OPT in src

def h_opt(s):   # h: `!comp[i]` is read as a "possibly undefined" three-state boolean (opt + test 2); changed to a definite-value read (bounds still checked)
    return s.replace(OPT, '(!(*(bool *)tsn_arr_at_i(v_comp, v_i, sizeof(bool), NULL)))')

def b_h(s):     # b+h: also remove the bounds check on this read (the inner write loop already hoists the check)
    return s.replace(OPT, '(!((bool *)v_comp->data)[v_i])')

def c_ind(s):   # c's indirection layer: the inner write loop reloads data from TsnArr each iteration (under -fno-strict-aliasing a bool write could modify data); store it in a local variable
    old = '*(bool *)((char *)&((bool *)aa5->data)[ak5]) = av5;'
    assert old in s
    s = s.replace(old, 'comp_d[ak5] = av5;')
    return s.replace('int64_t v_j = (v_i * 2LL);', 'int64_t v_j = (v_i * 2LL); bool *comp_d = (bool *)v_comp->data;', 1)

def f_prealloc(s):  # f: Go's make([]bool, N) allocates and zeroes once; tsn does 15 million pushes (doubling realloc each time). Replaced with a single calloc
    old = '''for (; (v_i < ((int64_t)v_N)); ((double)(v_i += 1))) {
TSN_PUSH(v_comp, bool, false);
}'''
    assert old in s
    return s.replace(old, 'v_comp->data = calloc((size_t)v_N, 1); v_comp->len = v_comp->cap = (size_t)v_N;')

V = {
  'a_intguard': no_intguard(src),
  'h_opt': h_opt(src),
  'bh_nobounds': b_h(src),
  'c_indirect': c_ind(src),
  'f_prealloc': f_prealloc(src),
  'all': f_prealloc(c_ind(b_h(no_intguard(src)))),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
