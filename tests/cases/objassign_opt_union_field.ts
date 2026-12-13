interface Tag { tag: string }
interface Opts { compat?: string | Tag[] | null; version?: '1.1' | '1.2'; strict?: boolean }
function make(options?: Opts) {
  const opt = Object.assign({ strict: true, version: '1.2' }, options)
  console.log(opt.strict, opt.version, opt.compat === undefined, JSON.stringify(opt))
}
make()
make({ compat: null })
make({ compat: 'core', version: '1.1' })
make({ compat: [{ tag: 'x' }] })
