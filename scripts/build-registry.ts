import { readFile, writeFile, copyFile, mkdir, readdir } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { UI_COMPONENT_CATALOG } from '../packages/ui/dist/catalog.js'
import { BLOCK_CATALOG } from '../packages/blocks/dist/catalog.js'
import { TEMPLATE_CATALOG } from '../packages/templates/dist/catalog.js'
import {
  buildRegistryArtifacts, writeRegistryToDisk, publicRegistryGuide, PUBLIC_SITE, type RegistryBuildInput,
} from '../packages/registry/dist/index.js'
import { generateLlmsTxt } from '../packages/mcp/dist/index.js'
import { buildCapeTokenCollection } from '../packages/tokens/dist/index.js'

const rootDir = resolve(fileURLToPath(new URL('..', import.meta.url)))
const outDir = join(rootDir, 'apps/web/public')

function buildCssVars() {
  const light = buildCapeTokenCollection({ look: 'standard', mode: 'light', accent: 'blue', backdrop: 'plain' })
  const lightMap: Record<string, string> = {}
  const darkMap: Record<string, string> = {}
  for (const token of light.tokens) {
    lightMap[token.name] = token.value
    if (token.themes?.dark) darkMap[token.name] = token.themes.dark
  }
  return { light: lightMap, dark: darkMap }
}

async function readSource(relPath: string): Promise<string> {
  return readFile(join(rootDir, relPath), 'utf8')
}

async function main() {
  const isPublic = process.env.TOMO_UI_PUBLIC === '1'
  const support = isPublic ? { tomoSupported: true } : { capeSupported: true }
  const cssVars = buildCssVars()
  const inputs: RegistryBuildInput[] = []

  // Cache source file reads so shared primitives files (Actions.tsx, etc.) are read once
  const fileCache = new Map<string, string>()
  const cachedRead = async (relPath: string) => {
    const existing = fileCache.get(relPath)
    if (existing !== undefined) return existing
    const content = await readSource(relPath)
    fileCache.set(relPath, content)
    return content
  }

  for (const comp of UI_COMPONENT_CATALOG) {
    const content = await cachedRead(comp.sourceHint)
    inputs.push({
      name: comp.slug,
      type: 'registry:ui',
      title: comp.name,
      description: comp.description,
      dependencies: comp.dependencies,
      registryDependencies: comp.registryDependencies,
      files: [
        {
          path: comp.sourceHint.replace(/^packages\/ui\/src\//, 'ui/'),
          type: 'registry:ui',
          content,
        },
      ],
      cssVars: comp.slug === 'button' ? cssVars : undefined,
      meta: {
        slug: comp.slug,
        kind: 'component',
        category: comp.category,
        looks: comp.looks,
        ...support,
        defaultSize: comp.defaultSize,
        keywords: [comp.category, comp.name, comp.slug],
        motionSpec: comp.motionSpec,
      },
    })
  }

  for (const block of BLOCK_CATALOG) {
    const content = await cachedRead(block.sourceFile)
    inputs.push({
      name: block.slug,
      type: 'registry:block',
      title: block.name,
      description: block.description,
      dependencies: block.dependencies,
      registryDependencies: block.registryDependencies,
      files: [
        {
          path: block.sourceFile.replace(/^packages\/blocks\/src\//, 'blocks/'),
          type: 'registry:block',
          content,
        },
      ],
      meta: {
        slug: block.slug,
        kind: 'block',
        category: block.category,
        looks: block.looks,
        ...support,
        defaultSize: block.defaultSize,
        keywords: block.keywords,
      },
    })
  }

  for (const tpl of TEMPLATE_CATALOG) {
    const content = await cachedRead(tpl.sourceFile)
    inputs.push({
      name: tpl.slug,
      type: 'registry:block',
      title: tpl.name,
      description: tpl.description,
      dependencies: ['@tomo-design/ui', '@tomo-design/blocks', '@tomo-design/tokens', 'lucide-react'],
      registryDependencies: tpl.blocks,
      files: [
        {
          path: tpl.sourceFile.replace(/^packages\/templates\/src\//, 'templates/'),
          type: 'registry:block',
          content,
        },
      ],
      meta: {
        slug: tpl.slug,
        kind: 'template',
        category: tpl.category,
        looks: tpl.looks,
        ...support,
        defaultSize: tpl.defaultSize,
        keywords: tpl.keywords,
      },
    })
  }

  const artifacts = buildRegistryArtifacts(inputs, {
    name: 'tomo-ui',
    version: '0.2.0',
    homepage: isPublic ? process.env.TOMO_UI_SITE_URL || PUBLIC_SITE : 'https://github.com/tomo-design-team/ui',
  })

  // Reuse the MCP introduction and brand skill. The public index links each
  // example to both its browser route and its downloadable source.
  const llmsTxt = isPublic
    ? publicRegistryGuide(artifacts, generateLlmsTxt({ ...artifacts.index, items: [] }))
    : generateLlmsTxt(artifacts.index, process.env.TOMO_UI_SITE_URL || 'http://127.0.0.1:5180')
  await mkdir(join(outDir, 'r'), { recursive: true })
  if (isPublic) {
    // Vite copies the entire directory, including files left over from an older build.
    const expected = new Set(['registry.json', ...Object.keys(artifacts.items).map(slug => slug + '.json')])
    for (const entry of await readdir(join(outDir, 'r'), { withFileTypes: true })) {
      if (!entry.isFile() || !expected.has(entry.name)) throw new Error('Unexpected public registry file')
    }
  }
  const { indexPath, itemCount } = await writeRegistryToDisk(outDir, artifacts)
  await copyFile(indexPath, join(outDir, 'r/registry.json'))

  await writeFile(join(outDir, 'llms.txt'), llmsTxt + '\n', 'utf8')

  console.log(
    JSON.stringify(
      {
        indexPath,
        itemCount,
        components: UI_COMPONENT_CATALOG.length,
        blocks: BLOCK_CATALOG.length,
        templates: TEMPLATE_CATALOG.length,
        llmsTxtPath: join(outDir, 'llms.txt'),
      },
      null,
      2,
    ),
  )
}

main().catch((error) => {
  console.error(error)
  process.exit(1)
})
