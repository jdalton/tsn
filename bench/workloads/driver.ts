import { run } from './case.ts'

// "once" includes process startup in the parent wall clock. "series" uses
// the same executable and times only each run() within a single process.
if (process.argv[2] === 'series') {
  for (let i = 0; i < 7; i++) {
    const start = performance.now()
    const result = run()
    const elapsed = performance.now() - start
    console.log(result + '\t' + elapsed)
  }
} else {
  console.log(run())
}
