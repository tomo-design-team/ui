import type {
  RegistryFile,
  RegistryIndex,
  RegistryItem,
  RegistryItemType,
  RegistryTomoMeta,
} from './types.js'

export const REGISTRY_SCHEMA = 'https://ui.shadcn.com/schema/registry.json'
export const ITEM_SCHEMA = 'https://ui.shadcn.com/schema/registry-item.json'
export const DEFAULT_HOMEPAGE = 'http://127.0.0.1:5180'
export const DEFAULT_REGISTRY_NAME = 'tomo-ui'
export const DEFAULT_VERSION = '0.1.0'

function object(input: unknown, label: string): asserts input is Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new TypeError('Invalid ' + label)
}
function string(input: unknown, label: string): asserts input is string {
  if (typeof input !== 'string' || !input.trim()) throw new TypeError('Invalid ' + label)
}
function strings(input: unknown, label: string): asserts input is string[] {
  if (!Array.isArray(input)) throw new TypeError('Invalid ' + label)
  for (const item of input) string(item, label)
}
export function validateSlug(input: unknown): asserts input is string {
  if (typeof input !== 'string' || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(input))
    throw new TypeError('Invalid registry slug')
}
export function validateRegistryPath(input: unknown): asserts input is string {
  string(input, 'file path')
  if (/[\\:\x00-\x1f\x7f]/.test(input) || input.split('/').some((part) => !part || part.startsWith('.')))
    throw new TypeError('Unsafe registry path')
}
export function validateHomepage(input: unknown): asserts input is string {
  string(input, 'homepage')
  const url = new URL(input)
  if (
    !['https:', 'http:'].includes(url.protocol) ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    /[\s'"$;&|<>\x60\\]/.test(input)
  )
    throw new TypeError('Invalid registry URL')
}
export function registryType(kind: RegistryTomoMeta['kind']): RegistryItemType {
  return kind === 'component' ? 'registry:ui' : 'registry:block'
}
// shadcn has no registry:template type. Preserve the semantic kind in x-tomo.
function wireType(type: RegistryItemType): RegistryItemType {
  return type === 'registry:template' ? 'registry:block' : type
}
function checkType(value: unknown) {
  if (
    !['registry:ui', 'registry:block', 'registry:style', 'registry:lib'].includes(String(value)) ||
    typeof value !== 'string'
  )
    throw new TypeError('Invalid registry type')
}
function checkMeta(meta: unknown): asserts meta is RegistryTomoMeta {
  object(meta, 'x-tomo')
  validateSlug(meta.slug)
  if (meta.kind !== 'component' && meta.kind !== 'block' && meta.kind !== 'template')
    throw new TypeError('Invalid item kind')
  string(meta.category, 'category')
  strings(meta.looks, 'looks')
  if (!meta.looks.length || meta.looks.some((look) => !['standard', 'studio', 'glass'].includes(look)))
    throw new TypeError('Invalid looks')
  if ('tomoSupported' in meta) {
    if (typeof meta.tomoSupported !== 'boolean' || 'capeSupported' in meta)
      throw new TypeError('Invalid tomoSupported')
  } else if (typeof meta.capeSupported !== 'boolean') throw new TypeError('Invalid capeSupported')
  object(meta.defaultSize, 'defaultSize')
  for (const n of [meta.defaultSize.width, meta.defaultSize.height])
    if (typeof n !== 'number' || !Number.isFinite(n) || n <= 0) throw new TypeError('Invalid defaultSize')
  if (meta.defaultProps !== undefined) object(meta.defaultProps, 'defaultProps')
  if (meta.keywords !== undefined) strings(meta.keywords, 'keywords')
  if (meta.motionSpec !== undefined) string(meta.motionSpec, 'motionSpec')
}
function checkSummary(value: unknown): asserts value is RegistryIndex['items'][number] {
  object(value, 'registry item')
  checkMeta(value['x-tomo'])
  validateSlug(value.name)
  if (value.name !== value['x-tomo'].slug) throw new TypeError('Item name must match slug')
  checkType(value.type)
  string(value.title, 'title')
  string(value.description, 'description')
  for (const key of ['dependencies', 'devDependencies', 'registryDependencies'])
    if (value[key] !== undefined) strings(value[key], key)
}
export function validateRegistryItem(value: unknown): RegistryItem {
  checkSummary(value)
  const item = value as RegistryItem
  if (item.$schema !== undefined && item.$schema !== ITEM_SCHEMA) throw new TypeError('Invalid item schema')
  if (!Array.isArray(item.files)) throw new TypeError('Invalid files')
  const paths = new Set<string>()
  for (const file of item.files) {
    object(file, 'file')
    validateRegistryPath(file.path)
    if (file.target !== undefined) validateRegistryPath(file.target)
    if (paths.has(file.path)) throw new TypeError('Duplicate file path')
    paths.add(file.path)
    checkType(file.type)
    if (typeof file.content !== 'string') throw new TypeError('Invalid file content')
  }
  const preview = item['x-tomo'].preview
  if (preview !== undefined) {
    object(preview, 'Cape preview')
    string(preview.fragmentHtml, 'Cape fragment')
    for (const key of ['css', 'stageBackground']) {
      if (preview[key] !== undefined && typeof preview[key] !== 'string')
        throw new TypeError('Invalid preview CSS')
    }
  }
  if (item.cssVars !== undefined) {
    object(item.cssVars, 'cssVars')
    for (const [key, vars] of Object.entries(item.cssVars)) {
      if (!['theme', 'light', 'dark'].includes(key)) throw new TypeError('Invalid cssVars group')
      object(vars, 'cssVars group')
      for (const value of Object.values(vars)) string(value, 'CSS variable')
    }
  }
  return item
}
export function validateRegistryIndex(value: unknown): RegistryIndex {
  object(value, 'registry index')
  if (value.$schema !== REGISTRY_SCHEMA || !Array.isArray(value.items))
    throw new TypeError('Invalid registry schema or items')
  string(value.name, 'registry name')
  validateHomepage(value.homepage)
  string(value.version, 'version')
  const names = new Set<string>()
  for (const item of value.items) {
    checkSummary(item)
    if (names.has(item.name)) throw new TypeError('Duplicate registry slug: ' + item.name)
    names.add(item.name)
  }
  return value as unknown as RegistryIndex
}
export function normalizeRegistryItem(item: RegistryItem): RegistryItem {
  const files = item.files.map((file: RegistryFile) => ({ ...file, type: wireType(file.type) }))
  const result = {
    ...item,
    $schema: ITEM_SCHEMA,
    title: item.title.trim(),
    description: item.description.trim(),
    type: wireType(item.type),
    files,
  }
  for (const key of ['dependencies', 'devDependencies', 'registryDependencies'] as const) {
    if (result[key]) result[key] = [...new Set(result[key].map((value) => value.trim()))]
  }
  return validateRegistryItem(result)
}
export function normalizeRegistryIndex(index: RegistryIndex) {
  return validateRegistryIndex({
    ...index,
    $schema: REGISTRY_SCHEMA,
    homepage: index.homepage.replace(/\/+$/, ''),
    items: index.items.map((item) => ({ ...item, type: wireType(item.type) })),
  })
}
