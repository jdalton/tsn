#!/usr/bin/env python3
"""Check value provenance on emitted fast-loop exit edges. See fast_loops.md."""

import re
import sys
from pathlib import Path

import z3 as z


def counterexample(moves, ordinary, fast, snapshot):
    # Any two distinct sources can be distinguished by a one-bit coloring.
    before = z.Array("before", z.IntSort(), z.BoolSort())
    after = before
    for dst, src in moves.items():
        after = z.Store(after, dst, before[src])  # simultaneous copies
    return (before if snapshot else after)[fast] != after[ordinary]


def require(ok, where):
    if not ok:
        raise ValueError(f"unrecognized or missing exit-store evidence: {where}")


def edges(fn, label):
    # Never infer "no copies" from a bare goto on a continuation line.
    for jump in re.finditer(rf"\bgoto\s+{label}\b", fn):
        prefix = fn[fn.rfind("\n", 0, jump.start()) + 1:jump.start()].lstrip()
        match = re.fullmatch(r"(?:if \(v\d+\) \{ (?:.+ \} else \{ )?)?(?:\{ ([^{}]+); \} )?", prefix)
        require(prefix and match, f"{label} after {prefix!r}")
        words = match[1].split("; ") if match[1] else []
        require(len(words) % 2 == 0, prefix)
        n = len(words) // 2
        moves = {}
        for i in range(n):
            read = re.fullmatch(rf"\w+ t{i} = v(\d+)", words[i])
            write = re.fullmatch(rf"v(\d+) = t{i}", words[n + i])
            require(read and write, prefix)
            moves[int(write[1])] = int(read[1])
        require(len(moves) == n, prefix)
        yield moves


def stores(fn, tag, block):
    # Match each store to its ordinary fallback site within the SAME function.
    label = f"ft{tag}_{block}"
    body = fn.split(f"\n{label}:;\n")[1].splitlines()
    require(body[0] == f"  if (__builtin_expect(tsn2_pend, 0)) goto b{block};", label)
    written = set()
    k = 0
    while body[1] != f"  goto s{block}_{k};":
        recv = re.fullmatch(rf"  v(\d+) = this_; v(\d+) = F{tag}_\d+;", body[1])
        site = f"s{block}_{k + 2}"
        line = body[2]
        op = re.fullmatch(
            rf"  \{{ if \(__builtin_expect\(\(uint64_t\)(v\d+) >= N({tag}_\d+), 0\)\) goto {site}; "
            rf"(?:if \(__builtin_expect\(!tsn2_isnum\(v\d+\), 0\)\) goto {site}; )?"
            r"tsn2p_tasti?\(P\2, \1, ([0-6]), ([\w()]+)\); \} v(\d+) = TSN2_UNDEF;", line)
        require(recv and op, line)
        idx, _, kind, operand, dst = op.groups()
        ref = re.findall(
            rf"\n{site}:;\n  v{dst} = \(\(\{{ tsn2p_ta_set\(v{recv[2]}, {idx}, v(\d+), {kind}\); \}}\), TSN2_UNDEF\);\n", fn)
        require(len(ref) == 1, site)
        written.update([recv[1], recv[2], dst])
        snapshot = operand.startswith("J")
        if snapshot:
            require(re.fullmatch(rf"J{tag}_\d+", operand), operand)
            # Recover the source from the guard, never from the shadow name.
            guards = re.findall(rf"!tsn2p_shadow_of\((?:tsn2_d\()?v(\d+)\)?, &{operand}\)", fn)
            require(len(guards) == 1 and len(re.findall(rf"&{operand}\b|\b{operand} *=(?!=)", fn)) == 1, operand)
            src = guards[0]
        else:
            direct = re.fullmatch(r"v(\d+)|tsn2_d\(v(\d+)\)", operand)
            require(direct, operand)
            src = direct[1] or direct[2]
        require(not written.intersection([src, ref[0], idx[1:]]), site)
        yield site, int(ref[0]), int(src), snapshot
        k += 3
        body = body[2:]
    require(k, label)


def check(path):
    text = path.read_text()
    jumps = checks = failures = rebound = shadows = 0
    for fn in text.split("\nTSN2_UFN "):
        for tag, block in re.findall(r"\nft(\d+[iu]?)_(\d+):;\n", fn):
            label = f"ft{tag}_{block}"
            incoming = list(edges(fn, label))
            require(incoming, label)
            jumps += len(incoming)
            for site, ordinary, fast, snapshot in stores(fn, tag, block):
                for moves in incoming:
                    solver = z.Solver()
                    solver.set(timeout=5000)
                    solver.add(counterexample(moves, ordinary, fast, snapshot))
                    result = solver.check()
                    require(result != z.unknown, solver.reason_unknown())
                    checks += 1
                    rebound += moves.get(ordinary, ordinary) != ordinary
                    shadows += snapshot
                    if result == z.sat:
                        failures += 1
                        name = fn.splitlines()[0].split("//")[-1].strip()
                        actual = fast if snapshot else moves.get(fast, fast)
                        print(f"sat {name} {label} {site} expected v{moves.get(ordinary, ordinary)}, got v{actual}")
    require(jumps == len(re.findall(r"\bgoto\s+ft\w+", text)) and checks, path)
    print(f"{path}: {jumps} edges, {checks} stores, {rebound} rebound, {shadows} snapshots, {failures} counterexamples")
    return failures


if __name__ == "__main__":
    if len(sys.argv) < 2:
        sys.exit("usage: verify_exit_stores.py generated.c [...]")
    sys.exit(int(bool(sum(check(Path(p)) for p in sys.argv[1:]))))
