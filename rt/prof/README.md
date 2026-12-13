# Shipped runtime profile (docs/ago-v2.md "Runtime PGO")

`rt.gcda`: gcc's profile of the runtime unit rt/tsn2_rt.c, for **every** runtime configuration (the program's link sets:
`#define TSN2_<X> 1` lines). tools/v2-rtpgo-cc.sh — what `tsn run` / `tsn build -o` and tools/v2-libbench.sh compile a
program with — builds the runtime unit of the program's configuration with it (`-fprofile-use`, cached) and links the program
against that. Written by gcc 14.2; another gcc release builds the program as one file instead (gcc reads only its own
release's profiles).

**Trained only on workloads outside the library table** (bench/compare/libs/libs.json): the bench/train programs
(bench/train/README.md) and the libtry benches es-toolkit, hono, msgpack. Library-table numbers measured with it are therefore not
trained on the measured library. `members.txt` lists the training programs.

The training checks that itself: a workload whose compiled program holds a file of a table library — directly or through a
dependency; the files tsn read (TSN_DEPFILE) and the paths named in the C, against the names in libs.json — is reported by
tools/v2-libab.sh as `overlap <id> <libraries>`, and tools/v2-rtprof.sh then refuses to write a profile (`--drop-overlap`:
trains without those workloads and names them). Found that way on 12-09: commonmark (loads `entities`; now in
bench/train/_overlap), moment and timezones (their programs hold `node_modules/ms/index.js`).

`split.gcda`: the same for the split build's configuration (-DTSN2_SITELOC -DTSN2_STAB32, all link sets), trained on pi's 40
e2e cases and a production Node.js server daemon workload (tools/pi/v2-rtpgo-pi.sh). Not used by default:
`make RTPROF=<tsn>/rt/prof/split.gcda RTPART=` in a split build's directory.

## How it is made

    TSN_BENCH_MACHINE=<a pool machine, not the timing one> tools/v2-rtprof.sh          # ~30 min; writes rt.gcda and members.txt
    TSN_BENCH_MACHINE=<m> tools/v2-rtprof.sh --check                                  # does the profile still fit the runtime

The first builds every training program against the instrumented runtime unit of its configuration (tools/v2-libab.sh `RTM=same
TRAINX=1 GATEONLY=1 RTMONLY=1 RTMPER=1`), runs each once, fetches the per-program profiles (`--keep DIR` keeps them: subsets,
other weightings) and merges them across configurations with tools/v2-gcda.py.

One file for all configurations: gcc finds a function's counts by its id (a hash of its name for the runtime's external
functions) and uses them when the control-flow checksum agrees, so the union of the configurations' functions serves each
(tools/v2-gcda.py; gcov-tool merges only profiles of one object). A training program adds to every configuration's profile
whatever its own link sets.

The runtime unit must be compiled the same way in training and in use: as `v2/tsn2_rt.c` → `rt.o` in a directory with a `v2`
link to rt (a static function's id includes the file name as written and the output's name). The naked functions
(`tsn2p_pcall_tramp`, `tsn2_unw_regs`) are `no_profile_instrument_function`: instrumentation there runs before the register
saves.

## The one-file build's marks

rt/tsn2_rtheat.h is generated from rt.gcda (tools/v2-rtheat.sh): rerun it after every retraining.

## When the runtime changes

A function keeps its profile until its control flow changes (moved lines only warn); a changed or new function has none and is
compiled as without a profile (normally: only a function whose profile says it never ran is compiled for size — the runtime
unit is built without -fprofile-partial-training and with -falign-functions=64, tools/v2-rtpgo-cc.sh `V2_RTBASE`). `tools/v2-rtprof.sh --check` prints the functions used / lost /
without a profile (so do `tools/v2-libab.sh RTM=ext RTMPROF=rt/prof` and tools/v2-rtvar.sh: `profile match:`). One merge of
master on 12-09 (10 runtime files) lost 14 functions, the regex engine's main loops among them: retrain when hot functions are
in the lost list — at the latest before a library table is published.
