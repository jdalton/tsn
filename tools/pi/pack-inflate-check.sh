#!/bin/bash
# rt/tsn2_pack.h's inflate against zlib (REPORT-v2size §5): raw DEFLATE streams of every level and strategy python's zlib
# makes (stored, fixed and dynamic blocks; text, binary, runs, empty) must inflate to their input. Runs anywhere with gcc and
# python3: bash tools/pi/pack-inflate-check.sh [<rt dir>] [files...]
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
#include "tsn2_pack.h"
static uint8_t *slurp(const char *p, size_t *n) { FILE *f = fopen(p, "rb"); fseek(f, 0, SEEK_END); *n = ftell(f); fseek(f, 0, SEEK_SET); uint8_t *b = malloc(*n + 1); if (fread(b, 1, *n, f) != *n) exit(3); fclose(f); return b; }
int main(int c, char **v) { size_t zn, rn; uint8_t *z = slurp(v[1], &zn), *r = slurp(v[2], &rn); uint8_t *o = malloc(rn + 1);
  if (!tsn2_inflate(o, rn, z, zn) || memcmp(o, r, rn)) { printf("FAIL %s\n", v[2]); return 1; }
  if (rn && tsn2_inflate(o, rn - 1, z, zn)) { printf("FAIL (short output accepted) %s\n", v[2]); return 1; }
  if (zn > 2 && tsn2_inflate(o, rn, z, zn / 2)) { printf("FAIL (truncated input accepted) %s\n", v[2]); return 1; }
  return 0; }
C
gcc -O2 -w -I $RT -o $T/t $T/t.c
python3 - "$T" "$@" <<'PY'
import os, random, subprocess, sys, zlib
T = sys.argv[1]; files = sys.argv[2:]
random.seed(7)
ins = [b'', b'a', b'abc' * 1000, bytes(range(256)) * 300, os.urandom(70000), b'\0' * 200000,
       bytes(random.choice(b'ab\n ') for _ in range(300000))]
for f in files: ins.append(open(f, 'rb').read())
n = 0
for i, raw in enumerate(ins):
    for level in (0, 1, 6, 9):
        for strat in (zlib.Z_DEFAULT_STRATEGY, zlib.Z_FIXED, zlib.Z_HUFFMAN_ONLY, zlib.Z_RLE):
            c = zlib.compressobj(level, zlib.DEFLATED, -15, 9, strat)
            z = c.compress(raw) + c.flush()
            open(f'{T}/z', 'wb').write(z); open(f'{T}/r', 'wb').write(raw)
            r = subprocess.run([f'{T}/t', f'{T}/z', f'{T}/r'])
            if r.returncode: print(f'input {i} level {level} strategy {strat}: rc {r.returncode}'); sys.exit(1)
            n += 1
print(f'inflate: {n} streams OK')
PY
