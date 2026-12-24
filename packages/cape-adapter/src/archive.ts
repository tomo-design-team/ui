import type { TokenCollection } from '@tomo-design/tokens/types'
import type {
  CapeArchiveBuildOptions,
  CapeArchiveUnpacked,
  CapeFrameSpec,
  DesignArchiveFormat,
  DesignArchiveUnpacked,
  TomoArchiveUnpacked,
} from './types.js'
import { assertSafeHtml, buildStandaloneCapeDocument, frameDimension } from './audit.js'
import { assertCapeTokens } from './tokens.js'
import { readZip, safePath, writeZip } from './zip.js'

const encoder = new TextEncoder()
const decoder = new TextDecoder('utf-8', { fatal: true })
const json = (data: unknown) => encoder.encode(JSON.stringify(data))
function text(input: unknown): string {
  if (typeof input !== 'string' || !input.trim()) throw new Error('Invalid archive manifest string')
  return input
}
function coordinate(value: number) {
  if (!Number.isFinite(value)) throw new Error('Invalid frame geometry')
  return value
}
function uniqueId(ids: Set<string>, id: string) {
  if (ids.has(text(id))) throw new Error('Duplicate document id')
  ids.add(id)
  return id
}

const bodyPattern = /<body\b((?:[^<>"']|"[^"]*"|'[^']*')*)>/i
const stylePattern = /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i
function bodyStyle(attrs: string) {
  const match = attrs.match(stylePattern)
  return match?.[1] ?? match?.[2] ?? match?.[3] ?? ''
}
function frameHtml(frame: CapeFrameSpec) {
  const { name, width, height, css } = frame
  // A commented example body must not capture the actual viewport dimensions.
  let html = frame.html.replace(/<!--[\s\S]*?-->/g, (comment) => (/<body\b/i.test(comment) ? '' : comment))
  if (!bodyPattern.test(html))
    return buildStandaloneCapeDocument({ title: name, width, height, css, fragmentHtml: html }).html
  if (css && !html.includes(css)) {
    if (/<\/style\b/i.test(css)) throw new Error('Invalid frame stylesheet')
    const style = '<style>' + css + '</style>'
    html = /<\/head\s*>/i.test(html)
      ? html.replace(/<\/head\s*>/i, () => style + '</head>')
      : html.replace(bodyPattern, (body) => '<head>' + style + '</head>' + body)
  }
  html = html.replace(bodyPattern, (_, attrs: string) => {
    const css = bodyStyle(attrs)
      .replace(/(?:^|;)\s*(?:width|min-height)\s*:[^;]*/gi, '')
      .trim()
      .replace(/;+$/, '')
    return (
      '<body' +
      attrs.replace(stylePattern, '') +
      ' style="' +
      (css ? css.replaceAll('"', '&quot;') + ';' : '') +
      'width:' +
      width +
      'px;min-height:' +
      height +
      'px">'
    )
  })
  assertSafeHtml(html)
  return html
}

function packArchive(format: DesignArchiveFormat, options: CapeArchiveBuildOptions): Uint8Array {
  const entries = new Map<string, Uint8Array>(),
    pageIds = new Set<string>(),
    frameIds = new Set<string>()
  entries.set(format + '.json', json({ format: 1, app: options.app ?? 'Tomo' }))
  const pages = options.pages.map((page, p) => {
    let nextX = 0
    const frames = page.frames.map((frame, f) => {
      const file = 'page-' + (p + 1) + '/frame-' + (f + 1) + '/index.html'
      const width = frameDimension(frame.width),
        x = coordinate(frame.x === undefined ? nextX : frame.x)
      frameDimension(frame.height)
      nextX = Math.max(nextX, x + width + 120)
      entries.set(file, encoder.encode(frameHtml(frame)))
      if (frame.previewPng) entries.set(file.replace(/index.html$/, 'shot.png'), frame.previewPng)
      return {
        id: uniqueId(frameIds, frame.id),
        name: text(frame.name),
        file,
        width,
        x,
        y: coordinate(frame.y === undefined ? 0 : frame.y),
      }
    })
    return {
      id: uniqueId(pageIds, page.id),
      name: text(page.name),
      background: page.background ?? '#f5f5f5',
      themeId: page.themeId,
      icon: page.icon,
      frames,
    }
  })
  entries.set('project.json', json({ name: text(options.name), pages }))
  if (options.tokens !== undefined) {
    assertCapeTokens(options.tokens)
    entries.set('tokens.json', json(options.tokens))
  }
  if (options.coverPng) entries.set('preview.png', options.coverPng)
  return writeZip(entries)
}

export function packCapeArchive(options: CapeArchiveBuildOptions): Uint8Array {
  return packArchive(options.format ?? 'cape', options)
}

export function packTomoArchive(options: CapeArchiveBuildOptions): Uint8Array {
  return packArchive('tomo', options)
}

function unpackArchive(bytes: Uint8Array, required?: DesignArchiveFormat): DesignArchiveUnpacked {
  const entries = readZip(bytes)
  const format: DesignArchiveFormat = required ?? (entries.has('tomo.json') ? 'tomo' : 'cape')
  const label = format === 'tomo' ? 'Tomo' : 'Cape'
  const read = (path: string) => {
    const entry = entries.get(safePath(path))
    if (!entry) throw new Error('Missing ' + label + ' entry: ' + path)
    return decoder.decode(entry)
  }
  if (!required && !entries.has('tomo.json') && !entries.has('cape.json'))
    throw new Error('Missing archive manifest: tomo.json or cape.json')
  const meta = JSON.parse(read(format + '.json'))
  if (meta?.format !== 1) throw new Error('Unsupported ' + label + ' format')
  if (!required && format === 'tomo' && entries.has('cape.json')) {
    if (JSON.parse(read('cape.json'))?.format !== 1) throw new Error('Unsupported Cape format')
  }
  const project = JSON.parse(read('project.json')) as CapeArchiveUnpacked['project']
  if (!Array.isArray(project?.pages)) throw new Error('Missing ' + label + ' pages')
  const previews: Record<string, Uint8Array> = Object.create(null)
  const pageIds = new Set<string>(),
    frameIds = new Set<string>()
  const pages = project.pages.map((page) => {
    if (!Array.isArray(page?.frames)) throw new Error('Missing ' + label + ' frames')
    let nextX = 0
    const frames = page.frames.map((frame) => {
      const file = safePath(text(frame.file))
      if (!file.endsWith('/index.html')) throw new Error('Invalid ' + label + ' frame path')
      const html = read(file),
        width = frameDimension(frame.width)
      const attrs = html.replace(/<!--[\s\S]*?-->/g, '').match(bodyPattern)?.[1] ?? ''
      const heights = [
        ...bodyStyle(attrs).matchAll(
          /(?:^|;)\s*min-height\s*:\s*(\d+(?:\.\d+)?)px\s*(?:!important\s*)?(?=;|$)/gi,
        ),
      ]
      const height = coordinate(Number(heights.at(-1)?.[1] ?? 0))
      const shot = entries.get(file.replace(/index.html$/, 'shot.png'))
      const id = uniqueId(frameIds, frame.id)
      if (shot) previews[id] = shot
      const x = coordinate(frame.x === undefined ? nextX : frame.x),
        y = coordinate(frame.y === undefined ? 0 : frame.y)
      nextX = Math.max(nextX, x + width + 120)
      return { id, name: text(frame.name), file, width, height, x, y, html }
    })
    return {
      id: uniqueId(pageIds, page.id),
      name: text(page.name),
      background: typeof page.background === 'string' ? page.background : '#f5f5f5',
      ...(typeof page.themeId === 'string' && page.themeId ? { themeId: page.themeId } : {}),
      frames,
    }
  })
  const tokens: TokenCollection | undefined = entries.has('tokens.json')
    ? JSON.parse(read('tokens.json'))
    : undefined
  if (tokens !== undefined) assertCapeTokens(tokens)
  return {
    format,
    meta,
    project: { name: text(project.name), pages },
    tokens,
    previews,
    coverPng: entries.get('preview.png'),
  }
}

/** Returns the original HTML for inspection. Never execute imported HTML. */
export function unpackCapeArchive(bytes: Uint8Array): CapeArchiveUnpacked {
  const { meta: capeMeta, format: _format, ...content } = unpackArchive(bytes, 'cape')
  return { capeMeta, ...content }
}

/** Returns the original HTML for inspection. Never execute imported HTML. */
export function unpackTomoArchive(bytes: Uint8Array): TomoArchiveUnpacked {
  const { meta: tomoMeta, format: _format, ...content } = unpackArchive(bytes, 'tomo')
  return { tomoMeta, ...content }
}

/** Auto-detects .tomo (preferred when both manifests exist) or .cape archives. */
export function unpackDesignArchive(bytes: Uint8Array): DesignArchiveUnpacked {
  return unpackArchive(bytes)
}
