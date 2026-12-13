// yaml's parseAllDocuments: when there are no documents it returns an empty array with a property attached.
// `Object.assign<Doc[], { empty: true }, StreamInfo>([], { empty: true }, composer.streamInfo())`
class Doc {
  name: string
  constructor(name: string) {
    this.name = name
  }
}
interface StreamInfo {
  comment: string
  errors: string[]
  warnings: string[]
  note?: string
}
class Composer {
  private errors: string[] = []
  streamInfo(): StreamInfo {
    return { comment: 'tail', errors: this.errors, warnings: ['w1'] }
  }
}
type EmptyStream = Array<Doc> & ReturnType<Composer['streamInfo']> & { empty: true }

function parseAll(src: string): Doc[] | EmptyStream {
  const docs = src.split(';').filter(s => s.length > 0).map(s => new Doc(s))
  const composer = new Composer()
  if (docs.length > 0) return docs
  return Object.assign<Doc[], { empty: true }, ReturnType<Composer['streamInfo']>>([], { empty: true }, composer.streamInfo())
}

const a = parseAll('x;y')
console.log(a.length, 'empty' in a, a.map(d => d.name).join(','))
const b = parseAll('')
console.log(b.length, 'empty' in b, 'note' in b)
if ('empty' in b) console.log(b.empty, b.comment, b.errors.length, b.warnings.join('|'))
// The source has side effects: evaluate in order.
let n = 0
const tick = (): StreamInfo => ({ comment: 'c' + ++n, errors: [], warnings: [String(n)] })
const c = Object.assign<Doc[], StreamInfo, { empty: true }>([new Doc('d' + n)], tick(), { empty: true })
console.log(c.length, c[0].name, c.comment, c.warnings[0], n)
