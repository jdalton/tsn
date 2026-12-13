import { Schema } from './schema.ts'
const s = new Schema('core')
const c = s.clone()
c.tags.push('c')
c.name = 'copy'
console.log(s.describe(), c.describe(), c instanceof Schema)
