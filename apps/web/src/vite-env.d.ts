/// <reference types="vite/client" />

declare module 'virtual:tomo-workbench' {
  const source: import('@tomo-design/cape-adapter/browser').CapeArchiveBuildOptions | string
  export default source
}

declare const __TOMO_RELEASE__: {
  version: string
  updatedAt: string
  downloads: {
    os: 'darwin' | 'linux' | 'windows'
    arch: 'arm64' | 'amd64'
    path: string
    sha256: string
    bytes: number
  }[]
}
