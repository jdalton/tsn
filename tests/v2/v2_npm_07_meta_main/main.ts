import { subMain, subMetaMain } from './sub.ts'

console.log(import.meta.main, subMain, subMetaMain)
const meta = import.meta
console.log(meta.main)
