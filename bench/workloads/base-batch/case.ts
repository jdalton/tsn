import { base58, base64urlnopad } from './upstream/index.ts'

const batchSize = 64
const idSize = 16

export function run(): string {
  let seed = 0x37a45b28
  function next(): number {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed >>> 8
  }

  let hash = 2166136261
  let records = 0
  let payloadBytes = 0
  for (let batch = 0; batch < 128; batch++) {
    const packets: Uint8Array[] = []
    const lines: string[] = []
    for (let i = 0; i < batchSize; i++) {
      // Device ID, sequence number, then a variable number of 16-bit samples.
      const samples = 1 + next() % 192
      const packet = new Uint8Array(idSize + 2 + samples * 2)
      packet[0] = next() % 4
      for (let j = 1; j < idSize; j++) packet[j] = next() & 255
      packet[idSize] = batch
      packet[idSize + 1] = i
      for (let j = idSize + 2; j < packet.length; j += 2) {
        const sample = next() & 0xffff
        packet[j] = sample >>> 8
        packet[j + 1] = sample & 255
      }
      packets.push(packet)
      const id = base58.encode(packet.subarray(0, idSize))
      const body = base64urlnopad.encode(packet.subarray(idSize))
      lines.push(id + '.' + body)
    }

    // The dot delimiter is outside both alphabets. Include the wire format in
    // the checksum so switching to another reversible encoding changes it.
    const wire = lines.join('\n')
    for (let j = 0; j < wire.length; j++) {
      hash = Math.imul(hash ^ wire.charCodeAt(j), 16777619)
    }
    const rows = wire.split('\n')
    if (rows.length !== batchSize) throw new Error('incomplete batch')
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i]
      const dot = row.indexOf('.')
      const id = base58.decode(row.slice(0, dot))
      const body = base64urlnopad.decode(row.slice(dot + 1))
      const original = packets[i]
      if (id.length !== idSize || body.length + idSize !== original.length) {
        throw new Error('invalid packet length')
      }
      for (let j = 0; j < original.length; j++) {
        const byte = j < idSize ? id[j] : body[j - idSize]
        if (byte !== original[j]) throw new Error('packet mismatch')
        hash = Math.imul(hash ^ byte, 16777619)
      }
      records++
      payloadBytes += body.length
    }
  }
  return records + '/' + payloadBytes + '/' + (hash >>> 0)
}
