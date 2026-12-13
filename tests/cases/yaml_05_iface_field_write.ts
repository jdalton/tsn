// Writing fields through an interface (yaml: `doc.errors = []`, `node.commentBefore = ...`, where doc / node are interface types and the implementations are several classes).
interface HasComment {
  commentBefore?: string | null
  errors: string[]
  readonly kind: string
}
class A implements HasComment {
  commentBefore?: string | null = null
  errors: string[] = ['a0']
  kind = 'A'
  extra = 1
}
class B implements HasComment {
  kind = 'B'
  errors: string[] = []
  commentBefore?: string | null
}
const lit: HasComment = { kind: 'L', errors: [] }
function touch(x: HasComment, c: string) {
  x.commentBefore = c
  x.errors = x.errors.concat([c])
  x.errors.push('p')
  if (x.commentBefore) x.commentBefore += '!'
}
const xs: HasComment[] = [new A(), new B(), lit]
xs.forEach((x, i) => touch(x, 'c' + i))
for (const x of xs) console.log(x.kind, x.commentBefore, x.errors.join(','))
