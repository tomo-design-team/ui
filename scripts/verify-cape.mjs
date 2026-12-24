import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import {
  unpackCapeArchive,
  unpackDesignArchive,
  unpackTomoArchive,
} from '/Users/Bigo/Desktop/develop/tomo/packages/document-core/src/cape.ts'
import { validateTokenCollection } from '/Users/Bigo/Desktop/develop/tomo/packages/document-core/src/tokens.ts'

const rootDir = resolve(process.cwd())
const tomoPath = join(rootDir, '.artifacts/Tomo-UI.tomo')
const archivePath = join(rootDir, '.artifacts/Tomo-UI.cape')
const tokensPath = join(rootDir, '.artifacts/tokens.json')

const tomoBytes = new Uint8Array(readFileSync(tomoPath))
const bytes = new Uint8Array(readFileSync(archivePath))
const unpackedTomo = unpackTomoArchive(tomoBytes)
const designFromTomo = unpackDesignArchive(tomoBytes)
const unpacked = unpackCapeArchive(bytes)
const designFromCape = unpackDesignArchive(bytes)

assert.equal(unpackedTomo.tomoMeta.format, 1, 'Expected Tomo format 1')
assert.equal(unpackedTomo.tomoMeta.app, 'Tomo', 'Expected Tomo app marker')
assert.equal(designFromTomo.format, 'tomo', 'Expected auto-detected format tomo')
assert.equal(designFromCape.format, 'cape', 'Expected auto-detected format cape')
assert.equal(unpacked.capeMeta.format, 1, 'Expected Cape format 1')
assert.equal(unpackedTomo.snapshot.project.name, 'Tomo UI · Design System')
assert.equal(unpacked.snapshot.project.name, 'Tomo UI · Design System')
assert.equal(unpackedTomo.snapshot.project.pages.length, 8, 'Expected 8 Tomo pages')
assert.equal(unpacked.snapshot.project.pages.length, 8, 'Expected 8 pages')

const tomoFrames = unpackedTomo.snapshot.project.pages.flatMap((p) => p.frames)
const allFrames = unpacked.snapshot.project.pages.flatMap((p) => p.frames)
assert.equal(tomoFrames.length, 15, 'Expected 15 Tomo frames')
assert.equal(allFrames.length, 15, 'Expected 15 frames')
for (const frames of [tomoFrames, allFrames]) {
  for (const id of ['09-workspace-mobile', '15-responsive-workspace']) {
    const frame = frames.find((f) => f.id === id)
    assert.equal(frame?.w, 390, 'Missing mobile frame ' + id)
    assert.ok(frame.source.html.includes('data-name="Mobile Tab Bar"'), 'Missing mobile navigation ' + id)
  }
}
assert.deepEqual(
  tomoFrames.map((f) => [f.id, f.name, f.w]),
  allFrames.map((f) => [f.id, f.name, f.w]),
  'Expected identical frame structure between .tomo and .cape',
)
for (const expectedId of ['12-layout-chat-blocks', '13-multi-agent-ops', '14-collab-states-governance']) {
  const frame = allFrames.find((item) => item.id === expectedId)
  assert.ok(frame, 'Missing expected frame ' + expectedId)
}
const operations = allFrames.find((frame) => frame.id === '11-operations')?.source?.html ?? ''
for (const name of [
  'Stat Card',
  'Copy Field',
  'Step Pipeline',
  'Meter Bar',
  'Metric Trend Chart',
  'Capacity Pool Card',
  'Service Alert Strip',
]) {
  assert.ok(operations.includes('data-name="' + name + '"'), 'Missing Operations layer ' + name)
}

for (const frame of allFrames) {
  const html = frame.source?.html ?? ''
  assert.ok(frame.w > 0, `Invalid width on ${frame.id}`)
  assert.ok(html.includes('data-name='), `Missing data-name on ${frame.id}`)
  assert.ok(html.includes('var(--'), `Missing CSS token references on ${frame.id}`)
  assert.ok(!/%3C(?:%2F|\/)svg%3E/i.test(html.split('</style>')[0]), 'Residual SVG background on ' + frame.id)
  assert.ok(!/<script\b/i.test(html), `Forbidden <script> tag on ${frame.id}`)
  assert.ok(!/\b(?:src|href)\s*=\s*["']https?:/i.test(html), `Forbidden external resource on ${frame.id}`)
}

const tokens = JSON.parse(readFileSync(tokensPath, 'utf8'))
const tokenCheck = validateTokenCollection(tokens)
assert.equal(tokenCheck.ok, true, `Tomo validateTokenCollection failed: ${JSON.stringify(tokenCheck)}`)
assert.ok(unpackedTomo.tokens, 'Tomo archive should contain embedded tokens.json')
assert.equal(validateTokenCollection(unpackedTomo.tokens).ok, true, 'Embedded Tomo tokens failed validation')
assert.ok(unpacked.tokens, 'Archive should contain embedded tokens.json')
const embeddedCheck = validateTokenCollection(unpacked.tokens)
assert.equal(embeddedCheck.ok, true, `Embedded tokens failed validation: ${JSON.stringify(embeddedCheck)}`)

console.log(
  JSON.stringify(
    {
      verifiedWith: 'tomo/packages/document-core/src/cape.ts + tokens.ts',
      tomoPath,
      tomoBytes: tomoBytes.length,
      archivePath,
      capeBytes: bytes.length,
      pages: unpackedTomo.snapshot.project.pages.length,
      frames: tomoFrames.length,
      tokens: tokens.tokens.length,
      themes: tokens.themes.map((t) => t.name),
      formats: [designFromTomo.format, designFromCape.format],
      passed: true,
    },
    null,
    2,
  ),
)
