import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { z } from 'zod'
import { DEFAULT_APPEARANCE, MAX_GLASS_TRANSPARENCY, type AppearanceConfig, type TokenCollection } from '@tomo-design/tokens/types'
import { validateHomepage, type RegistryTomoMeta } from '@tomo-design/registry'
import {
  auditCapeFrameHtml,
  buildCapeMcpPayload,
  packCapeArchive,
  packTomoArchive,
  renderFragmentToCapeFrame,
  unpackDesignArchive,
  type DesignArchiveFormat,
} from '@tomo-design/cape-adapter/browser'
import { createDefaultCatalog, type McpCatalog } from './catalog.js'
import { brandCommand, brandItems, brandRequest, getBrand } from './brand.js'
import { getSkillTopic, skillTopics } from './skills.js'

export { getBrand }

const text = z.string().trim().min(1)
const slug = text.regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
const look = z.enum(['standard', 'glass', 'studio'])
const limit = z.number().int().positive().max(100).optional()
const dimension = z.number().finite().positive()
const get = z.object({ slug, includeCode: z.boolean().optional() })
const spec = z.object({
  slug,
  title: text.optional(),
  width: dimension.optional(),
  height: dimension.optional(),
  look: look.optional(),
  mode: z.enum(['light', 'dark']).optional(),
  accent: z.enum(['blue', 'violet', 'teal', 'orange', 'rose', 'graphite']).optional(),
  backdrop: z
    .enum(['plain', 'dawn', 'lagoon', 'dusk', 'mist', 'meadow', 'sand', 'night', 'aurora', 'ember'])
    .optional(),
  size: z.enum(['sm', 'md', 'lg']).optional(),
  radius: z.enum(['sharp', 'default', 'round']).optional(),
  font: z.enum(['inter', 'serif', 'mono']).optional(),
  contrast: z.enum(['default', 'high']).optional(),
  motion: z.enum(['full', 'reduced']).optional(),
  opaque: z.boolean().optional(),
  transparency: z.number().int().min(0).max(MAX_GLASS_TRANSPARENCY).nullable().optional(),
  target: z.enum(['cape', 'tomo']).optional(),
})
const page = z.object({ name: text.optional(), background: text.optional(), frames: z.array(spec).min(1) })
export const toolSchemas = {
  search_components: z.object({
    query: z.string(),
    kind: z.enum(['component', 'block', 'template', 'brand']).optional(),
    category: text.optional(),
    look: look.optional(),
    limit,
  }),
  get_component: get,
  get_block: get,
  get_template: get,
  get_brand: brandRequest,
  install_command: z.object({
    slug,
    packageManager: z.enum(['npm', 'pnpm', 'bun']).optional(),
    registryUrl: text.optional(),
  }),
  match_screen: z.object({ description: text, maxResults: limit }),
  get_skill: z.object({ topic: z.enum(skillTopics).optional() }),
  render_cape_frame: spec,
  export_tomo_archive: z.object({
    name: text,
    outputPath: text.regex(/\.(?:tomo|cape)$/i),
    format: z.enum(['tomo', 'cape']).optional(),
    pages: z.array(z.union([page, spec])).min(1),
  }),
  export_cape_archive: z.object({
    name: text,
    outputPath: text.regex(/\.(?:tomo|cape)$/i),
    format: z.enum(['tomo', 'cape']).optional(),
    pages: z.array(z.union([page, spec])).min(1),
  }),
}
export type ToolName = keyof typeof toolSchemas
export type ToolInput<K extends ToolName> = z.infer<(typeof toolSchemas)[K]>

function entryFor(catalog: McpCatalog, slug: string) {
  const entry = catalog.entries.find((entry) => entry.item.name === slug)
  if (!entry) throw new Error('Unknown registry item: ' + slug)
  return entry
}
export function searchComponents(catalog: McpCatalog, input: ToolInput<'search_components'>) {
  const { query, kind, category, look, limit = 20 } = toolSchemas.search_components.parse(input)
  const terms = [
    ...new Set(
      query
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter(Boolean),
    ),
  ]
  const brands =
    kind === 'brand' || (!kind && (terms.length || category)) ? brandItems(kind === 'brand') : []
  return [...catalog.index.items, ...brands]
    .flatMap((item) => {
      const meta = item['x-tomo']
      if (
        (kind && meta.kind !== kind) ||
        (category && category.toLowerCase() !== meta.category.toLowerCase()) ||
        (look && !meta.looks.includes(look))
      )
        return []
      const labels = [meta.slug, item.title, meta.category, ...(meta.keywords ?? [])].join(' ').toLowerCase()
      const assets = 'files' in item ? item.files.filter((file) => file.startsWith('assets/')) : []
      const body = [item.description, meta.kind, ...meta.looks, ...assets].join(' ').toLowerCase()
      const score = terms.reduce(
        (sum, term) => sum + (labels.includes(term) ? 3 : body.includes(term) ? 1 : 0),
        query.trim().toLowerCase() === meta.slug ? 10 : 0,
      )
      return terms.length && !score ? [] : [{ item, score }]
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ item }) => {
      if (!('files' in item)) return item
      const { files, ...summary } = item
      return summary
    })
}
export function matchScreen(catalog: McpCatalog, input: ToolInput<'match_screen'>) {
  const { description, maxResults = 5 } = toolSchemas.match_screen.parse(input)
  const query = description.replace(/\b(a|an|the|to|and|or|for|with|in|on|build|create|screen|page)\b/gi, ' ')
  return searchComponents(catalog, { query, limit: maxResults })
}
function getItem(catalog: McpCatalog, input: z.infer<typeof get>, kind: RegistryTomoMeta['kind']) {
  const { slug, includeCode } = get.parse(input)
  const { item } = entryFor(catalog, slug)
  if (item['x-tomo'].kind !== kind) throw new Error('Expected a ' + kind + ' for ' + slug)
  if (includeCode) return item
  const { files, ...summary } = item
  const { preview, ...meta } = summary['x-tomo']
  return { ...summary, 'x-tomo': meta, files: files.map(({ content, ...file }) => file) }
}
export const getComponent = (catalog: McpCatalog, input: z.infer<typeof get>) =>
  getItem(catalog, input, 'component')
export const getBlock = (catalog: McpCatalog, input: z.infer<typeof get>) => getItem(catalog, input, 'block')
export const getTemplate = (catalog: McpCatalog, input: z.infer<typeof get>) =>
  getItem(catalog, input, 'template')
export function installCommand(catalog: McpCatalog, input: ToolInput<'install_command'>) {
  const {
    slug,
    packageManager = 'pnpm',
    registryUrl = catalog.index.homepage,
  } = toolSchemas.install_command.parse(input)
  if (!catalog.entries.some((entry) => entry.item.name === slug)) {
    if (brandItems(false).some((item) => item.name === slug)) return brandCommand(slug)
    throw new Error('Unknown registry item: ' + slug)
  }
  validateHomepage(registryUrl)
  const root = new URL(registryUrl).href.replace(/\/+$/, '').replace(/\/r$/, '')
  const url = root + '/r/' + slug + '.json'
  const runner = { npm: 'npx', pnpm: 'pnpm dlx', bun: 'bunx' }[packageManager]
  const arg = /[^\w.:/%-]/.test(url) ? "'" + url + "'" : url
  return { slug, url, command: runner + ' shadcn@latest add ' + arg }
}
export function getSkill(input: ToolInput<'get_skill'> = {}) {
  return getSkillTopic(toolSchemas.get_skill.parse(input).topic)
}

export function renderCapeFrame(catalog: McpCatalog, input: ToolInput<'render_cape_frame'>) {
  const { slug, title, width, height, target, ...overrides } = spec.parse(input)
  const { item, render, preview } = entryFor(catalog, slug)
  const meta = item['x-tomo']
  if (!(meta.tomoSupported ?? meta.capeSupported)) throw new Error('Design export unsupported for ' + slug)
  const appearance: AppearanceConfig = { ...DEFAULT_APPEARANCE, ...overrides }
  if (!overrides.look && !meta.looks.includes(appearance.look)) appearance.look = meta.looks[0]
  if (!meta.looks.includes(appearance.look)) throw new Error('Unsupported look for ' + slug)
  const content =
    render?.(appearance, meta.defaultProps ?? {}) ?? catalog.render?.(item, appearance) ?? preview
  if (!content?.fragmentHtml) throw new Error('Missing design preview or renderer for ' + slug)
  const tokens = content.tokens ?? catalog.tokens
  const frame = renderFragmentToCapeFrame(content.fragmentHtml, {
    component: slug,
    title: title ?? item.title,
    version: catalog.index.version,
    props: meta.defaultProps,
    appearance,
    width: width ?? meta.defaultSize.width,
    height: height ?? meta.defaultSize.height,
    baseCss: catalog.baseCss,
    extraCss: content.css,
    stageBackground: content.stageBackground,
    tokens,
  })
  const payload = buildCapeMcpPayload({ target, frame, tokens })
  return { ...frame, appearance, tokens, tokenPatch: payload.setTokens, payload }
}

async function exportDesignArchive(
  catalog: McpCatalog,
  input: ToolInput<'export_tomo_archive'>,
  defaultFormat: DesignArchiveFormat,
) {
  const { name, outputPath, format: requestedFormat, pages } = toolSchemas.export_tomo_archive.parse(input)
  const extFormat: DesignArchiveFormat = /\.tomo$/i.test(outputPath) ? 'tomo' : 'cape'
  if (requestedFormat && requestedFormat !== extFormat) {
    throw new Error(`Archive format "${requestedFormat}" does not match extension of ${outputPath}`)
  }
  const format: DesignArchiveFormat = requestedFormat ?? extFormat ?? defaultFormat
  let frameCount = 0
  let firstTokens: TokenCollection | undefined
  const rendered = pages.map((entry, p) => {
    const page = 'frames' in entry ? entry : { frames: [entry], name: entry.title, background: undefined }
    const frames = page.frames.map((spec) => {
      const frame = renderCapeFrame(catalog, spec)
      firstTokens ??= frame.tokens
      return {
        id: 'frame-' + ++frameCount,
        name: frame.title,
        width: frame.width,
        height: frame.height,
        html: frame.html,
      }
    })
    return {
      id: 'page-' + (p + 1),
      name: page.name ?? 'Page ' + (p + 1),
      background: page.background,
      frames,
    }
  })
  // Project tokens are shared. Every frame also carries its own resolved appearance CSS.
  const pack = format === 'tomo' ? packTomoArchive : packCapeArchive
  const bytes = pack({ name, pages: rendered, tokens: catalog.tokens ?? firstTokens })
  const path = resolve(outputPath)
  await mkdir(dirname(path), { recursive: true })
  await writeFile(path, bytes, { flag: 'wx' })
  const saved = await readFile(path)
  const unpacked = unpackDesignArchive(saved)
  const frames = unpacked.project.pages.flatMap((page) => page.frames)
  if (
    unpacked.format !== format ||
    unpacked.project.name !== name ||
    unpacked.project.pages.length !== pages.length ||
    frames.length !== frameCount ||
    !saved.equals(bytes)
  )
    throw new Error((format === 'tomo' ? 'Tomo' : 'Cape') + ' round trip failed')
  const audits = frames.map((frame) => auditCapeFrameHtml(frame.html))
  return {
    format,
    path,
    byteSize: saved.length,
    pageCount: pages.length,
    frameCount,
    audit: {
      ok: audits.every((audit) => audit.ok),
      warnings: audits.flatMap((audit) => audit.warnings),
      errors: audits.flatMap((audit) => audit.errors),
      dataNameCount: audits.reduce((n, a) => n + a.dataNameCount, 0),
      tokenRefCount: audits.reduce((n, a) => n + a.tokenRefCount, 0),
    },
  }
}

export async function exportTomoArchive(catalog: McpCatalog, input: ToolInput<'export_tomo_archive'>) {
  return exportDesignArchive(catalog, input, 'tomo')
}

export async function exportCapeArchive(catalog: McpCatalog, input: ToolInput<'export_cape_archive'>) {
  return exportDesignArchive(catalog, input, 'cape')
}

export function createToolHandlers(catalog: McpCatalog = createDefaultCatalog()) {
  return {
    search_components: (args: ToolInput<'search_components'>) => searchComponents(catalog, args),
    get_component: (args: ToolInput<'get_component'>) => getComponent(catalog, args),
    get_block: (args: ToolInput<'get_block'>) => getBlock(catalog, args),
    get_template: (args: ToolInput<'get_template'>) => getTemplate(catalog, args),
    get_brand: getBrand,
    install_command: (args: ToolInput<'install_command'>) => installCommand(catalog, args),
    match_screen: (args: ToolInput<'match_screen'>) => matchScreen(catalog, args),
    get_skill: getSkill,
    render_cape_frame: (args: ToolInput<'render_cape_frame'>) => renderCapeFrame(catalog, args),
    export_tomo_archive: (args: ToolInput<'export_tomo_archive'>) => exportTomoArchive(catalog, args),
    export_cape_archive: (args: ToolInput<'export_cape_archive'>) => exportCapeArchive(catalog, args),
  }
}
