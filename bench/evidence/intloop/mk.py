#!/usr/bin/env python3
"""从 out_wperf.c（w-perf 7ce0a181 的 tsn 生成；这一项和 master 的 out.c 一样）做 intloop 的消融变体：python3 mk.py"""
import os, re, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)) + '/..')
from abl import *
os.chdir(os.path.dirname(os.path.abspath(__file__)))
src = open('out_wperf.c').read()

def signed_mod(s):  # i: tsn proved both sides non-negative and does unsigned remainder (uint64/uint32); Go does signed int remainder. Changed to signed
    old = '((int64_t)((uint64_t)(v_x * 48271LL) % (uint64_t)2147483647LL))'
    assert old in s
    s = s.replace(old, '((v_x * 48271LL) % 2147483647LL)')
    old2 = '((int64_t)((uint32_t)((v_s + (v_i * 3LL)) + 7LL) % (uint32_t)999983LL))'
    assert old2 in s
    return s.replace(old2, '(((v_s + (v_i * 3LL)) + 7LL) % 999983LL)')

def branchless(s):  # i: gcc compiles `if (x % 2 == 0) acc += ...` into a conditional branch (x's parity is random, hard to predict); Go compiles it into branch-free AND/XOR/LEA. Hand-written as branch-free
    old = '''if ((((int64_t)((uint32_t)v_x % (uint32_t)2LL)) == 0LL)) {
((double)(v_acc += (v_acc < 9007199254740992LL)));
}'''
    assert old in s
    return s.replace(old, 'v_acc += (int64_t)(((uint32_t)v_x & 1) ^ 1) & (v_acc < 9007199254740992LL);')

V = {
  'a_intguard': no_intguard(src),
  'i_signedmod': signed_mod(src),
  'i_branchless': branchless(src),
  'all': signed_mod(no_intguard(src)),
}
for k, v in V.items():
    open(f'v_{k}.c', 'w').write(v)
print('写了', ', '.join('v_%s.c' % k for k in V))
