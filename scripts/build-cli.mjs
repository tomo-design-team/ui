import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, posix } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gzipSync } from 'node:zlib'
import ts from 'typescript'
import { UI_COMPONENT_CATALOG } from '../packages/ui/dist/catalog.js'
import { BLOCK_CATALOG } from '../packages/blocks/dist/catalog.js'
import { TEMPLATE_CATALOG } from '../packages/templates/dist/catalog.js'
import { packTomoArchive, packCapeArchive } from '../packages/cape-adapter/dist/browser.js'
import { buildBrand } from './build-brand.mjs'
import { sourceInfo } from './source-info.mjs'
import { workbenchProject } from './workbench.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const artifacts = join(root, '.artifacts')
const isPublic = process.env.TOMO_UI_PUBLIC === '1'
const read = (path) => readFileSync(join(root, path), 'utf8')
const entries = [...UI_COMPONENT_CATALOG, ...BLOCK_CATALOG, ...TEMPLATE_CATALOG]
const sources = entries.map((e) => ({ path: e.sourceHint ?? e.sourceFile, name: e.name }))
const versions = sourceInfo(root, sources)
const project = workbenchProject()
const registry = JSON.parse(read('apps/web/public/registry.json'))
const files = Object.create(null)

// Keep one copy of shared primitives. Follow the package's relative imports so a
// downloaded component can resolve helpers like ../utils/cn.js without the monorepo.
function collect(source, pkg, paths, deps, output = files) {
  if (!source.startsWith('packages/' + pkg + '/src/')) throw new Error('Unexpected source ' + source)
  const path = source.replace('/src/', '/').slice('packages/'.length)
  if (paths.has(path)) return
  paths.add(path)
  let content = read(source)
  // The standalone brand demos only use the appearance API. Skip the
  // compatibility exports before collecting their transitive source files.
  if (isPublic && path === 'tokens/index.ts')
    content = content.replace(/^export \* from '\.\/cape\.js'\n?/m, '')
  // Blocks import the public interfaces from the barrel using import type. Drop the
  // unrelated component exports so adding a single block doesn't copy every block.
  if (path === 'blocks/index.ts' || path === 'templates/index.ts') {
    content = content.replace(/^export .* from '(?!\.\/types\.js').+\n?/gm, '')
  }
  output[path] = content
  for (const { fileName } of ts.preProcessFile(content).importedFiles) {
    if (!fileName.startsWith('.')) {
      deps.add(
        fileName
          .split('/')
          .slice(0, fileName.startsWith('@') ? 2 : 1)
          .join('/'),
      )
      continue
    }
    const base = posix.join(dirname(source), fileName.replace(/\.js$/, ''))
    const local = ['.ts', '.tsx'].map((ext) => base + ext).find((path) => existsSync(join(root, path)))
    if (!local) throw new Error('Unresolved relative dependency ' + fileName + ' in ' + source)
    collect(local, pkg, paths, deps, output)
  }
}

const bySlug = new Map(registry.items.map((entry) => [entry.name, entry]))
const items = entries.map((e, i) => {
  const item = bySlug.get(e.slug)
  if (!item) throw new Error('Missing registry item ' + e.slug)
  const { path, name } = sources[i]
  const deps = new Set(item.dependencies)
  const paths = new Set()
  collect(path, path.split('/')[1], paths, deps)
  return { ...item, sourceInfo: versions[path + '#' + name], dependencies: [...deps], files: [...paths] }
})
const assets = join(root, 'cli/assets')
const approved = join(artifacts, 'approved')
mkdirSync(assets, { recursive: true })
mkdirSync(approved, { recursive: true })
const compress = (name, data) => writeFileSync(join(assets, name + '.gz'), gzipSync(data, { level: 9 }))
// The site and the Go tool share a release. Registry schema and package versions are independent.
const { version } = JSON.parse(read('apps/web/package.json'))
const images = await buildBrand({ root, read, version, collect, files, items })
const catalog = JSON.stringify({ version, items, files })
if (isPublic) {
  for (const [label, text] of [['catalog', catalog], ['workbench', JSON.stringify(project)]]) {
    if (/cape|git\.sysop|bigo\.inner|\/Users\//i.test(text.replaceAll('Escape', '')))
      throw new Error('Private or unsupported reference in public ' + label)
  }
}
compress('brand.json', JSON.stringify(images))
compress('catalog.json', catalog)
const formats = [['tomo', packTomoArchive]]
if (!isPublic) formats.push(['cape', packCapeArchive])
for (const [format, pack] of formats) {
  const archive = pack(project)
  writeFileSync(join(approved, 'Tomo-Workbench.' + format), archive)
  compress('workbench.' + format, archive)
}
writeFileSync(join(artifacts, 'workbench.json'), JSON.stringify(project))
console.log('Tomo UI', version, items.length, 'entries,', Object.keys(files).length, 'source files')
if (!process.argv.includes('--assets-only')) {
  const downloads = JSON.parse(
    execFileSync('go', ['run', './internal/release'], {
      cwd: join(root, 'cli'),
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'inherit'],
    }),
  )
  writeFileSync(join(artifacts, 'site-meta.json'), JSON.stringify({ versions, version, downloads }))
}
