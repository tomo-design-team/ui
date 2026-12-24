import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { existsSync } from 'node:fs'
import { afterEach, describe, expect, it } from 'vitest'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js'
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js'
import { buildRegistryArtifacts, writeRegistryToDisk } from '@tomo-design/registry'
import { unpackCapeArchive, unpackDesignArchive, unpackTomoArchive } from '@tomo-design/cape-adapter/browser'
import {
  createDefaultRegistryIndex,
  createToolHandlers,
  createTomoUiMcpServer,
  generateLlmsTxt,
  getSkillTopic,
  loadCatalogFromRegistryDir,
  skillTopics,
  toolSchemas,
  type McpCatalog,
} from './index.js'

const data = buildRegistryArtifacts(
  (['component', 'block', 'template'] as const).map((kind, i) => {
    const slug = ['button', 'chat-box', 'agent-dashboard'][i]
    return {
      meta: {
        slug,
        kind,
        category: i ? 'Agent' : 'Action',
        looks: ['standard', 'glass'],
        ...(i === 0 ? { tomoSupported: true } : { capeSupported: true }),
        keywords: [i ? 'conversation' : 'confirm'],
        defaultSize: { width: 480, height: 360 },
      },
      title: slug,
      description: ['Save data', 'Send messages', 'Full workspace'][i],
      files: [{ type: 'registry:ui', path: slug + '.tsx', content: 'export const test = 1' }],
    }
  }),
  { homepage: 'https://example.org' },
)
function catalog(): McpCatalog {
  return {
    index: data.index,
    entries: Object.values(data.items).map((item) => ({ item })),
    baseCss: '*{box-sizing:border-box}',
    render: (item, appearance) => ({
      fragmentHtml: '<article data-name="Body">' + item.title + ' ' + appearance.accent + '</article>',
      css: 'article{color:var(--ink)}',
    }),
    tokens: {
      activeThemeId: '',
      themes: [],
      tokens: [{ id: 'ink', name: 'ink', value: '#333', type: 'color' }],
    },
  }
}
const handlers = createToolHandlers(catalog())
const brandBuilt = existsSync(new URL('../../../cli/assets/catalog.json.gz', import.meta.url))
const portrait = 'assets/02-designer.webp'
const artwork = 'assets/Designer.webp'
const tempDirs: string[] = []
async function temporary() {
  const dir = await mkdtemp(join(import.meta.dirname, '.mcp-test-'))
  tempDirs.push(dir)
  return dir
}
afterEach(async () => {
  for (const path of tempDirs.splice(0)) await rm(path, { recursive: true, force: true })
})

describe('registry and skills', () => {
  it('loads real files, accepts a missing item and uses the example only for an absent registry', async () => {
    const dir = await temporary()
    expect(loadCatalogFromRegistryDir(dir).index).toEqual(createDefaultRegistryIndex())
    await writeRegistryToDisk(dir, data)
    expect(loadCatalogFromRegistryDir(dir).entries[0].item.files).toEqual(data.items.button.files)
    await rm(join(dir, 'r/button.json'))
    expect(loadCatalogFromRegistryDir(dir).entries[0].item.files).toEqual([])
    await writeFile(join(dir, 'registry.json'), '{')
    expect(() => loadCatalogFromRegistryDir(dir)).toThrow()
  })
  it('renders an on-disk preview without executing its source or leaking markup into search', async () => {
    const dir = await temporary()
    const item = data.items.button
    const built = buildRegistryArtifacts([
      {
        ...item,
        files: [{ ...item.files[0], content: 'throw new Error("not executable")' }],
        'x-tomo': {
          ...item['x-tomo'],
          preview: { fragmentHtml: '<button data-name="Test">Test</button>', css: 'button{color:red}' },
        },
      },
    ])
    await writeRegistryToDisk(dir, built)
    const tools = createToolHandlers(loadCatalogFromRegistryDir(dir))
    expect(tools.search_components({ query: 'button' })[0]['x-tomo']).not.toHaveProperty('preview')
    expect(tools.get_component({ slug: 'button' })['x-tomo']).not.toHaveProperty('preview')
    expect(tools.render_cape_frame({ slug: 'button' }).html).toContain('button{color:red}')
  })
  it('links all items by kind and serves the same skill as the Markdown file', async () => {
    const llms = generateLlmsTxt(data.index, 'https://example.org/ui/')
    for (const section of ['Components', 'Blocks', 'Templates']) expect(llms).toContain('## ' + section)
    expect(llms).toContain('https://example.org/ui/r/agent-dashboard.json')
    expect(llms).toContain(getSkillTopic('brand'))
    expect(llms).toContain('get_skill({topic:"contribute"})')
    expect(llms).toContain('export_tomo_archive')
    expect(llms).not.toMatch(/cape/i)
    const sync = handlers.get_skill({ topic: 'tomo-sync' })
    expect(sync).toContain('export_tomo_archive')
    expect(sync).toContain('target: "tomo"')
    expect(handlers.get_skill({ topic: 'cape-sync' })).toBe(sync)
    expect(llms).not.toContain('/r/tomo-brand.json')
    const file = await readFile(new URL('../skills/tomo-ui/SKILL.md', import.meta.url), 'utf8')
    expect(handlers.get_skill()).toBe(file)
    expect(file).not.toMatch(/cape/i)
    for (const term of ['.tomo', 'set_tokens', 'write_html', 'audit.ok']) expect(sync).toContain(term)
    for (const topic of skillTopics) {
      expect(file).toContain(getSkillTopic(topic))
      expect(handlers.get_skill({ topic })).toBe(getSkillTopic(topic))
    }
  })
})

describe('MCP handlers', () => {
  it('filters, ranks and retrieves all three kinds with optional code', () => {
    expect(Object.keys(handlers).sort()).toEqual(Object.keys(toolSchemas).sort())
    expect(
      handlers.search_components({
        query: 'conversation',
        kind: 'block',
        look: 'glass',
        category: 'agent',
        limit: 1,
      })[0].name,
    ).toBe('chat-box')
    expect(handlers.search_components({ query: '', look: 'studio' })).toEqual([])
    expect(
      handlers.match_screen({ description: 'Build a dashboard with conversation', maxResults: 1 })[0].name,
    ).toBe('agent-dashboard')
    expect(handlers.get_component({ slug: 'button' }).files[0]).not.toHaveProperty('content')
    expect(handlers.get_block({ slug: 'chat-box', includeCode: true }).files[0]).toHaveProperty('content')
    expect(handlers.get_template({ slug: 'agent-dashboard' }).name).toBe('agent-dashboard')
    expect(() => handlers.get_block({ slug: 'button' })).toThrow(/Expected/)
    expect(() => handlers.get_component({ slug: 'missing' })).toThrow(/Unknown/)
  })
  it('generates install commands for npm, pnpm and bun without executing them', () => {
    for (const packageManager of ['npm', 'pnpm', 'bun'] as const) {
      const result = handlers.install_command({
        slug: 'button',
        packageManager,
        registryUrl: 'https://example.org/r/',
      })
      expect(result.command).toBe(
        { npm: 'npx', pnpm: 'pnpm dlx', bun: 'bunx' }[packageManager] +
          ' shadcn@latest add https://example.org/r/button.json',
      )
    }
    expect(() =>
      handlers.install_command({ slug: 'button', registryUrl: 'https://example.org/;echo' }),
    ).toThrow()
  })
  it('accepts automatic or explicit glass transparency and rejects invalid percentages', () => {
    for (const transparency of [null, 0, 30, 50]) {
      const frame = handlers.render_cape_frame({ slug: 'button', look: 'glass', transparency })
      expect(frame.appearance.transparency).toBe(transparency)
    }
    for (const transparency of [-1, 2.5, 51])
      expect(() => handlers.render_cape_frame({ slug: 'button', look: 'glass', transparency })).toThrow()
  })
  it('injects appearance, CSS, tokens and audited markup into both write plans', () => {
    const frame = handlers.render_cape_frame({
      slug: 'button',
      mode: 'dark',
      accent: 'teal',
      look: 'standard',
      width: 520,
      opaque: true,
      motion: 'reduced',
      target: 'tomo',
    })
    expect(frame.appearance).toMatchObject({ opaque: true, mode: 'dark', motion: 'reduced' })
    expect(frame.html).toContain('button teal')
    expect(frame.css).toContain('box-sizing:border-box')
    expect(frame.audit).toMatchObject({ ok: true, dataNameCount: 1, tokenRefCount: 1 })
    expect(frame.payload.writeFrame).toMatchObject({ tool: 'write_html', width: 520 })
    expect(frame.tokenPatch.tokens).toEqual({ '--ink': '#333' })
    expect(handlers.render_cape_frame({ slug: 'chat-box' }).payload.writeFrame.tool).toBe('write_frame')
    expect(() => handlers.render_cape_frame({ slug: 'button', look: 'studio' })).toThrow(/look/)
    expect(() =>
      createToolHandlers({
        ...catalog(),
        render: () => ({ fragmentHtml: '<script>bad()</script>' }),
      }).render_cape_frame({ slug: 'button' }),
    ).toThrow(/Scripts/)
  })
  it('writes and verifies a real multi-page archive and refuses to overwrite it', async () => {
    const dir = await temporary(),
      outputPath = join(dir, 'out', 'demo.cape')
    const args = {
      name: 'Demo',
      outputPath,
      pages: [
        { name: 'Controls', frames: [{ slug: 'button' }, { slug: 'chat-box', height: 412 }] },
        { slug: 'button', title: 'Another button' },
      ],
    }
    const result = await handlers.export_cape_archive(args)
    const bytes = await readFile(outputPath)
    expect(result).toMatchObject({
      path: outputPath,
      byteSize: bytes.length,
      pageCount: 2,
      frameCount: 3,
      audit: { ok: true, dataNameCount: 3, tokenRefCount: 3 },
    })
    const restored = unpackCapeArchive(bytes)
    expect(restored.project.pages[0].frames[1].height).toBe(412)
    expect(restored.project.pages[1].frames[0].name).toBe('Another button')
    expect(restored.tokens).toEqual(catalog().tokens)
    await expect(handlers.export_cape_archive(args)).rejects.toThrow(/EEXIST/)
    await expect(
      handlers.export_cape_archive({ ...args, outputPath: join(dir, 'bad.txt') }),
    ).rejects.toThrow()
  })
  it('writes and verifies a native .tomo archive and rejects mismatched extensions', async () => {
    const dir = await temporary(),
      outputPath = join(dir, 'out', 'demo.tomo')
    const args = {
      name: 'Tomo Demo',
      outputPath,
      pages: [{ name: 'Controls', frames: [{ slug: 'button' }, { slug: 'chat-box', height: 412 }] }],
    }
    const result = await handlers.export_tomo_archive(args)
    const bytes = await readFile(outputPath)
    expect(result).toMatchObject({
      format: 'tomo',
      path: outputPath,
      byteSize: bytes.length,
      pageCount: 1,
      frameCount: 2,
      audit: { ok: true },
    })
    const tomo = unpackTomoArchive(bytes)
    expect(tomo.tomoMeta).toEqual({ format: 1, app: 'Tomo' })
    expect(unpackDesignArchive(bytes).format).toBe('tomo')
    await expect(handlers.export_tomo_archive(args)).rejects.toThrow(/EEXIST/)
    await expect(handlers.export_tomo_archive({ ...args, outputPath: join(dir, 'mismatch.tomo'), format: 'cape' })).rejects.toThrow(/does not match/)
    await expect(handlers.export_tomo_archive({ ...args, outputPath: join(dir, 'bad.txt') })).rejects.toThrow()
  })
})

it.skipIf(brandBuilt)('explains how to build missing brand assets without disabling the registry', () => {
  expect(() => handlers.search_components({ query: '', kind: 'brand' })).toThrow(/pnpm build:cli/)
  expect(() => handlers.get_brand({ slug: 'tomo-brand' })).toThrow(/pnpm build:cli/)
  expect(handlers.search_components({ query: 'button' })[0].name).toBe('button')
})

describe.skipIf(!brandBuilt)('Go CLI brand bundles', () => {
  it('discovers bundles by name, category, keyword, file name and supported look', () => {
    const results = handlers.search_components({ query: '', kind: 'brand', category: 'Tomo IP', look: 'glass' })
    expect(results.map((item) => item.name)).toEqual(['tomo-brand', 'tomo-friends', 'tomo-assistant'])
    expect(results[0]).not.toHaveProperty('files')
    expect(results[0]).toHaveProperty('sourceInfo.revision')
    for (const query of ['TomoAvatar', 'designer', '头像', '角色大图', 'Explorer.webp', 'tomo-brand'])
      expect(handlers.search_components({ query, limit: 1 })[0].name).toBe('tomo-brand')
    expect(handlers.search_components({ query: 'TomoLogo', kind: 'component' })).toEqual([])
    expect(handlers.match_screen({ description: 'Tomo Assistant' })[0].name).toBe('tomo-assistant')
  })
  it('reads the declared source and every original image without embedding them in file listings', async () => {
    const slug = 'tomo-brand'
    const bundle = handlers.get_brand({ slug })
    if (!('files' in bundle)) throw new Error('Expected a bundle listing')
    expect(bundle).toMatchObject({ dependencies: ['react'], command: './tomo-ui add tomo-brand' })
    expect(bundle.files).toContain('components/brand-kit.tsx')
    expect(bundle).not.toHaveProperty('content')
    const paths = bundle.files.filter((path) => path.startsWith('assets/'))
    expect(paths).toHaveLength(24)
    for (const name of ['Designer', 'Developer', 'Explorer', 'Music', 'Creator', 'Dreamer'])
      expect(paths).toContain('assets/' + name + '.webp')
    for (const path of paths) {
      const image = handlers.get_brand({ slug, path })
      if (image.encoding !== 'base64') throw new Error('Expected a single image')
      const name = path.slice('assets/'.length)
      const original = new URL('../../../apps/web/public/' + (name === 'tomo.svg' ? '' : 'brand/') + name, import.meta.url)
      expect(image.mimeType).toBe(name.endsWith('.svg') ? 'image/svg+xml' : 'image/webp')
      expect(Buffer.from(image.content, 'base64').equals(await readFile(original))).toBe(true)
    }
    const kit = handlers.get_brand({ slug, path: 'components/brand-kit.tsx' })
    expect(kit).toMatchObject({ encoding: 'utf-8', content: expect.stringContaining('function TomoAvatar') })
    expect(handlers.get_brand({ slug, path: 'TomoBrand.md' }).content).toContain('friend.scene')
    for (const [slug, entry] of [['tomo-friends', 'TomoFriends'], ['tomo-assistant', 'TomoAssistant']]) {
      const demo = handlers.get_brand({ slug })
      if (!('files' in demo)) throw new Error('Expected a demo listing')
      expect(demo.files.filter((path) => path.startsWith('assets/'))).toEqual(paths)
      const source = handlers.get_brand({ slug, path: entry + '.tsx' })
      expect(source.content).toContain('export default function ' + entry)
      expect(handlers.get_brand({ slug, path: entry + '.md' }).content).toContain('pnpm add')
      expect(handlers.install_command({ slug })).toEqual({ slug, command: './tomo-ui add ' + slug })
    }
  })
  it('rejects unrelated packages, paths outside the manifest and traversal', () => {
    expect(() => handlers.get_brand({ slug: 'button' })).toThrow(/Unknown brand/)
    for (const path of ['TomoFriends.tsx', 'assets/unknown.webp', 'assets/../index.ts', '/index.ts', '__proto__'])
      expect(() => handlers.get_brand({ slug: 'tomo-brand', path })).toThrow()
  })
})

it('negotiates all SDK tools and validates requests over an in-memory transport', async () => {
  const server = createTomoUiMcpServer(catalog())
  const client = new Client({ name: 'test', version: '1' })
  const [a, b] = InMemoryTransport.createLinkedPair()
  try {
    await server.connect(a)
    await client.connect(b)
    const { tools } = await client.listTools()
    expect(tools.map((t) => t.name).sort()).toEqual(Object.keys(toolSchemas).sort())
    const result = await client.callTool({ name: 'get_skill', arguments: { topic: 'glass' } })
    expect(result.content).toEqual([{ type: 'text', text: getSkillTopic('glass') }])
    const brand = await client.callTool({ name: 'get_skill', arguments: { topic: 'brand' } })
    expect(brand.content).toEqual([{ type: 'text', text: getSkillTopic('brand') }])
    for (const term of ['get_brand', 'TomoLogo', 'TomoAvatar', 'TomoIllustration', 'tomo-friends', 'tomo-assistant', 'friend.scene', artwork])
      expect(getSkillTopic('brand')).toContain(term)
    if (brandBuilt) {
      const args = { slug: 'tomo-brand' }
      for (const path of [portrait, artwork]) {
        const image = await client.callTool({ name: 'get_brand', arguments: { ...args, path } })
        const original = new URL('../../../apps/web/public/brand/' + path.slice('assets/'.length), import.meta.url)
        expect(image.content).toEqual([{ type: 'image', mimeType: 'image/webp', data: await readFile(original, 'base64') }])
      }
      const invalid = await client.callTool({ name: 'get_brand', arguments: { ...args, path: 'TomoAssistant.tsx' } })
      expect(invalid.isError).toBe(true)
    }
    const mobile = await client.callTool({ name: 'get_skill', arguments: { topic: 'mobile' } })
    const guide = getSkillTopic('mobile')
    expect(mobile.content).toEqual([{ type: 'text', text: guide }])
    expect(guide).toMatch(/^## Mobile\s+### /)
    for (const term of ['ResponsiveWorkspace', 'MobileTabBar', 'pulse={false}', '验收步骤'])
      expect(guide).toContain(term)
    expect(guide).not.toContain('## Tomo sync')
    const contribution = await client.callTool({ name: 'get_skill', arguments: { topic: 'contribute' } })
    const workflow = getSkillTopic('contribute')
    expect(contribution.content).toEqual([{ type: 'text', text: workflow }])
    expect(workflow).toMatch(/^## Contribute\s/)
    expect(workflow).not.toContain('## Verify')
    for (const term of [
      'tomo-design-team/ui', 'CONTRIBUTING.md', '.github/PULL_REQUEST_TEMPLATE.md',
      'search_components', './tomo-ui check', './tomo-ui pack', 'pnpm build:registry', 'explicit authorization',
    ]) expect(workflow).toContain(term)
    expect(
      (await client.callTool({ name: 'render_cape_frame', arguments: { slug: 'button', mode: 'invalid' } }))
        .isError,
    ).toBe(true)
  } finally {
    await client.close()
    await server.close()
  }
})
const bin = join(import.meta.dirname, '../bin/tomo-ui-mcp.js')
it.skipIf(!existsSync(join(import.meta.dirname, '../dist/server.js')))(
  'starts the built executable and returns a rendered example over stdio',
  async () => {
    const client = new Client({ name: 'test', version: '1' })
    try {
      await client.connect(new StdioClientTransport({ command: bin, args: [await temporary()] }))
      expect((await client.listTools()).tools.map((tool) => tool.name).sort()).toEqual(Object.keys(toolSchemas).sort())
      if (brandBuilt) {
        const listing = await client.callTool({ name: 'get_brand', arguments: { slug: 'tomo-brand' } })
        expect(JSON.stringify(listing.content)).toContain(portrait)
        expect(JSON.stringify(listing.content)).toContain(artwork)
        const source = await client.callTool({
          name: 'get_brand',
          arguments: { slug: 'tomo-brand', path: 'components/brand-kit.tsx' },
        })
        expect(JSON.stringify(source.content)).toContain('function TomoAvatar')
      }
      const result = await client.callTool({
        name: 'render_cape_frame',
        arguments: { slug: 'example-button' },
      })
      expect(result.isError).toBeFalsy()
      expect(JSON.stringify(result.content)).toContain('data-tomo-component')
    } finally {
      await client.close()
    }
  },
)
