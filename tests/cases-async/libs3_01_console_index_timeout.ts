type LogLevel = 'info' | 'warn' | 'debug' | 'error' | 'log'
const logger = (level: LogLevel, message: string): void => {
  if (typeof console?.[level] === 'function') console[level](message)
}
logger('log', 'hello')
logger('info', 'i')
const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
wait(1).then(() => console.log('waited'))
const w2 = (ms: number) => new Promise<number | undefined>((resolve) => setTimeout(resolve, ms))
w2(2).then((v) => console.log('w2', v))
