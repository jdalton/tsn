#!/usr/bin/env python3
"""v2-rt-linkage.py — rewrite the file-scope `static` declarations of rt/tsn2*.h for multi-TU builds (2026-12-07,
docs/REPORT-v2pi.md "Sharding"): functions `static` -> TSN2_FN (TSN2_FNS when the body has a function-local static),
mutable file-scope state `static T x [= init]` -> `TSN2_VAR T x [TSN2_I(= init)]`. Kept as they are: `static inline`
functions (hot helpers, and every declaration of a function defined `static inline`), `static const` objects (immutable
tables), preprocessor lines (macros are converted by hand). The macros are defined in rt/tsn2_linkage.h: without
TSN2_MULTI they are all `static` (the single-file build is unchanged).

  tools/v2-rt-linkage.py [--check] [files...]     default: rt/tsn2*.h; --check: exit 1 if a file would change (v2-try
                                                  uses it to reject new file-scope `static` state, and external
                                                  function definitions outside `#if TSN2_RT_UNIT`)
Not done by this script (by hand, kept when merging: take the other side's text, run the script, re-apply these):
tsn2.h includes tsn2_linkage.h; tsn2_lib.h TSN2_NATIVE uses TSN2_FN; tsn2_gc.h TSN2_GC_KIND registers only
`#if TSN2_RT_UNIT`; tsn2_regex.h compiles libregexp's .c files only `#if TSN2_RT_UNIT` (headers otherwise);
tsn2_icu.h / tsn2_icuseg.h define tsn_icu_dict_blob only `#if TSN2_RT_UNIT`.
"""
import glob, os, re, sys

KEEP_FILES = {"tsn2_linkage.h"}
IDENT = re.compile(r"[A-Za-z_][A-Za-z0-9_]*")
ATTR = re.compile(r"__attribute__\s*\(\((?:[^()]|\([^()]*\))*\)\)")


def skip_ws_comments(s, i):
    while i < len(s):
        if s[i].isspace():
            i += 1
        elif s.startswith("//", i):
            j = s.find("\n", i)
            i = len(s) if j < 0 else j + 1
        elif s.startswith("/*", i):
            j = s.find("*/", i + 2)
            i = len(s) if j < 0 else j + 2
        else:
            break
    return i


def skip_literal(s, i):
    """i at a quote: index after the literal"""
    q = s[i]
    i += 1
    while i < len(s) and s[i] != q:
        i += 2 if s[i] == "\\" else 1
    return i + 1


def scan_to(s, i, stop):
    """from i, the index of the first char in `stop` at relative depth 0 (strings/comments skipped)"""
    d = 0
    while i < len(s):
        c = s[i]
        if c in "\"'":
            i = skip_literal(s, i)
            continue
        if s.startswith("//", i) or s.startswith("/*", i):
            i = skip_ws_comments(s, i)
            continue
        if d == 0 and c in stop:
            return i
        if c in "([{":
            d += 1
        elif c in ")]}":
            d -= 1
        i += 1
    return len(s)


def match_brace(s, i):
    """s[i] == '{': index after the matching '}'"""
    d = 0
    while i < len(s):
        c = s[i]
        if c in "\"'":
            i = skip_literal(s, i)
            continue
        if s.startswith("//", i) or s.startswith("/*", i):
            i = skip_ws_comments(s, i)
            continue
        if c == "{":
            d += 1
        elif c == "}":
            d -= 1
            if d == 0:
                return i + 1
        i += 1
    return len(s)


def strip_comments(t):
    t = re.sub(r"/\*.*?\*/", " ", t, flags=re.S)
    return re.sub(r"//[^\n]*", " ", t)


def fn_name(head):
    """the function name if `head` (a declaration without `static`, up to `{` or `;`) declares a function, else None"""
    h = ATTR.sub(" ", strip_comments(head))
    if "=" in h.split("(")[0]:
        return None
    p = h.find("(")
    if p < 0:
        return None
    before = h[:p].rstrip()
    after = h[p + 1:].lstrip()
    m = re.search(r"([A-Za-z_][A-Za-z0-9_]*)$", before)
    if not m or after.startswith("*") or m.group(1) in ("__attribute__", "sizeof"):
        return None
    if "{" in before:  # struct body: a variable of an anonymous struct type
        return None
    return m.group(1)


def split_top(t, sep=","):
    out, d, cur, i = [], 0, 0, 0
    while i < len(t):
        c = t[i]
        if c in "\"'":
            i = skip_literal(t, i)
            continue
        if c in "([{":
            d += 1
        elif c in ")]}":
            d -= 1
        elif c == sep and d == 0:
            out.append(t[cur:i])
            cur = i + 1
        i += 1
    out.append(t[cur:])
    return out


def is_const_object(decl):
    """`const T x` / `T *const x` / `const T *const x[]`: the object itself cannot change"""
    d = ATTR.sub(" ", strip_comments(decl))
    d = d[:scan_to(d, 0, "=")]
    while re.search(r"\{[^{}]*\}", d):  # struct / union bodies: their members' `*` and `const` are not the object's
        d = re.sub(r"\{[^{}]*\}", " ", d)
    if "*" in d:
        return re.search(r"\*\s*const\b[^*]*$", d) is not None
    return re.search(r"\bconst\b", d) is not None


def rewrite_var(body):
    """`T a = 1, *b, c[2] = {..}` (after `static `, before `;`) -> TSN2_VAR declarations"""
    parts = split_top(body)
    if len(parts) == 1:
        e = scan_to(body, 0, "=")
        if e < len(body):
            return "TSN2_VAR %s TSN2_I(%s);" % (body[:e].strip(), body[e:].strip())
        return "TSN2_VAR %s;" % body.strip()
    first = parts[0]
    eq = scan_to(first, 0, "=")
    lhs = first[:eq]
    # the first declarator: the last identifier of the lhs (before any [..]), with the `*`s before it
    core = re.sub(r"\[[^\]]*\]\s*$", "", lhs.rstrip())
    m = re.search(r"(\**\s*)([A-Za-z_][A-Za-z0-9_]*)\s*$", core)
    if not m:
        raise ValueError("cannot find the declarator in: " + body)
    base = lhs[:m.start()].strip()
    decls = [first[m.start():]] + parts[1:]
    out = []
    for d in decls:
        e = scan_to(d, 0, "=")
        if e < len(d):
            out.append("TSN2_VAR %s %s TSN2_I(%s);" % (base, d[:e].strip(), d[e:].strip()))
        else:
            out.append("TSN2_VAR %s %s;" % (base, d.strip()))
    return " ".join(out)


def inline_names(texts):
    names = set()
    for s in texts:
        for m in re.finditer(r"\bstatic\s+(?:__attribute__\s*\(\([^)]*\)\)\s*)?inline\b([^;{=]*?)\(", s):
            n = re.search(r"([A-Za-z_][A-Za-z0-9_]*)\s*$", m.group(1))
            if n:
                names.add(n.group(1))
    return names


def convert(s, inl, notes, path):
    out, i, depth, bol = [], 0, 0, True
    while i < len(s):
        c = s[i]
        if bol and c == "#" or (bol and c in " \t" and s[i:].lstrip(" \t").startswith("#")):
            j = i
            while True:  # a preprocessor line (with continuations): unchanged
                e = s.find("\n", j)
                if e < 0:
                    e = len(s)
                    break
                if s[e - 1] == "\\":
                    j = e + 1
                    continue
                break
            out.append(s[i:e])
            i = e
            continue
        if c == "\n":
            bol = True
            out.append(c)
            i += 1
            continue
        if c in " \t":
            out.append(c)
            i += 1
            continue
        bol = False
        if c in "\"'":
            j = skip_literal(s, i)
            out.append(s[i:j])
            i = j
            continue
        if s.startswith("//", i) or s.startswith("/*", i):
            j = skip_ws_comments(s, i)
            # keep the newline that ends a // comment as a separate char (bol)
            if s.startswith("//", i) and j > i and s[j - 1] == "\n":
                j -= 1
            out.append(s[i:j])
            i = j
            continue
        if c == "{":
            depth += 1
        elif c == "}":
            depth -= 1
        if depth == 0 and s.startswith("static", i) and (i == 0 or not (s[i - 1].isalnum() or s[i - 1] == "_")) and not (s[i + 6].isalnum() or s[i + 6] == "_"):
            rest = i + 6
            k = scan_to(s, rest, ";{")
            head = s[rest:k]
            spec = ATTR.sub(" ", strip_comments(head))
            name = fn_name(head)
            if name is not None:
                if re.search(r"\binline\b", spec) or name in inl:
                    stop = match_brace(s, k) if k < len(s) and s[k] == "{" else k + 1
                    text = s[i:stop]
                    if k < len(s) and s[k] == "{" and re.search(r"\bstatic\b", strip_comments(s[k:stop])):
                        # an inline helper with function-local state: one copy per TU would split the state
                        notes.append("%s: %s: `static inline` with a function-local static: made TSN2_FNS (declare it so everywhere)" % (path, name))
                        text = "TSN2_FNS" + re.sub(r"^\s*inline\b", "", s[rest:stop])
                    out.append(text)
                    i = stop
                    continue
                if k < len(s) and s[k] == "{":
                    stop = match_brace(s, k)
                    body = s[k:stop]
                    local_static = re.search(r"\bstatic\b", strip_comments(body)) is not None
                    out.append(("TSN2_FNS" if local_static else "TSN2_FN") + s[rest:stop])
                    i = stop
                else:
                    out.append("TSN2_FN" + s[rest:k + 1])
                    i = k + 1
                continue
            # a variable: up to its `;` (struct bodies and brace initializers included)
            k = scan_to(s, rest, ";")
            body = s[rest:k]
            if is_const_object(body):
                out.append(s[i:k + 1])
            else:
                try:
                    out.append(rewrite_var(body))
                except ValueError as e:
                    notes.append("%s: %s" % (path, e))
                    out.append(s[i:k + 1])
            i = k + 1
            continue
        out.append(c)
        i += 1
    return "".join(out)


EXT_DEF = re.compile(r"^[A-Za-z_][A-Za-z0-9_ *]*\b[A-Za-z_][A-Za-z0-9_]*\([^;]*\)\s*\{")
NOT_EXT = re.compile(r"^(static|TSN2_FN|TSN2_FNS|TSN2_HOT|TSN2_NATIVE|typedef|struct|enum|union|extern)\b")


def external_defs(s):
    """Plain (external) function definitions at file scope outside `#if TSN2_RT_UNIT`: each unit of a multi-unit
    program would define them again (multiple definitions at link time)."""
    out = []
    stack = []  # per open #if: [inside a runtime-unit-only region now, the region its #else opens]
    rt_only = lambda: bool(stack) and stack[-1][0]
    for no, line in enumerate(s.split("\n"), 1):
        d = line.strip().replace(" ", "")
        if d.startswith("#if"):
            outer = rt_only()
            pos = "TSN2_RT_UNIT" in d and "!TSN2_RT_UNIT" not in d
            stack.append([outer or pos, outer or d.startswith("#if!TSN2_RT_UNIT")])
        elif (d.startswith("#else") or d.startswith("#elif")) and stack:
            stack[-1][0] = stack[-1][1]
        elif d.startswith("#endif") and stack:
            stack.pop()
        elif EXT_DEF.match(line) and not NOT_EXT.match(line) and not rt_only():
            out.append(no)
    return out


def main():
    args = [a for a in sys.argv[1:] if not a.startswith("--")]
    check = "--check" in sys.argv
    root = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
    files = args or sorted(glob.glob(os.path.join(root, "rt/tsn2*.h")))
    files = [f for f in files if os.path.basename(f) not in KEEP_FILES]
    texts = {f: open(f, encoding="utf-8").read() for f in files}
    inl = inline_names(texts.values())
    notes, changed = [], []
    for f, s in texts.items():
        t = convert(s, inl, notes, f)
        if t != s:
            changed.append(f)
            if not check:
                open(f, "w", encoding="utf-8").write(t)
    for n in notes:
        print("note:", n, file=sys.stderr)
    ext = [(f, n) for f, t in texts.items() for n in external_defs(t)]
    for f, n in ext:
        print("v2-rt-linkage: %s:%d: external function definition outside `#if TSN2_RT_UNIT` (defined again by every unit of a "
              "multi-unit program: make it TSN2_FN, or define it only in the runtime's unit)" % (os.path.relpath(f, root), n), file=sys.stderr)
    if check and ext:
        sys.exit(1)
    if check and changed:
        print("v2-rt-linkage: file-scope `static` state or functions in " + ", ".join(os.path.relpath(f, root) for f in changed) +
              " (use TSN2_FN / TSN2_VAR, rt/tsn2_linkage.h; tools/v2-rt-linkage.py rewrites them)", file=sys.stderr)
        sys.exit(1)
    if not check:
        print("rewrote %d of %d files" % (len(changed), len(files)))


if __name__ == "__main__":
    main()
