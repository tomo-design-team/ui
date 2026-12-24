export type LookPreset = 'standard' | 'glass' | 'studio'
export type ColorMode = 'light' | 'dark'
export type AccentPreset = 'blue' | 'violet' | 'teal' | 'orange' | 'rose' | 'graphite'
export type BackdropPreset =
  | 'plain'
  | 'dawn'
  | 'lagoon'
  | 'dusk'
  | 'mist'
  | 'meadow'
  | 'sand'
  | 'night'
  | 'aurora'
  | 'ember'
export type SizePreset = 'sm' | 'md' | 'lg'
export type RadiusPreset = 'sharp' | 'default' | 'round'
export type FontPreset = 'inter' | 'serif' | 'mono'
export type ContrastPreset = 'default' | 'high'
export type MotionPreset = 'full' | 'reduced'

export type SurfaceMaterial = 'canvas' | 'regular' | 'floating' | 'inset' | 'control' | 'solid'

/** Cap background visibility to keep text legible over the illustration. */
export const MAX_GLASS_TRANSPARENCY = 50

export interface AppearanceConfig {
  look: LookPreset
  mode: ColorMode
  accent: AccentPreset
  backdrop: BackdropPreset
  size: SizePreset
  radius: RadiusPreset
  font: FontPreset
  contrast: ContrastPreset
  motion: MotionPreset
  opaque: boolean
  /** Glass surface transparency in percent. Null follows the recommendation for the current mode. */
  transparency?: number | null
}

export const DEFAULT_APPEARANCE: AppearanceConfig = {
  look: 'glass',
  mode: 'light',
  accent: 'violet',
  backdrop: 'dawn',
  size: 'md',
  radius: 'default',
  font: 'inter',
  contrast: 'default',
  motion: 'full',
  opaque: false,
  transparency: null,
}

export type TokenType = 'color' | 'number' | 'font' | 'string'

/** Compatible with Tomo packages/protocol/src/workspace.ts TokenCollection */
export interface ProjectToken {
  id: string
  name: string
  group?: string
  type: TokenType
  /** Raw CSS value or alias reference like `{color.brand}` */
  value: string
  /** Optional theme overrides keyed by theme id */
  themes?: Record<string, string>
}

export interface TokenTheme {
  id: string
  name: string
}

export interface TokenCollection {
  activeThemeId: string
  themes: TokenTheme[]
  tokens: ProjectToken[]
}

export interface PresetOption<K extends string = string> {
  key: K
  name: string
  description?: string
}

export interface AccentDefinition extends PresetOption<AccentPreset> {
  swatch: string
  light?: Record<string, string>
  dark?: Record<string, string>
}

export interface BackdropDefinition extends PresetOption<BackdropPreset> {
  dark?: boolean
  css: string
  swatch?: string
}

export interface ResolvedAppearance {
  vars: Record<string, string>
  skyCss: string
  tinted: boolean
  scale: number
  fontFamily: string
  dataAttrs: Record<string, string>
}
