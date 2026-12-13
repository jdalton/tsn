// Node module hooks for running the bench drivers against library sources (bench/libs/run.sh: node --import <this>):
// TypeScript sources import "./x.js" / "./x" / "./dir" meaning x.ts / x.ts / dir/index.ts (bundler resolution); Node does not remap.
// The library sources are ES modules even where the nearest package.json says otherwise (CommonJS builds): .ts files load as ESM.
import { registerHooks } from 'node:module';
const esm = (r) => (r.url.endsWith('.ts') ? { ...r, format: 'module-typescript' } : r);
registerHooks({
  resolve(spec, ctx, next) {
    try { return esm(next(spec, ctx)); } catch (e) {
      if (!(spec.startsWith('./') || spec.startsWith('../')) || e.code !== 'ERR_MODULE_NOT_FOUND' && e.code !== 'ERR_UNSUPPORTED_DIR_IMPORT') throw e;
      const tries = spec.endsWith('.js') ? [spec.slice(0, -3) + '.ts'] : [spec + '.ts', spec + '/index.ts'];
      for (const t of tries) { try { return esm(next(t, ctx)); } catch {} }
      throw e;
    }
  },
});
