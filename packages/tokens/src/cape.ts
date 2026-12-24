import { normalizeAppearance, resolveAppearanceVars } from './appearance.js'
import type { AppearanceConfig, ProjectToken, TokenCollection, TokenType } from './types.js'

function tokenType(name: string, value: string): TokenType {
  if (name === 'tomo-font') return 'font'
  if (/^(?:#|rgb\(|transparent$|var\(--)/.test(value)) return 'color'
  if (/^\d+(?:\.\d+)?(?:px|%)?$/.test(value)) return 'number'
  return 'string'
}
/** Wallpaper is a presentation layer. In particular the dark glass noise SVG is not a token. */
export function buildCapeTokenCollection(input: Partial<AppearanceConfig> = {}): TokenCollection {
  const config = normalizeAppearance(input)
  const light = resolveAppearanceVars({ ...config, mode: 'light' }).vars
  const dark = resolveAppearanceVars({ ...config, mode: 'dark' }).vars
  const tokens = Object.entries(light).map(([key, value]) => {
    const name = key.slice(2),
      type = tokenType(name, value)
    return {
      id: 'tomo:' + name,
      name,
      type,
      group: name.startsWith('shadow-') ? 'shadow' : name.startsWith('r-') ? 'radius' : type,
      value,
      ...(value === dark[key] ? {} : { themes: { dark: dark[key] } }),
    }
  })
  return {
    activeThemeId: config.mode,
    themes: [
      { id: 'light', name: 'Light' },
      { id: 'dark', name: 'Dark' },
    ],
    tokens,
  }
}
const cssName = (name: string) => '--' + name.replace(/^--/, '').replaceAll('.', '-')
function checkValue(value: string) {
  if (
    !value.trim() ||
    /[;<>\x00-\x1f\x7f\\@{}]|\/\*|\*\/|!\s*important|(?:url|image-set|expression)\s*\(|(?:https?|javascript|file|data):/i.test(
      value,
    )
  )
    throw new TypeError('Unsafe CSS token value')
  let quote = '',
    depth = 0
  for (const c of value) {
    if (quote) {
      if (c === quote) quote = ''
    } else if (c === '"' || c === "'") quote = c
    else if (c === '(') depth++
    else if (c === ')' && --depth < 0) throw new TypeError('Unbalanced CSS token')
  }
  if (quote || depth) throw new TypeError('Unbalanced CSS token')
}
export function compileTokensCssBlock(
  collection: TokenCollection,
  themeId = collection.activeThemeId,
): string {
  if (themeId && !collection.themes.some((t) => t.id === themeId)) throw new TypeError('Unknown theme')
  const refs = new Map<string, ProjectToken>()
  for (const token of collection.tokens) {
    if (!/^(?:--)?[a-zA-Z_][\w.-]*$/.test(token.name)) throw new TypeError('Invalid token name')
    for (const ref of new Set([token.name, token.id, cssName(token.name)])) {
      if (refs.has(ref)) throw new TypeError('Ambiguous token reference')
      refs.set(ref, token)
    }
  }
  const active = new Set<ProjectToken>(),
    resolved = new Map<ProjectToken, string>()
  function visit(token?: ProjectToken): string {
    if (!token || active.has(token)) throw new TypeError('Missing or cyclic token reference')
    if (resolved.has(token)) return resolved.get(token)!
    active.add(token)
    const raw =
      themeId && token.themes && Object.hasOwn(token.themes, themeId) ? token.themes[themeId] : token.value
    const value = raw.replace(/\{([^{}]+)\}/g, (_, ref: string) => visit(refs.get(ref.trim())))
    checkValue(value)
    active.delete(token)
    resolved.set(token, value)
    return value
  }
  return ':root {\n' + collection.tokens.map((t) => `  ${cssName(t.name)}: ${visit(t)};`).join('\n') + '\n}'
}
