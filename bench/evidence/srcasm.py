#!/usr/bin/env python3
"""从 `objdump -d -l` 的输出里挑出某个源文件某几行对应的指令：objdump -d -l --no-show-raw-insn prog | python3 srcasm.py 文件名 起行 止行"""
import re, sys
name, a, b = sys.argv[1], int(sys.argv[2]), int(sys.argv[3])
on = False
for line in sys.stdin:
    m = re.search(r'([\w.]+):(\d+)', line) if line.startswith('/') else None
    if m:
        on = m.group(1) == name and a <= int(m.group(2)) <= b
        continue
    if line.rstrip().endswith('():'):
        continue
    if on and re.match(r'\s+[0-9a-f]+:', line):
        print(line.rstrip())
