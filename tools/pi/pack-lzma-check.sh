#!/bin/bash
# rt/tsn2_lzma.h's raw LZMA1 decoder against python lzma & xz (REPORT-v2size §14):
# raw LZMA1 streams (lc=3, lp=0, pb=2) across presets, dict sizes and inputs must decode bit-for-bit.
set -eu
RT=${1:-$(dirname $0)/../../rt}; shift || true
T=$(mktemp -d); trap 'rm -rf $T' EXIT
cat > $T/t.c <<'C'
#include <stdbool.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#define TSN2_FN static
#define TSN2_VAR static
#define TSN2_RT_UNIT 0
#include "tsn2_lzma.h"
static uint8_t *slurp(const char *p, size_t *n) { FILE *f = fopen(p, "rb"); fseek(f, 0, SEEK_END); *n = ftell(f); fseek(f, 0, SEEK_SET); uint8_t *b = malloc(*n + 1); if (*n && fread(b, 1, *n, f) != *n) exit(3); fclose(f); return b; }
int main(int c, char **v) { (void)c;
  size_t zn, rn; uint8_t *z = slurp(v[1], &zn), *r = slurp(v[2], &rn); uint8_t *o = malloc(rn + 1);
  if (!tsn2_lzma_dec(o, rn, z, zn) || (rn && memcmp(o, r, rn))) { printf("FAIL %s (rn=%zu zn=%zu)\n", v[2], rn, zn); return 1; }
  if (zn > 16 && rn > 100 && tsn2_lzma_dec(o, rn, z, zn / 2)) { printf("FAIL (truncated accepted) %s\n", v[2]); return 1; }
  if (rn && tsn2_lzma_dec(o, rn, (const uint8_t *)"\x01\x00\x00\x00\x00", 5)) { printf("FAIL (bad header accepted)\n"); return 1; }
  return 0;
}
C
gcc -O2 -Wall -Wextra -Werror -I "$RT" -o "$T/t" "$T/t.c"
python3 - "$T" "$@" <<'PY'
import lzma, os, random, subprocess, sys
T = sys.argv[1]; files = sys.argv[2:]
random.seed(11)
ins = [
    b'', b'a', b'ab', b'abc' * 1000, bytes(range(256)) * 300,
    os.urandom(70000), b'\0' * 200000,
    bytes(random.choice(b'ab\n {}();') for _ in range(300000)),
    (b'function foo(x, y) { return x + y * 2; }\n' * 4000),
]
for f in files: ins.append(open(f, 'rb').read())
n = 0
for i, raw in enumerate(ins):
    for preset in (0, 3, 6, 9):
        for ds in (4096, 65536, 1048576):
            z = lzma.compress(raw, format=lzma.FORMAT_RAW, filters=[{"id": lzma.FILTER_LZMA1, "preset": preset, "lc": 3, "lp": 0, "pb": 2, "dict_size": ds}])
            open(f'{T}/z', 'wb').write(z); open(f'{T}/r', 'wb').write(raw)
            r = subprocess.run([f'{T}/t', f'{T}/z', f'{T}/r'])
            if r.returncode: print(f'python lzma input {i} preset {preset} ds {ds}: rc {r.returncode}'); sys.exit(1)
            n += 1
    # also test xz CLI directly
    open(f'{T}/r', 'wb').write(raw)
    z2 = subprocess.check_output(['xz', '--format=raw', '--lzma1=preset=6,lc=3,lp=0,pb=2,dict=262144', '-c', f'{T}/r'])
    open(f'{T}/z', 'wb').write(z2)
    r = subprocess.run([f'{T}/t', f'{T}/z', f'{T}/r'])
    if r.returncode: print(f'xz cli input {i}: rc {r.returncode}'); sys.exit(1)
    n += 1
print(f'lzma: {n} streams OK')
PY
