#!/usr/bin/env python3
"""Summarize work/<suite>/raw.json into results/<suite>.json and results/<suite>.md.

  report.py node      (work/node/raw.json    -> results/node-tests.{json,md})
  report.py test262   (work/test262/raw.json -> results/test262.{json,md})
"""
import collections, json, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
RES = os.path.join(HERE, 'results')

# English glosses for tsn's (Chinese) messages; matched as substrings of the normalized reason, first match wins.
GLOSS = [
    ('process.on("exit")', 'runtime: process.on("exit") not supported (only signals)'),
    ('当成值来用还不支持（只能直接调用）', 'using a built-in module function as a value / member of the default import (e.g. assert.strictEqual via `import assert`) not supported (only direct calls)'),
    ('整个当成值来用还不支持', 'using a whole built-in module as a value not supported'),
    ('的这种用法还不支持', 'this call form of a built-in function not supported (argument count/shape or wanted return type has no implementation)'),
    ('Node 的内置模块', 'Node built-in module not supported'),
    ('函数里的 this 是', '`this` inside a plain function whose this is untyped (not an object) not supported'),
    ('按动态值调用函数', 'calling an untyped (dynamic) value with spread arguments not supported'),
    ('动态值和类型说的不一样', 'runtime: dynamic value does not match the static type'),
    ('在动态值', 'runtime: operation on a dynamic value not supported'),
    ('数组字面量里的空位', 'array holes ([a, , b]) not supported'),
    ('把类本身当成值来用还不支持', 'using a class itself as a value (e.g. passing TypeError to assert.throws) not supported'),
    ('还不支持带方法的对象', 'objects with methods (as dynamic values) not supported'),
    ('内置函数 eval', 'eval not supported'),
    ('还不支持读 .prototype', 'reading .prototype not supported'),
    ('这里要的是一个函数', 'a function value is required here'),
    ('只支持对数组用下标', 'indexing only supported on arrays'),
    ('还不支持的语句', 'statement kind not supported'),
    ('还不支持的表达式', 'expression kind not supported'),
    ('生成器', 'generators / iterators not supported here'),
    ('还不支持', 'other "not supported yet"'),
]


def gloss(r):
    for k, v in GLOSS:
        if k in r:
            return v
    return ''


def norm(r):
    r = re.sub(r'^\S+\.ts 第 \d+ 行附近：', '', r)
    r = re.sub(r'^第 \d+ 行附近：', '', r)
    r = re.sub(r'^\S+\.ts：', '', r)
    r = re.sub(r'〔.*?〕', '', r)
    m = re.match(r'^类型检查没通过：\S+ 第 \d+ 行：(.*)', r)
    if m:
        r = 'TS: ' + re.sub(r"'[^']*'", "'…'", m.group(1))
    r = re.sub(r'\b\d+\b', 'N', r)
    return r.strip()[:200]


def fail_reason(rec):
    r = (rec.get('reasons') or [''])[0]
    if rec.get('kind') == 'timeout':
        return 'timeout (60 s)'
    if rec.get('kind') == 'stdout':
        return 'stdout differs from Node'
    if r.startswith('tsn: '):
        return norm(r)
    # uncaught exception text: keep the exception kind and a normalized message head
    r = re.sub(r'\b\d+\b', 'N', r)
    return r[:140]


STATUS_ORDER = ['pass', 'fail', 'cc_error', 'tsn_crash', 'unsupported_typecheck', 'unsupported_explicit']


def summarize(results, keyname):
    groups = collections.OrderedDict()
    for r in results:
        g = groups.setdefault(r[keyname], collections.Counter())
        st = r['status']
        if st == 'unsupported_other':
            st = 'unsupported_explicit'  # codegen refusals without the literal phrase "还不支持" are explicit refusals too
        g[st] += 1
        g['total'] += 1
    return groups


def reasons_table(results, statuses, fn, top=15, examples=3):
    c = collections.Counter()
    ex = collections.defaultdict(list)
    for r in results:
        st = 'unsupported_explicit' if r['status'] == 'unsupported_other' else r['status']
        if st not in statuses:
            continue
        k = fn(r)
        c[k] += 1
        if len(ex[k]) < examples:
            ex[k].append(r['test'])
    return [(k, n, ex[k]) for k, n in c.most_common(top)]


def md_table(rows, header):
    out = ['| ' + ' | '.join(header) + ' |', '|' + '---|' * len(header)]
    for row in rows:
        out.append('| ' + ' | '.join(str(x) for x in row) + ' |')
    return '\n'.join(out)


def write(suite):
    raw = json.load(open(os.path.join(HERE, 'work', 'node' if suite == 'node' else 'test262', 'raw.json')))
    meta, results = raw['meta'], raw['results']
    key = 'module' if suite == 'node' else 'group'
    pre = 'not_translatable' if suite == 'node' else None
    groups = summarize(results, key)
    cols = ['total'] + ([pre] if pre else []) + ['excluded_control', 'tested', 'pass', 'fail', 'cc_error', 'tsn_crash',
                                                  'unsupported_typecheck', 'unsupported_explicit']
    rows, tot = [], collections.Counter()
    for g, c in groups.items():
        c['tested'] = c['total'] - c[pre or 'x'] - c['excluded_control'] - c['harness_error']
        tot.update(c)
        rows.append([g] + [c[k] for k in cols])
    rows.append(['**all**'] + [f'**{tot[k]}**' for k in cols])
    tested = tot['tested']
    diag = collections.Counter(('unsupported_explicit' if r['diagnostic']['status'] == 'unsupported_other' else r['diagnostic']['status']) for r in results if 'diagnostic' in r)

    tc = reasons_table(results, {'unsupported_typecheck'}, lambda r: norm(r['reasons'][0]))
    ex = reasons_table(results, {'unsupported_explicit'}, lambda r: norm(r['reasons'][0]))
    # every distinct explicit reason a test hits (tsn lists the first reason per statement)
    anyc, anyx = collections.Counter(), collections.defaultdict(list)
    only_assert = 0
    for r in results:
        if r['status'] not in ('unsupported_explicit', 'unsupported_other'):
            continue
        ks = sorted({norm(x) for x in r['reasons']})
        for k in ks:
            anyc[k] += 1
            if len(anyx[k]) < 3: anyx[k].append(r['test'])
        if ks and all('当成值来用还不支持（只能直接调用）' in k for k in ks):
            only_assert += 1
    fl = reasons_table(results, {'fail'}, fail_reason)
    cc = reasons_table(results, {'cc_error', 'tsn_crash'}, lambda r: re.sub(r'\d+', 'N', (r.get('reasons') or [''])[0])[:160])
    excl = reasons_table(results, {'excluded_control'}, lambda r: re.sub(r'\d+', 'N', r['reasons'][0])[:160], top=10)
    nottr = reasons_table(results, {'not_translatable'}, lambda r: r['reasons'][0], top=20) if pre else []
    dfail = reasons_table([dict(r, status=r['diagnostic']['status'], reasons=r['diagnostic'].get('reasons'), kind=r['diagnostic'].get('kind'))
                           for r in results if 'diagnostic' in r and r['diagnostic']['status'] in ('unsupported_explicit', 'unsupported_other', 'fail')],
                          {'unsupported_explicit', 'fail'}, lambda r: (norm(r['reasons'][0]) if r['status'] != 'fail' else fail_reason(r)), top=12)

    summary = {'meta': meta, 'columns': cols, 'per_group': {g: {k: c[k] for k in cols} for g, c in groups.items()},
               'total': {k: tot[k] for k in cols}, 'pass_rate_of_tested': round(tot['pass'] / tested, 4) if tested else None,
               'diagnostic_without_typecheck': dict(diag),
               'tests_whose_only_explicit_reason_is_builtin_member_as_value': only_assert,
               'top_typecheck': tc, 'top_explicit_unsupported_first_reason': ex, 'top_explicit_unsupported_any_reason': [(k, n, anyx[k]) for k, n in anyc.most_common(15)],
               'top_fail': fl, 'top_cc_or_crash': cc, 'top_excluded_control': excl, 'top_not_translatable': nottr,
               'top_diagnostic_blockers': dfail,
               'results': [{k: v for k, v in r.items() if k in (key, 'test', 'status', 'kind', 'exit', 'reasons', 'diagnostic', 'async')}
                           for r in results]}
    for r in summary['results']:
        if 'reasons' in r: r['reasons'] = r['reasons'][:5]
    name = 'node-tests' if suite == 'node' else 'test262'
    json.dump(summary, open(os.path.join(RES, name + '.json'), 'w'), indent=1, ensure_ascii=False)

    L = []
    if suite == 'node':
        L.append(f"# Node.js {meta['node_tests_version']} test/parallel subset under tsn\n")
        L.append(f"Generated by `bench/compare/compat/run.sh node` on {meta['date']}. Node control binary: {meta['node_control_binary']}; "
                 f"tsn commit `{meta['tsn_commit'][:12]}`; @types/node {meta.get('types_node_version', '?')}; wall time {meta['wall_seconds']} s with {meta['jobs']} jobs.\n")
    else:
        L.append('# test262 sample under tsn\n')
        L.append(f"Generated by `bench/compare/compat/run.sh test262` on {meta['date']}. test262 commit `{meta['test262_commit']}` ({meta['test262_commit_date']}); "
                 f"Node control binary: {meta['node_control_binary']}; tsn commit `{meta['tsn_commit'][:12]}`; cap {meta['cap']} tests per group; wall time {meta['wall_seconds']} s with {meta['jobs']} jobs.\n")
    L.append('tsconfig: `' + json.dumps(meta['tsconfig']['compilerOptions']) + '` (tsn type-checks with this config; it is not `strict`).\n')
    L.append('Columns: *tested* = total minus ' + ('not translatable minus ' if pre else '') + 'excluded by the Node control. '
             '*pass* = tsn binary exit 0 and stdout identical to Node\'s. *fail* = compiled but wrong stdout / non-zero exit / crash / timeout '
             '(includes runtime "not supported yet" aborts). *cc_error* = generated C did not compile; *tsn_crash* = tsn panicked or timed out. '
             '*unsupported_typecheck* = tsn refused because type checking failed; *unsupported_explicit* = type check passed but tsn\'s code '
             'generator refused with a message (usually "还不支持" = "not supported yet").\n')
    L.append(f"**Pass: {tot['pass']} of {tested} tested ({100 * tot['pass'] / tested:.1f} %)**" if tested else '**Nothing tested**')
    L.append('')
    L.append(md_table(rows, [key] + cols))
    L.append('')
    L.append('Diagnostic (informational, not counted above): every tested non-passing test was rebuilt with `TSN_NO_TYPECHECK=1`'
             + (' and a "relaxed" shim that does not verify mustCall counts at exit' if suite == 'node' else '') +
             '. Outcomes: ' + ', '.join(f'{k} {v}' for k, v in sorted(diag.items())) + '.\n')
    if suite == 'node':
        L.append(f'Tests refused only because of the built-in-member-as-value limitation (e.g. `assert.strictEqual(...)` through `import assert from "assert"`): {only_assert}.\n')

    def sect(title, rows_, gl=True):
        if not rows_:
            return
        L.append(f'## {title}\n')
        L.append(md_table([[n, '`' + k.replace('|', '\\|') + '`' + (f' ({gloss(k)})' if gl and gloss(k) else ''), ', '.join(e)] for k, n, e in rows_], ['tests', 'reason', 'examples']))
        L.append('')
    if pre:
        sect('Not translatable (mechanical translation not possible)', nottr, gl=False)
    sect('Excluded by the Node control', excl, gl=False)
    sect('Type-check failures (first error per test)', tc, gl=False)
    sect('Explicit unsupported (first reason per test)', ex)
    sect('Explicit unsupported (any reason, tests counted once per distinct reason)', [(k, n, anyx[k]) for k, n in anyc.most_common(15)])
    sect('Failures (compiled and ran)', fl)
    sect('C compile errors / tsn crashes', cc, gl=False)
    sect('Diagnostic run: next blocker after skipping the type check', dfail)
    open(os.path.join(RES, name + '.md'), 'w').write('\n'.join(L) + '\n')
    print('wrote', os.path.join(RES, name + '.json'), os.path.join(RES, name + '.md'))


if __name__ == '__main__':
    os.makedirs(RES, exist_ok=True)
    for s in sys.argv[1:] or ['node', 'test262']:
        write(s)
