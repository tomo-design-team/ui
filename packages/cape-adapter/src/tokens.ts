// Keep validation in sync with Tomo document-core/tokens.ts, including alias and theme checks.
import type { ProjectToken, TokenCollection } from '@tomo-design/tokens/types'

type Failure = { ok: false; code: string; message: string }
export type TokenResolution =
  | { ok: true; value: string; chain: string[] }
  | { ok: false; code: 'NOT_FOUND' | 'CYCLE_DETECTED'; message: string }
const fail = (code: string, message: string): Failure => ({ ok: false, code, message })

/** Dotted names use the same CSS spelling as their dashed counterparts. */
export function tokenCssName(name: string): string {
  return '--' + name.replace(/^--/, '').replace(/\./g, '-')
}

function findToken(collection: TokenCollection, nameOrId: string): ProjectToken | undefined {
  return collection.tokens.find(
    (token) => token.id === nameOrId || token.name === nameOrId || tokenCssName(token.name) === nameOrId,
  )
}

export function resolveTokenValue(
  collection: TokenCollection,
  nameOrId: string,
  themeId = collection.activeThemeId,
): TokenResolution {
  if (themeId && !collection.themes.some((theme) => theme.id === themeId))
    return { ok: false, code: 'NOT_FOUND', message: 'Theme was not found: ' + themeId }
  const chain: string[] = [],
    visiting = new Set<string>()
  const visit = (reference: string): TokenResolution => {
    const token = findToken(collection, reference)
    if (!token) return { ok: false, code: 'NOT_FOUND', message: 'Token was not found: ' + reference }
    if (visiting.has(token.id))
      return {
        ok: false,
        code: 'CYCLE_DETECTED',
        message: 'Token alias cycle: ' + [...visiting, token.id].join(' → '),
      }
    visiting.add(token.id)
    chain.push(token.id)
    let failure: TokenResolution | undefined
    const raw =
      themeId && token.themes && Object.hasOwn(token.themes, themeId) ? token.themes[themeId] : token.value
    const value = raw.replace(/\{([^{}]+)\}/g, (_, name: string) => {
      const resolved = visit(name.trim())
      if (!resolved.ok) {
        failure = resolved
        return ''
      }
      return resolved.value
    })
    visiting.delete(token.id)
    return failure ?? { ok: true, value, chain }
  }
  return visit(nameOrId)
}

function safeValue(value: unknown): value is string {
  if (typeof value !== 'string' || !value.trim() || /[;<>\u0000-\u001f\u007f]/.test(value)) return false
  // Token values are declarations, never CSS rules, URLs or executable expressions.
  if (
    /\\|\/\*|\*\/|@|!important|url\s*\(|image-set\s*\(|expression\s*\(|(?:https?|javascript|file|data):/i.test(
      value,
    )
  )
    return false
  const literal = value.replace(/\{[^{}]+\}/g, '0')
  if (/[{}]/.test(literal)) return false
  let quote = '',
    depth = 0
  for (const character of literal) {
    if (quote) {
      if (character === quote) quote = ''
    } else if (character === '"' || character === "'") quote = character
    else if (character === '(') depth++
    else if (character === ')' && --depth < 0) return false
  }
  return !quote && depth === 0
}

function typedValue(type: ProjectToken['type'], value: string): boolean {
  if (type === 'color')
    return (
      colorKeywords.has(value.toLowerCase()) ||
      /^(?:#[0-9a-f]{3,4}|#[0-9a-f]{6}|#[0-9a-f]{8}|(?:rgb|rgba|hsl|hsla|hwb|lab|lch|oklab|oklch|color|color-mix|var)\(.+\))$/i.test(
        value,
      )
    )
  if (type === 'number')
    return /^(?:[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?(?:%|px|em|rem|ex|rex|cap|rcap|ch|rch|ic|ric|lh|rlh|vw|vh|vi|vb|vmin|vmax|[sld]v[whib]|[sld]vmin|[sld]vmax|cm|mm|q|in|pt|pc|deg|grad|rad|turn|ms|s|hz|khz|dpi|dpcm|dppx|fr)?|(?:calc|min|max|clamp|var)\(.+\))$/i.test(
      value,
    )
  return true
}
const colorKeywords = new Set(
  'aliceblue antiquewhite aqua aquamarine azure beige bisque black blanchedalmond blue blueviolet brown burlywood cadetblue chartreuse chocolate coral cornflowerblue cornsilk crimson cyan darkblue darkcyan darkgoldenrod darkgray darkgreen darkgrey darkkhaki darkmagenta darkolivegreen darkorange darkorchid darkred darksalmon darkseagreen darkslateblue darkslategray darkslategrey darkturquoise darkviolet deeppink deepskyblue dimgray dimgrey dodgerblue firebrick floralwhite forestgreen fuchsia gainsboro ghostwhite gold goldenrod gray green greenyellow grey honeydew hotpink indianred indigo ivory khaki lavender lavenderblush lawngreen lemonchiffon lightblue lightcoral lightcyan lightgoldenrodyellow lightgray lightgreen lightgrey lightpink lightsalmon lightseagreen lightskyblue lightslategray lightslategrey lightsteelblue lightyellow lime limegreen linen magenta maroon mediumaquamarine mediumblue mediumorchid mediumpurple mediumseagreen mediumslateblue mediumspringgreen mediumturquoise mediumvioletred midnightblue mintcream mistyrose moccasin navajowhite navy oldlace olive olivedrab orange orangered orchid palegoldenrod palegreen paleturquoise palevioletred papayawhip peachpuff peru pink plum powderblue purple rebeccapurple red rosybrown royalblue saddlebrown salmon sandybrown seagreen seashell sienna silver skyblue slateblue slategray slategrey snow springgreen steelblue tan teal thistle tomato turquoise violet wheat white whitesmoke yellow yellowgreen transparent currentcolor inherit initial unset revert revert-layer'.split(
    ' ',
  ),
)

/** Runtime validation is shared by the local MCP replacement and batch paths. */
export function validateTokenCollection(collection: TokenCollection): { ok: true } | Failure {
  if (
    !collection ||
    typeof collection !== 'object' ||
    !Array.isArray(collection.tokens) ||
    !Array.isArray(collection.themes) ||
    typeof collection.activeThemeId !== 'string'
  )
    return fail('INVALID_COLLECTION', 'Invalid token collection')
  const ids = new Set<string>(),
    names = new Set<string>(),
    themeIds = new Set<string>(),
    themeNames = new Set<string>()
  for (const theme of collection.themes) {
    if (
      !theme ||
      typeof theme.id !== 'string' ||
      !theme.id ||
      typeof theme.name !== 'string' ||
      !theme.name.trim()
    )
      return fail('INVALID_THEME', 'Theme id and name are required')
    if (themeIds.has(theme.id) || themeNames.has(theme.name))
      return fail('DUPLICATE_THEME', 'Duplicate theme id or name')
    themeIds.add(theme.id)
    themeNames.add(theme.name)
  }
  if (collection.activeThemeId && !themeIds.has(collection.activeThemeId))
    return fail('NOT_FOUND', 'Active theme was not found')
  for (const token of collection.tokens) {
    if (
      !token ||
      typeof token.id !== 'string' ||
      !token.id ||
      typeof token.name !== 'string' ||
      !/^(?:--)?[a-zA-Z_][\w.-]*$/.test(token.name) ||
      !['color', 'number', 'font', 'string'].includes(token.type) ||
      (token.group !== undefined && typeof token.group !== 'string')
    )
      return fail('INVALID_TOKEN', 'Invalid token id, name, group or type')
    const css = tokenCssName(token.name)
    if (ids.has(token.id) || names.has(css))
      return fail('DUPLICATE_TOKEN', 'Duplicate token id or CSS name: ' + token.name)
    ids.add(token.id)
    names.add(css)
    if (!safeValue(token.value)) return fail('INVALID_VALUE', 'Invalid token value: ' + token.name)
    if (token.themes !== undefined) {
      if (!token.themes || typeof token.themes !== 'object' || Array.isArray(token.themes))
        return fail('INVALID_VALUE', 'Invalid theme overrides')
      for (const [theme, value] of Object.entries(token.themes)) {
        if (!themeIds.has(theme)) return fail('NOT_FOUND', 'Override theme was not found: ' + theme)
        if (!safeValue(value)) return fail('INVALID_VALUE', 'Invalid theme value: ' + token.name)
      }
    }
  }
  // IDs, authored names and CSS names must identify exactly one token.
  const references = new Map<string, string>()
  for (const token of collection.tokens)
    for (const ref of [token.id, token.name, tokenCssName(token.name)]) {
      if (references.has(ref) && references.get(ref) !== token.id)
        return fail('DUPLICATE_TOKEN', 'Ambiguous token reference: ' + ref)
      references.set(ref, token.id)
    }
  for (const theme of ['', ...themeIds])
    for (const token of collection.tokens) {
      const resolved = resolveTokenValue(collection, token.id, theme)
      if (!resolved.ok) return resolved
      if (!safeValue(resolved.value) || !typedValue(token.type, resolved.value.trim()))
        return fail('INVALID_VALUE', 'Invalid resolved value: ' + token.name)
    }
  return { ok: true }
}

export function compileTokensCss(collection: TokenCollection, themeId = collection.activeThemeId): string {
  const valid = validateTokenCollection(collection)
  if (!valid.ok) throw new TypeError(valid.message)
  const declarations = collection.tokens.map((token) => {
    const resolved = resolveTokenValue(collection, token.id, themeId)
    if (!resolved.ok) throw new TypeError(resolved.message)
    return `  ${tokenCssName(token.name)}: ${resolved.value};`
  })
  return ':root {\n' + declarations.join('\n') + '\n}'
}

export function assertCapeTokens(tokens: TokenCollection): void {
  const check = validateTokenCollection(tokens)
  if (!check.ok) throw new Error('Invalid design tokens: ' + check.message)
}
