export interface DesktopRelease {
  channel: 'stable' | 'beta'
  version: string
  notarized?: boolean
  minimumMacOS?: string
  artifacts: {
    arch: 'arm64' | 'x64' | 'universal'
    format: 'dmg' | 'zip'
    href: string
    bytes?: number
    sha256?: string
  }[]
}

type Artifact = DesktopRelease['artifacts'][number]

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function parseArtifact(value: unknown, base: URL): Artifact | undefined {
  if (!record(value)) return
  const { arch, format, path } = value
  if (arch !== 'arm64' && arch !== 'x64' && arch !== 'universal') return
  if (format !== 'dmg' && format !== 'zip') return
  if (typeof path !== 'string' || path.trim() !== path || !path.toLowerCase().endsWith('.' + format)) return

  // Check the original segments before URL normalization removes traversal.
  // Permit encoded file names but never escaped separators or a second decoding pass.
  if (/[\\?#\x00-\x1f\x7f]|%(?:2f|25|5c)/i.test(path)) return
  try {
    const decoded = decodeURIComponent(path)
    if (/[\\?#\x00-\x1f\x7f]|(?:^|\/)\.{1,2}(?:\/|$)/.test(decoded.replace(/^\.\//, ''))) return
    // Existing manifests use /releases/ relative to the deployment root, even on OSS.
    const relative = path.startsWith('/releases/') ? path.slice(1) : path
    if (!/^(?:\.\/)?releases\/|^https?:\/\/[^/@]+\//i.test(relative)) return
    const url = new URL(relative, base)
    const prefix = base.pathname + 'releases/'
    if (url.origin !== base.origin || url.username || url.password || !url.pathname.startsWith(prefix)) return
    const file = decodeURIComponent(url.pathname.slice(prefix.length))
    if (file.split('/').some(part => !part.trim() || part.trimStart().startsWith('.'))) return
    const { bytes, sha256 } = value
    return {
      arch, format, href: url.href,
      ...typeof bytes === 'number' && Number.isSafeInteger(bytes) && bytes > 0 && { bytes },
      ...typeof sha256 === 'string' && /^[0-9a-f]{64}$/.test(sha256) && { sha256 },
    }
  } catch {
    return
  }
}

export function parseDesktopReleases(input: unknown, base: URL): DesktopRelease[] {
  if (!/^https?:$/.test(base.protocol) || base.username || base.password || !base.pathname.endsWith('/'))
    throw new Error('Invalid desktop release base')
  if (!record(input) || !record(input.channels) || !('stable' in input.channels || 'beta' in input.channels))
    throw new Error('Invalid desktop release manifest')

  const releases: DesktopRelease[] = []
  for (const channel of ['stable', 'beta'] as const) {
    const section = input.channels[channel]
    if (section === undefined) continue
    if (!record(section) || !('latest' in section)) throw new Error('Invalid desktop release channel')
    const { latest } = section
    if (latest === null) continue
    if (!record(latest) || typeof latest.version !== 'string' || !latest.version.trim() || !Array.isArray(latest.artifacts))
      throw new Error('Invalid desktop release entry')
    const byArch = new Map<Artifact['arch'], Artifact>()
    for (const item of latest.artifacts) {
      const artifact = parseArtifact(item, base)
      if (!artifact) continue
      const previous = byArch.get(artifact.arch)
      if (!previous || (previous.format === 'zip' && artifact.format === 'dmg')) byArch.set(artifact.arch, artifact)
    }
    const { notarized, minimumMacOS } = latest
    if (byArch.size) releases.push({
      channel, version: latest.version.trim(), artifacts: [...byArch.values()],
      ...typeof notarized === 'boolean' && { notarized },
      ...typeof minimumMacOS === 'string' && /^\d{1,2}(?:\.\d{1,2}){0,2}$/.test(minimumMacOS) && { minimumMacOS },
    })
  }
  return releases
}
