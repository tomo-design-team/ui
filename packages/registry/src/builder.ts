import { mkdir, readdir, readFile, writeFile, realpath } from 'node:fs/promises'
import { join, relative, resolve, sep } from 'node:path'
import type {
  RegistryFile,
  RegistryIndex,
  RegistryItem,
  RegistryItemType,
  RegistryTomoMeta,
} from './types.js'
import {
  DEFAULT_HOMEPAGE,
  DEFAULT_REGISTRY_NAME,
  DEFAULT_VERSION,
  REGISTRY_SCHEMA,
  normalizeRegistryIndex,
  normalizeRegistryItem,
  registryType,
  validateRegistryIndex,
  validateRegistryItem,
  validateRegistryPath,
} from './schema.js'

export type RegistryBuildInput = Pick<
  RegistryItem,
  'title' | 'description' | 'files' | 'dependencies' | 'devDependencies' | 'registryDependencies' | 'cssVars'
> & {
  name?: string
  type?: RegistryItemType
} & ({ meta: RegistryItem['x-tomo'] } | { 'x-tomo': RegistryItem['x-tomo'] })
export type RegistryArtifacts = { index: RegistryIndex; items: Record<string, RegistryItem> }
export type RegistryOptions = Partial<Pick<RegistryIndex, 'name' | 'version' | 'homepage'>>

export function buildRegistryArtifacts(
  inputs: RegistryBuildInput[],
  options: RegistryOptions = {},
): RegistryArtifacts {
  const items: Record<string, RegistryItem> = Object.create(null)
  const summaries = inputs.map((input) => {
    const meta = 'meta' in input ? input.meta : input['x-tomo']
    if (Object.hasOwn(items, meta.slug)) throw new Error('Duplicate registry slug: ' + meta.slug)
    const { title, description, files, dependencies, devDependencies, registryDependencies, cssVars } = input
    const item = normalizeRegistryItem({
      name: input.name ?? meta.slug,
      type: input.type ?? registryType(meta.kind),
      title,
      description,
      files,
      dependencies,
      devDependencies,
      registryDependencies,
      cssVars,
      'x-tomo': meta,
    })
    items[item.name] = item
    const { $schema, files: sources, cssVars: vars, devDependencies: dev, ...summary } = item
    const { preview, ...metadata } = summary['x-tomo']
    return { ...summary, 'x-tomo': metadata }
  })
  const index = normalizeRegistryIndex({
    $schema: REGISTRY_SCHEMA,
    name: DEFAULT_REGISTRY_NAME,
    version: DEFAULT_VERSION,
    homepage: DEFAULT_HOMEPAGE,
    ...options,
    items: summaries,
  })
  return { index, items }
}

export async function writeRegistryToDisk(outDir: string, { index, items }: RegistryArtifacts) {
  validateRegistryIndex(index)
  const files = index.items.map(({ name }) => {
    const item = validateRegistryItem(items[name])
    if (item.name !== name) throw new Error('Mismatched registry item')
    return item
  })
  const dir = resolve(outDir),
    indexPath = join(dir, 'registry.json')
  await mkdir(join(dir, 'r'), { recursive: true })
  for (const item of files)
    await writeFile(join(dir, 'r', item.name + '.json'), JSON.stringify(item, null, 2) + '\n')
  await writeFile(indexPath, JSON.stringify(index, null, 2) + '\n')
  return { indexPath, itemCount: files.length }
}

export interface ScanOptions {
  kind?: RegistryTomoMeta['kind']
  /** Optional allowlist relative to the source directory, e.g. ['button.tsx']. */
  files?: string[]
  prefix?: string
}
/** Read source text only. Catalog code is never imported or executed. */
export async function scanPackageCatalogFiles(
  sourceDir: string,
  options: ScanOptions = {},
): Promise<RegistryFile[]> {
  const root = await realpath(sourceDir)
  const paths: string[] = []
  async function visit(directory: string) {
    for (const entry of await readdir(directory, { withFileTypes: true })) {
      if (
        entry.name.startsWith('.') ||
        ['node_modules', 'dist', 'coverage', '__tests__'].includes(entry.name)
      )
        continue
      const path = join(directory, entry.name)
      if (entry.isDirectory()) await visit(path)
      else if (entry.isFile()) paths.push(relative(root, path).split(sep).join('/'))
    }
  }
  if (options.files) paths.push(...options.files)
  else await visit(root)
  const files: RegistryFile[] = []
  for (const path of paths.sort()) {
    validateRegistryPath(path)
    if (!/\.(?:tsx?|jsx?|css)$/.test(path) || /\.(?:d|spec|test|stories)\.[jt]sx?$/.test(path)) continue
    const file = join(root, path)
    if ((await realpath(file)) !== file) throw new TypeError('Registry symlinks are not supported')
    const outputPath = options.prefix ? options.prefix + '/' + path : path
    validateRegistryPath(outputPath)
    files.push({
      path: outputPath,
      content: await readFile(file, 'utf8'),
      type: path.endsWith('.css') ? 'registry:style' : registryType(options.kind ?? 'component'),
    })
  }
  return files
}
