import { readFileSync } from 'node:fs'

export const skillTopics = ['core', 'theming', 'glass', 'brand', 'mobile', 'tomo-sync', 'cape-sync', 'contribute', 'verify', 'all'] as const
export type SkillTopic = (typeof skillTopics)[number]
const skill = readFileSync(new URL('../skills/tomo-ui/SKILL.md', import.meta.url), 'utf8')
const sections = new Map(
  skill
    .split(/(?=^## )/m)
    .slice(1)
    .map((section) => [section.split('\n')[0].slice(3).toLowerCase().replaceAll(' ', '-'), section.trim()]),
)
export function getSkillTopic(topic: SkillTopic = 'all'): string {
  if (topic === 'all') return skill
  const section = sections.get(topic === 'cape-sync' ? 'tomo-sync' : topic)
  if (!section) throw new Error('Unknown skill topic')
  return section
}
