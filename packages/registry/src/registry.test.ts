import { mkdtemp, readFile, rm, symlink, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { afterEach, describe, expect, it } from 'vitest'
import {
  buildRegistryArtifacts,
  ITEM_SCHEMA,
  PUBLIC_SITE,
  publicRegistryGuide,
  REGISTRY_SCHEMA,
  scanPackageCatalogFiles,
  validateRegistryIndex,
  validateRegistryItem,
  writeRegistryToDisk,
  type RegistryBuildInput,
} from './index.js'

const input: RegistryBuildInput = {
  title: ' Button ',
  description: 'Perform an action',
  dependencies: ['react', 'react'],
  registryDependencies: ['base'],
  meta: {
    slug: 'button',
    kind: 'component',
    category: 'Actions',
    looks: ['glass', 'studio'],
    capeSupported: true,
    defaultSize: { width: 200, height: 80 },
    defaultProps: { disabled: false },
    keywords: ['save'],
    motionSpec: 'press',
  },
  files: [{ path: 'ui/button.tsx', type: 'registry:ui', content: 'export const Button = () => <button />' }],
  cssVars: { light: { ink: '#123' }, dark: { ink: '#eee' } },
}
const tempDirs: string[] = []
async function temporary() {
  const dir = await mkdtemp(join(import.meta.dirname, '.registry-test-'))
  tempDirs.push(dir)
  return dir
}
afterEach(async () => {
  for (const path of tempDirs.splice(0)) await rm(path, { recursive: true, force: true })
})

describe('shadcn registry', () => {
  it('normalizes metadata and separates the source from the compact index', () => {
    const { index, items } = buildRegistryArtifacts([input], { homepage: 'https://example.org/ui/' })
    expect(validateRegistryIndex(index)).toMatchObject({
      $schema: REGISTRY_SCHEMA,
      homepage: 'https://example.org/ui',
    })
    expect(index.items[0]).not.toHaveProperty('files')
    expect(validateRegistryItem(items.button)).toMatchObject({
      $schema: ITEM_SCHEMA,
      title: 'Button',
      dependencies: ['react'],
      'x-tomo': input.meta,
    })
    expect(input.title).toBe(' Button ')
    expect(() => buildRegistryArtifacts([input, input])).toThrow(/Duplicate/)
  })
  it('uses shadcn block type on the wire for templates', () => {
    const { index, items } = buildRegistryArtifacts([
      {
        ...input,
        meta: { ...input.meta, kind: 'template' },
        type: 'registry:template',
        files: [{ ...input.files[0], type: 'registry:template' }],
      },
    ])
    expect(items.button.files[0].type).toBe('registry:block')
    expect(index.items[0]).toMatchObject({ type: 'registry:block', 'x-tomo': { kind: 'template' } })
  })
  it('links public History previews and registry sources without exposing internal metadata', () => {
    const { capeSupported, ...base } = input.meta
    const entries = (['component', 'block', 'template'] as const).map(kind => ({
      ...input,
      meta: { ...base, kind, slug: kind + '-example', tomoSupported: true },
    }))
    const registry = buildRegistryArtifacts(entries, { homepage: PUBLIC_SITE + '/' })
    const guide = publicRegistryGuide(registry, '# Tomo UI')
    expect(guide).toMatch(/^# Tomo UI\n/)
    expect(guide).not.toContain('#/')
    expect(guide).toContain(PUBLIC_SITE + '/docs/ai')
    expect(JSON.stringify({ registry, guide })).not.toMatch(/cape/i)
    for (const { meta } of entries) {
      expect(guide).toContain(PUBLIC_SITE + '/' + meta.kind + 's/' + meta.slug)
      expect(guide).toContain(PUBLIC_SITE + '/r/' + meta.slug + '.json')
      expect(validateRegistryItem(registry.items[meta.slug])['x-tomo']).toMatchObject({ tomoSupported: true })
    }
    expect(() => publicRegistryGuide(buildRegistryArtifacts(entries), '')).toThrow(/homepage/)
    expect(() => publicRegistryGuide(buildRegistryArtifacts([input], { homepage: PUBLIC_SITE }), '')).toThrow()
    expect(() => publicRegistryGuide(registry, 'render_cape_frame')).toThrow()
  })
  it('checks downloadable public source and preserves the Escape keyboard shortcut', () => {
    const { capeSupported, ...base } = input.meta
    const build = (content: string) => publicRegistryGuide(buildRegistryArtifacts([{
      ...input,
      meta: { ...base, tomoSupported: true },
      files: [{ ...input.files[0], content }],
    }], { homepage: PUBLIC_SITE }), '')
    expect(() => build("e.key === 'Escape'")).not.toThrow()
    for (const content of ['.cape', 'render_cape_frame', 'http://127.0.0.1:5180', 'https://server.inner/file'])
      expect(() => build(content)).toThrow()
  })
  it.each([
    { slug: '../bad' },
    { looks: ['invalid'] },
    { looks: [] },
    { kind: 'page' },
    { defaultSize: { width: 0, height: 100 } },
    { keywords: [1] },
    { capeSupported: 1 },
    { capeSupported: undefined },
    { tomoSupported: true },
    { category: '' },
    { motionSpec: 0 },
    { defaultProps: [] },
  ])('rejects malformed metadata %j', (patch) => {
    const { items } = buildRegistryArtifacts([input])
    expect(() => validateRegistryItem({ ...items.button, 'x-tomo': { ...input.meta, ...patch } })).toThrow()
  })
  it('rejects path traversal and invalid indexes', () => {
    const { index, items } = buildRegistryArtifacts([input])
    expect(() =>
      validateRegistryItem({ ...items.button, files: [{ ...input.files[0], target: '../outside' }] }),
    ).toThrow()
    expect(() => validateRegistryIndex({ ...index, homepage: 'file:///tmp' })).toThrow()
    expect(() => validateRegistryIndex({ ...index, items: [...index.items, ...index.items] })).toThrow(
      /Duplicate/,
    )
  })
  it('scans allowlisted text sources, ignores tests and refuses symlinks', async () => {
    const dir = await temporary()
    await writeFile(join(dir, 'button.tsx'), input.files[0].content)
    await writeFile(join(dir, 'button.test.ts'), 'test')
    await writeFile(join(dir, 'style.css'), 'button{}')
    await symlink(join(dir, 'button.tsx'), join(dir, 'link.tsx'))
    expect(await scanPackageCatalogFiles(dir, { prefix: 'ui' })).toEqual([
      ...input.files,
      { type: 'registry:style', path: 'ui/style.css', content: 'button{}' },
    ])
    await expect(scanPackageCatalogFiles(dir, { files: ['link.tsx'] })).rejects.toThrow(/symlink/)
    await expect(scanPackageCatalogFiles(dir, { files: ['../bad.ts'] })).rejects.toThrow(/Unsafe/)
  })
  it('persists validated registry and item files', async () => {
    const dir = await temporary(),
      data = buildRegistryArtifacts([input])
    const { indexPath, itemCount } = await writeRegistryToDisk(dir, data)
    expect(itemCount).toBe(1)
    expect(JSON.parse(await readFile(indexPath, 'utf8'))).toEqual(data.index)
    expect(JSON.parse(await readFile(join(dir, 'r/button.json'), 'utf8'))).toEqual(data.items.button)
  })
})
