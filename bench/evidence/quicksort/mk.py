#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 quicksort 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()
H = 'int main(void) {'
ARRS = ['v_keys', 'v_ids', 'v_stack']

def c_elem(s):
    s = s.replace('struct S0 { double f_id;double f_key; };', 'struct S0 { int64_t f_id;int64_t f_key; };')
    def f(b):
        b = elem_int(b, ARRS)
        b = b.replace('tsn_f2i_elem(', '(')
        b = b.replace('((double)v_pivot)', '((int64_t)v_pivot)')
        b = re.sub(r'double \*(ip\d+) = \(int64_t \*\)', r'int64_t *\1 = (int64_t *)', b)
        b = re.sub(r'(ip\d+) \? \(\*\1\) :', r'\1 ? (double)(*\1) :', b)
        return b
    return in_func(s, H, f)

def c_ind(s, check=True):
    # After keys, ids, stack are built (the `int64_t v_top = 0LL;` line) they no longer grow: data and len are stored in local variables
    s = in_func(s, H, lambda b: local_arr(b, ARRS, check=check))
    decl = ''.join(f'char *{n}_d = {n}->data; size_t {n}_n = {n}->len; ' for n in ARRS)
    return in_func(s, H, lambda b: b.replace('int64_t v_top = 0LL;', decl + '\nint64_t v_top = 0LL;', 1))

def f_prealloc(s):  # f: Go's make([]T, 0, N) allocates once up front; tsn reallocs by doubling on each push. Reserve first, following Go's approach
    s = s.replace('TsnArr * v_items = ({ TsnArr *a1 = tsn_arr_new(2); a1; });',
                  'TsnArr * v_items = ({ TsnArr *a1 = tsn_arr_new(2); a1->data = malloc(800000 * sizeof(struct S0)); a1->cap = 800000; a1; });')
    for n, a in (('v_keys', 'a4'), ('v_ids', 'a5')):
        old = f'TsnArr * {n} = ({{ TsnArr *{a} = tsn_arr_new(2); {a}; }});'
        assert old in s
        s = s.replace(old, f'TsnArr * {n} = ({{ TsnArr *{a} = tsn_arr_new(2); {a}->data = malloc(800000 * 8); {a}->cap = 800000; {a}; }});')
    return s

V = {
  'a_intguard': no_intguard(src),
  'b_nobounds': no_bounds(src),
  'c_elem_int': c_elem(src),
  'c_indirect': c_ind(src),
  'f_prealloc': f_prealloc(src),
  'all':        f_prealloc(c_ind(c_elem(no_intguard(src)), check=False)),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
