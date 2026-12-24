import { DEFAULT_APPEARANCE } from '@tomo-design/tokens/types'
import { compileTokensCss } from './tokens.js'
import type {
  CapeComponentMeta,
  CapeFrameRenderOptions,
  CapeHtmlAuditResult,
  RenderedCapeFrame,
} from './types.js'

export function escapeAttribute(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

// Scan whole quoted attributes so text like title='a > b data-name="x"' stays intact.
const tagPattern = /<!--[\s\S]*?-->|<[a-z][\w:.-]*(?:[^"'<>]|"[^"]*"|'[^']*')*>/gi
const attrPattern = /[\s/]+([^\s=/>]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g

export function injectRootMetadata(fragmentHtml: string, meta: CapeComponentMeta): string {
  let match: RegExpExecArray | undefined
  for (const tag of fragmentHtml.matchAll(tagPattern)) {
    if (tag[0].startsWith('<!--')) continue
    match = tag
    break
  }
  if (!match) throw new Error('Design fragment requires a root element')
  const attrs = {
    'data-tomo-component': meta.component,
    'data-tomo-version': meta.version,
    'data-tomo-look': meta.look,
    'data-tomo-mode': meta.mode,
    'data-tomo-props': JSON.stringify(meta.props ?? {}),
  }
  const extra = Object.entries(attrs)
    .map(([key, value]) => ' ' + key + '="' + escapeAttribute(value) + '"')
    .join('')
  const tag = match[0]
    .replace(attrPattern, (raw, name: string) => (Object.hasOwn(attrs, name.toLowerCase()) ? '' : raw))
    .replace(/\s*(\/?>)$/, (_, end) => extra + end)
  return fragmentHtml.slice(0, match.index) + tag + fragmentHtml.slice(match.index + match[0].length)
}

function decodeAttribute(value: string): string {
  return value
    .replace(/&#(?:x([\da-f]+)|(\d+));?/gi, (_, hex, dec) => {
      const code = parseInt(hex ?? dec, hex ? 16 : 10)
      return code <= 0x10ffff ? String.fromCodePoint(code) : '�'
    })
    .replace(/&colon;/gi, ':')
    .replace(/&(?:tab|newline);/gi, '')
}

function localResource(value: string) {
  return /^(?:$|#|data:image\/(?:png|gif|webp|jpe?g|avif|svg\+xml)[;,])/i.test(value.trim())
}

/** Export preflight for static markup. Imported documents must still use a sandboxed viewer. */
export function auditCapeFrameHtml(html: string): CapeHtmlAuditResult {
  const errors: string[] = [],
    warnings: string[] = []
  const hasScript = /<\s*script\b/i.test(html)
  let hasExternalResource = false,
    unsafe = false,
    dataNameCount = 0
  function auditCss(input: string) {
    const css = input
      .replace(/\/\*[\s\S]*?\*\//g, '')
      .replace(/\\([\da-f]{1,6})\s?|\\(.)/gi, (_, hex, char) =>
        hex ? String.fromCodePoint(Math.min(0x10ffff, parseInt(hex, 16))) : char,
      )
    if (/@import\b|image-set\s*\(/i.test(css)) hasExternalResource = true
    if (/expression\s*\(|javascript\s*:/i.test(css)) unsafe = true
    for (const m of css.matchAll(/url\s*\(\s*["']?([^"')]+)/gi))
      if (!localResource(m[1])) hasExternalResource = true
  }
  for (const [tag] of html.matchAll(tagPattern)) {
    if (tag.startsWith('<!--')) continue
    if (/^<(?:iframe|object|embed|base|applet|foreignObject|animate|set)\b/i.test(tag)) unsafe = true
    for (const [, raw, double, single, bare] of tag.matchAll(attrPattern)) {
      const name = raw.toLowerCase(),
        value = decodeAttribute(double ?? single ?? bare ?? '')
      if (name === 'srcset' && /(?:https?:)?\/\//i.test(value)) hasExternalResource = true
      if (name === 'data-name' && value.trim()) dataNameCount++
      if (/^on|^(?:srcdoc|http-equiv|formaction)$/i.test(name)) unsafe = true
      if (/^(?:src|href|xlink:href|poster|action|background|srcset)$/i.test(name) && !localResource(value))
        hasExternalResource = true
      if (name === 'style' || (/url\s*\(/i.test(value) && !name.startsWith('data-'))) auditCss(value)
    }
  }
  for (const [, css] of html.matchAll(/<style\b[^>]*>([\s\S]*?)(?:<\/style\s*>|$)/gi)) auditCss(css)
  if (/url\s*\(\s*["']?\s*(?:https?:)?\/\//i.test(html)) hasExternalResource = true
  const tokenRefCount = html.match(/\bvar\s*\(\s*--[\w-]+/gi)?.length ?? 0
  if (hasScript) errors.push('Scripts are not allowed')
  if (unsafe) errors.push('Unsafe active content or event handler')
  if (hasExternalResource) errors.push('External resources are not allowed')
  if (!dataNameCount) warnings.push('Add data-name to editable layers')
  if (!tokenRefCount) warnings.push('No CSS token references')
  return {
    ok: !errors.length,
    errors,
    warnings,
    dataNameCount,
    tokenRefCount,
    hasScript,
    hasExternalResource,
  }
}

export function assertSafeHtml(html: string) {
  const audit = auditCapeFrameHtml(html)
  if (!audit.ok) throw new Error(audit.errors.join(', '))
  return audit
}

export function frameDimension(value: number) {
  if (!Number.isFinite(value) || value < 0.000001 || value > Number.MAX_SAFE_INTEGER)
    throw new Error('Invalid frame dimension')
  return value
}

export type StandaloneCapeOptions = Omit<CapeFrameRenderOptions, 'component'> & {
  fragmentHtml: string
  css?: string
  look?: CapeComponentMeta['look']
  mode?: CapeComponentMeta['mode']
}

export function buildStandaloneCapeDocument(params: StandaloneCapeOptions): { html: string; css: string } {
  const { fragmentHtml, title, width = 1024, height = 768, tokens, stageBackground } = params
  const appearance = { ...DEFAULT_APPEARANCE, ...params.appearance }
  const look = params.look ?? appearance.look,
    mode = params.mode ?? appearance.mode
  const css = [
    params.baseCss,
    tokens && compileTokensCss(tokens),
    params.css,
    params.extraCss,
    stageBackground && 'body{background:' + stageBackground + '}',
  ]
    .filter(Boolean)
    .join('\n')
  if (/<\/style\b/i.test(css)) throw new Error('Invalid frame stylesheet')
  const html =
    '<!doctype html><html' +
    (params.lang ? ' lang="' + escapeAttribute(params.lang) + '"' : '') +
    '><head><meta charset="utf-8"><title>' +
    escapeAttribute(title) +
    '</title><style>' +
    css +
    '</style></head><body data-look="' +
    escapeAttribute(look) +
    '" data-mode="' +
    escapeAttribute(mode) +
    '" style="margin:0;width:' +
    frameDimension(width) +
    'px;min-height:' +
    frameDimension(height) +
    'px">' +
    fragmentHtml +
    '</body></html>'
  assertSafeHtml(html)
  return { html, css }
}

export function renderFragmentToCapeFrame(
  fragment: string,
  options: CapeFrameRenderOptions,
): RenderedCapeFrame {
  const { component, title, width = 1024, height = 768, version = '0.1.0', props, id = component } = options
  const { look, mode } = { ...DEFAULT_APPEARANCE, ...options.appearance }
  const meta = { component, version, props, look, mode }
  const fragmentHtml = injectRootMetadata(fragment, meta)
  const { html, css } = buildStandaloneCapeDocument({ ...options, fragmentHtml })
  return { id, title, width, height, html, css, fragmentHtml, meta, audit: auditCapeFrameHtml(html) }
}
