# Packages refused for their licence

`python3 bench/train/licenses.py --check` (run by tools/v2-trainbench.sh before every run) refuses a package whose licence is
copyleft, strong or weak (GPL / AGPL / LGPL / SSPL / MPL / EPL / CDDL) without a permissive alternative, "UNLICENSED", or
that has no licence at all (no `license` in
package.json, no licence file, nothing in the header of its main file). A refused package is not in
bench/train/node_modules and not in the repository; the workload goes on without it or is dropped.

| package | version | licence | what was done |
|---|---|---|---|
| ua-parser-js | 2.0.11 | AGPL-3.0-or-later | replaced by 1.0.42 (MIT), the last MIT line; same workload (bench/train/ua-parser-js). 2.0.11 was in the repository from e86cae43d until c74a45f00 took it out (docs/REPORT-v2train.md, Notes) |
| hyphenation.en-us | 0.2.1 | none: no `license`, no licence file (the TeX en-US hyphenation patterns, repackaged) | removed with `hypher` (BSD-3-Clause, useless without patterns) from the nlp-algos workload; never committed |
| numeric | 1.2.6 | none in package.json and no licence file; the source has a BSD notice for one part and points to a file that is not in the package for another | removed together with its `_fail` program (it failed on `new Function`, like expr-eval and underscore's template); it was in the repository in c74a45f00 only |
| ical.js | 2.2.1 | MPL-2.0 | removed with its workload (bench/train/ical.js); in the repository from e86cae43d until 96e3bc848 |
| rlp | 3.0.0 | MPL-2.0 | removed from the wire-codecs workload; in the repository from c74a45f00 until 96e3bc848 |
| mori | 0.3.2 | EPL-1.0 | removed with its workload (bench/train/mori); in the repository from c74a45f00 until 96e3bc848 |
| hyperformula | 3.0.0 | GPL-3.0-only (or a commercial licence key) | never added |
