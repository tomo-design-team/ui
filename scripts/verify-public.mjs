import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { gunzipSync } from 'node:zlib'
import { readZip, unpackTomoArchive } from '../packages/cape-adapter/dist/browser.js'
import { isPublicText } from './public-text.mjs'
import { verifyDesktopRelease } from './desktop-artifacts.mjs'

const root = 'apps/web/dist-public'
const origin = 'https://tomo.kenvoai.com'
const read = (path) => readFileSync(join(root, path))
const registry = JSON.parse(read('registry.json'))
const { downloads } = JSON.parse(readFileSync('.artifacts/site-meta.json'))
const entries = readdirSync(root, { recursive: true }).filter(path => statSync(join(root, path)).isFile())
const files = new Set(entries)
function check(label, text) {
  if (!isPublicText(text))
    throw new Error('Unexpected private or legacy reference in ' + label)
}
assert.equal(registry.homepage, origin)
assert.ok(read('registry.json').equals(read('r/registry.json')))
assert.equal(files.has('404.html'), false)
const headers = read('_headers').toString()
const desktop = verifyDesktopRelease(readFileSync('apps/web/desktop-releases.json', 'utf8'), entries, read, headers)
const immutable = [...headers.matchAll(/^\/(.+)\n  Cache-Control: .+immutable$/gm)].map(([, path]) => path)
assert.deepEqual(immutable.sort(), entries.filter(path => /^(assets|cli)\//.test(path) || desktop.has(path)).sort())
const rewrites = read('_redirects').toString().trim().split('\n')
const routes = [...readFileSync('apps/web/src/main.tsx', 'utf8').matchAll(/^  '(\/[^']+)':/gm)]
  .map(([, path]) => path.replace('$slug', '*') + ' / 200')
assert.deepEqual(rewrites.sort(), routes.sort())
const html = read('index.html').toString()
const startup = Array.from(html.matchAll(/(?:href|src)="\/(assets\/[^"]+)"/g), m => m[1])
assert.ok(startup.some(f => f.endsWith('.js')) && startup.some(f => f.endsWith('.css')))
assert.ok(startup.every(path => files.has(path) && !/Page-|Catalog-|Detail-/.test(path)))
const guide = read('llms.txt').toString()
assert.ok(!guide.includes('/#/'))
for (const item of registry.items) {
  const meta = item['x-tomo']
  assert.equal(meta.tomoSupported, true)
  assert.ok(guide.includes(origin + '/' + meta.kind + 's/' + meta.slug + ')'))
  assert.equal(JSON.parse(read('r/' + meta.slug + '.json')).name, item.name)
}
for (const path of entries) {
  check(path, path)
  if (desktop.has(path) || /\.(?:woff2|webp|zip)$/.test(path)) continue
  assert.match(path, /(?:^_(?:headers|redirects)$|\.(?:css|js|html|svg|json|txt|md)$)/i)
  check(path, read(path).toString())
}
const assets = ['catalog.json', 'brand.json', 'workbench.tomo'].map(name =>
  readFileSync('cli/assets/' + name + '.gz'))
check('CLI catalog', gunzipSync(assets[0]).toString())
const board = unpackTomoArchive(gunzipSync(assets[2]))
const frames = board.project.pages.flatMap(page => page.frames)
assert.equal(frames.length, 8)
for (const frame of frames) {
  check('frame ' + frame.id, frame.html)
  assert.ok(frame.html.includes('data-tomo-themes') && frame.html.includes('data-tomo-tokens'))
}
assert.equal(downloads.length, 5)
assert.equal(entries.filter(f => f.endsWith('.zip')).length, 5)
for (const { path, sha256, bytes } of downloads) {
  const zip = read(path)
  assert.equal(zip.length, bytes)
  assert.equal(createHash('sha256').update(zip).digest('hex'), sha256)
  const packageFiles = readZip(zip)
  assert.equal(packageFiles.size, 1)
  const [[name, data]] = packageFiles
  assert.match(name, /^tomo-ui(?:\.exe)?$/)
  const binary = Buffer.from(data)
  for (const gzip of assets) assert.ok(binary.includes(gzip), 'Unexpected embedded assets in ' + path)
  for (const marker of ['workbench.cape', 'tomo|cape', 'git.sysop', 'bigo.inner', '/Users/'])
    assert.ok(!binary.includes(marker), 'Unexpected private or legacy data in ' + path)
  assert.ok(binary.includes('tomo.kenvoai.com/cli'), 'Wrong CLI profile in ' + path)
}
console.log('Public build verified:', files.size, 'files,', registry.items.length, 'entries,',
  frames.length, 'frames,', downloads.length, 'CLI archives,', desktop.size, 'desktop downloads')
