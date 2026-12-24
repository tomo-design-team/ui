export interface SourceVersion {
  version: string
  updatedAt: string | null
  revision: string | null
}

export function sourceInfo(
  rootDir: string,
  sources: ReadonlyArray<{ path: string; name: string }>,
): Record<string, SourceVersion>
