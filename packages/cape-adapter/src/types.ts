import type { AppearanceConfig, LookPreset, TokenCollection } from '@tomo-design/tokens/types'

export interface CapeComponentMeta {
  component: string
  version: string
  look: LookPreset
  mode: AppearanceConfig['mode']
  props?: Record<string, unknown>
}

export interface CapeFrameRenderOptions {
  id?: string
  title: string
  /** Document language inherited by text and :lang() rules in the standalone frame. */
  lang?: string
  component: string
  version?: string
  width?: number
  height?: number
  appearance?: Partial<AppearanceConfig>
  props?: Record<string, unknown>
  /** Extra CSS rules to embed inside the standalone frame document. */
  extraCss?: string
  /** Optional custom tokens compiled into :root inside the frame document. */
  tokens?: TokenCollection
  /** Optional background CSS (wallpaper gradient / subtle stage) applied to body. */
  stageBackground?: string
  /** Optional token CSS block override (avoids importing node-only modules). */
  baseCss?: string
}

export interface RenderedCapeFrame {
  id: string
  title: string
  width: number
  height: number
  html: string
  fragmentHtml: string
  css: string
  meta: CapeComponentMeta
  audit: CapeHtmlAuditResult
}

export interface CapeHtmlAuditResult {
  ok: boolean
  errors: string[]
  warnings: string[]
  dataNameCount: number
  tokenRefCount: number
  hasScript: boolean
  hasExternalResource: boolean
}

export interface CapeFrameSpec {
  id: string
  name: string
  width: number
  height: number
  x?: number
  y?: number
  html: string
  css?: string
  previewPng?: Uint8Array
}

export interface CapePageSpec {
  id: string
  name: string
  background?: string
  themeId?: string
  icon?: string
  frames: CapeFrameSpec[]
}

export type DesignArchiveFormat = 'tomo' | 'cape'

export interface CapeArchiveBuildOptions {
  name: string
  pages: CapePageSpec[]
  tokens?: TokenCollection
  coverPng?: Uint8Array
  app?: 'Tomo' | 'Cape'
  format?: DesignArchiveFormat
}

export interface CapeArchiveProject {
  name: string
  pages: Array<{
    id: string
    name: string
    background: string
    themeId?: string
    frames: Array<{
      id: string
      name: string
      file: string
      width: number
      height: number
      x: number
      y: number
      html: string
    }>
  }>
}

export interface CapeArchiveUnpacked {
  capeMeta: Record<string, unknown>
  project: CapeArchiveProject
  tokens?: TokenCollection
  previews: Record<string, Uint8Array>
  coverPng?: Uint8Array
}

export interface TomoArchiveUnpacked {
  tomoMeta: Record<string, unknown>
  project: CapeArchiveProject
  tokens?: TokenCollection
  previews: Record<string, Uint8Array>
  coverPng?: Uint8Array
}

export interface DesignArchiveUnpacked {
  format: DesignArchiveFormat
  meta: Record<string, unknown>
  project: CapeArchiveProject
  tokens?: TokenCollection
  previews: Record<string, Uint8Array>
  coverPng?: Uint8Array
}

export interface CapeMcpPayload {
  target: 'cape' | 'tomo'
  setTokens: {
    collection?: TokenCollection
    project?: string
    tokens: Record<string, string>
    groups?: Record<string, string>
    themes?: Array<{
      action: 'add' | 'set'
      name?: string
      theme?: string
      values: Record<string, string>
    }>
  }
  writeFrame: {
    frameId?: string
    viewportWidth?: number
    minHeight?: number
    tool: 'write_frame' | 'write_html'
    project?: string
    page?: string
    frame: string
    width: number
    html: string
  }
}
