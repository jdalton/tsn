#!/usr/bin/env python3
"""Check a bounded model of export_in's resolve set and cross-query cache."""
import z3 as z


# A vertex is a (module, name) pair after type erasure and precedence.
# All terminal edges denote the same slot. A cycle alone provides no value.
vertices = range(3)
slot = 3
# Four positions cover all orders of the three possible forwarding
# edges and the slot. Values 4..7 mean no edge. Duplicates are allowed.
rows = [[z.BitVec(f'dest_{i}_{k}', 3) for k in range(4)] for i in vertices]
cached = [z.Bool(f'cached_{i}') for i in vertices]


def reachability():
    # A shortest path uses at most two nonterminal edges, even with loops.
    def points(i, target):
        return z.Or(*[dest == target for dest in rows[i]])

    terminal = [points(i, slot) for i in vertices]
    reachable = terminal
    for _ in range(len(vertices) - 1):
        reachable = [z.Or(terminal[i], *[z.And(points(i, j), reachable[j]) for j in vertices])
                     for i in vertices]
    return reachable


def discrepancy(root, reachable, cache_partial=False):
    # Start with any subset of correct results. Caching a miss is legal
    # precisely when the vertex really cannot reach the slot.
    known = list(cached)
    hit = [z.If(cached[i], reachable[i], z.Bool(f'unused_{i}')) for i in vertices]
    seen = [z.BoolVal(False) for _ in vertices]
    repeated = z.BoolVal(False)

    def visit(i, requested, ancestors):
        nonlocal repeated
        old = z.And(requested, known[i], hit[i])
        search = z.And(requested, z.Not(known[i]))
        repeated = z.Or(repeated, z.And(search, seen[i]))
        # The recursive body is unreachable for a vertex on the active path.
        if i in ancestors:
            return old
        enter = z.And(search, z.Not(seen[i]))
        seen[i] = z.Or(seen[i], enter)
        found = old
        for dest in rows[i]:
            found = z.Or(found, z.And(enter, dest == slot))
            for j in vertices:
                follow = z.And(enter, dest == j, z.Not(found))
                found = z.Or(found, visit(j, follow, ancestors + (i,)))
        publish = enter if cache_partial or not ancestors else z.And(enter, z.Not(repeated))
        known[i] = z.Or(known[i], publish)
        hit[i] = z.If(publish, found, hit[i])
        return found

    result = visit(root, z.BoolVal(True), ())
    wrong_cache = [z.And(known[i], hit[i] != reachable[i]) for i in vertices]
    return z.Or(result != reachable[root], *wrong_cache)


def check(name, expected, *facts):
    solver = z.Solver()
    solver.set(timeout=10000)
    solver.add(*facts)
    actual = solver.check()
    if actual != expected:
        raise ValueError(f'{name}: wanted {expected}, got {actual}')
    print(actual, name)


if __name__ == '__main__':
    print('Z3', z.get_version_string())
    reference = reachability()
    for root in vertices:
        check(f'lookup and cache preservation from {root}', z.unsat, discrepancy(root, reference))
    # A forwards to B, then the slot. B only forwards to A. Looking up
    # A first finds the slot, but publishing B's inner miss poisons B.
    example = [[1, slot, 4, 4], [0, 4, 4, 4], [4, 4, 4, 4]]
    cycle = [dest == value for row, values in zip(rows, example) for dest, value in zip(row, values)]
    cycle.extend([z.Not(entry) for entry in cached])
    check('publishing a partial miss in a two-module cycle', z.sat,
          *cycle, discrepancy(0, reference, cache_partial=True))
    print('EXPORT_SEARCH_OK')
