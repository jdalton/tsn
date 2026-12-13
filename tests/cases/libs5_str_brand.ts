// `string & { isEscaped; callbacks? }` (hono's utils/html.ts): when the program has no wrapper object, such a value is the primitive string.
// Reading a field of the object half of an intersection type is undefined; new String(x) only stops if executed (not reached here); elements of a string array += a dynamic value;
// Promise.all's elements are Promise<string> | undefined; filter<string>(Boolean as any).
type Cb = (o: { phase: number; buffer?: [string] }) => Promise<string> | undefined
type HtmlEscaped = { isEscaped: true; callbacks?: Cb[] }
type HtmlEscapedString = string & HtmlEscaped
const raw = (value: unknown, callbacks?: Cb[]): HtmlEscapedString => {
  const escapedString = new String(value) as HtmlEscapedString
  escapedString.isEscaped = true
  escapedString.callbacks = callbacks
  return escapedString
}
const resolveCallback = async (
  str: string | HtmlEscapedString | Promise<string>,
  phase: number,
  preserveCallbacks: boolean,
  buffer?: [string]
): Promise<string> => {
  if (typeof str === 'object' && !(str instanceof String)) {
    if (!((str as unknown) instanceof Promise)) {
      str = (str as unknown as string).toString()
    }
    if ((str as string | Promise<string>) instanceof Promise) {
      str = await (str as unknown as Promise<string>)
    }
  }
  const callbacks = (str as HtmlEscapedString).callbacks as Cb[]
  if (!callbacks?.length) {
    return Promise.resolve(str)
  }
  if (buffer) {
    buffer[0] += str
  } else {
    buffer = [str as string]
  }
  const resStr = Promise.all(callbacks.map((c) => c({ phase, buffer }))).then((res) =>
    Promise.all(
      res
        .filter<string>(Boolean as any)
        .map((str) => resolveCallback(str, phase, false, buffer))
    ).then(() => (buffer as [string])[0])
  )
  if (preserveCallbacks) {
    return raw(await resStr, callbacks)
  } else {
    return resStr
  }
}
async function main() {
  console.log(await resolveCallback('<h1>Hi</h1>', 1, false))
  console.log(await resolveCallback(Promise.resolve('p'), 1, false))
  const s = 'abc' as HtmlEscapedString
  console.log(s.callbacks === undefined, typeof s)
  try {
    s.callbacks = []
  } catch (e) {
    console.log((e as Error).message)
  }
  const xs: (Promise<string> | undefined)[] = [Promise.resolve('a'), undefined, Promise.resolve('b')]
  const r = await Promise.all(xs)
  console.log(r.length, r[0], r[1], r[2])
  console.log(r.filter<string>(Boolean as any).join('+'))
  if (r.length > 5) console.log(raw('never'))
}
main()
export {}
