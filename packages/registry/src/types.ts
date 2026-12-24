import type { LookPreset, TokenCollection } from '@tomo-design/tokens/types'

export type RegistryItemType =
  'registry:ui' | 'registry:block' | 'registry:template' | 'registry:style' | 'registry:lib'

export interface RegistryFile {
  path: string
  content: string
  type: RegistryItemType
  target?: string
}

export type RegistryTomoMeta = {
  slug: string
  kind: 'component' | 'block' | 'template'
  category: string
  looks: LookPreset[]
  defaultSize: { width: number; height: number }
  defaultProps?: Record<string, unknown>
  keywords?: string[]
  motionSpec?: string
} & (
  | { tomoSupported: boolean; capeSupported?: never }
  | { capeSupported: boolean; tomoSupported?: never }
)

/** Optional pre-rendered markup in r/{slug}.json, omitted from the searchable index. */
export interface RegistryCapePreview {
  fragmentHtml: string
  css?: string
  tokens?: TokenCollection
  stageBackground?: string
}

export interface RegistryItem {
  $schema?: string
  name: string
  type: RegistryItemType
  title: string
  description: string
  dependencies?: string[]
  devDependencies?: string[]
  registryDependencies?: string[]
  files: RegistryFile[]
  cssVars?: {
    theme?: Record<string, string>
    light?: Record<string, string>
    dark?: Record<string, string>
  }
  'x-tomo': RegistryTomoMeta & { preview?: RegistryCapePreview }
}

export interface RegistryIndex {
  $schema: string
  name: string
  homepage: string
  version: string
  items: Array<{
    name: string
    type: RegistryItemType
    title: string
    description: string
    dependencies?: string[]
    registryDependencies?: string[]
    'x-tomo': RegistryTomoMeta
  }>
}
