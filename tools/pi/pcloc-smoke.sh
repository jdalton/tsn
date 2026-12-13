#!/bin/bash
# pcloc-smoke.sh — verify Option 4 (tsn2_pcloc, REPORT-v2size §15):
# Byte-identical stdout & stderr across:
#   1. single-file (-O2 -g1)
#   2. split unstripped (PACK=1, TSN2_PCLOC)
#   3. split stripped with prog.debug DELETED (standalone stripped binary)
#   4. split PIE + stripped with prog.debug DELETED (ASLR bias check)
# Covers Error.stack, MIR-inlined frames, Error subclass super() + new Map(), unrelated ctor throwing Error subclass,
# stackTraceLimit=0, tsn2_call->tsn2_call_nf callee text (fn(), obj.m(), new fn()), try/catch runtime TypeError,
# Error.prepareStackTrace, Function.prototype.toString, and uncaught error header + caret.
# Run via tools/remote-pi.sh -c 'bash $TSN_HOME/tools/pi/pcloc-smoke.sh'
set -u
W=${DIR:-/data/home/census/v2size-pclocsmoke}; rm -rf "$W"; mkdir -p "$W/src"
cat > "$W/src/main.ts" <<'TS'
function tinyInline(n: number): number {
  if (n > 2) throw new Error("inlined " + n);
  return n + 1;
}
function outer(n: number): number {
  let s = 0;
  for (let i = 0; i < n; i++) s += tinyInline(i);
  return s;
}
// 1. Multi-frame & inlined Error.stack
try { outer(5); } catch (e) { console.log("STACK1:\n" + (e as Error).stack); }

// 2. tsn2_call -> tsn2_call_nf tail-jump & method callee text
const badFn: any = 42;
try { badFn(); } catch (e) { console.log("CALL1:", (e as Error).message); }
const holder: any = { missingFn: 123 };
try { holder.missingFn(); } catch (e) { console.log("CALL2:", (e as Error).message); }
try { new badFn(); } catch (e) { console.log("CTOR1:", (e as Error).message); }

// 3. try/catch runtime TypeError
const box: any = {};
try { console.log(box.inner.val); } catch (e) { console.log("RT1:", (e as Error).message, (e as Error).stack?.split("\n")[1]); }

// 4. Error subclass super() with new Map() before super, plus unrelated class ctor throwing it
class HttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    const extra = new Map<string, number>();
    super(message + extra.size);
    this.name = "HttpError";
    this.status = status;
  }
}
class Server {
  constructor() {
    throw new HttpError(500, "inside-server-");
  }
}
const ctors: any[] = [Server, HttpError];
try { new ctors[0](); } catch (e) { console.log("SUB1:\n" + (e as Error).stack); }

// 5. stackTraceLimit = 0 still resolves callee text cleanly
const oldLim = Error.stackTraceLimit;
Error.stackTraceLimit = 0;
try { badFn(); } catch (e) { console.log("LIM0_CALL:", (e as Error).message, "stack:", (e as Error).stack); }
Error.stackTraceLimit = oldLim;

// 6. Error.prepareStackTrace
const origPrep = (Error as any).prepareStackTrace;
(Error as any).prepareStackTrace = (_err: any, sites: any[]) =>
  sites.slice(0, 2).map((s: any) => `${s.getFunctionName()}:${s.getLineNumber()}:${s.getColumnNumber()}`).join("|");
console.log("PREP:", new Error("p").stack);
(Error as any).prepareStackTrace = origPrep;

// 7. Function.prototype.toString
console.log("TOSTR:", tinyInline.toString().length);

// 8. Uncaught Error subclass (checks header line + caret + stack)
function fail(): never {
  throw new HttpError(503, "upstream-");
}
fail();
TS

# 1. Single-file build
D1="$W/one"; mkdir -p "$D1"
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB="$TSN_HOME/lib" TSN_OUT="$D1/main.c" "$TSN" build "$W/src/main.ts" > "$D1/build.log" 2>&1 || { echo "one build failed"; tail -5 "$D1/build.log"; exit 1; }
gcc -O2 -g1 -w -I"$TSN_HOME/rt" "$D1/main.c" -o "$D1/prog" -lm > "$D1/cc.log" 2>&1 || { echo "one cc failed"; tail -5 "$D1/cc.log"; exit 1; }
(cd "$D1" && ./prog > out.txt 2> err.txt; echo "rc $?" >> out.txt)

# 2. Split unstripped + 3. Split stripped without prog.debug
D2="$W/split"; mkdir -p "$D2"
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_LIB="$TSN_HOME/lib" TSN_V2_SPLIT="$D2" TSN_V2_CACHE="$D2.cache" TSN_OUT="$D2/main.c" "$TSN" build "$W/src/main.ts" > "$D2/build.log" 2>&1 || { echo "split build failed"; tail -5 "$D2/build.log"; exit 1; }
TSN2_PACK_MIN=0 make -s -C "$D2" -j8 RT="$TSN_HOME/rt" CFLAGS=-O2 > "$D2/make.log" 2>&1 || { echo "split make failed"; tail -10 "$D2/make.log"; exit 1; }
(cd "$D2" && ./prog > out.txt 2> err.txt; echo "rc $?" >> out.txt)

D3="$W/stripped"; mkdir -p "$D3"
strip -o "$D3/prog" "$D2/prog"
# intentionally NO prog.debug in $D3!
(cd "$D3" && ./prog > out.txt 2> err.txt; echo "rc $?" >> out.txt)

# 4. Split PIE + stripped without prog.debug (ASLR bias verification)
D4="$W/pie"; mkdir -p "$D4"
env TSN_V2=1 TSN_NO_TYPECHECK=1 TSN_V2_PIE=1 TSN_LIB="$TSN_HOME/lib" TSN_V2_SPLIT="$D4" TSN_V2_CACHE="$D4.cache" TSN_OUT="$D4/main.c" "$TSN" build "$W/src/main.ts" > "$D4/build.log" 2>&1 || { echo "pie build failed"; tail -5 "$D4/build.log"; exit 1; }
make -s -C "$D4" -j8 RT="$TSN_HOME/rt" CFLAGS=-O2 > "$D4/make.log" 2>&1 || { echo "pie make failed"; tail -10 "$D4/make.log"; exit 1; }
D4S="$W/pie-stripped"; mkdir -p "$D4S"
strip -o "$D4S/prog" "$D4/prog"
(cd "$D4S" && ./prog > out.txt 2> err.txt; echo "rc $?" >> out.txt)

echo "== split make: $(grep -aE 'pack:|pcloc:' "$D2/make.log" | tr '\n' ' ')"
echo "== pie make: $(grep -aE 'pcloc:' "$D4/make.log" | tr '\n' ' ') ($(file -b "$D4S/prog" | cut -d, -f1-2))"
echo "== sections (stripped): $(readelf -SW "$D3/prog" | grep -oE 'tsn2_(ptab|fns|fnstr|src|pack|unwind|pcloc) +[A-Z]+' | tr -s ' ' | tr '\n' ',')"
cat "$D3/out.txt" "$D3/err.txt"

fail=0
for name_dir in "split:$D2" "stripped-no-debug:$D3" "pie-stripped-no-debug:$D4S"; do
  name=${name_dir%%:*}; d=${name_dir#*:}
  if cmp -s "$D1/out.txt" "$d/out.txt" && cmp -s "$D1/err.txt" "$d/err.txt"; then
    echo "COMPARE one vs $name: SAME"
  else
    echo "COMPARE one vs $name: DIFF"
    diff -u "$D1/out.txt" "$d/out.txt" || true
    diff -u "$D1/err.txt" "$d/err.txt" || true
    fail=1
  fi
done
exit $fail
