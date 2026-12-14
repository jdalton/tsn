#!/usr/bin/env bash
# Compile the original project once per backend without an external transpiler.
set -euo pipefail
compiler=$(realpath "$(command -v "${1:-tsn}")")
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
cd "$work"
export TSN_NO_TELEMETRY=1 TSN_CACHE_DIR=$work/cache
cat >tsconfig.json <<'JSON'
{"compilerOptions":{"module":"commonjs","target":"es2021","experimentalDecorators":true,
"emitDecoratorMetadata":true,"strict":true,"noEmit":true,"outDir":"dist"},"files":["main.ts"]}
JSON
cat >service.ts <<'TS'
export class Service { value = 41; }
TS
cat >main.ts <<'TS'
import { Service } from "./service";
const log: string[] = [];
(Reflect as any).metadata = (key: string, value: any) => () => {
  if (key === "design:paramtypes") log.push(value[0] === Service ? "Service" : "number");
};
function inject(target: object, key: string | symbol | undefined, index: number) {
  log.push(String(key) + index);
}
function mark(...args: unknown[]): void { log.push(String(args.length)); }
@mark
class Controller {
  constructor(@inject private service: Service) {}
  @mark
  get(@inject n: number): number { return this.service.value + n; }
}
console.log(log.join("/"), new Controller(new Service()).get(1));
TS
"$compiler" check main.ts
echo 'number/get0/3/Service/undefined0/1 42' >expected
for mode in forge c; do
  flags=()
  if [[ "$mode" == c ]]; then flags+=(--release); fi
  "$compiler" build --backend "$mode" "${flags[@]}" --cc-flag -ffp-contract=off main.ts -o app
  ./app >result
  diff -u expected result
  TSN2_GC_STRESS=1 ./app >result
  diff -u expected result
  echo "PASS $mode legacy decorators and runtime metadata"
done
test ! -e dist && test ! -e main.js && test ! -e service.js
sed 's/41/42/' service.ts >change
mv change service.ts
"$compiler" build --backend forge --cc-flag -ffp-contract=off main.ts -o app
./app | grep -q ' 43$'
# A project edit can invalidate a previously virtual path without changing a TS file.
echo 'throw Error("collision");' >service.js
if "$compiler" build --backend forge --cc-flag -ffp-contract=off main.ts -o app >error 2>&1; then exit 1; fi
grep -q TSN2002 error && grep -q service.js error || { cat error; exit 1; }
grep -q collision service.js
rm service.js
echo 'const problem: string = 42;' >>service.ts
if "$compiler" check main.ts >error 2>&1; then exit 1; fi
grep -q TS2322 error && grep -q service.ts error || { cat error; exit 1; }
echo "PASS decorator project dependencies and original diagnostics"
