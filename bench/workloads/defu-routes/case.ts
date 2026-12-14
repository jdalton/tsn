import { defu } from './upstream/src/defu.ts'

export function run(): string {
  const defaults = {
    origin: { region: 'us-east', timeout: 5000, retry: { count: 2, delay: 100 } },
    cache: { ttl: 60, stale: 30, vary: ['accept-encoding'] },
    middleware: ['trace'],
    compress: true,
  }
  const regions = ['us-east', 'eu-west', 'ap-south', 'us-west']
  const policies = [
    { cache: { ttl: 3600, vary: ['accept-language'] }, middleware: ['catalog'] },
    { cache: { ttl: 0, stale: 0 }, origin: { retry: { count: 0 } }, middleware: ['checkout', 'auth'] },
    { cache: { ttl: 15, vary: ['accept'] }, origin: { timeout: 1500 }, middleware: ['search'] },
    { cache: { ttl: 86400 }, compress: false, middleware: ['assets'] },
  ]

  let seed = 75241
  let hash = 5381
  let routes = 0
  let cached = 0
  for (let site = 0; site < 192; site++) {
    const tenant = {
      origin: { region: regions[site % 4], retry: { delay: 50 + site } },
      cache: { stale: site % 3 === 0 ? 120 : 30, vary: ['host'] },
      middleware: site % 5 === 0 ? ['preview', 'quota'] : ['quota'],
    }
    for (let i = 0; i < 128; i++) {
      seed = (seed * 16807) % 2147483647
      const policy = policies[seed % policies.length]
      const route = {
        origin: { timeout: seed % 3 === 0 ? 2000 + seed % 9000 : null },
        middleware: seed % 7 === 0 ? ['redirect'] : [],
        compress: seed % 11 === 0 ? false : undefined,
      }
      const config = defu(route, policy, tenant, defaults)
      const { origin, cache, middleware, compress } = config
      if (i === 0) {
        const timeout = route.origin.timeout ?? policy.origin?.timeout ?? defaults.origin.timeout
        if (origin.timeout !== timeout || origin.retry.delay !== 50 + site ||
            cache.ttl !== policy.cache.ttl || compress !== (route.compress ?? policy.compress ?? true)) {
          throw new Error('Invalid route precedence')
        }
        if (middleware[middleware.length - 1] !== 'trace' ||
            cache.vary.slice(-2).join(',') !== 'host,accept-encoding') {
          throw new Error('Invalid route array order')
        }
      }

      // Serialize in field order so the digest is independent of property enumeration.
      const value = [
        origin.region, origin.timeout, origin.retry.count, origin.retry.delay,
        cache.ttl, cache.stale, cache.vary.join(','), middleware.join(','), compress,
      ].join('|')
      for (let j = 0; j < value.length; j++) hash = (hash * 33 + value.charCodeAt(j)) | 0
      routes++
      if (cache.ttl > 0) cached++
    }
  }
  return routes + '/' + cached + '/' + (hash >>> 0)
}
