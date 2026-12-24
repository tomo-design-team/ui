import type { RegistryArtifacts } from './builder.js'

export const PUBLIC_SITE = 'https://tomo.kenvoai.com'

// Public preview links use History routes. Keep the separate JSON URLs for shadcn.
export function publicRegistryGuide({ index, items }: RegistryArtifacts, introduction: string): string {
  const root = index.homepage
  if (root !== PUBLIC_SITE) throw new Error('Unexpected public registry homepage')
  const lines = [introduction.trimEnd(), '', '[MCP and brand assets](' + root + '/docs/ai)']
  for (const kind of ['component', 'block', 'template'] as const) {
    const group = index.items.filter((item) => item['x-tomo'].kind === kind)
    if (!group.length) continue
    lines.push('', '## ' + kind[0].toUpperCase() + kind.slice(1) + 's', '')
    for (const item of group) {
      const meta = item['x-tomo']
      const title = item.title.replace(/[\r\n\[\]]/g, ' ')
      const description = item.description.replace(/\s+/g, ' ')
      const tags = [meta.category, ...meta.looks, ...(meta.tomoSupported ? ['.tomo'] : [])]
      const preview = root + '/' + kind + 's/' + meta.slug
      const source = root + '/r/' + meta.slug + '.json'
      lines.push(`- [${title}](${preview}) · [Source](${source}) — ${description} (${tags.join(', ')})`)
    }
  }
  const guide = lines.join('\n') + '\n'
  // Guard the actual source text as well as the index. Escape is a keyboard key.
  const content = JSON.stringify({ index, items, guide }).replaceAll('Escape', '')
  if (/cape|\bbigo\b|\blocalhost\b|\.(?:inner|internal|local)\b|\/Users\//i.test(content))
    throw new Error('Private reference in public registry')
  for (const [url] of content.matchAll(/https?:\/\/[^\s"'<>\\]+/gi)) {
    const { username, password, origin } = new URL(url)
    if (username || password || ![root, 'https://ui.shadcn.com', 'https://assets.example.org'].includes(origin))
      throw new Error('Unexpected URL in public registry')
  }
  return guide
}
