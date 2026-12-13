#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181 的 tsn 生成）做 csvparse 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()

BLOCK = re.compile(r'\(\{ int gok(\d+) = 1;.*?if \(TSN_RARE\(!gok\1 \| \(\(gbad\1 >> 54\) != 0\)\)\) \{ \((v_\w+) = (.*?)\); vi_\w+ = tsn_d2s\(v_\w+\); \} else \{ v_\w+ = \(double\)g\d+; vi_\w+ = g\d+; \} \}\);', re.S)

def to_int(expr):
    e = re.sub(r'tsn_mod\(\(\((.*)\)\), 1000000007\.0\)', r'((\1) % 1000000007LL)', expr)
    e = re.sub(r'\bv_(sum|num|firstCol|checksum)\b', r'vi_\1', e)
    e = e.replace('10.0', '10LL').replace('((double)(((int64_t)v_c) - 48LL))', '(((int64_t)v_c) - 48LL)')
    assert 'double' not in e and '.0' not in e, e
    return e

def a_shadow(s):
    """a：sum/num/firstCol/checksum 是“double + 整数影子”双份表示，每次运算先按整数试算、查有没有超出 ±2^53、不行再按 double 重算。
    改成只有 int64（Go 的写法）：每个试算块换成一句整数运算，double 那份不再维护。"""
    n = [0]
    def rep(m):
        n[0] += 1
        return f'({m.group(2).replace("v_", "vi_", 1)} = {to_int(m.group(3))});'
    s = BLOCK.sub(rep, s)
    assert n[0] == 6, n[0]
    for v in ('num', 'firstCol'):
        s = s.replace(f'({{ (v_{v} = 0.0); vi_{v} = 0LL; }});', f'(vi_{v} = 0LL);')
    s = s.replace('if ((v_firstCol == 0.0)) {\n({ (v_firstCol = v_num); vi_firstCol = vi_num; });', 'if ((vi_firstCol == 0LL)) {\n(vi_firstCol = vi_num);')
    s = s.replace('double cl48 = v_sum; double cl49 = v_checksum;', 'double cl48 = (double)vi_sum; double cl49 = (double)vi_checksum;')
    assert not re.search(r'\bv_(sum|num|firstCol|checksum)\b(?! = 0\.0;)', s[s.index('int64_t v_rows'):]), '还有 double 那份'
    return s

def g_unit(s):  # g: charCodeAt first checks "is the string all ASCII (d != NULL)" each time before fetching the byte; Go uses text[i] directly
    old = 'int32_t v_c = tsn_s_unit_h(sa5, &v_text, v_i);'
    assert old in s
    return s.replace(old, 'int32_t v_c = (unsigned char)sa5[v_i];')

def setup_only(s):  # Only time the string-building part (join of 6 columns x 200 rows, repeat 15000 times), up to length, then print the length
    a = s.index('int64_t v_len = tsn_s_length_i(v_text);') + len('int64_t v_len = tsn_s_length_i(v_text);')
    b = s.index('tsn_report();')
    return s[:a] + '\nprintf("%lld %d\\n", (long long)v_len, (int)tsn_s_length(v_chunk));\n' + s[b:]

V = {
  'setup_only': setup_only(src),
  'a_shadow': a_shadow(src),
  'a_intguard': no_intguard(src),
  'g_unit': g_unit(src),
  'all': g_unit(no_intguard(a_shadow(src))),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
