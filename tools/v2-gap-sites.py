#!/usr/bin/env python3
"""v2-gap-sites.py — one category of tools/v2-gap-class.py split by the runtime helper and by the program's site (docs/REPORT-v2gap.md).
  v2-gap-sites.py <dir>/<lib> --cat prop|num|... [--sites N] [--src <local root of the library's sources>]
Needs the v2.folded of a tools/v2-gap.sh run whose frames carry C lines (`f_...@v2.c:<line>`) and the program's C (KEEPC=1).
Prints: ms by kind (the decisive helper, grouped by KIND below), then the N hottest sites: ms, helper, the C statement, the
property key, the receiver (`this` when the receiver variable was assigned from this_), and the TypeScript line (decoded from
the function's position table P_<id>, rt/tsn2_srcpos.h); with --src the line's text.
"""
import collections, gzip, importlib.util, os, re, sys

H = os.path.dirname(os.path.abspath(__file__))
spec = importlib.util.spec_from_file_location("gc", os.path.join(H, "v2-gap-class.py")); G = importlib.util.module_from_spec(spec); spec.loader.exec_module(G)

KIND = [  # (regex on the decisive helper, kind)
    (r"^tsn2p_(getm|getm_any|pic_slot)$", "read: own field / proto via site cache (inline)"),
    (r"^tsn2p_(getm_o|getmp_o)$", "read: site cache, out of line (2 entries / proto / miss)"),
    (r"^tsn2p_(getmp|loadm)$", "method lookup (o.m before a call)"),
    (r"^tsn2p_getm_slow0?$|^tsn2_(get_slow|get_uncached|getc_find|getc_[a-z_]*|get)$", "read: generic path (program cache / slow)"),
    (r"^tsn2p?_priv_[a-z_]*$", "#private field"),
    (r"^tsn2_(plain_order|copy_plain|def_field|keyarr_[a-z]+|obj_addkey[a-z_]*|object_fromentries|ov)$", "object literal / Object.assign / spread (key copying)"),
    (r"^tsn2p?_(get_elem|get_elemn|set_elemn|getlen|set_elem|set_elem_wb|ta_elem|ek_load|ek_store|bytes_elem_set|tald|ta_get|ta_getn|arr_get|arr_put)$", "array / typed array element or length"),
    (r"^tsn2p?_(set|set_wb|setm[a-z_]*|setc_hit|setc_[a-z_]*|set_slow|slot_ovf|define[a-z_]*)$", "write"),
    (r"^tsn2_(get_proto|get_super|proto[a-z_]*)$", "prototype chain"),
    (r"^tsn2_(object_hasown|has[a-z_]*|in_op|stab_find|intern_str|str_hash|key)$", "string key: hasOwn / in / interning"),
    (r"^tsn2_(hc_find|hc_find_big|hc_[a-z_]*|ic_slot|slot)$", "hidden-class key search"),
    (r"^tsn2_(global_get|global_set)$", "global variable"),
    # numbers / types
    (r"^tsn2p?_(lt|le|gt|ge)(_o|_v)?$", "relational compare < <= > >= (generic)"),
    (r"^tsn2p?_(stricteq|eqnum|samevaluezero|looseeq[a-z_]*|eq[a-z_]*)$", "equality === / == (generic)"),
    (r"^tsn2p?_(add|add_v|add_o|add_slow)$", "generic + (number or string)"),
    (r"^tsn2p?_(sub_v|inc_v|dec_v|mul_v|div_v|neg_v|sub|inc|dec)$", "generic - ++ -- * / on boxed values"),
    (r"^tsn2p?_(toi32|touint32|toint_d|toint[a-z_]*|bor_v|band_v|bxor_v|shl_v|shr_v|ushr_v|math_imul|math_clz32)$", "ToInt32 / bit ops"),
    (r"^tsn2p?_(tonum|tonum_mix|tonumeric|tonum[a-z_]*)$", "ToNumber"),
    (r"^tsn2p?_(fmod|floor|ceil|round|trunc|minmax|min|max|abs|number_[a-z_]*|math_[a-z_]*)$", "% and Math"),
    (r"^tsn2p?_(typeof[a-z_]*|instanceof[a-z_]*|ty[a-z]+)$", "typeof / instanceof"),
    (r"^tsn2p?_(truthy|truthy_[a-z]+|bool)$", "ToBoolean (truthiness of a boxed value)"),
    (r"^tsn2p?_(num|numr|d)$", "boxing a double (tsn2_num) at the use"),
    (r"^tsn2p?_(isobj|isfn|isstr|isnum|isarr|is_bytes|isbig|isint|is[a-z_]*|o|s)$", "type test / unboxing at the use"),
]
KCRE = [(re.compile(r), k) for r, k in KIND]


def kind(fn):
    for r, k in KCRE:
        if r.match(fn): return k
    return "other: " + fn


def cstr(lit):
    """bytes of a C string literal body"""
    out = bytearray(); i = 0
    while i < len(lit):
        c = lit[i]
        if c != "\\": out += c.encode("latin-1", "replace"); i += 1; continue
        n = lit[i + 1]
        if n in "01234567":
            j = i + 1; v = 0
            while j < len(lit) and j < i + 4 and lit[j] in "01234567": v = v * 8 + int(lit[j]); j += 1
            out.append(v & 255); i = j; continue
        if n == "x":
            j = i + 2; v = 0
            while j < len(lit) and lit[j] in "0123456789abcdefABCDEF": v = v * 16 + int(lit[j], 16); j += 1
            out.append(v & 255); i = j; continue
        out.append({"n": 10, "t": 9, "r": 13, "0": 0, "\\": 92, '"': 34, "'": 39, "a": 7, "b": 8, "f": 12, "v": 11, "?": 63}.get(n, ord(n))); i += 2
    return bytes(out)


class PT:
    """a function's position table (rt/tsn2_srcpos.h tsn2_pt_entry / tsn2_pt_cline)"""
    def __init__(self, cline, nloc, pmoff, ncl, d):
        self.cline, self.nloc, self.pmoff, self.ncl, self.d = cline, nloc, pmoff, ncl, d
    def uv(self, p):
        v = 0; s = 0
        while True:
            b = self.d[p]; p += 1; v |= (b & 0x7f) << s; s += 7
            if not b & 0x80: return v, p
    def sv(self, p):
        u, p = self.uv(p); return (u >> 1) ^ -(u & 1), p
    def entry(self, k):
        p = 0; nurl, p = self.uv(p)
        for _ in range(nurl): p = self.d.index(b"\0", p) + 1
        line = 0
        for i in range(k + 1):
            fl, p = self.uv(p)
            if fl & 4: _, p = self.sv(p)
            else: p += fl >> 3
            if fl & 1: _, p = self.uv(p)
            dl, p = self.sv(p); line += dl
            col, p = self.uv(p)
            inner = None
            if fl & 2:
                n, p = self.uv(p)
                for d in range(n):
                    fid = None
                    if d + 1 < n: fid = "%016x" % int.from_bytes(self.d[p:p + 8], "little"); p += 8
                    il, p = self.uv(p); _, p = self.uv(p)
                    if d == 0: inner = (fid, il)
        return (line, inner)
    def at_cline(self, cl):
        p = self.pmoff; c = self.cline; k = 0; best = None
        for i in range(self.ncl):
            dc, p = self.uv(p); dk, p = self.sv(p); c += dc; k += dk
            if c <= cl: best = k
            else: break
        return best


def load_c(path):
    lines = gzip.open(path, "rt", errors="replace").read().split("\n")
    keys = {}; ks = {}; pts = {}; fn_of_line = [None] * (len(lines) + 2); fsym = {}
    cur = None
    for i, l in enumerate(lines, 1):
        m = re.match(r'^static const TsnStr2 (ks_[0-9a-f]{16}) .*\.b = "((?:[^"\\]|\\.)*)" \};', l)
        if m: ks[m.group(1)] = cstr(m.group(2)).decode("utf-8", "replace")
        if "TsnPT2 P_" in l:
            m = re.search(r'TsnPT2 P_([0-9a-f]{16}) [^=]*= \{ 0x32545054u, (\d+), 0x[0-9a-f]+ULL, __LINE__, (\d+), (\d+), (\d+), (?:TSN2_PTSITES\([^)]*\) )?(.*) \};', l)
            if m: pts[m.group(1)] = PT(i, int(m.group(3)), int(m.group(4)), int(m.group(5)), b"".join(cstr(x) for x in re.findall(r'"((?:[^"\\]|\\.)*)"', m.group(6))))
        m = re.match(r"^(?:TSN2_UFN |static |TSN2_FN )*TsnV ([fer]_[0-9a-f]{16})\(.*\{", l)
        if m: cur = m.group(1)
        elif l.startswith("}"): fn_of_line[i] = cur; cur = None; continue
        fn_of_line[i] = cur
        m = re.match(r'^TSN2_FNSYM\(([0-9a-f]{16}), "((?:[^"\\]|\\.)*)", "((?:[^"\\]|\\.)*)"', l)
        if m: fsym[m.group(1)] = (m.group(2), m.group(3))
    return lines, ks, pts, fn_of_line, fsym


def stepof(cat, kd, rv):
    """which step of docs/design-v2-ir.md §11.7 would cover a site (from the helper kind and the receiver / operand origins)"""
    o = set(x.strip() for x in rv.split(" , "))
    if cat == "prop":
        if kd.startswith("array"): return "step 3 (element/length of an array, typed array, string)"
        if rv == "this" or kd.startswith("#private"): return "step 1 (receiver is the class's this)"
        if rv == "this.field": return "field of this: step 1 gives the field's type (class: 1, array: 3, interface: none)"
        return "none (receiver from a parameter / object / call: interface, literal or any unless its type is a class)"
    if o <= {"this", "this.field", "const", "arith result", "length", "element", "expr", "loop/phi"} and o & {"this", "this.field"}:
        return "step 1 (operands from number fields of this)"
    if o & {"length", "element"} and not o & {"param", "param.field", "obj.field", "call result"}:
        return "step 3 (operands from array/string length or elements)"
    if o & {"param"}: return "scalar parameter contract (§11.2 row 2)"
    return "none / unknown origin"


def origin(x, L, lines, fnl, ks, depth=0):
    """where a C variable's value comes from (the closest assignment above line L in the same function)"""
    x = x.strip().rstrip(")").lstrip("(")
    m = re.match(r"^(?:\([a-zA-Z0-9_ *]+\))?\s*(?:tsn2p?_[a-z0-9_]+\()?\(?(v\d+|this_|a\d+)\)*$", x)   # tsn2_d(v12), (double)v3, ...
    if m: x = m.group(1)
    if x == "this_": return "this"
    if re.match(r"^a\d+$", x): return "param"
    if re.match(r"^-?[0-9.]+$", x) or x.startswith("TSN2_") or x.startswith("s_"): return "const"
    if not re.match(r"^v\d+$", x) or depth > 6: return "expr"
    fnn = fnl[L]; j = L - 1
    while j > 0 and fnl[j] == fnn:
        m = re.match(r"^\s*%s = (.*);\s*$" % x, lines[j - 1])
        if m:
            r = m.group(1).strip()
            if r == "this_": return "this"
            if re.match(r"^a\d+$", r): return "param"
            if re.match(r"^v\d+$", r): return origin(r, j, lines, fnl, ks, depth + 1)
            g = re.match(r"^\(?\(?tsn2p?_(getm[a-z_]*|loadm|priv_get|get)\((v\d+|this_|a\d+), (k_[0-9a-f]{16}|v\d+)", r)
            if g:
                b = origin(g.group(2), j, lines, fnl, ks, depth + 1)
                return ("this." if b == "this" else "param." if b == "param" else "obj.") + "field"
            if re.search(r"^\(?tsn2p?_(get_elem[a-z_]*|ta_elem|ek_load|arr_get)", r) or "TSN2_PGETE" in r: return "element"
            if re.search(r"env\[|tsn2_cell|cell_", r): return "closure var"
            if re.search(r"^[-0-9.]+$|^tsn2_num\(|^TSN2_(UNDEF|NULL|TRUE|FALSE)|^s_", r): return "const"
            if re.search(r"tsn2p?_(add|sub_v|inc_v|dec_v|mul|div|toi32|bor|band|tonum)", r) or re.search(r"^v\d+ [-+*/|&^] ", r): return "arith result"
            if re.search(r"\bf_[0-9a-f]{16}\(|tsn2_call|callm", r): return "call result"
            if re.search(r"getlen", r): return "length"
            return "other expr"
        j -= 1
    return "loop/phi"


def main():
    a = sys.argv[1:]
    d = a[0]; cat = a[a.index("--cat") + 1]; nsites = int(a[a.index("--sites") + 1]) if "--sites" in a else 25
    src = a[a.index("--src") + 1] if "--src" in a else None
    lib = G.load(d); tv = G.best(lib["times"]["v2"])
    lines, ks, pts, fnl, fsym = load_c(d + "/v2.c.gz")
    tot = sum(n for th, n, s in lib["v2"] if th == "main")
    bykind = collections.Counter(); bysite = collections.Counter(); recv = collections.Counter()
    for th, n, s in lib["v2"]:
        if th != "main" or G.classify(s, G.v2_rule, lib) != cat: continue
        dec = None; site = None
        for fr in s:
            c, m, user = G.v2_rule(fr, lib)
            if dec is None and c and m != "T": dec = fr
            if user or re.match(r"^~?[fer]_[0-9a-f]{16}@", fr) or fr.lstrip("~").startswith("main@"):
                site = fr; break
        if dec is None:   # decided by a transparent frame: the outermost transparent helper before the site
            for fr in s:
                if re.match(r"^~?[fer]_[0-9a-f]{16}@", fr) or fr.lstrip("~").startswith("main@"): break
                dec = fr
        hf = dec.lstrip("~").split("@")[0] if dec else "?"
        bykind[kind(hf)] += n
        bysite[(hf, site.lstrip("~") if site else "?")] += n
    ms = lambda n: tv * n / tot
    tk = sum(bykind.values())
    print("%s: category %s %.0f ms of %.0f" % (lib["name"], cat, ms(tk), tv))
    for k, n in bykind.most_common(): print("  %7.1f ms  %5.1f%%  %s" % (ms(n), 100.0 * n / tk, k))
    print("hottest sites (ms, helper, function, TS line, receiver, key, C):")
    rk = collections.Counter(); step = collections.Counter()
    for (hf, site), n in bysite.most_common():
        m = re.match(r"^([fer])_([0-9a-f]{16})@[^:]*:(\d+)$", site)
        info = "?"; rv = "?"; key = ""; cl = ""; tsl = ""
        if m:
            h = m.group(2); L = int(m.group(3)); cl = lines[L - 1].strip() if L - 1 < len(lines) else ""
            nm, url = fsym.get(h, ("?", "?"))
            pt = pts.get(h); k = None
            mm = re.search(r"TSN2_LOC\(%s, (\d+)\)" % h, " ".join(lines[L - 1:L + 1]))
            if mm: k = int(mm.group(1))
            elif pt: k = pt.at_cline(L)
            line, inner = pt.entry(k) if pt is not None and k is not None and k < pt.nloc else (0, None)
            if inner and inner[0] and inner[0] in fsym:   # inlined code (v2's inliner): the innermost function's line
                nm, url = fsym[inner[0]]; line = inner[1]
            info = "%s %s:%d" % (nm or "(module)", url.split("/src/", 1)[-1], line)
            if src and line:
                rel = url.split("/src/", 1)[-1] if "/src/" in url else None
                fp = os.path.join(src, rel) if rel else None
                if fp and os.path.exists(fp):
                    tl = open(fp, errors="replace").read().split("\n"); tsl = tl[line - 1].strip() if line - 1 < len(tl) else ""
            # receiver / operands: the arguments of the helper on this line, traced back to where they were assigned
            args = None
            mm = re.search(r"\b%s\(([^;]*)" % re.escape(hf), cl)
            if mm: args = [x.strip() for x in mm.group(1).split(",")[:2]]
            else:
                mm = re.search(r"\btsn2p?_[a-z_0-9]+\(([^;]*)", cl)
                if mm: args = [x.strip() for x in mm.group(1).split(",")[:1]]
            org = []
            for x in (args or []):
                if x == "o_":
                    m2 = re.search(r"TsnV o_ = (v\d+|this_)", cl); x = m2.group(1) if m2 else x
                org.append(origin(x, L, lines, fnl, ks))
            rv = org[0] if org else "?"
            if cat != "prop" and len(org) > 1: rv = org[0] + " , " + org[1]
            mk = re.search(r"\bk_([0-9a-f]{16})", cl)
            if mk: key = ks.get("ks_" + mk.group(1), "")
        rk[rv if cat == "prop" else ",".join(sorted(set(x.strip() for x in rv.split(" , "))))] += n
        step[stepof(cat, kind(hf), rv)] += n
        if nsites > 0:
            print("  %6.1f ms  %-18s %-42s %-22s %-14s %s" % (ms(n), hf, info[:42], rv[:22], key[:14], (tsl or cl)[:100]))
            nsites -= 1
    print("design-v2-ir §11 steps (heuristic, see stepof): " + "; ".join("%s %.0f ms" % (k, ms(n)) for k, n in step.most_common()))
    print(("receiver origin: " if cat == "prop" else "operand origins: ") + "; ".join("%s %.0f ms" % (k, ms(n)) for k, n in rk.most_common(14)))


if __name__ == "__main__":
    main()
