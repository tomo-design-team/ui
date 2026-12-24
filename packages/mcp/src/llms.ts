import { validateHomepage, validateRegistryIndex, type RegistryIndex } from '@tomo-design/registry'
import { getSkillTopic } from './skills.js'

export function generateLlmsTxt(index: RegistryIndex, baseUrl = index.homepage): string {
  validateRegistryIndex(index)
  validateHomepage(baseUrl)
  const root = baseUrl.replace(/\/+$/, '')
  const lines = [
    '# Tomo UI',
    '',
    '> React components, blocks and templates with editable .tomo designs.',
    '',
    '## For agents',
    '',
    '- [Registry](' + root + '/registry.json)',
    '- [Tomo UI agent skill](' + root + '/SKILL.md)',
    '- Use match_screen or search_components to find an item. Request its source with includeCode.',
    '- Run npx shadcn@latest add ' + root + '/r/<slug>.json to install an item.',
    '- Use get_skill for theming, glass, brand, mobile layout and verification.',
    '- Read get_skill({topic:"contribute"}) to prepare a local patch and PR draft for Tomo UI.',
    '- Read get_skill({topic:"tomo-sync"}) and use export_tomo_archive to create a new .tomo file.',
    '- Discover Tomo IP with search_components({query:"",kind:"brand"}) and get_skill({topic:"brand"}).',
    '',
    getSkillTopic('brand'),
  ]
  for (const kind of ['component', 'block', 'template'] as const) {
    const items = index.items.filter((item) => item['x-tomo'].kind === kind)
    if (!items.length) continue
    lines.push('', '## ' + kind[0].toUpperCase() + kind.slice(1) + 's', '')
    for (const item of items) {
      const meta = item['x-tomo']
      lines.push(
        '- [' +
          item.title.replace(/[\r\n\[\]]/g, ' ') +
          '](' +
          root +
          '/r/' +
          meta.slug +
          '.json) — ' +
          item.description.replace(/\s+/g, ' ') +
          ' (' +
          [meta.category, ...meta.looks, ...((meta.tomoSupported ?? meta.capeSupported) ? ['.tomo'] : [])].join(', ') +
          ')',
      )
    }
  }
  return lines.join('\n') + '\n'
}
