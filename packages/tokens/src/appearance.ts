import { DEFAULT_APPEARANCE, MAX_GLASS_TRANSPARENCY, type AppearanceConfig, type ResolvedAppearance } from './types.js'
import {
  ACCENT_PRESETS,
  BACKDROP_PRESETS,
  CONTRAST_PRESETS,
  FONT_PRESETS,
  GLASS_DEFAULT_STAGE,
  LOOK_PRESETS,
  MOTION_PRESETS,
  RADIUS_PRESETS,
  SIZE_PRESETS,
} from './presets.js'
import { accentVars, base, glass, studio, studioReset, high, radii, recommendedGlassTransparency, opaque } from './palette.js'
export { recommendedGlassTransparency }

const choices = {
  look: LOOK_PRESETS,
  mode: [{ key: 'light' }, { key: 'dark' }],
  accent: ACCENT_PRESETS,
  backdrop: BACKDROP_PRESETS,
  size: SIZE_PRESETS,
  radius: RADIUS_PRESETS,
  font: FONT_PRESETS,
  contrast: CONTRAST_PRESETS,
  motion: MOTION_PRESETS,
}
/** Ignore unknown keys and invalid values from stored preferences. */
export function normalizeAppearance(
  input: Partial<AppearanceConfig> = {},
  fallback = DEFAULT_APPEARANCE,
): AppearanceConfig {
  const result = { ...fallback }
  for (const key of Object.keys(choices) as (keyof typeof choices)[]) {
    const value = input?.[key]
    if (choices[key].some((option) => option.key === value)) Object.assign(result, { [key]: value })
  }
  if (typeof input?.opaque === 'boolean') result.opaque = input.opaque
  const value = input?.transparency
  if (value === null || (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= MAX_GLASS_TRANSPARENCY))
    result.transparency = value
  return result
}
export function glassTransparency({ look, mode, contrast, opaque, transparency }: AppearanceConfig) {
  if (look !== 'glass' || opaque) return 0
  return transparency ?? recommendedGlassTransparency(mode, contrast)
}
export function resolveAppearanceVars(input: Partial<AppearanceConfig> = {}): ResolvedAppearance {
  const config = normalizeAppearance(input)
  const { mode, look, ...axes } = config
  const transparency = glassTransparency(config)
  const solid = axes.opaque || (look === 'glass' && transparency === 0)
  const skyCss =
    look === 'glass'
      ? BACKDROP_PRESETS.find((p) => p.key === axes.backdrop)!.css || GLASS_DEFAULT_STAGE[mode]
      : ''
  const tinted = skyCss !== ''
  const scale = SIZE_PRESETS.find((p) => p.key === axes.size)!.scale
  const fontFamily = FONT_PRESETS.find((p) => p.key === axes.font)!.family
  const vars = {
    ...base[mode],
    ...radii(axes.radius),
    ...(look === 'glass' ? glass(mode, transparency) : {}),
    ...(solid ? opaque(mode) : {}),
    ...(look === 'studio' ? studio[mode] : {}),
    ...(look === 'studio' ? studioReset : {}),
    ...accentVars(mode, ACCENT_PRESETS.find((p) => p.key === axes.accent)?.[mode]),
    ...(axes.contrast === 'high' ? high[mode] : {}),
    '--tomo-scale': String(scale),
    '--tomo-font': fontFamily,
    '--tomo-motion': axes.motion === 'reduced' ? '0' : '1',
  }
  const dataAttrs = Object.fromEntries(
    Object.entries({ look, ...axes, opaque: solid, transparency }).map(([k, v]) => ['data-' + k, String(v)]),
  )
  return { vars, skyCss, tinted, scale, fontFamily, dataAttrs }
}
export function generateThemeCss(input: Partial<AppearanceConfig> = {}): string {
  const config = normalizeAppearance(input)
  const { vars, skyCss } = resolveAppearanceVars(config)
  const declarations = Object.entries({ ...vars, '--tomo-stage': skyCss || 'none' })
    .map(([k, v]) => `  ${k}: ${v};`)
    .join('\n')
  const root = `:root {\n  color-scheme: ${config.mode};\n${declarations}\n}`
  if (!glassTransparency(config)) return root
  const fallback = { ...opaque(config.mode), ...(config.contrast === 'high' ? high[config.mode] : {}) }
  const reduced = Object.entries(fallback).map(([k, v]) => `    ${k}: ${v};`).join('\n')
  return `${root}\n@media (prefers-reduced-transparency: reduce) {\n  :root {\n${reduced}\n  }\n}`
}
