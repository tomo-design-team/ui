import { readFileSync } from 'node:fs'
import { gunzipSync } from 'node:zlib'
import { z } from 'zod'

// The Go CLI already bundles the complete, portable source and original artwork.
// Never resolve a caller's path against the filesystem.
const filePath = z.string().max(256).regex(/^(?:[\w-]+\/)*[\w-]+\.(?:ts|tsx|css|md|svg|webp)$/)
export const brandRequest = z.object({
  slug: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  path: filePath.optional(),
})
const bundle = z.object({
  name: brandRequest.shape.slug,
  title: z.string(),
  description: z.string(),
  dependencies: z.array(z.string()),
  files: z.array(filePath),
  sourceInfo: z.object({ version: z.string(), revision: z.string(), updatedAt: z.string().nullable() }),
  'x-tomo': z.object({
    slug: brandRequest.shape.slug,
    kind: z.literal('brand'),
    category: z.string(),
    looks: z.array(z.enum(['standard', 'glass', 'studio'])),
    keywords: z.array(z.string()),
  }),
})

function readArchive(name: 'catalog' | 'brand'): unknown {
  const bytes = readFileSync(new URL('../../../cli/assets/' + name + '.json.gz', import.meta.url))
  return JSON.parse(gunzipSync(bytes, { maxOutputLength: 16 * 1024 * 1024 }).toString('utf8'))
}

function readCatalog() {
  const catalog = z
    .object({
      items: z.array(z.object({ 'x-tomo': z.object({ kind: z.string() }).passthrough() }).passthrough()),
      files: z.record(z.string()),
    })
    .parse(readArchive('catalog'))
  const items = catalog.items
    .filter((item) => item['x-tomo'].kind === 'brand')
    .map((item) => bundle.parse(item))
  if (!items.length || items.some((item) => item.name !== item['x-tomo'].slug))
    throw new Error('Invalid brand catalog')
  return { items, files: catalog.files }
}

const rebuild =
  'Tomo brand assets unavailable. Run pnpm build:cli at the workspace root and restart the MCP server.'
let catalog: ReturnType<typeof readCatalog> | undefined
let images: Record<string, string> | undefined

export function brandItems(required: boolean) {
  try {
    catalog ??= readCatalog()
    return catalog.items
  } catch {
    // A standalone registry or a clean checkout can still serve non-brand tools.
    if (required) throw new Error(rebuild)
    return []
  }
}

export function brandCommand(slug: string) {
  return { slug, command: './tomo-ui add ' + slug }
}

export function getBrand(input: z.infer<typeof brandRequest>) {
  const { slug, path } = brandRequest.parse(input)
  const item = brandItems(true).find((entry) => entry.name === slug)
  if (!item) throw new Error('Unknown brand bundle: ' + slug)
  if (!path) return { ...structuredClone(item), ...brandCommand(slug) }
  if (!item.files.includes(path)) throw new Error('File not in ' + slug + ': ' + path)

  if (path.startsWith('assets/')) {
    try {
      images ??= z.record(z.string()).parse(readArchive('brand'))
    } catch {
      throw new Error(rebuild)
    }
    const content = images[path]
    const mimeType = path.endsWith('.svg') ? 'image/svg+xml' : 'image/webp'
    if (!content || content.length > 512 * 1024 || Buffer.from(content, 'base64').toString('base64') !== content)
      throw new Error('Missing or invalid brand image: ' + path)
    return { slug, path, mimeType, encoding: 'base64' as const, content }
  }
  const content = catalog?.files[path]
  if (content === undefined || Buffer.byteLength(content) > 512 * 1024)
    throw new Error('Missing or oversized brand source: ' + path)
  return { slug, path, encoding: 'utf-8' as const, content }
}
