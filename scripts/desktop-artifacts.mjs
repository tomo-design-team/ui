import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'

const origin = 'https://tomo.kenvoai.com'
const latest = 'releases/latest.json'

function fields(value, names) {
  assert.ok(value && typeof value === 'object' && !Array.isArray(value), 'Invalid desktop release record')
  assert.deepEqual(Object.keys(value).sort(), names.split(' ').sort(), 'Unexpected desktop release fields')
}

// Derive the only permitted paths before touching the filesystem or making a request.
function releasePlan(text) {
  const manifest = JSON.parse(text)
  fields(manifest, 'retentionLimit channels')
  assert.equal(manifest.retentionLimit, 3)
  fields(manifest.channels, 'stable beta')
  const artifacts = new Map()
  let headers = ''
  for (const channel of ['stable', 'beta']) {
    const section = manifest.channels[channel]
    fields(section, 'latest history')
    assert.ok(Array.isArray(section.history) && section.history.length <= manifest.retentionLimit)
    const releases = section.latest === null ? section.history : [section.latest, ...section.history]
    for (const release of releases) {
      fields(release, 'version build notarized minimumMacOS artifacts')
      assert.match(release.minimumMacOS, /^\d{1,2}(?:\.\d{1,2}){0,2}$/)
      const { version, build, notarized } = release
      assert.match(version, /^\d+\.\d+\.\d+(?:-[a-zA-Z0-9]+(?:[.-][a-zA-Z0-9]+)*)?$/)
      assert.ok(Number.isSafeInteger(build) && build > 0)
      assert.equal(typeof notarized, 'boolean')
      assert.ok(Array.isArray(release.artifacts) && release.artifacts.length > 0)
      const architectures = new Set()
      for (const file of release.artifacts) {
        fields(file, 'arch format path bytes sha256')
        const { arch, format, path, bytes, sha256 } = file
        assert.ok(['arm64', 'x64', 'universal'].includes(arch) && !architectures.has(arch))
        architectures.add(arch)
        assert.equal(format, 'dmg')
        assert.ok(Number.isSafeInteger(bytes) && bytes > 0 && bytes <= 25 * 1024 * 1024)
        assert.match(sha256, /^[a-f0-9]{64}$/)
        const name = `Tomo-${version}-${build}-${arch}-${sha256.slice(0, 12)}.dmg`
        assert.equal(path, `/releases/${channel}/${name}`)
        const key = path.slice(1)
        assert.ok(!artifacts.has(key), 'Duplicate desktop download: ' + key)
        artifacts.set(key, file)
        headers += path + '\n  Cache-Control: public, max-age=31536000, immutable\n' +
          '  Content-Type: application/x-apple-diskimage\n' +
          `  Content-Disposition: attachment; filename="${name}"\n`
      }
    }
  }
  return { manifest: JSON.stringify(manifest) + '\n', artifacts, headers }
}

function verifyBytes(file, data) {
  assert.equal(data.length, file.bytes, 'Incorrect desktop download size: ' + file.path)
  assert.equal(createHash('sha256').update(data).digest('hex'), file.sha256,
    'Incorrect desktop download SHA-256: ' + file.path)
}

async function restore(file, request) {
  const response = await request(origin + file.path, { redirect: 'error', signal: AbortSignal.timeout(120_000) })
  assert.equal(response.status, 200, 'Could not restore desktop download: ' + file.path)
  const length = response.headers.get('content-length')
  if (length !== null) assert.equal(length, String(file.bytes), 'Incorrect Content-Length: ' + file.path)
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    assert.ok(size <= file.bytes, 'Oversized desktop download: ' + file.path)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks)
}

export async function prepareDesktopRelease(text, readArtifact, request = fetch) {
  const { manifest, artifacts, headers } = releasePlan(text)
  const files = new Map()
  for (const [key, file] of artifacts) {
    let data
    try {
      data = await readArtifact(key)
    } catch (error) {
      if (error.code !== 'ENOENT') throw error
      data = await restore(file, request)
    }
    verifyBytes(file, data)
    files.set(key, data)
  }
  return { manifest, files, headers }
}

export function verifyDesktopRelease(text, entries, read, headers) {
  const plan = releasePlan(text)
  assert.equal(read(latest).toString(), plan.manifest, 'Public desktop manifest differs from release plan')
  const paths = [...plan.artifacts.keys()]
  assert.deepEqual(entries.filter(path => path.startsWith('releases/') || /\.dmg$/i.test(path)).sort(),
    [latest, ...paths].sort(), 'Unexpected or missing desktop download')
  const releaseHeaders = headers.split(/\n(?=\/)/).filter(line => line.startsWith('/releases/'))
  assert.equal(releaseHeaders.join('\n').trimEnd(), ('/' + latest + '\n  Cache-Control: no-store\n' + plan.headers).trimEnd())
  for (const [key, file] of plan.artifacts) verifyBytes(file, read(key))
  return new Set(paths)
}
