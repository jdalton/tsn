#!/usr/bin/env python3
"""Run a deterministic sample of tc39/test262 through tsn.

  test262.py run [-j N] [--filter S] [--work DIR] [--cap N]

Sampling rule (exact; see README.md):
  1. Groups: the directories in GROUPS below (each language directory is one group; each built-in is one group, all of its
     subdirectories included). All *.js files except *_FIXTURE.js.
  2. Static filters, in this order, each counted per group: negative tests (any phase); flags module / raw / noStrict /
     CanBlockIsTrue / CanBlockIsFalse; features in SKIP_FEATURES (host hooks, agents, proposals); uses of the $262 host
     object; includes other than the ported harness files (PORTED_INCLUDES).
  3. From the remaining files of a group, sorted by path, take every k-th file starting with the first, where
     k = ceil(remaining / cap) (cap = 40 by default); i.e. groups with <= cap remaining tests are taken whole.
Each sampled test becomes one TypeScript file: "'use strict';" + shim262/harness.ts (port of assert.js + sta.js)
[+ shim262/doneprintHandle.ts for async tests] + the test file unchanged. Control: the same file under Node; tests that fail
there are excluded. pass = tsn binary exits 0 and prints the same stdout as Node (async tests: Test262:AsyncTestComplete).
"""
import argparse, concurrent.futures as cf, json, math, os, re, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import importlib.util
_spec = importlib.util.spec_from_file_location('nodetests', os.path.join(HERE, 'node-tests.py'))
nt = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(nt)

T262 = os.environ.get('TEST262_DIR', os.path.join(HERE, '.cache', 'test262'))
NODE = nt.NODE

EXPR = ['addition', 'subtraction', 'multiplication', 'division', 'modulus', 'exponentiation', 'bitwise-and', 'bitwise-or',
        'bitwise-xor', 'bitwise-not', 'left-shift', 'right-shift', 'unsigned-right-shift', 'logical-and', 'logical-or',
        'logical-not', 'coalesce', 'conditional', 'comma', 'typeof', 'void', 'equals', 'does-not-equals', 'strict-equals',
        'strict-does-not-equals', 'less-than', 'greater-than', 'less-than-or-equal', 'greater-than-or-equal', 'instanceof',
        'in', 'compound-assignment', 'logical-assignment', 'assignment', 'postfix-increment', 'postfix-decrement',
        'prefix-increment', 'prefix-decrement', 'unary-minus', 'unary-plus', 'template-literal', 'tagged-template',
        'optional-chaining', 'array', 'object', 'call', 'new', 'arrow-function', 'function', 'class', 'concatenation',
        'grouping', 'property-accessors', 'super', 'new.target', 'this', 'async-function', 'await']
STMT = ['if', 'for', 'for-in', 'for-of', 'while', 'do-while', 'switch', 'try', 'break', 'continue', 'labeled', 'return',
        'throw', 'block', 'variable', 'let', 'const', 'function', 'class', 'generators', 'async-function', 'empty', 'expression']
BUILTINS = ['Array', 'String', 'Map', 'Set', 'JSON', 'Math', 'Number']
GROUPS = ([f'language/expressions/{d}' for d in EXPR] + [f'language/statements/{d}' for d in STMT] +
          [f'built-ins/{d}' for d in BUILTINS])

SKIP_FLAGS = {'module', 'raw', 'noStrict', 'CanBlockIsTrue', 'CanBlockIsFalse'}
SKIP_FEATURES = {'cross-realm', 'IsHTMLDDA', 'host-gc-required', 'Atomics', 'SharedArrayBuffer', 'Temporal', 'ShadowRealm',
                 'tail-call-optimization', 'decorators', 'import-defer', 'source-phase-imports', 'caller', 'Atomics.waitAsync',
                 'Atomics.pause', 'FinalizationRegistry', 'WeakRef', 'uint8array-base64', 'upsert', 'iterator-sequencing',
                 'explicit-resource-management', 'Intl.Locale-info', 'immutable-arraybuffer', 'json-parse-with-source',
                 'canonical-tz', 'nonextensible-applies-to-private', 'Math.sumPrecise', 'joint-iteration', 'await-dictionary'}
PORTED_INCLUDES = {'compareArray.js', 'doneprintHandle.js'}  # assert.js and sta.js are always included

TSCONFIG = {"compilerOptions": {"strict": False, "noImplicitAny": False, "target": "esnext", "module": "nodenext",
                                "noEmit": True, "types": ["node"]}}


def meta(src):
    m = re.search(r'/\*---(.*?)---\*/', src, re.S)
    y = m.group(1) if m else ''

    def lst(key):
        mm = re.search(r'^' + key + r':\s*\[(.*?)\]', y, re.M | re.S)
        if mm:
            return [x.strip() for x in mm.group(1).split(',') if x.strip()]
        mm = re.search(r'^' + key + r':\s*\n((?:\s+-\s*.*\n?)+)', y, re.M)
        if mm:
            return [l.strip()[1:].strip() for l in mm.group(1).splitlines() if l.strip().startswith('-')]
        return []
    return {'flags': lst('flags'), 'features': lst('features'), 'includes': lst('includes'),
            'negative': bool(re.search(r'^negative:', y, re.M))}


def filter_reason(src, md):
    if md['negative']:
        return 'negative test'
    f = SKIP_FLAGS.intersection(md['flags'])
    if f:
        return 'flag ' + sorted(f)[0]
    f = SKIP_FEATURES.intersection(md['features'])
    if f:
        return 'feature ' + sorted(f)[0]
    if '$262' in re.sub(r'/\*---.*?---\*/', '', src, flags=re.S):
        return 'uses $262 host object'
    inc = [i for i in md['includes'] if i not in PORTED_INCLUDES]
    if inc:
        return 'harness include ' + inc[0] + ' not ported'
    return None


def select(cap, filt=None):
    groups = {}
    for g in GROUPS:
        root = os.path.join(T262, 'test', g)
        files = []
        for dp, dn, fn in os.walk(root):
            for f in fn:
                if f.endswith('.js') and '_FIXTURE' not in f:
                    files.append(os.path.relpath(os.path.join(dp, f), os.path.join(T262, 'test')))
        files.sort()
        filtered, kept = {}, []
        for f in files:
            src = open(os.path.join(T262, 'test', f), encoding='utf-8').read()
            md = meta(src)
            r = filter_reason(src, md)
            if r:
                filtered[r] = filtered.get(r, 0) + 1
            else:
                kept.append((f, md))
        k = max(1, math.ceil(len(kept) / cap))
        sample = kept[::k]
        if filt:
            sample = [s for s in sample if filt in s[0]]
        groups[g] = {'total': len(files), 'filtered': filtered, 'eligible': len(kept), 'stride': k, 'sample': sample}
    return groups


def one(group, rel, md, work):
    name = re.sub(r'[^\w.-]', '_', rel[:-3])
    d = os.path.join(work, name)
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(d)
    rec = {'group': group, 'test': rel, 'async': 'async' in md['flags']}
    src = open(os.path.join(T262, 'test', rel), encoding='utf-8').read()
    parts = ["'use strict';\n", open(os.path.join(HERE, 'shim262', 'harness.ts'), encoding='utf-8').read()]
    if 'async' in md['flags']:
        parts.append(open(os.path.join(HERE, 'shim262', 'doneprintHandle.ts'), encoding='utf-8').read())
    parts.append('// ---- test262: ' + rel + ' ----\n')
    parts.append(src)
    open(os.path.join(d, 'main.ts'), 'w', encoding='utf-8').write('\n'.join(parts))
    open(os.path.join(d, 'tsconfig.json'), 'w').write(json.dumps(dict(TSCONFIG, files=['main.ts'])) + '\n')
    code, out, err, dt = nt.run([NODE, '--experimental-strip-types', '--no-warnings', 'main.ts'], d, 60)
    open(os.path.join(d, 'node.stdout'), 'wb').write(out)
    open(os.path.join(d, 'node.stderr'), 'wb').write(err)
    if code != 0:
        rec.update(status='excluded_control', reasons=[f'node exit {code}: ' + (nt.error_line(err) or nt.first_line(out))])
        return rec
    if rec['async'] and b'Test262:AsyncTestComplete' not in out:
        rec.update(status='excluded_control', reasons=['node: async test did not complete: ' + nt.first_line(out)])
        return rec
    r = nt.build_and_run(d, 'main')
    rec.update(r)
    if r['status'] != 'pass':
        r2 = nt.build_and_run(d, 'main', {'TSN_NO_TYPECHECK': '1'})
        rec['diagnostic'] = {k: v for k, v in r2.items() if k in ('status', 'kind', 'reasons')}
    for f in ('prog', 'out.c'):
        try: os.remove(os.path.join(d, f))
        except OSError: pass
    return rec


def cmd_run(a):
    work = os.path.abspath(a.work)
    tdir = os.path.join(work, 'tests')
    os.makedirs(tdir, exist_ok=True)
    types = nt.setup_types(work)
    groups = select(a.cap, a.filter)
    jobs = [(g, f, md) for g, info in groups.items() for f, md in info['sample']]
    print(f'{len(jobs)} sampled tests', flush=True)
    t0 = time.time()
    results = []
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        futs = {ex.submit(one, g, f, md, tdir): f for g, f, md in jobs}
        for i, fu in enumerate(cf.as_completed(futs)):
            try:
                rec = fu.result()
            except Exception as e:
                rec = {'group': '?', 'test': futs[fu], 'status': 'harness_error', 'reasons': [repr(e)]}
            results.append(rec)
            print(f"[{i + 1}/{len(jobs)}] {rec['test']}: {rec['status']} {(rec.get('reasons') or [''])[0][:150]}", flush=True)
    results.sort(key=lambda r: r['test'])
    commit = subprocess.run(['git', '-C', T262, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    cdate = subprocess.run(['git', '-C', T262, 'log', '-1', '--format=%cI'], capture_output=True, text=True).stdout.strip()
    nv = subprocess.run([NODE, '--version'], capture_output=True, text=True).stdout.strip()
    tv = os.environ.get('TSN_COMMIT') or subprocess.run(['git', '-C', nt.TSN_ROOT, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    gmeta = {g: {k: v for k, v in info.items() if k != 'sample'} | {'sampled': len(info['sample'])} for g, info in groups.items()}
    m = {'test262_commit': commit, 'test262_commit_date': cdate, 'node_control_binary': nv, 'tsn_commit': tv,
         'tsconfig': TSCONFIG, 'cap': a.cap, 'jobs': a.jobs, 'wall_seconds': round(time.time() - t0),
         'date': time.strftime('%Y-%m-%d %H:%M:%S %z'), 'groups': gmeta, 'filter': a.filter}
    json.dump({'meta': m, 'results': results}, open(os.path.join(work, 'raw.json'), 'w'), indent=1, ensure_ascii=False)
    print('wrote', os.path.join(work, 'raw.json'))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['run', 'select'])
    ap.add_argument('-j', '--jobs', type=int, default=2)
    ap.add_argument('--cap', type=int, default=40)
    ap.add_argument('--filter')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'test262'))
    a = ap.parse_args()
    if a.cmd == 'run':
        cmd_run(a)
    else:
        groups = select(a.cap, a.filter)
        tot = 0
        for g, info in groups.items():
            tot += len(info['sample'])
            print(f"{g}: total {info['total']} eligible {info['eligible']} stride {info['stride']} sampled {len(info['sample'])} filtered {info['filtered']}")
        print('sampled', tot)
