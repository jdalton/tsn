type SType = 'PLAIN' | 'QUOTE_DOUBLE'
interface ToStringOptions {
  blockQuote?: boolean | 'folded' | 'literal'
  collectionStyle?: 'any' | 'block' | 'flow'
  commentString?: (comment: string) => string
  defaultKeyType?: SType | null
  defaultStringType?: SType
  directives?: boolean | null
  indent?: number
  lineWidth?: number
  singleQuote?: boolean | null
  trueStr?: string
}
type Ctx = {
  indent: string
  implicitKey?: boolean
  inFlow: boolean | null
  options: Readonly<Required<Omit<ToStringOptions, 'collectionStyle' | 'indent'>>>
}
const stringifyComment = (s: string) => s.replace(/^/gm, '#')
function create(schemaOpts: ToStringOptions, options: ToStringOptions): Ctx {
  const opt = Object.assign(
    {
      blockQuote: true,
      commentString: stringifyComment,
      defaultKeyType: 'PLAIN' as SType | null,
      defaultStringType: 'PLAIN' as SType,
      directives: null as boolean | null,
      lineWidth: 80,
      singleQuote: null as boolean | null,
      trueStr: 'true'
    },
    schemaOpts,
    options
  )
  let inFlow: boolean | null
  switch (opt.collectionStyle) {
    case 'block': inFlow = false; break
    case 'flow': inFlow = true; break
    default: inFlow = null
  }
  return { indent: '', inFlow, options: opt }
}
const c = create({}, { lineWidth: 40, collectionStyle: 'flow', defaultKeyType: 'QUOTE_DOUBLE' })
console.log(c.inFlow, c.options.lineWidth, c.options.defaultKeyType, c.options.blockQuote, c.options.commentString('x'))
const c2 = create({ trueStr: 'yes' }, {})
console.log(c2.inFlow, c2.options.trueStr, c2.options.singleQuote, c2.options.defaultStringType)
const item = Object.assign({}, c, { indent: c.indent + '  ', type: null })
function useCtx(x: Ctx) { return x.indent.length + ':' + x.options.lineWidth }
console.log(useCtx(item), item.type)
