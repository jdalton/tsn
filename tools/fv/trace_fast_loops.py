#!/usr/bin/env python3
"""Instrument a checked read in the two fixtures from check_fast_loops.sh."""

import re
import sys
from pathlib import Path


def matches(kind, before, key, after):
    if kind == "counter":
        return (re.search(rf"!tsn2p_shadow_of\(tsn2_d\(v\d+\), &{key}\), 0\)\) goto ", before)
                and re.search(rf"(J\d+_\d+) = {key};\s+J\d+_\d+ = \1 \+ 1;", after))
    bounds = re.findall(r"!tsn2p_shadow_of\([^,]+, &(J\d+m_\d+)\) \|\| \(uint64_t\)\1 > UINT32_MAX", before)
    if len(bounds) == 2:
        lo, hi = bounds
        return (re.search(rf"(J\d+m_\d+) = {lo} \+ {hi};.*?{key} = \1 >> 1;", before, re.S)
                and f" = {key} + 1;" in after)


def trace(source, kind):
    # Stay within one fast copy. Match the same key and array slot in
    # the unsigned test and the load, excluding stores and hole exits.
    for loop in re.finditer(r"^p\d+[igd]?:;\n.*?(?=^p\d+[igd]?:;|^})", source, re.M | re.S):
        body = loop[0]
        read = re.search(
            r"^  \{ if \(__builtin_expect\(\(uint64_t\)(J(\d+m?)_\d+) >= N(\2_\d+), 0\)\) "
            r"(goto [sx]\w+;) (?:if \(K\3 == TSN2P_ARR\) \{ )?TsnV t_ = E\3\[\1\]; .*", body, re.M)
        if not read or not matches(kind, body[:read.start()], read[1], body[read.end():]):
            continue
        # Reset on entry, remember only completed loads and report only
        # the bounds branch taken on a subsequent turn of this copy.
        key, _, _, jump = read.groups()
        report = (f'{{ if (fv_prev >= 0) fprintf(stderr, "FV {kind} read %lld then miss %lld\\n", '
                  f'(long long)fv_prev, (long long){key}); {jump} }}')
        traced = body.replace("\n", "\n  int64_t fv_prev = -1;\n", 1)
        traced = traced.replace(read[0], read[0].replace(jump, report, 1) + f"\n  fv_prev = {key};")
        yield source[:loop.start()] + traced + source[loop.end():]


if __name__ == "__main__":
    kind, path = sys.argv[1:]
    copies = list(trace(Path(path).read_text(), kind))
    if len(copies) != 1:
        sys.exit(f"expected one checked {kind} loop, found {len(copies)}")
    sys.stdout.write(copies[0])
