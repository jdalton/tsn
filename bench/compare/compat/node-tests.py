#!/usr/bin/env python3
"""Run a subset of Node's own test suite (test/parallel/test-*.js of Node v24.22.2) through tsn.

  node-tests.py run   [-j N] [--filter S] [--work DIR]    translate, control-run under Node, compile with tsn, run, classify
  node-tests.py report [--work DIR]                       write results/node-tests.json and results/node-tests.md

Pipeline per test file (details in README.md):
 1. Mechanical translation to TypeScript (translate()): top-level `require` declarations become `import` declarations,
    `../common`, `../common/tmpdir`, `../common/fixtures` point at the TypeScript shims in shim/common/, `__filename` /
    `__dirname` get a two-line preamble based on import.meta.url. The test body is otherwise unchanged. Files that would need
    more than that (internal modules, require() inside code, Node CLI flags, other test/common helpers, module.exports) are
    recorded as "not translatable" with the reason, never hand-edited.
 2. Control: the translated file is run with `node --experimental-strip-types`. If it fails there (or the test skips
    itself), it is excluded: the translation (or the environment) is at fault, not tsn.
 3. tsn build (type check + C generation), gcc, run. pass = exit code 0 and stdout identical to Node's stdout.
"""
import argparse, concurrent.futures as cf, json, os, re, shutil, subprocess, sys, time

HERE = os.path.dirname(os.path.abspath(__file__))
TSN_ROOT = os.path.abspath(os.path.join(HERE, '..', '..', '..'))
TSN = os.environ.get('TSN_BIN', os.path.join(TSN_ROOT, 'target', 'release', 'tsn'))
NODE = os.environ.get('NODE_BIN', 'node')
NODE_SRC = os.environ.get('NODE_SRC', os.path.join(HERE, '.cache', 'node-src'))
NODE_VERSION = 'v24.22.2'

# module -> regex on the file name (test/parallel/*.js). Fixed list; every matching file is included.
MODULES = [
    ('buffer', r'^test-buffer-'),
    ('events', r'^test-(event-emitter-|events-)'),
    ('path', r'^test-path(-|\.js$)'),
    ('url', r'^test-(url-|whatwg-url-)'),
    ('util', r'^test-util(-|\.js$)'),
    ('string_decoder', r'^test-string-decoder'),
    ('stream', r'^test-stream(2|3)?-'),
    ('querystring', r'^test-querystring'),
    ('os', r'^test-os(-|\.js$)'),
    ('assert', r'^test-assert(-|\.js$)'),
    ('crypto-hash', r'^test-crypto-hash'),
    ('fs', r'^test-fs-'),
]

TSCONFIG = {
    "compilerOptions": {
        "strict": False, "noImplicitAny": False, "target": "esnext", "module": "nodenext",
        "allowImportingTsExtensions": True, "noEmit": True, "types": ["node"],
    },
}

ALLOWED_FLAGS = {'--no-warnings'}  # only affect stderr, which is not compared
COMMON_MODS = {
    '../common': 'index', '../common/index': 'index', '../common/index.js': 'index',
    '../common/tmpdir': 'tmpdir', '../common/tmpdir.js': 'tmpdir',
    '../common/fixtures': 'fixtures', '../common/fixtures.js': 'fixtures',
}
IDENT = r'[A-Za-z_$][\w$]*'
RE_SIMPLE = re.compile(r'^(?:const|let|var)\s+(' + IDENT + r')\s*=\s*require\(\s*([\'"])([^\'"]+)\2\s*\)\s*(?:\.\s*(' + IDENT + r'))?\s*;?[ \t]*(//[^\n]*)?$', re.M)
RE_DESTRUCT = re.compile(r'^(?:const|let|var)\s*\{([^{}]*)\}\s*=\s*require\(\s*([\'"])([^\'"]+)\2\s*\)\s*;?[ \t]*(//[^\n]*)?$', re.M)
RE_BARE = re.compile(r'^require\(\s*([\'"])([^\'"]+)\1\s*\)\s*;?[ \t]*(//[^\n]*)?$', re.M)


class NotTranslatable(Exception):
    pass


def shim_exports():
    """Names exported by each shim module (to detect uses of test/common helpers the shim does not provide)."""
    out = {}
    for m in ('index', 'tmpdir', 'fixtures'):
        s = open(os.path.join(HERE, 'shim', 'common', m + '.ts')).read()
        names = set(re.findall(r'^export (?:const|let|function|interface)\s+(' + IDENT + ')', s, re.M))
        for grp in re.findall(r'^export \{([^}]*)\}', s, re.M):
            for part in grp.split(','):
                names.add(part.strip().split(' as ')[-1].strip())
        out[m] = names
    return out


SHIM_EXPORTS = None


def strip_comments(code):
    code = re.sub(r'/\*.*?\*/', lambda m: re.sub(r'[^\n]', ' ', m.group(0)), code, flags=re.S)
    return re.sub(r'(^|[^:\\])//[^\n]*', r'\1', code)


def module_spec(spec):
    """Return (kind, target): kind 'common' (shim module name) or 'builtin'; raise NotTranslatable otherwise."""
    if spec.startswith('.'):
        n = os.path.normpath(os.path.join('test/parallel', spec))  # e.g. ../../test/common/tmpdir
        if n.startswith('test/common'):
            spec = '../common' + n[len('test/common'):]
    if spec in COMMON_MODS:
        return 'common', COMMON_MODS[spec]
    if spec.startswith('../common/'):
        raise NotTranslatable('needs test/common helper ' + spec[len('../common/'):])
    if spec.startswith('.') or spec.startswith('/'):
        raise NotTranslatable('requires a non-common relative file (' + spec + ')')
    if spec.startswith('internal/'):
        raise NotTranslatable('requires an internal module (--expose-internals)')
    return 'builtin', spec


def import_from(kind, target):
    return f"'./common/{target}.ts'" if kind == 'common' else f"'{target}'"


def translate(src):
    """Mechanical translation of one test file. Returns the TypeScript source; raises NotTranslatable."""
    m = re.search(r'^// Flags:(.*)$', src, re.M)
    if m:
        flags = set(m.group(1).split())
        bad = sorted(flags - ALLOWED_FLAGS)
        if bad:
            raise NotTranslatable('needs Node CLI flags ' + ' '.join(bad))
    used_common = {}  # local binding name -> shim module, for namespace imports

    def simple(m):
        name, spec, prop = m.group(1), m.group(3), m.group(4)
        kind, target = module_spec(spec)
        if prop:
            if kind == 'common' and prop not in SHIM_EXPORTS[target]:
                raise NotTranslatable(f'needs common.{prop} (not in the shim)')
            return f"import {{ {prop}{'' if prop == name else ' as ' + name} }} from {import_from(kind, target)};"
        if kind == 'common':
            used_common[name] = target
            return f"import * as {name} from {import_from(kind, target)};"
        return f"import {name} from {import_from(kind, target)};"

    def destruct(m):
        body, spec = m.group(1), m.group(3)
        kind, target = module_spec(spec)
        parts = []
        for p in strip_comments(body).split(','):
            p = p.strip()
            if not p:
                continue
            mm = re.fullmatch(r'(' + IDENT + r')(?:\s*:\s*(' + IDENT + r'))?', p)
            if not mm:
                raise NotTranslatable('require destructuring with defaults / nesting')
            key, local = mm.group(1), mm.group(2) or mm.group(1)
            if kind == 'common' and key not in SHIM_EXPORTS[target]:
                raise NotTranslatable(f'needs common.{key} (not in the shim)' if target == 'index' else f'needs {target}.{key} (not in the shim)')
            parts.append(key if key == local else f'{key} as {local}')
        return f"import {{ {', '.join(parts)} }} from {import_from(kind, target)};"

    def bare(m):
        kind, target = module_spec(m.group(2))
        return f"import {import_from(kind, target)};"

    out = RE_SIMPLE.sub(simple, src)
    out = RE_DESTRUCT.sub(destruct, out)
    out = RE_BARE.sub(bare, out)
    # require('x') inside an expression: hoisted to an import of the same module, bound to a fresh name (builtins load eagerly
    # in ESM instead of lazily; for built-in modules that is not observable by the tests)
    hoisted = {}

    def inline(m):
        kind, target = module_spec(m.group(2))
        if target not in hoisted:
            name = '__tsn_req_' + re.sub(r'\W', '_', target)
            hoisted[target] = name
            if kind == 'common':
                hoisted_lines.append(f"import * as {name} from {import_from(kind, target)};")
            else:
                hoisted_lines.append(f"import {name} from {import_from(kind, target)};")
        return hoisted[target]
    hoisted_lines = []
    out = re.sub(r'(?<![\w$.])require\(\s*([\'"])([^\'"]+)\1\s*\)', inline, out)
    code = strip_comments(out)
    if re.search(r'\brequire\b', code):
        raise NotTranslatable('require() outside a top-level declaration')
    if re.search(r'\bmodule\.(exports|children|paths|parent|filename|id|require)\b|\bexports\.', code):
        raise NotTranslatable('uses module / exports (CommonJS module object)')
    for name, target in used_common.items():
        body = re.sub(r'^import [^\n]*$', '', code, flags=re.M)
        for prop in re.findall(r'(?<![\w$./\'"])' + re.escape(name) + r'\.(' + IDENT + ')', body):
            if prop not in SHIM_EXPORTS[target]:
                raise NotTranslatable(f'needs common.{prop} (not in the shim)' if target == 'index' else f'needs {target}.{prop} (not in the shim)')
    pre = list(hoisted_lines)
    if re.search(r'\b__filename\b|\b__dirname\b', code):
        pre.append("import { fileURLToPath as __tsn_fileURLToPath } from 'node:url';")
        pre.append("const __filename = __tsn_fileURLToPath(import.meta.url);")
        if re.search(r'\b__dirname\b', code):
            pre.append("import { dirname as __tsn_dirname } from 'node:path';")
            pre.append("const __dirname = __tsn_dirname(__filename);")
    if pre:
        # put the preamble right after a leading 'use strict' directive (if any) so the directive stays first
        mm = re.search(r"^'use strict';[ \t]*\n", out, re.M)
        at = mm.end() if mm else 0
        out = out[:at] + '\n'.join(pre) + ' // [tsn-compat preamble]\n' + out[at:]
    return out


def select_tests(filt=None):
    par = os.path.join(NODE_SRC, 'test', 'parallel')
    tests = []
    for f in sorted(os.listdir(par)):
        if not f.endswith('.js'):
            continue
        for mod, rx in MODULES:
            if re.search(rx, f):
                if filt and filt not in f:
                    break
                tests.append((mod, f))
                break
    return tests


def run(cmd, cwd, timeout, env=None):
    t = time.time()
    try:
        p = subprocess.run(cmd, cwd=cwd, capture_output=True, timeout=timeout, env=env)
        return p.returncode, p.stdout, p.stderr, time.time() - t
    except subprocess.TimeoutExpired as e:
        return 'timeout', e.stdout or b'', e.stderr or b'', time.time() - t


def first_line(b, n=300):
    for line in b.decode('utf-8', 'replace').splitlines():
        if line.strip():
            return line.strip()[:n]
    return ''


def error_line(b):
    """The most informative line of a Node stderr dump: the first line that names an error, else the first non-empty line."""
    for line in b.decode('utf-8', 'replace').splitlines():
        if re.search(r'(Error|Exception)\b.*:|^Uncaught ', line):
            return line.strip()[:300]
    return first_line(b)


def classify_build(log):
    """tsn build failed: return (status, reason lines)."""
    lines = [l for l in log.splitlines() if l.strip() and not l.startswith('生成 ')]
    tc = [l for l in lines if l.startswith('类型检查没通过')]
    if tc:
        return 'unsupported_typecheck', tc[:20]
    if 'panicked' in log or 'RUST_BACKTRACE' in log:
        return 'tsn_crash', [l for l in lines if 'panicked' in l][:3] or lines[:3]
    if any('还不支持' in l for l in lines):
        return 'unsupported_explicit', [l for l in lines if '还不支持' in l][:20]
    return 'unsupported_other', lines[:20]


def build_and_run(d, base, env_extra=None):
    env = dict(os.environ, TSN_OUT='out.c', TSN_SHOW_UNSUPPORTED='1')
    if env_extra:
        env.update(env_extra)
    code, out, err, dt = run([TSN, 'build', 'tsconfig.json'], d, 600, env)
    log = (out + err).decode('utf-8', 'replace')
    open(os.path.join(d, 'build.log' if not env_extra else 'build-diag.log'), 'w').write(log)
    r = {'tsn_seconds': round(dt, 1)}
    if code == 'timeout':
        r.update(status='tsn_crash', reasons=['tsn build timed out (600 s)'])
        return r
    if code != 0:
        st, reasons = classify_build(log)
        r.update(status=st, reasons=reasons)
        return r
    libs = subprocess.run([os.path.join(TSN_ROOT, 'tools', 'rt-libs.sh'), 'out.c'], cwd=d, capture_output=True, text=True).stdout.split()
    code, out, err, dt = run(['gcc', '-O2', '-w', '-fno-strict-aliasing', '-ffp-contract=off', '-I', os.path.join(TSN_ROOT, 'rt'),
                              'out.c', '-o', 'prog'] + libs + ['-lm', '-DTSN_USE_ZLIB', '-lz'], d, 600)
    if code != 0:
        r.update(status='cc_error', reasons=[l for l in err.decode('utf-8', 'replace').splitlines() if 'error' in l][:5] or [str(code)])
        return r
    code, out, err, dt = run([os.path.join(d, 'prog')], d, 60)
    sfx = '-diag' if env_extra else ''
    open(os.path.join(d, f'tsn{sfx}.stdout'), 'wb').write(out)
    open(os.path.join(d, f'tsn{sfx}.stderr'), 'wb').write(err)
    node_out = open(os.path.join(d, 'node.stdout'), 'rb').read()
    if code == 'timeout':
        r.update(status='fail', kind='timeout', reasons=['timed out after 60 s'])
    elif code != 0:
        kind = 'crash' if code < 0 or code >= 128 else 'exit'
        r.update(status='fail', kind=kind, exit=code, reasons=[first_line(err) or first_line(out) or f'exit code {code}'])
    elif out != node_out:
        r.update(status='fail', kind='stdout', reasons=['stdout differs from Node: ' + first_line(out, 120) + ' | node: ' + first_line(node_out, 120)])
    else:
        r.update(status='pass')
    return r


def write_shims(d, relaxed=False):
    fixtures = os.path.join(NODE_SRC, 'test', 'fixtures')
    for m in ('index', 'tmpdir', 'fixtures'):
        s = open(os.path.join(HERE, 'shim', 'common', m + '.ts'), encoding='utf-8').read().replace('__FIXTURES_DIR__', fixtures)
        if relaxed:
            s = s.replace('const VERIFY_AT_EXIT = true;', 'const VERIFY_AT_EXIT = false;')
        open(os.path.join(d, 'common', m + '.ts'), 'w', encoding='utf-8').write(s)


def one(mod, fname, work, typesdir):
    base = fname[:-3]
    d = os.path.join(work, base)
    shutil.rmtree(d, ignore_errors=True)
    os.makedirs(os.path.join(d, 'common'))
    rec = {'module': mod, 'test': fname}
    src = open(os.path.join(NODE_SRC, 'test', 'parallel', fname), encoding='utf-8').read()
    try:
        ts = translate(src)
    except NotTranslatable as e:
        rec.update(status='not_translatable', reasons=[str(e)])
        return rec
    open(os.path.join(d, base + '.ts'), 'w', encoding='utf-8').write(ts)
    write_shims(d)
    open(os.path.join(d, 'package.json'), 'w').write('{ "type": "module" }\n')
    cfg = dict(TSCONFIG, files=[base + '.ts'])
    open(os.path.join(d, 'tsconfig.json'), 'w').write(json.dumps(cfg) + '\n')
    # control run under Node
    code, out, err, dt = run([NODE, '--experimental-strip-types', '--no-warnings', base + '.ts'], d, 120)
    open(os.path.join(d, 'node.stdout'), 'wb').write(out)
    open(os.path.join(d, 'node.stderr'), 'wb').write(err)
    rec['node_seconds'] = round(dt, 1)
    if code != 0:
        rec.update(status='excluded_control', reasons=[f'node exit {code}: ' + (error_line(err) or first_line(out))])
        return rec
    if out.startswith(b'1..0 # Skipped'):
        rec.update(status='excluded_control', reasons=['test skips itself under Node: ' + first_line(out)])
        return rec
    r = build_and_run(d, base)
    rec.update(r)
    if r['status'] != 'pass':
        # Informational diagnostic only (never counted as pass): rebuild with the type check skipped (TSN_NO_TYPECHECK=1, "at your
        # own risk") and the "relaxed" shim (mustCall call counts not verified at exit, see shim/common/index.ts), to show what
        # the next blocker would be.
        write_shims(d, relaxed=True)
        r2 = build_and_run(d, base, {'TSN_NO_TYPECHECK': '1'})
        rec['diagnostic'] = {k: v for k, v in r2.items() if k in ('status', 'kind', 'reasons')}
    # keep the work dir small: drop the binary and C file
    for f in ('prog', 'out.c'):
        try: os.remove(os.path.join(d, f))
        except OSError: pass
    return rec


def setup_types(work):
    """Make @types/node visible from an ancestor of the test dirs (same as tests/run-node.sh)."""
    cands = [os.environ.get('TSN_TYPES_NODE', ''), os.path.join(TSN_ROOT, 'node_modules', '@types', 'node'),
             os.path.join(TSN_ROOT, '..', 'tsn', 'node_modules', '@types', 'node')]
    for c in cands:
        if c and os.path.isfile(os.path.join(c, 'index.d.ts')):
            types = os.path.realpath(c)
            break
    else:
        sys.exit('cannot find @types/node: set TSN_TYPES_NODE')
    nm = os.path.join(work, 'node_modules')
    os.makedirs(os.path.join(nm, '@types'), exist_ok=True)
    for link, target in ((os.path.join(nm, '@types', 'node'), types), (os.path.join(nm, 'undici-types'), os.path.join(types, '..', '..', 'undici-types'))):
        if os.path.lexists(link): os.remove(link)
        if os.path.isdir(target): os.symlink(os.path.realpath(target), link)
    return types


def cmd_run(a):
    global SHIM_EXPORTS
    SHIM_EXPORTS = shim_exports()
    work = os.path.abspath(a.work)
    tdir = os.path.join(work, 'tests')
    os.makedirs(tdir, exist_ok=True)
    types = setup_types(work)
    tests = select_tests(a.filter)
    t0 = time.time()
    results = []
    with cf.ThreadPoolExecutor(a.jobs) as ex:
        futs = {ex.submit(one, m, f, tdir, types): f for m, f in tests}
        for i, fu in enumerate(cf.as_completed(futs)):
            try:
                rec = fu.result()
            except Exception as e:  # a bug in this script: record it rather than lose the run
                rec = {'module': '?', 'test': futs[fu], 'status': 'harness_error', 'reasons': [repr(e)]}
            results.append(rec)
            print(f"[{i + 1}/{len(tests)}] {rec['test']}: {rec['status']} {(rec.get('reasons') or [''])[0][:150]}", flush=True)
    results.sort(key=lambda r: r['test'])
    nv = subprocess.run([NODE, '--version'], capture_output=True, text=True).stdout.strip()
    tv = os.environ.get('TSN_COMMIT') or subprocess.run(['git', '-C', TSN_ROOT, 'rev-parse', 'HEAD'], capture_output=True, text=True).stdout.strip()
    meta = {'node_tests_version': NODE_VERSION, 'node_control_binary': nv, 'tsn_commit': tv, 'tsconfig': TSCONFIG,
            'jobs': a.jobs, 'wall_seconds': round(time.time() - t0), 'filter': a.filter,
            'date': time.strftime('%Y-%m-%d %H:%M:%S %z'), 'types_node': os.path.basename(os.path.dirname(os.path.dirname(types)))}
    try:
        meta['types_node_version'] = json.load(open(os.path.join(types, 'package.json')))['version']
    except Exception:
        pass
    json.dump({'meta': meta, 'results': results}, open(os.path.join(work, 'raw.json'), 'w'), indent=1, ensure_ascii=False)
    print('wrote', os.path.join(work, 'raw.json'))


if __name__ == '__main__':
    ap = argparse.ArgumentParser()
    ap.add_argument('cmd', choices=['run', 'translate'])
    ap.add_argument('-j', '--jobs', type=int, default=2)
    ap.add_argument('--filter')
    ap.add_argument('--work', default=os.path.join(HERE, 'work', 'node'))
    ap.add_argument('file', nargs='?')
    a = ap.parse_args()
    if a.cmd == 'run':
        cmd_run(a)
    else:
        SHIM_EXPORTS = shim_exports()
        try:
            print(translate(open(a.file).read()))
        except NotTranslatable as e:
            print('NOT TRANSLATABLE:', e)
