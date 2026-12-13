import { TrieRouter } from './generic-node.ts'
import { RegExpRouter } from './plain-node.ts'
const a = new RegExpRouter()
const b = new TrieRouter()
console.log('ok', typeof a, typeof b)
// Node output: ok object object
