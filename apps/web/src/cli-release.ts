import { useLanguage } from './locale'

export function useCliRelease() {
  const { t } = useLanguage()
  const { version, downloads } = __TOMO_RELEASE__
  return {
    version,
    macNotice: t('macOS 版尚未通过 Apple 公证，系统可能阻止首次打开。', 'Apple has not notarized the macOS build. Your Mac may block it on first launch.'),
    downloads: downloads.map((target) => {
      const { os, arch, path } = target
      const platform = os === 'darwin'
        ? arch === 'arm64' ? t('macOS · Apple 芯片 (arm64)', 'macOS · Apple silicon (arm64)') : 'macOS · Intel (amd64)'
        : (os === 'windows' ? 'Windows' : 'Linux') + (arch === 'arm64' ? ' · ARM64' : ' · x64 (amd64)')
      return {
        ...target,
        platform,
        href: import.meta.env.BASE_URL + path,
        // Keep the name in sync with Content-Disposition on OSS.
        filename: path.slice(path.lastIndexOf('/') + 1),
      }
    }),
  }
}
