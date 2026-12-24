import type { ColorMode, ContrastPreset, RadiusPreset } from './types.js'
export type Vars = Record<string, string>
export const aliases: Vars = {
  '--background': 'var(--canvas)',
  '--foreground': 'var(--fg)',
  '--card': 'var(--surface)',
  '--card-foreground': 'var(--fg)',
  '--popover': 'var(--raised)',
  '--popover-foreground': 'var(--fg)',
  '--primary': 'var(--select)',
  '--primary-foreground': '#ffffff',
  '--secondary': 'var(--subtle)',
  '--secondary-foreground': 'var(--fg)',
  '--muted-foreground': 'var(--fg-muted)',
  '--accent': 'var(--select-soft)',
  '--accent-foreground': 'var(--select-text)',
  '--destructive': 'var(--danger-solid)',
  '--destructive-foreground': '#ffffff',
  '--input': 'var(--border)',
  '--ring': 'var(--select)',
}
export function radii(radius: RadiusPreset): Vars {
  const factor = radius === 'sharp' ? 0.45 : radius === 'round' ? 1.4 : 1
  return Object.fromEntries(
    Object.entries({ item: 12, control: 14, panel: 16, prompt: 20, card: 20, frame: 24 }).map(([key, n]) => [
      '--r-' + key,
      Math.max(4, Math.round(factor * n)) + 'px',
    ]),
  )
}
const light: Vars = {
  ...aliases,
  '--bg': '#fff',
  '--canvas': '#f4f4f5',
  '--surface': '#fff',
  '--raised': '#fff',
  '--subtle': '#f4f4f5',
  '--muted': '#eaeaec',
  '--track': '#e4e4e7',
  '--track-strong': '#d4d4d8',
  '--border': '#e4e4e7',
  '--border-soft': '#00000014',
  '--edge': '#0000000f',
  '--fg': '#18181b',
  '--fg-muted': '#535358',
  '--fg-subtle': '#67676c',
  '--inverse': '#2b2b30',
  '--inverse-fg': '#fff',
  '--select': '#1e6af1',
  '--select-soft': '#eef5ff',
  '--select-text': '#1a52d2',
  '--select-line': '#1a52d233',
  '--success': '#12a150',
  '--success-soft': '#12a1501a',
  '--success-text': '#0d7a3d',
  '--warning': '#c27803',
  '--warning-soft': '#c278031a',
  '--warning-text': '#946200',
  '--danger': '#e5484d',
  '--danger-soft': '#e5484d1a',
  '--danger-text': '#c42f35',
  '--danger-solid': '#dd2631',
  '--series-1': '#1e6af1',
  '--series-2': '#0f9488',
  '--series-3': '#697385',
  '--series-4': '#e5620f',
  '--series-5': '#db3a6e',
  '--feature': '#1e1e22',
  '--on-feature': '#fff',
  '--scrim': 'rgb(0 0 0 / 0.4)',
  '--grad-primary': 'linear-gradient(180deg, #2b2b30 0%, #2b2b30 100%)',
  '--shadow-card': '0 0 0 1px #0000001d, 0 1px 2px #0000000d, 0 4px 12px #0000000d, 0 12px 24px #0000000d',
  '--shadow-control': '0 0 0 1px var(--border)',
  '--shadow-hairline': '0 0 0 1px var(--edge)',
  '--shadow-btn-secondary':
    '0 0 0 1px rgb(0 0 0 / 0.06), 0 8px 8px -3px rgb(0 0 0 / 0.04), 0 3px 3px -1.5px rgb(0 0 0 / 0.04), 0 2px 2px -1px rgb(0 0 0 / 0.03), 0 1px 1px -0.5px rgb(0 0 0 / 0.04), 0 0.5px 0.5px rgb(0 0 0 / 0.04)',
  '--shadow-btn-primary':
    'inset 0 1px 2px -0.5px rgb(255 255 255 / 0.12), inset 0 0.5px 0.5px rgb(255 255 255 / 0.22), inset 0 8px 24px -4px rgb(255 255 255 / 0.08), 0 8px 8px -3px rgb(9 1 20 / 0.06), 0 5px 5px -2.5px rgb(9 1 20 / 0.06), 0 3px 3px -1.5px rgb(9 1 20 / 0.06), 0 2px 2px -1px rgb(9 1 20 / 0.06), 0 1px 1px -0.5px rgb(9 1 20 / 0.08), 0 0.5px 0.5px rgb(9 1 20 / 0.1)',
  '--shadow-overlay':
    '0 0 0 1px var(--edge), 0 1px 1px rgb(0 0 0 / 0.06), 0 3px 3px rgb(0 0 0 / 0.06), 0 6px 6px rgb(0 0 0 / 0.06), 0 12px 12px rgb(0 0 0 / 0.06), 0 24px 24px rgb(0 0 0 / 0.04), 0 16px 48px rgb(0 0 0 / 0.12)',
  '--glass-inset': 'var(--subtle)',
  '--glass-line': 'var(--border-soft)',
  '--glass-blur': '24px',
  '--glass-pop-blur': '8px',
  '--glass-saturate': '160%',
  '--glass-transparency': '0%',
  '--solid': '#fff',
  '--material': 'none',
  '--floating-material': 'none',
}
const dark: Vars = {
  ...light,
  '--bg': '#1a1a1a',
  '--canvas': '#1a1a1a',
  '--surface': '#292929',
  '--raised': '#333',
  '--subtle': '#1f1f1f',
  '--muted': '#333',
  '--track': '#3b3b3b',
  '--track-strong': '#484848',
  '--border': '#3a3a3a',
  '--border-soft': '#ffffff14',
  '--edge': '#ffffff14',
  '--fg': '#ededed',
  '--fg-muted': '#aaaaaf',
  '--fg-subtle': '#929292',
  '--inverse': '#e9e9ec',
  '--inverse-fg': '#0a0a0a',
  '--select': '#216ef4',
  '--select-soft': '#152646',
  '--select-text': '#82adfd',
  '--select-line': '#82adfd33',
  '--success': '#a0efc0',
  '--success-soft': '#a0efc024',
  '--success-text': '#a0efc0',
  '--warning': '#f0b232',
  '--warning-soft': '#ffd24224',
  '--warning-text': '#f5c35c',
  '--danger': '#f06464',
  '--danger-soft': '#f0646429',
  '--danger-text': '#f06464',
  '--danger-solid': '#e5484d',
  '--series-1': '#4c8dff',
  '--series-2': '#2cc4b2',
  '--series-3': '#8b93a3',
  '--series-4': '#f5884a',
  '--series-5': '#f0709a',
  '--feature': '#1f1f23',
  '--grad-primary':
    'linear-gradient(180deg, #ffffff8c 0%, #fff0 50%, #00000012 100%), linear-gradient(#e9e9ec, #e9e9ec)',
  '--primary-foreground': '#151518',
  '--shadow-card': '0 0 0 1px #ffffff26',
  '--shadow-btn-secondary':
    'inset 0 .5px .5px #ffffff24, inset 0 1px 3px #ffffff0f, inset 0 -4px 12px -4px #ffffff14',
  '--shadow-btn-primary':
    'inset 0 1px 0 #fff, inset 0 -1px 1px #00000029, inset 0 -3px 6px #00000014, 0 1px 2px #00000040',
  '--shadow-overlay': '0 0 0 1px #ffffff1a, 0 2px 6px rgb(0 0 0 / 0.35), 0 16px 48px rgb(0 0 0 / 0.55)',
  '--solid': '#292929',
}
export const base = { light, dark }

// When an accent takes over a series color, swap the original blue into its old slot.
export function accentVars(mode: ColorMode, overrides?: Vars): Vars {
  if (!overrides) return {}
  const palette = base[mode]
  const duplicate = ['--series-2', '--series-3', '--series-4', '--series-5'].find(
    (key) => palette[key] === overrides['--series-1'],
  )
  return duplicate ? { [duplicate]: palette['--series-1'], ...overrides } : overrides
}
const frost = {
  '--material': 'blur(var(--glass-blur)) saturate(var(--glass-saturate))',
  '--floating-material': 'blur(var(--glass-pop-blur)) saturate(var(--glass-saturate))',
}
const glassFinish: Record<ColorMode, Vars> = {
  light: {
    '--glass-line': 'rgb(36 35 51 / 0.085)',
    '--shadow-card':
      'inset 0 1px 0 rgb(255 255 255 / 0.9), inset 0 0 0 1px rgb(255 255 255 / 0.55), 0 0 0 1px rgb(24 24 27 / 0.07), 0 1px 2px rgb(0 0 0 / 0.04), 0 10px 28px -8px rgb(0 0 0 / 0.12)',
    '--shadow-overlay':
      'inset 0 1px 0 rgb(255 255 255 / 0.9), inset 0 0 0 1px rgb(255 255 255 / 0.5), 0 0 0 1px rgb(24 24 27 / 0.08), 0 4px 8px rgb(0 0 0 / 0.05), 0 18px 40px -8px rgb(0 0 0 / 0.18)',
  },
  dark: {
    '--glass-line': 'rgb(255 255 255 / 0.10)',
    '--shadow-card':
      'inset 0 1px 0 rgb(255 255 255 / 0.1), inset 0 0 0 1px rgb(255 255 255 / 0.08), 0 0 0 1px rgb(0 0 0 / 0.25), 0 12px 32px -8px rgb(0 0 0 / 0.4)',
    '--shadow-overlay':
      'inset 0 1px 0 rgb(255 255 255 / 0.12), inset 0 0 0 1px rgb(255 255 255 / 0.09), 0 0 0 1px rgb(0 0 0 / 0.4), 0 18px 44px -6px rgb(0 0 0 / 0.55)',
    '--shadow-btn-secondary':
      'inset 0 1px 0 rgb(255 255 255 / 0.34), inset 0 -0.5px 0 rgb(255 255 255 / 0.08), inset 0 0 0 0.5px rgb(255 255 255 / 0.14)',
  },
}
export const studioReset = {
  '--border': 'transparent',
  '--border-soft': 'transparent',
  '--edge': 'transparent',
  '--shadow-card': '0 0 #0000',
  '--shadow-btn-secondary': '0 0 #0000',
  '--shadow-control': '0 0 #0000',
  '--shadow-hairline': '0 0 #0000',
}
export const studio: Record<ColorMode, Vars> = {
  light: {
    '--canvas': '#ececee',
    '--bg': '#f6f6f7',
    '--surface': '#ffffff',
    '--raised': '#ffffff',
    '--subtle': '#f1f1f3',
    '--muted': '#e7e7ea',
    '--studio-btn': 'var(--subtle)',
    '--studio-line': '#e4e4e7',
    '--studio-line-soft': '#00000014',
    '--shadow-overlay':
      '0 0 16px rgb(0 0 0 / 0.13), 0 2px 6px rgb(0 0 0 / 0.06), 0 16px 40px -6px rgb(0 0 0 / 0.16)',
  },
  dark: {
    '--canvas': '#141416',
    '--bg': '#1a1a1a',
    '--studio-btn': 'var(--raised)',
    '--studio-line': '#3a3a3a',
    '--studio-line-soft': '#ffffff14',
    '--shadow-overlay': '0 2px 6px rgb(0 0 0 / 0.3), 0 16px 40px -6px rgb(0 0 0 / 0.6)',
  },
}
const tint: Record<ColorMode, Vars> = {
  light: {
    '--subtle': 'rgb(24 24 27 / 0.05)',
    '--muted': 'rgb(24 24 27 / 0.08)',
    '--track': 'rgb(24 24 27 / 0.1)',
    '--border': 'rgb(24 24 27 / 0.09)',
    '--border-soft': 'rgb(24 24 27 / 0.06)',
  },
  dark: {
    '--subtle': 'rgb(255 255 255 / 0.06)',
    '--muted': 'rgb(255 255 255 / 0.1)',
    '--track': 'rgb(255 255 255 / 0.12)',
    '--border': 'rgb(255 255 255 / 0.1)',
    '--border-soft': 'rgb(255 255 255 / 0.07)',
  },
}
const recommended = {
  default: { light: 44, dark: 40 },
  high: { light: 22, dark: 25 },
}
export function recommendedGlassTransparency(mode: ColorMode, contrast: ContrastPreset = 'default') {
  return recommended[contrast][mode]
}
export function glass(mode: ColorMode, transparency = recommendedGlassTransparency(mode)): Vars {
  const dark = mode === 'dark'
  const surface = dark ? '41 41 41' : '255 255 255'
  const backdrop = dark ? '10 12 20' : surface
  // The displayed percentage is exact on cards and floating panels. Preserve
  // the relative transparency of the canvas, background and inset materials.
  const color = (channels: string, depth = recommended.default[mode]) => {
    const visible = Math.round(transparency * depth / recommended.default[mode])
    return 'rgb(' + channels + ' / ' + (100 - visible) / 100 + ')'
  }
  return {
    ...frost,
    ...glassFinish[mode],
    ...tint[mode],
    '--glass-transparency': transparency + '%',
    '--surface': color(surface),
    '--raised': color(dark ? '50 50 50' : surface),
    '--glass-inset': color(dark ? '26 26 28' : '248 248 251', dark ? 54 : 43),
    '--bg': color(backdrop, dark ? 50 : 45),
    '--canvas': color(backdrop, dark ? 68 : 62),
  }
}
export const high: Record<ColorMode, Vars> = {
  light: { '--fg-muted': '#3f3f46', '--fg-subtle': '#52525b', '--border': '#b9b9c0', '--track': '#cfcfd4' },
  dark: { '--fg-muted': '#d4d4d8', '--fg-subtle': '#b8b8bf', '--border': '#56565c', '--track': '#48484e' },
}
export function opaque(mode: ColorMode): Vars {
  const result: Vars = {}
  for (const key of [
    '--glass-transparency',
    '--material',
    '--floating-material',
    '--surface',
    '--raised',
    '--bg',
    '--canvas',
    '--subtle',
    '--muted',
    '--track',
    '--border',
    '--border-soft',
    '--glass-inset',
    '--glass-line',
  ])
    result[key] = base[mode][key]
  return result
}
