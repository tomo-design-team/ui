import { describe, expect, it } from 'vitest'
import { parseDesktopReleases } from './desktop-release'

const base = new URL('https://example.org/ui/')
const release = (...artifacts: unknown[]) => ({ version: '1.0.0', artifacts })
const manifest = (stable: unknown, beta: unknown = null) => ({
  retentionLimit: 3,
  channels: { beta: { latest: beta, history: [] }, stable: { latest: stable, history: [] } },
})
const dmg = (path: unknown, arch = 'arm64') => ({ arch, format: 'dmg', path })
const zip = (path: unknown, arch = 'arm64') => ({ arch, format: 'zip', path })

describe('desktop downloads', () => {
  it('resolves paths against the deployment root and returns stable before beta', () => {
    const stable = release(zip('releases/Tomo.zip'), dmg('/releases/Tomo.dmg'), dmg('releases/another.dmg'),
      dmg('./releases/Tomo-Intel.dmg', 'x64'), zip('releases/intel.zip', 'x64'))
    const beta = release(zip('https://example.org/ui/releases/beta/Tomo%20Beta.zip', 'universal'))
    expect(parseDesktopReleases(manifest(stable, beta), base)).toEqual([
      { channel: 'stable', version: '1.0.0', artifacts: [
        { arch: 'arm64', format: 'dmg', href: 'https://example.org/ui/releases/Tomo.dmg' },
        { arch: 'x64', format: 'dmg', href: 'https://example.org/ui/releases/Tomo-Intel.dmg' },
      ] },
      { channel: 'beta', version: '1.0.0', artifacts: [
        { arch: 'universal', format: 'zip', href: 'https://example.org/ui/releases/beta/Tomo%20Beta.zip' },
      ] },
    ])
  })

  it('supports root deployments, single-channel manifests and universal disk images', () => {
    const latest = release(dmg('/releases/Tomo.dmg', 'universal'))
    const result = parseDesktopReleases({ channels: { stable: { latest } } }, new URL('https://example.org/'))
    expect(result[0].artifacts[0].href).toBe('https://example.org/releases/Tomo.dmg')
  })

  it('preserves valid beta download details without trusting arbitrary display fields', () => {
    const sha256 = 'a'.repeat(64)
    const latest = {
      ...release({ ...dmg('/releases/test.dmg'), bytes: 1200, sha256 }),
      notarized: false, minimumMacOS: '14.0',
    }
    expect(parseDesktopReleases(manifest(null, latest), base)).toMatchObject([{
      channel: 'beta', notarized: false, minimumMacOS: '14.0', artifacts: [{ bytes: 1200, sha256 }],
    }])
    const invalid = { ...release({ ...dmg('/releases/test.dmg'), bytes: -1, sha256: 'bad' }),
      minimumMacOS: 'unknown', notarized: 'yes' }
    expect(parseDesktopReleases(manifest(null, invalid), base)).toEqual([{
      channel: 'beta', version: '1.0.0',
      artifacts: [{ arch: 'arm64', format: 'dmg', href: 'https://example.org/ui/releases/test.dmg' }],
    }])
  })

  it('skips unpublished channels and unsupported packages', () => {
    expect(parseDesktopReleases(manifest(null), base)).toEqual([])
    const stable = release(null, {}, zip('releases/app.zip', 'x86'), dmg('releases/a.zip'), { format: 'pkg' })
    expect(parseDesktopReleases(manifest(stable), base)).toEqual([])
    const beta = release(zip('releases/mac.zip'))
    expect(parseDesktopReleases(manifest(stable, beta), base).map(r => r.channel)).toEqual(['beta'])
  })

  it('rejects invalid structures instead of reporting an unpublished build', () => {
    for (const input of [null, [], {}, { channels: {} }, { channels: { beta: {} } }, manifest('1.2.3'),
      manifest({ version: ' ', artifacts: [] }), manifest({ version: '1.2.3', artifacts: {} })]) {
      expect(() => parseDesktopReleases(input, base)).toThrow()
    }
  })

  it('rejects links outside the site release directory, credentials and disguised files', () => {
    for (const path of [null, 123, 'outside.dmg', '/ui2/releases/app.dmg', '../releases/a.dmg',
      'https://example.org/releases/app.dmg', 'https://example.org/ui/releases-old/app.dmg',
      'https://example.org:1234/ui/releases/app.dmg', 'http://example.org/ui/releases/app.dmg',
      'https://not.example.org/ui/releases/app.dmg', 'https://user:pass@example.org/ui/releases/app.dmg',
      '//example.org/ui/releases/app.dmg', 'javascript:alert(1)//releases/Tomo.dmg', 'data:text/plain,Tomo.dmg',
      'releases/.dmg', 'releases/%2Ehidden.dmg', 'releases/a/../app.dmg', 'releases/%2e%2e/releases/app.dmg',
      'releases/%252e%252e%252fapp.dmg', 'releases/a%2F..%2Fapp.dmg', 'releases/..\\other.dmg',
      'releases/file.html?a=.dmg', 'releases/file.html#.dmg', 'releases/a%00.dmg', 'releases/%ZZ.dmg']) {
      expect(parseDesktopReleases(manifest(release(dmg(path))), base), String(path)).toEqual([])
    }
  })
})
