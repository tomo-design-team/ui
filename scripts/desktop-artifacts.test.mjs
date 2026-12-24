import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { describe, expect, it, vi } from 'vitest'
import { prepareDesktopRelease, verifyDesktopRelease } from './desktop-artifacts.mjs'

const data = Buffer.from('test bytes')
const digest = createHash('sha256').update(data).digest('hex')
const name = `Tomo-0.1.0-1-arm64-${digest.slice(0, 12)}.dmg`
const path = 'releases/beta/' + name
const latest = 'releases/latest.json'
const file = { arch: 'arm64', format: 'dmg', path: '/' + path, bytes: data.length, sha256: digest }
const release = { version: '0.1.0', build: 1, notarized: false, minimumMacOS: '14.0', artifacts: [file] }
const manifest = (beta = release, history = []) => JSON.stringify({
  retentionLimit: 3, channels: { stable: { latest: null, history: [] }, beta: { latest: beta, history } },
})
function missing() {
  throw Object.assign(new Error('Missing fixture'), { code: 'ENOENT' })
}

describe('public desktop release', () => {
  it('verifies local bytes before returning the output files and download headers', async () => {
    const read = vi.fn(() => data)
    const request = vi.fn()
    const output = await prepareDesktopRelease(manifest(), read, request)
    expect(read).toHaveBeenCalledWith(path)
    expect(request).not.toHaveBeenCalled()
    expect(output.files).toEqual(new Map([[path, data]]))
    expect(JSON.parse(output.manifest)).toEqual(JSON.parse(manifest()))
    expect(output.headers).toContain('/' + path + '\n  Cache-Control: public, max-age=31536000, immutable')
    expect(output.headers).toContain('Content-Disposition: attachment; filename="' + name + '"')
  })

  it('restores a missing local file only from its exact production URL without redirects', async () => {
    const request = vi.fn(() => new Response(data))
    const output = await prepareDesktopRelease(manifest(), missing, request)
    expect(output.files.get(path)).toEqual(data)
    expect(request).toHaveBeenCalledOnce()
    expect(request).toHaveBeenCalledWith('https://tomo.kenvoai.com/' + path, expect.objectContaining({ redirect: 'error' }))
  })

  it('fails on local corruption or I/O errors without falling back to the network', async () => {
    const request = vi.fn()
    for (const read of [() => data.subarray(1), () => Buffer.alloc(data.length), () => { throw new Error('I/O') }])
      await expect(prepareDesktopRelease(manifest(), read, request)).rejects.toThrow()
    expect(request).not.toHaveBeenCalled()
  })

  it('rejects redirects, missing files, incorrect lengths, excessive streams and incorrect hashes', async () => {
    for (const response of [
      new Response(data, { status: 302 }), new Response(null, { status: 404 }),
      new Response(data, { headers: { 'content-length': '999' } }),
      new Response(data.subarray(1)), new Response(Buffer.alloc(data.length + 1)), new Response(Buffer.alloc(data.length)),
    ]) await expect(prepareDesktopRelease(manifest(), missing, () => response)).rejects.toThrow()
  })

  it('rejects untrusted paths and inconsistent metadata before reading any files', async () => {
    const read = vi.fn()
    const request = vi.fn()
    for (const patch of [
      { path: 'https://example.org/' + path }, { path: '/releases/beta/../' + name },
      { path: '/releases/stable/' + name }, { format: 'zip' }, { arch: 'x64' },
      { sha256: 'f'.repeat(64) }, { bytes: 0 }, { extra: 'unknown' },
    ]) {
      const invalid = manifest({ ...release, artifacts: [{ ...file, ...patch }] })
      await expect(prepareDesktopRelease(invalid, read, request)).rejects.toThrow()
    }
    await expect(prepareDesktopRelease(manifest(release, [release]), read, request)).rejects.toThrow()
    expect(read).not.toHaveBeenCalled()
    expect(request).not.toHaveBeenCalled()
  })

  it('verifies the assembled release independently and rejects stale, missing or unlisted files', async () => {
    const output = await prepareDesktopRelease(manifest(), () => data)
    const headers = readFileSync(new URL('../apps/web/public-headers.txt', import.meta.url), 'utf8') +
      '/assets/main.js\n  Cache-Control: public, max-age=31536000, immutable\n' + output.headers
    const entries = [latest, path, 'cli/example.zip', 'assets/main.js']
    const read = key => key === latest ? Buffer.from(output.manifest) : output.files.get(key)
    expect(verifyDesktopRelease(manifest(), entries, read, headers)).toEqual(new Set([path]))
    for (const invalid of [[latest], [...entries, 'releases/other.dmg'], [...entries, 'other.DMG']])
      expect(() => verifyDesktopRelease(manifest(), invalid, read, headers)).toThrow()
    expect(() => verifyDesktopRelease(manifest(null), entries, read, headers)).toThrow()
    expect(() => verifyDesktopRelease(manifest(), entries, read, headers.replace('no-store', 'public'))).toThrow()
    expect(() => verifyDesktopRelease(manifest(), entries, read, headers.replace('attachment', 'inline'))).toThrow()
    output.files.set(path, Buffer.alloc(data.length))
    expect(() => verifyDesktopRelease(manifest(), entries, read, headers)).toThrow(/SHA-256/)
  })
})
