import os, subprocess, sys, time, resource, statistics, json
# tm.py runs [args...]: compile each pk dir (cwd) then time interleaved
runs = int(sys.argv[1]); names = sorted(d for d in os.listdir('.') if os.path.isdir(d))
for d in names:
    g = os.path.join(d, 'tsn/rt/gc')
    for f in os.listdir(g):
        if f.endswith('.obj'): os.rename(os.path.join(g, f), os.path.join(g, f[:-2]))
    if not os.path.exists(os.path.join(d, 'prog')):
        cflags = open(os.path.join(d, 'cflags')).read().split() if os.path.exists(os.path.join(d, 'cflags')) else []
        r = subprocess.run(['bash', d + '/tsn/tools/cc-gc.sh', d + '/out.c', d + '/prog'] + cflags, capture_output=True, text=True)
        if r.returncode: print(d, 'CC FAIL', r.stderr[-800:]); sys.exit(1)
if os.environ.get('TM_PROBE'):
    import re
    for d in names:
        env = dict(os.environ); ef = os.path.join(d, 'env')
        if os.path.exists(ef): env.update(l.split('=', 1) for l in open(ef).read().split('\n') if '=' in l)
        env['TSN_GC_DEBUG'] = '1'
        r = subprocess.run(['./' + d + '/prog'], capture_output=True, text=True, env=env)
        g = [l for l in r.stderr.split('\n') if l.startswith('gc ')]
        lives = [int(re.search(r'live_est (\d+)', l).group(1)) for l in g]
        heaps = [int(re.search(r'heap (\d+)', l).group(1)) for l in g]
        print('\n'.join(g[-3:])); print('%-30s collections %5d  live max %6.1f MB  median %6.1f MB  heap final %6.1f MB' % (d, len(g), max(lives or [0])/1e6, (sorted(lives)[len(lives)//2] if lives else 0)/1e6, (heaps[-1] if heaps else 0)/1e6))
    sys.exit(0)
if os.path.exists('hp.c') and not os.path.exists('hp.so'): subprocess.run(['gcc', '-O2', '-shared', '-fPIC', 'hp.c', '-o', 'hp.so', '-ldl'], check=True)
outs = {}; T = {d: [] for d in names}; M = {d: 0 for d in names}; F = {}
for i in range(runs + 1):
    for d in names:
        t0 = time.perf_counter()
        env = dict(os.environ); ef = os.path.join(d, 'env')
        if os.path.exists(ef): env.update(l.split('=', 1) for l in open(ef).read().split('\n') if '=' in l)
        p = subprocess.Popen(['taskset', '-c', os.environ.get('TM_CPU', '2'), './' + d + '/prog'], stdout=subprocess.PIPE, text=True, env=env)
        out = p.stdout.read(); _, st, ru = os.wait4(p.pid, 0); p.returncode = 0
        t = (time.perf_counter() - t0) * 1000
        M[d] = max(M[d], ru.ru_maxrss // 1024); F[d] = ru.ru_minflt
        if d in outs and outs[d] != out: print(d, 'OUTPUT DIFFERS')
        outs.setdefault(d, out)
        if i: T[d].append(t)
res = {}
for d in names:
    res[d] = {'median': round(statistics.median(T[d]), 1), 'min': round(min(T[d]), 1), 'max': round(max(T[d]), 1), 'rss': M[d], 'out': outs[d].strip()[:80]}
    print('%-40s median %7.1f  min %7.1f  max %7.1f  rss %4d MB flt %6d  %s' % (d, res[d]['median'], res[d]['min'], res[d]['max'], M[d], F[d], res[d]['out']))
print('@@json', json.dumps(res))
