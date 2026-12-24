import { createRequire } from 'node:module'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { describe, it, expect } from 'vitest'
import {
  ACCENT_PRESETS,
  LOOK_PRESETS,
  BACKDROP_PRESETS,
  DEFAULT_APPEARANCE,
  GLASS_DEFAULT_STAGE,
  MAX_GLASS_TRANSPARENCY,
  resolveAppearanceVars,
  generateThemeCss,
  buildCapeTokenCollection,
  compileTokensCssBlock,
  normalizeAppearance,
  type TokenCollection,
} from './index.js'

const validatorPath = fileURLToPath(
  new URL('../../../../tomo/packages/document-core/src/tokens.ts', import.meta.url),
)
// The independent UI repository can also be checked out without Tomo beside it.
describe.skipIf(!existsSync(validatorPath))('Tomo document-core interoperability', () => {
  it('passes the original validator for every look, accent and backdrop in both themes', () => {
    const tomo = createRequire(import.meta.url)(validatorPath) as {
      validateTokenCollection: (c: TokenCollection) => { ok: boolean }
      compileTokensCss: (c: TokenCollection, theme: string) => string
    }
    for (const { key: look } of LOOK_PRESETS)
      for (const { key: accent } of ACCENT_PRESETS)
        for (const { key: backdrop } of BACKDROP_PRESETS) {
          const collection = buildCapeTokenCollection({ look, accent, backdrop, mode: 'dark' })
          expect(tomo.validateTokenCollection(collection)).toEqual({ ok: true })
          expect(collection.activeThemeId).toBe('dark')
          if (accent === 'violet')
            for (const theme of ['light', 'dark'])
              expect(compileTokensCssBlock(collection, theme)).toEqual(
                tomo.compileTokensCss(collection, theme),
              )
        }
    expect(
      tomo.validateTokenCollection(
        buildCapeTokenCollection({
          contrast: 'high',
          opaque: true,
          font: 'serif',
          motion: 'reduced',
          size: 'sm',
          radius: 'sharp',
        }),
      ),
    ).toEqual({ ok: true })
  }, 20000)
})
it('keeps semantic aliases live and all axes independent', () => {
  const { vars, dataAttrs, scale, fontFamily } = resolveAppearanceVars({
    ...DEFAULT_APPEARANCE,
    mode: 'dark',
    look: 'standard',
    backdrop: 'plain',
    accent: 'teal',
    size: 'sm',
    font: 'mono',
    contrast: 'high',
    radius: 'sharp',
    motion: 'reduced',
  })
  expect(vars).toMatchObject({
    '--select': '#13a395',
    '--muted-foreground': 'var(--fg-muted)',
    '--fg-muted': '#d4d4d8',
    '--r-card': '9px',
    '--primary': 'var(--select)',
    '--primary-foreground': '#151518',
    '--border': '#56565c',
  })
  expect(dataAttrs).toMatchObject({
    'data-look': 'standard',
    'data-opaque': 'false',
    'data-motion': 'reduced',
  })
  expect(scale).toBe(0.92)
  expect(fontFamily).toContain('PingFang SC')
  expect(normalizeAppearance(JSON.parse('{"mode":"invalid","opaque":"true","unexpected":0}'))).toEqual(
    DEFAULT_APPEARANCE,
  )
  expect(resolveAppearanceVars({ radius: 'round' }).vars['--r-card']).toBe('28px')
})
it('uses tinted wallpapers, opaque fallback and studio reset in the right order', () => {
  expect(resolveAppearanceVars({ look: 'standard', backdrop: 'plain' })).toMatchObject({
    skyCss: '',
    tinted: false,
    vars: { '--canvas': '#f4f4f5' },
  })
  expect(resolveAppearanceVars({ backdrop: 'plain', mode: 'dark' })).toMatchObject({
    skyCss: GLASS_DEFAULT_STAGE.dark,
    tinted: true,
    vars: { '--canvas': 'rgb(10 12 20 / 0.32)' },
  })
  expect(resolveAppearanceVars({ opaque: true }).vars).toMatchObject({
    '--canvas': '#f4f4f5',
    '--surface': '#fff',
    '--material': 'none',
  })
  expect(resolveAppearanceVars({ look: 'studio' }).vars).toMatchObject({
    '--border': 'transparent',
    '--shadow-control': '0 0 #0000',
  })
  expect(resolveAppearanceVars({ look: 'standard', mode: 'light', backdrop: 'dawn' })).toMatchObject({
    skyCss: '',
    tinted: false,
    vars: { '--canvas': '#f4f4f5' },
  })
  expect(resolveAppearanceVars({ look: 'studio', mode: 'light', backdrop: 'dawn' })).toMatchObject({
    skyCss: '',
    tinted: false,
    vars: { '--canvas': '#ececee' },
  })
  expect(resolveAppearanceVars({ look: 'standard', mode: 'dark', backdrop: 'night' })).toMatchObject({
    skyCss: '',
    tinted: false,
    vars: { '--canvas': '#1a1a1a' },
  })
  expect(resolveAppearanceVars({ look: 'studio', mode: 'dark', backdrop: 'night' })).toMatchObject({
    skyCss: '',
    tinted: false,
    vars: { '--canvas': '#141416' },
  })
  expect(generateThemeCss({ accent: 'rose' })).toContain('--select: #db3a6e;')
  expect(JSON.stringify(buildCapeTokenCollection({ backdrop: 'plain', mode: 'dark' }))).not.toMatch(
    /url\(|data:|https?:/,
  )
})
it('applies Glass suggestions per mode and contrast until a custom value is set', () => {
  for (const mode of ['light', 'dark'] as const) {
    for (const contrast of ['default', 'high'] as const) {
      const automatic = mode === 'light' ? (contrast === 'high' ? 22 : 44) : (contrast === 'high' ? 25 : 40)
      for (const transparency of [null, 1, 17, MAX_GLASS_TRANSPARENCY]) {
        const effective = transparency ?? automatic
        const { vars, dataAttrs } = resolveAppearanceVars({ mode, contrast, transparency })
        expect(dataAttrs['data-transparency']).toBe(String(effective))
        expect(vars['--glass-transparency']).toBe(effective + '%')
        for (const token of ['--surface', '--raised'])
          expect(vars[token]).toContain(' / ' + (100 - effective) / 100 + ')')
        expect(vars['--material']).toContain('blur(')
      }
    }
  }
  const custom = normalizeAppearance({ transparency: 17 })
  for (const invalid of [-1, 51, 2.5, Infinity, NaN, '20', {}, true, undefined])
    expect(normalizeAppearance({ transparency: invalid as number }, custom)).toEqual(custom)
  expect(normalizeAppearance({ transparency: null }, custom)).toEqual(DEFAULT_APPEARANCE)
})
it('keeps both solid looks and opacity overrides solid without changing the Glass preference', () => {
  const custom = normalizeAppearance({ transparency: 17 })
  for (const patch of [{ look: 'standard' }, { look: 'studio' }, { opaque: true }, { transparency: 0 }] as const) {
    const { vars, dataAttrs } = resolveAppearanceVars({ ...custom, ...patch })
    expect(dataAttrs['data-transparency']).toBe('0')
    expect(vars).toMatchObject({
      '--material': 'none',
      '--floating-material': 'none',
      '--glass-transparency': '0%',
    })
    expect(vars['--surface']).toMatch(/^#fff(?:fff)?$/)
  }
  expect(resolveAppearanceVars({ transparency: 0 }).dataAttrs['data-opaque']).toBe('true')
  const css = generateThemeCss(custom)
  expect(css).toContain('--surface: rgb(255 255 255 / 0.83);')
  expect(css).toContain('@media (prefers-reduced-transparency: reduce)')
  expect(css).toContain('--glass-transparency: 0%;')
  const tokens = buildCapeTokenCollection(custom)
  expect(compileTokensCssBlock(tokens, 'light')).toContain('--surface: rgb(255 255 255 / 0.83);')
  expect(compileTokensCssBlock(tokens, 'dark')).toContain('--surface: rgb(41 41 41 / 0.83);')
})
it('compiles dotted aliases and rejects injected declarations, cycles and collisions', () => {
  const c: TokenCollection = {
    activeThemeId: '',
    themes: [],
    tokens: [
      { id: 'a', name: 'color.fg', value: '#fff', type: 'color' },
      { id: 'b', name: 'label', value: '{color.fg}', type: 'color' },
    ],
  }
  expect(compileTokensCssBlock(c)).toBe(':root {\n  --color-fg: #fff;\n  --label: #fff;\n}')
  for (const bad of [
    '{b}',
    '{unknown}',
    'url(a)',
    'data:image',
    'x; color:red',
    '/*x*/',
    '!important',
    'rgb(',
    '<style>',
    '\\a',
  ]) {
    c.tokens[0].value = bad
    expect(() => compileTokensCssBlock(c)).toThrow()
  }
  c.tokens[0].value = '#fff'
  c.tokens[1].name = 'color-fg'
  expect(() => compileTokensCssBlock(c)).toThrow()
})
it('ships all preset values and materials in the Tailwind stylesheet', () => {
  const css = readFileSync(new URL('../styles/tomo-ui.css', import.meta.url), 'utf8')
  for (const preset of BACKDROP_PRESETS) {
    expect(css).toContain(`[data-backdrop="${preset.key}"]`)
    if (preset.css) expect(css).toContain(preset.css)
  }
  for (const material of ['canvas', 'regular', 'floating', 'inset', 'control', 'solid'])
    expect(css).toContain('.tomo-surface-' + material)
  for (const value of [
    '@custom-variant dark',
    '@theme inline',
    '@property --fg',
    '--muted-foreground: var(--fg-muted)',
    'prefers-reduced-transparency',
    'prefers-reduced-motion',
    'z-index: 30',
    ".dark[data-look='glass']:not([data-opaque='true']) [data-variant='secondary']",
    ".dark [data-look='glass']:not([data-opaque='true']) [data-variant='secondary']",
    'linear-gradient(180deg, rgb(255 255 255 / 0.16) 0%, rgb(255 255 255 / 0.06) 100%)',
    'backdrop-filter: blur(10px) saturate(160%)',
    '--raised: rgb(50 50 50 / 0.6)',
    'background: var(--raised)',
    'background-color: rgb(0 0 0 / 0.28)',
    'background-color: rgb(68 68 72 / 0.78)',
    'inset 0 0 0 1px rgb(255 255 255 / 0.08)',
  ])
    expect(css).toContain(value)
})

it('matches UI Stacks button shadow and dark primary gradient tokens', () => {
  const lightVars = resolveAppearanceVars({ mode: 'light', look: 'standard' }).vars
  const darkVars = resolveAppearanceVars({ mode: 'dark', look: 'standard' }).vars
  expect(lightVars['--shadow-btn-primary']).toBe(
    'inset 0 1px 2px -0.5px rgb(255 255 255 / 0.12), inset 0 0.5px 0.5px rgb(255 255 255 / 0.22), inset 0 8px 24px -4px rgb(255 255 255 / 0.08), 0 8px 8px -3px rgb(9 1 20 / 0.06), 0 5px 5px -2.5px rgb(9 1 20 / 0.06), 0 3px 3px -1.5px rgb(9 1 20 / 0.06), 0 2px 2px -1px rgb(9 1 20 / 0.06), 0 1px 1px -0.5px rgb(9 1 20 / 0.08), 0 0.5px 0.5px rgb(9 1 20 / 0.1)',
  )
  expect(lightVars['--shadow-btn-secondary']).toBe(
    '0 0 0 1px rgb(0 0 0 / 0.06), 0 8px 8px -3px rgb(0 0 0 / 0.04), 0 3px 3px -1.5px rgb(0 0 0 / 0.04), 0 2px 2px -1px rgb(0 0 0 / 0.03), 0 1px 1px -0.5px rgb(0 0 0 / 0.04), 0 0.5px 0.5px rgb(0 0 0 / 0.04)',
  )
  expect(darkVars['--grad-primary']).toBe(
    'linear-gradient(180deg, #ffffff8c 0%, #fff0 50%, #00000012 100%), linear-gradient(#e9e9ec, #e9e9ec)',
  )
})

it('keeps all five chart colors distinct across looks, modes and accents', () => {
  for (const { key: look } of LOOK_PRESETS)
    for (const mode of ['light', 'dark'] as const)
      for (const { key: accent } of ACCENT_PRESETS) {
        const { vars } = resolveAppearanceVars({ look, mode, accent })
        expect(new Set([1, 2, 3, 4, 5].map((i) => vars['--series-' + i])).size).toBe(5)
      }
})

it('maintains strong contrast between --track-strong and --select across all 36 combinations including dark graphite', () => {
  const parseHex = (hex: string): [number, number, number] => {
    const clean = hex.trim().replace(/^#/, '')
    const full = clean.length === 3 ? clean.replace(/(.)/g, '$1$1') : clean
    expect(full).toMatch(/^[0-9a-f]{6}$/i)
    return [
      parseInt(full.slice(0, 2), 16),
      parseInt(full.slice(2, 4), 16),
      parseInt(full.slice(4, 6), 16),
    ]
  }
  const relLum = ([r, g, b]: [number, number, number]) => {
    const lin = (v: number) => {
      const s = v / 255
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
    }
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b)
  }
  const contrastRatio = (a: string, b: string) => {
    const la = relLum(parseHex(a))
    const lb = relLum(parseHex(b))
    const [hi, lo] = la > lb ? [la, lb] : [lb, la]
    return (hi + 0.05) / (lo + 0.05)
  }

  const darkGraphite = resolveAppearanceVars({ mode: 'dark', accent: 'graphite' }).vars
  expect(darkGraphite['--select']).toBe('#85858f')
  expect(contrastRatio(darkGraphite['--select'], '#ffffff')).toBeGreaterThanOrEqual(3.0)
  expect(contrastRatio(darkGraphite['--select'], darkGraphite['--primary-foreground'])).toBeGreaterThanOrEqual(4.5)

  const css = readFileSync(new URL('../styles/tomo-ui.css', import.meta.url), 'utf8')
  expect(css).toContain(':where(.dark[data-accent="graphite"]) {\n  --select: #85858f;')

  let checked = 0
  for (const { key: look } of LOOK_PRESETS)
    for (const mode of ['light', 'dark'] as const)
      for (const { key: accent } of ACCENT_PRESETS) {
        const { vars } = resolveAppearanceVars({ look, mode, accent })
        const [r1, g1, b1] = parseHex(vars['--track-strong'])
        const [r2, g2, b2] = parseHex(vars['--select'])
        const distance = Math.hypot(r1 - r2, g1 - g2, b1 - b2)
        expect(distance, `${mode}/${look}/${accent}: ${vars['--track-strong']} vs ${vars['--select']}`).toBeGreaterThanOrEqual(60)
        checked++
      }
  expect(checked).toBe(36)
})
