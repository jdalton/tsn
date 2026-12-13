"""各对象的 mk.py 共用的“去掉一类开销”的文本改写。每个函数收生成的 C（字符串），给改过的 C。
只做机械的、可核对的替换；对象特有的改法写在各自的 mk.py 里。"""
import re

INC = '#include "tsn_rt.h"\n'

def after_include(src, text):
    """在最后一个 #include "tsn_….h" 之后插入（宏只影响生成的代码）。"""
    e = include_end(src)
    return src[:e] + text + '\n' + src[e:]

def include_end(src):
    ms = list(re.finditer(r'^#include "tsn_\w+\.h"\n', src, re.M))
    assert ms
    return ms[-1].end()

# b. Array indexing: remove the bounds checks (compute the address directly from the index). The macro is defined after #include, so it only affects the generated code and not the functions in the runtime header.
NOBOUNDS = r'''/* 消融 b：去掉数组下标检查 */
#define tsn_arr_at_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_slot_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_cur_i(a,i,es,u) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_opt_i(a,i,es) ((a)->data + (size_t)(i)*(es))
#define tsn_arr_at_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_slot_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_cur_sh(a,k,d,es,u) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_opt_sh(a,k,d,es) ((a)->data + (size_t)(k)*(es))
#define tsn_arr_at(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_slot(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_cur(a,i,es,u) ((a)->data + (size_t)(int64_t)(i)*(es))
#define tsn_arr_opt(a,i,es) ((a)->data + (size_t)(int64_t)(i)*(es))
'''
def no_bounds(src):
    return after_include(src, NOBOUNDS)

# a. The integer checks added to the number representation "for consistency with double semantics": the ±2^50 check for position-based integers, and saturation of increment at 2^53
def no_intguard(src):
    src = after_include(src, '/* 消融 a：去掉整数变量的 ±2^50 检查 */\n#define tsn_poschk(x,n,l) (x)\n')
    return re.sub(r'\((v_\w+) < 9007199254740992LL\)', '1', src)

def count(src, pat):
    return len(re.findall(pat, src))

def func_span(src, header):
    """生成的 C 里某个函数（按开头那行找）的 [起, 止) 位置：按花括号配平（跳过字符串和字符常量）。"""
    s = src.index(header)
    i = s + len(header); depth = 1; q = None
    while depth:
        ch = src[i]
        if q:
            if ch == '\\': i += 1
            elif ch == q: q = None
        elif ch in '"\'': q = ch
        elif ch == '{': depth += 1
        elif ch == '}': depth -= 1
        i += 1
    return s, i

def in_func(src, header, f):
    s, e = func_span(src, header)
    return src[:s] + f(src[s:e]) + src[e:]

def unalias_tmp(body):
    """`TsnArr *aaN = v_x; ... tsn_arr_slot_i(aaN, ...)` 里的临时名换回 v_x，方便后面按数组名替换。"""
    m = dict(re.findall(r'TsnArr \*(aa\d+) = (v_\w+);', body))
    body = re.sub(r'TsnArr \*aa\d+ = v_\w+; ', '', body)
    for k, v in m.items():
        body = re.sub(r'\b%s\b' % k, v, body)
    return body

def local_arr(body, names, check=True, at_decl=None):
    """c 的一半：数组头的间接层——把 data 指针和长度放进局部变量（数组在热循环里不变长时才成立），
    下标访问改成用局部变量。check=False 时连越界检查一起去掉。at_decl: {数组名: 在这行之后声明局部变量}。"""
    body = unalias_tmp(body)
    for n in names:
        if check:
            at = f'(__builtin_expect((uint64_t)(I) < {n}_n, 1) ? {n}_d + (size_t)(I)*(ES) : tsn_arr_at_slow({n}, (double)(I), ES, U))'
            op = f'(__builtin_expect((uint64_t)(I) < {n}_n, 1) ? {n}_d + (size_t)(I)*(ES) : NULL)'
        else:
            at = f'({n}_d + (size_t)(I)*(ES))'
            op = at
        def rep(m, tmpl):
            args = split_args(m.group(2))
            I, ES = args[1], args[2]; U = args[3] if len(args) > 3 else 'NULL'
            return tmpl.replace('(I)', '(' + I + ')').replace('(ES)', '(' + ES + ')').replace('ES,', ES + ',').replace('U)', U + ')')
        body = replace_calls(body, r'tsn_arr_(at|slot|cur)_i', n, lambda m: rep(m, at))
        body = replace_calls(body, r'tsn_arr_(opt)_i', n, lambda m: rep(m, op))
        body = body.replace(f'((int64_t)({n})->len)', f'((int64_t){n}_n)')
    for n, line in (at_decl or {}).items():
        body = body.replace(line, line + f'\nchar *{n}_d = {n}->data; size_t {n}_n = {n}->len;', 1)
    return body

def split_args(s):
    out, depth, cur = [], 0, ''
    for ch in s:
        if ch in '([{': depth += 1
        if ch in ')]}': depth -= 1
        if ch == ',' and depth == 0: out.append(cur.strip()); cur = ''
        else: cur += ch
    out.append(cur.strip()); return out

def replace_calls(body, fname_re, first_arg, f):
    """把 fname(first_arg, ...) 整个调用（括号配平）交给 f(match) 改写；match.group(2) 是括号里的全部实参。"""
    pat = re.compile(r'(%s)\(%s,' % (fname_re, re.escape(first_arg)))
    out = ''; i = 0
    while True:
        m = pat.search(body, i)
        if not m: out += body[i:]; return out
        j = m.end(); depth = 1; k = m.start() + len(m.group(1)) + 1
        while depth:
            if body[k] == '(': depth += 1
            elif body[k] == ')': depth -= 1
            k += 1
        inner = body[m.start() + len(m.group(1)) + 1:k - 1]
        class M:
            def group(self, n): return inner if n == 2 else m.group(n)
        out += body[i:m.start()] + f(M()); i = k

def elem_int(body, arrays, ity='int64_t'):
    """c：数组元素从 double 改成整数（Go 用 int）。arrays 是要改的数组变量名；只改这些数组的读写和 push。
    读出来的 tsn_f2i_elem(...) 换算去掉；写进去的 (double)x 直接存整数。"""
    for n in arrays:
        body = body.replace(f'TSN_PUSH({n}, double,', f'TSN_PUSH({n}, {ity},')
        body = re.sub(r'\(double \*\)(tsn_arr_\w+)\(%s, ([^;]*?)sizeof\(double\)' % re.escape(n), r'(%s *)\1(%s, \2sizeof(%s)' % (ity, n, ity), body)
        body = body.replace(f'*(double *)((char *)&((double *)({n})->data)', f'*({ity} *)((char *)&(({ity} *)({n})->data)')
        body = body.replace(f'((double *)({n})->data)', f'(({ity} *)({n})->data)')
        # Writing an element: `({ TsnArr *aaK = n; ... double avK = X; *(double *)tsn_arr_slot_i(aaK, akK, sizeof(double), ...) = avK; avK; })`
        def wr(m):
            s = m.group(0)
            s = re.sub(r'double (av\d+) =', r'%s \1 =' % ity, s)
            s = s.replace('*(double *)tsn_arr_', f'*({ity} *)tsn_arr_').replace('sizeof(double)', f'sizeof({ity})')
            return s
        body = re.sub(r'\(\{ TsnArr \*aa\d+ = %s;.*?; \}\)' % re.escape(n), wr, body)
    return body
