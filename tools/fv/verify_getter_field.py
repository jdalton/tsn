#!/usr/bin/env python3
"""Check the prototype getter fast read in rt/tsn2_opt.h. See getter_field.md."""

import re
import sys
from pathlib import Path

import z3 as z


HEADER = Path(__file__).resolve().parents[2] / "rt/tsn2_opt.h"

# Match one contiguous region, including the positional initializer's type,
# the entry test and the fallthrough to miss. Only @ operands vary.
HELPERS = """
static inline __attribute__((always_inline)) bool tsn2p_isfnc(TsnV f, TsnCode2 code) {
  return __builtin_expect(tsn2_isfn(f) && ((TsnFn2 *)tsn2_o(f))->code == code, 1);
}
#ifndef TSN2_RT_IMPL
typedef struct { const TsnHC2 *recv, *holder; uint32_t acc, data; bool disabled; } TsnGetter2;
static inline __attribute__((cold)) bool tsn2p_field_fill(TsnHC2 *h, TsnStr2 *k, TsnStr2 *field, TsnGetter2 *c) {
  if (@) return false;
  TsnHC2 *q = h->proto->hc;
  if (@) return false;
  int i = tsn2_hc_find(q, k), j = tsn2_hc_find(h, field);
  if (@) return false;
  *c = (TsnGetter2){ h, q, (uint32_t)@, (uint32_t)@, false };
  return true;
}
static inline __attribute__((always_inline)) TsnV tsn2p_get_field(TsnV o, TsnStr2 *k, TsnPIC2 **cp, TsnCode2 code, TsnStr2 *field, TsnGetter2 *c) {
  if (__builtin_expect(!c->disabled, 1)) {
    if (!tsn2_isobj(o)) goto miss;
    TsnHC2 *h = tsn2_o(o)->hc;
    if (__builtin_expect(h != c->recv, 0)) {
      if (c->recv || !tsn2p_field_fill(h, k, field, c)) goto miss;
    } else if (@) goto miss;
    TsnV get = tsn2_acc(*tsn2_slot(h->proto, c->@))->get;
    if (@) {
      TsnV value = tsn2_o(o)->s[c->@];
      if (__builtin_expect(@, 1)) {
        TSN2V_RO_CHK(o);
        return value;
      }
    }
miss:
    c->disabled = true;
  }
  return tsn2p_getm(o, k, cp);
}
#endif
"""


def extract(src):
    region = re.search(r"^#endif\n((?://[^\n]*\n)*static inline [^\n]*\btsn2p_isfnc\(.*?^#endif)$", src, re.M | re.S)
    if not region or "\\" in region[0] or "\n#ifndef TSN2_RT_IMPL\n" not in region[0]:
        raise ValueError("missing or unrecognized getter section")
    if re.search(r"\b(TsnGetter2|tsn2p_isfnc|tsn2p_field_fill|tsn2p_get_field)\b",
                 src[:region.start()] + src[region.end():]):
        raise ValueError("unexpected getter definition or use")
    body = re.sub(r"(?m)^[ \t]*//[^\n]*$", "", region[1])
    pattern = re.escape(" ".join(HELPERS.split())).replace("@", r"([^;{}]+)")
    m = re.fullmatch(pattern, " ".join(body.split()))
    if not m:
        raise ValueError("unrecognized getter helper structure")
    return [operand.strip() for operand in m.groups()]


def verify(src):
    recv, holder, attrs, save_acc, save_data, changed, load_acc, code, load_data, number = extract(src)
    solver = z.Solver()
    solver.set(timeout=5000)

    def check(name, condition, expected=z.unsat):
        result = solver.check(condition)
        if result == z.unknown:
            raise ValueError(f"{name}: unknown ({solver.reason_unknown()})")
        if result != expected:
            raise ValueError(f"{name}: unexpected {result}")
        print(result, name)

    # A non-dictionary class is its layout identity. A dictionary may change
    # layout in place. The direct prototype's class can change independently.
    I, B, V = z.IntSort(), z.BoolSort(), z.BitVecSort(64)
    plain, proto, dictionary = [z.Function(f, I, B) for f in ("plain", "has_proto", "dict")]
    count, cap = [z.Function(f, I, I) for f in ("nkeys", "cap")]
    find = z.Function("find", I, I, I)
    acc, watch = [z.Function(f, I, I, B) for f in ("accessor", "watched")]
    h, q, now_h, now_q, k, field = z.Ints("h q now_h now_q k field")
    H = z.If(dictionary(now_h), z.Int("new_receiver_layout"), now_h)
    Q = z.If(dictionary(now_q), z.Int("new_holder_layout"), now_q)
    for layout in (h, q, H, Q):
        solver.add(cap(layout) >= 0, z.Implies(count(layout) > 0, cap(layout) > 0))
        for key in (k, field):
            p = find(layout, key)
            solver.add(p >= -1, p < count(layout))
    i, j = find(q, k), find(h, field)
    a, b = find(Q, k), find(H, field)

    # Add only the guards already passed at each dereference.
    def accept(expr, tests):
        for term in expr.split(" || "):
            solver.add(z.Not(tests[term]))

    accept(recv, {"h->kind != TSN2_K_PLAIN": z.Not(plain(h)), "(h->oflags & TSN2_HC_DICT)": dictionary(h),
                  "!h->proto": z.Not(proto(h)), "h->nkeys > h->cap": count(h) > cap(h)})
    check("missing prototype at fill", z.Not(proto(h)))
    accept(holder, {"q->kind != TSN2_K_PLAIN": z.Not(plain(q)), "(q->oflags & TSN2_HC_DICT)": dictionary(q),
                    "tsn2_hc_find(h, k) >= 0": find(h, k) >= 0})
    for term in attrs.split(" || "):
        if "tsn2_hc_attr(q," in term:
            check("invalid holder attribute index", i < 0)
        if "tsn2_hc_attr(h," in term:
            check("invalid receiver attribute index", j < 0)
        accept(term, {"i < 0": i < 0, "j < 0": j < 0,
                      "!(tsn2_hc_attr(q, (uint32_t)i) & TSN2_A_ACC)": z.Not(acc(q, i)),
                      "(tsn2_hc_attr(h, (uint32_t)j) & (TSN2_A_ACC | TSN2_A_WATCH))": z.Or(acc(h, j), watch(h, j))})
    indices = {"i": i, "j": j}
    row = {"acc": indices[save_acc], "data": indices[save_data]}
    x, y = row[load_acc], row[load_data]

    # The fresh path just filled this row. Reuse additionally requires the
    # receiver comparison above and the holder test below.
    solver.add(now_h == h)
    check("missing prototype at reuse", z.Not(proto(H)))
    accept(changed, {"h->proto->hc != c->holder": now_q != q, "false": False})
    check("invalid accessor slot", z.Or(x != a, x < 0, x >= count(Q), z.Not(acc(Q, x))))

    # Functions of positions on the *current* holder and receiver only.
    entry = z.Function("current_getter_matches", I, B)
    word = z.Function("inline_word", I, V)
    overflow = z.Function("overflow_word", I, V)
    numeric = z.Function("numeric", V, B)
    solver.add({"tsn2p_isfnc(get, code)": entry(x), "true": True}[code])

    def inline(index):
        return z.Or(count(H) <= cap(H), index < cap(H) - 1)

    check("invalid inline data slot", z.Or(y != b, y < 0, y >= count(H), z.Not(inline(y)), acc(H, y)))
    value = word(y)
    solver.add({"tsn2_isnum(value)": numeric(value), "true": True}[number])

    # Ordinary lookup starts from the keys, independently of the row.
    field_value = z.If(inline(b), word(b), overflow(b))
    outer = z.And(plain(H), find(H, k) < 0, proto(H), plain(Q), a >= 0, acc(Q, a), entry(a))
    inner = z.And(b >= 0, z.Not(acc(H, b)), z.Not(watch(H, b)), numeric(field_value))
    check("hit with distinct slot indices and overflowing holder", z.And(i != j, i >= cap(q), cap(q) > 0), z.sat)
    check("hit violates live getter contract", z.Not(z.And(outer, inner, value == field_value)))


if __name__ == "__main__":
    if len(sys.argv) > 2:
        sys.exit("usage: verify_getter_field.py [tsn2_opt.h]")
    path = Path(sys.argv[1]) if len(sys.argv) == 2 else HEADER
    print(path, "Z3", z.get_version_string())
    try:
        verify(path.read_text())
    except KeyError as error:
        sys.exit(f"unrecognized getter operand: {error}")
    except ValueError as error:
        sys.exit(f"getter check failed: {error}")
