// Portable ZIP codec adapted from Tomo document-core/cape.ts. Keep the same archive limits.
const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const MAX_ENTRY = 128 * 1024 * 1024
const MAX_ARCHIVE = 512 * 1024 * 1024
const crcTable = Uint32Array.from({ length: 256 }, (_, value) => {
  for (let bit = 0; bit < 8; bit++) value = (value >>> 1) ^ (value & 1 ? 0xedb88320 : 0)
  return value >>> 0
})

export function crc32(bytes: Uint8Array): number {
  let crc = 0xffffffff
  for (const byte of bytes) crc = (crc >>> 8) ^ crcTable[(crc ^ byte) & 255]
  return (crc ^ 0xffffffff) >>> 0
}

export function safePath(path: string): string {
  if (!path || /[\\:\u0000-\u001f\u007f-\u009f]/.test(path) || path.startsWith('/'))
    throw new Error('Unsafe ZIP path: ' + path)
  const parts = path.replace(/\/$/, '').split('/')
  if (parts.some((part) => !part || part === '.' || part === '..'))
    throw new Error('Unsafe ZIP path: ' + path)
  return path
}

/** RFC 1951 decoder. No Node APIs, so the synchronous archive API also works in browsers. */
function inflate(data: Uint8Array, size: number): Uint8Array {
  const out = new Uint8Array(size)
  let bit = 0,
    cursor = 0
  const bits = (count: number): number => {
    if (bit + count > data.length * 8) throw new Error('Truncated Deflate stream')
    let value = 0
    for (let i = 0; i < count; i++, bit++) value |= ((data[bit >>> 3] >>> (bit & 7)) & 1) << i
    return value
  }
  const tree = (lengths: number[]) => {
    const counts = Array<number>(16).fill(0),
      next = Array<number>(16).fill(0)
    for (const length of lengths) {
      if (length < 0 || length > 15) throw new Error('Invalid Huffman code length')
      if (length) counts[length]++
    }
    let remaining = 1
    for (let i = 1; i <= 15; i++) {
      remaining = remaining * 2 - counts[i]
      if (remaining < 0) throw new Error('Oversubscribed Huffman tree')
      next[i] = (next[i - 1] + counts[i - 1]) * 2
    }
    const table = new Map<number, number>()
    lengths.forEach((length, symbol) => {
      if (length) table.set((1 << length) | next[length]++, symbol)
    })
    return () => {
      let code = 0
      for (let length = 1; length <= 15; length++) {
        code = code * 2 + bits(1)
        const value = table.get((1 << length) | code)
        if (value !== undefined) return value
      }
      throw new Error('Invalid Huffman symbol')
    }
  }
  const lengthBase = [
    3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195,
    227, 258,
  ]
  const lengthExtra = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0]
  const distanceBase = [
    1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073,
    4097, 6145, 8193, 12289, 16385, 24577,
  ]
  const distanceExtra = [
    0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13,
  ]
  let final = 0
  do {
    final = bits(1)
    const kind = bits(2)
    if (kind === 0) {
      bit = Math.ceil(bit / 8) * 8
      const length = bits(16)
      if ((length ^ bits(16)) !== 65535 || cursor + length > size)
        throw new Error('Invalid stored Deflate block')
      for (let i = 0; i < length; i++) out[cursor++] = bits(8)
      continue
    }
    if (kind === 3) throw new Error('Reserved Deflate block type')
    let literalLengths: number[], distanceLengths: number[]
    if (kind === 1) {
      literalLengths = Array.from({ length: 288 }, (_, n) => (n < 144 ? 8 : n < 256 ? 9 : n < 280 ? 7 : 8))
      distanceLengths = Array<number>(32).fill(5)
    } else {
      const literals = bits(5) + 257,
        distances = bits(5) + 1,
        codes = bits(4) + 4
      if (literals > 286) throw new Error('Invalid Deflate alphabet')
      const order = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15]
      const codeLengths = Array<number>(19).fill(0)
      for (let i = 0; i < codes; i++) codeLengths[order[i]] = bits(3)
      const symbol = tree(codeLengths),
        lengths: number[] = []
      while (lengths.length < literals + distances) {
        const value = symbol()
        if (value < 16) lengths.push(value)
        else {
          if (value === 16 && !lengths.length) throw new Error('Missing previous Huffman length')
          const count = value === 16 ? bits(2) + 3 : value === 17 ? bits(3) + 3 : bits(7) + 11
          const repeat = value === 16 ? lengths.at(-1)! : 0
          if (lengths.length + count > literals + distances) throw new Error('Huffman repeat overflow')
          for (let i = 0; i < count; i++) lengths.push(repeat)
        }
      }
      literalLengths = lengths.slice(0, literals)
      distanceLengths = lengths.slice(literals)
    }
    if (!literalLengths[256]) throw new Error('Missing Deflate end marker')
    const literal = tree(literalLengths),
      distance = tree(distanceLengths)
    while (true) {
      const value = literal()
      if (value === 256) break
      if (value < 256) {
        if (cursor >= size) throw new Error('Deflate size overflow')
        out[cursor++] = value
      } else {
        if (value > 285) throw new Error('Invalid Deflate length')
        const length = lengthBase[value - 257] + bits(lengthExtra[value - 257])
        const dist = distance()
        if (dist > 29) throw new Error('Invalid Deflate distance')
        const offset = distanceBase[dist] + bits(distanceExtra[dist])
        if (offset > cursor || cursor + length > size) throw new Error('Invalid Deflate back reference')
        for (let i = 0; i < length; i++, cursor++) out[cursor] = out[cursor - offset]
      }
    }
  } while (!final)
  if (cursor !== size || Math.ceil(bit / 8) !== data.length) throw new Error('Deflate size mismatch')
  return out
}

// Stored Deflate blocks are standard method 8 streams; binary assets use ZIP Store.
function deflate(data: Uint8Array): Uint8Array {
  const blocks = Math.max(1, Math.ceil(data.length / 65535))
  const out = new Uint8Array(data.length + blocks * 5)
  const view = new DataView(out.buffer)
  for (let block = 0, offset = 0; block < blocks; block++) {
    const length = Math.min(65535, data.length - offset),
      start = offset + block * 5
    out[start] = Number(block === blocks - 1)
    view.setUint16(start + 1, length, true)
    view.setUint16(start + 3, length ^ 65535, true)
    out.set(data.subarray(offset, offset + length), start + 5)
    offset += length
  }
  return out
}

export function writeZip(entries: Map<string, Uint8Array>): Uint8Array {
  if (entries.size >= 65535) throw new Error('ZIP64 archives are not supported')
  let total = 0
  const records = [...entries].map(([path, data]) => {
    const name = encoder.encode(safePath(path)),
      method = /\.(?:png|jpe?g|gif|webp|avif|woff2?|ttf|otf|bin)$/i.test(path) ? 0 : 8
    total += data.length
    if (total > MAX_ARCHIVE || data.length > MAX_ENTRY || name.length > 65535)
      throw new Error('ZIP entry exceeds resource limit')
    return { name, data, method, compressed: method === 8 ? deflate(data) : data, crc: crc32(data) }
  })
  const localSize = records.reduce((sum, r) => sum + 30 + r.name.length + r.compressed.length, 0)
  const directorySize = records.reduce((sum, r) => sum + 46 + r.name.length, 0)
  if (localSize + directorySize + 22 > MAX_ARCHIVE) throw new Error('ZIP archive exceeds resource limit')
  const out = new Uint8Array(localSize + directorySize + 22),
    view = new DataView(out.buffer)
  let local = 0,
    directory = localSize
  for (const r of records) {
    view.setUint32(local, 0x04034b50, true)
    view.setUint16(local + 4, 20, true)
    view.setUint16(local + 6, 0x800, true)
    view.setUint16(local + 8, r.method, true)
    view.setUint16(local + 12, 33, true) // 1980-01-01
    view.setUint32(local + 14, r.crc, true)
    view.setUint32(local + 18, r.compressed.length, true)
    view.setUint32(local + 22, r.data.length, true)
    view.setUint16(local + 26, r.name.length, true)
    out.set(r.name, local + 30)
    out.set(r.compressed, local + 30 + r.name.length)
    view.setUint32(directory, 0x02014b50, true)
    view.setUint16(directory + 4, 20, true)
    out.set(out.subarray(local + 4, local + 30), directory + 6)
    view.setUint32(directory + 42, local, true)
    out.set(r.name, directory + 46)
    directory += 46 + r.name.length
    local += 30 + r.name.length + r.compressed.length
  }
  view.setUint32(directory, 0x06054b50, true)
  view.setUint16(directory + 8, records.length, true)
  view.setUint16(directory + 10, records.length, true)
  view.setUint32(directory + 12, directorySize, true)
  view.setUint32(directory + 16, localSize, true)
  return out
}

export function readZip(bytes: Uint8Array): Map<string, Uint8Array> {
  if (bytes.length > MAX_ARCHIVE) throw new Error('ZIP archive exceeds resource limit')
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  let end = bytes.length - 22
  for (; end >= Math.max(0, bytes.length - 65557); end--)
    if (
      view.getUint32(end, true) === 0x06054b50 &&
      end + 22 + view.getUint16(end + 20, true) === bytes.length
    )
      break
  if (end < 0 || end < bytes.length - 65557) throw new Error('Missing ZIP end record')
  const count = view.getUint16(end + 10, true),
    directorySize = view.getUint32(end + 12, true)
  let directory = view.getUint32(end + 16, true),
    total = 0
  const directoryStart = directory,
    entries = new Map<string, Uint8Array>(),
    paths = new Set<string>()
  const ranges: [number, number][] = []
  if (
    view.getUint16(end + 4, true) ||
    view.getUint16(end + 6, true) ||
    view.getUint16(end + 8, true) !== count ||
    count === 65535 ||
    directory + directorySize !== end
  )
    throw new Error('Unsupported or invalid ZIP directory')
  for (let i = 0; i < count; i++) {
    if (directory + 46 > end || view.getUint32(directory, true) !== 0x02014b50)
      throw new Error('Invalid ZIP entry')
    const flags = view.getUint16(directory + 8, true),
      method = view.getUint16(directory + 10, true)
    const crc = view.getUint32(directory + 16, true),
      compressed = view.getUint32(directory + 20, true)
    const size = view.getUint32(directory + 24, true),
      nameLength = view.getUint16(directory + 28, true)
    const extra = view.getUint16(directory + 30, true),
      comment = view.getUint16(directory + 32, true)
    const local = view.getUint32(directory + 42, true)
    if (directory + 46 + nameLength + extra + comment > end) throw new Error('Truncated ZIP directory')
    const path = safePath(decoder.decode(bytes.subarray(directory + 46, directory + 46 + nameLength)))
    if (paths.has(path.replace(/\/$/, ''))) throw new Error('Duplicate ZIP path')
    paths.add(path.replace(/\/$/, ''))
    if (
      flags & ~0x80e ||
      (method !== 0 && method !== 8) ||
      view.getUint16(directory + 34, true) ||
      ((view.getUint32(directory + 38, true) >>> 16) & 0xf000) === 0xa000
    )
      throw new Error('Unsupported ZIP entry encoding')
    total += size
    if (size > MAX_ENTRY || total > MAX_ARCHIVE) throw new Error('ZIP content exceeds resource limit')
    if (local + 30 > directoryStart || view.getUint32(local, true) !== 0x04034b50)
      throw new Error('Invalid ZIP local header')
    const localName = view.getUint16(local + 26, true),
      localExtra = view.getUint16(local + 28, true)
    const start = local + 30 + localName + localExtra,
      stop = start + compressed
    if (
      stop > directoryStart ||
      view.getUint16(local + 6, true) !== flags ||
      view.getUint16(local + 8, true) !== method ||
      decoder.decode(bytes.subarray(local + 30, local + 30 + localName)) !== path
    )
      throw new Error('ZIP local header mismatch')
    if (
      !(flags & 8) &&
      (view.getUint32(local + 14, true) !== crc ||
        view.getUint32(local + 18, true) !== compressed ||
        view.getUint32(local + 22, true) !== size)
    )
      throw new Error('ZIP local size or CRC mismatch')
    ranges.push([local, stop])
    const content =
      method === 8 ? inflate(bytes.subarray(start, stop), size) : new Uint8Array(bytes.subarray(start, stop))
    if (content.length !== size || crc32(content) !== crc) throw new Error('ZIP CRC32 mismatch: ' + path)
    if (!path.endsWith('/')) entries.set(path, content)
    directory += 46 + nameLength + extra + comment
  }
  ranges.sort((a, b) => a[0] - b[0])
  if (directory !== end || ranges.some((r, i) => i > 0 && r[0] < ranges[i - 1][1]))
    throw new Error('Overlapping or invalid ZIP entries')
  return entries
}
