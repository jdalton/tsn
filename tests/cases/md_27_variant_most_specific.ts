// An object literal passed to a union where two variants accept it (unist-util-stringify-position's
// `Node | NodeLike | Point | PointLike | Position | PositionLike`, called with `{start, end}` by mdast-util-from-markdown):
// the most specific variant (Position, assignable to PositionLike) is the one built.
interface Point { line: number; column: number; offset?: number | undefined }
interface PointLike { line?: number | null | undefined; column?: number | null | undefined; offset?: number | null | undefined }
interface Position { start: Point; end: Point }
interface PositionLike { start?: PointLike | null | undefined; end?: PointLike | null | undefined }
interface NodeLike { type?: string | null | undefined; position?: PositionLike | null | undefined }
function pt(p: Point | PointLike | null | undefined): string {
  return (p && typeof p.line === 'number' ? p.line : 1) + ':' + (p && typeof p.column === 'number' ? p.column : 1)
}
function str(value: NodeLike | Position | PositionLike | Point | PointLike | null | undefined): string {
  if (!value || typeof value !== 'object') return ''
  if ('position' in value || 'type' in value) return str(value.position)
  if ('start' in value || 'end' in value) return pt(value.start) + '-' + pt(value.end)
  if ('line' in value || 'column' in value) return pt(value)
  return ''
}
const token = { start: { line: 2, column: 3 }, end: { line: 2, column: 9 } }
console.log(str({ start: token.start, end: token.end }), str({ type: 'x', position: token }), str({ line: 4, column: 1 }))
