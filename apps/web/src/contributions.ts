import type { ContributionData } from '../../../worker/contributions'

const dayMs = 86_400_000
const validTime = (date: unknown) => typeof date === 'string' && Number.isFinite(Date.parse(date))
function validItem(item: { title: string; date: string; author: string | null }) {
  return item && typeof item.title === 'string' && validTime(item.date) &&
    (item.author === null || (typeof item.author === 'string' && /^[a-z0-9][a-z0-9_-]{0,99}(\[bot\])?$/i.test(item.author)))
}

export function isContributionData(value: unknown): value is ContributionData {
  const data = value as Partial<ContributionData> | null
  return !!data && validTime(data.updatedAt) && typeof data.truncated === 'boolean' &&
    Array.isArray(data.commits) && data.commits.every(c => validItem(c) && typeof c.sha === 'string' && /^[a-f0-9]{40}$/.test(c.sha)) &&
    Array.isArray(data.pulls) && data.pulls.every(p => validItem(p) && Number.isSafeInteger(p.number) && p.number > 0 &&
      ['open', 'merged', 'closed'].includes(p.state) &&
      ((p.kind === undefined && p.slug === undefined) ||
        (typeof p.kind === 'string' && ['component', 'block', 'template', 'tokens', 'docs'].includes(p.kind) &&
          typeof p.slug === 'string' && p.slug.length <= 128 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.slug))))
}

// A snapshot always describes its own UTC calendar window, even if viewed offline later.
export function summarize(data: ContributionData, days: number) {
  const end = Date.parse(data.updatedAt)
  const start = Math.floor(end / dayMs) * dayMs - (days - 1) * dayMs
  const points = Array.from({ length: days }, (_, i) => ({
    date: new Date(start + i * dayMs).toISOString().slice(0, 10),
    values: { commits: 0, pulls: 0 },
  }))
  const people = new Map<string, { login: string; commits: number; pulls: number }>()
  const activity = [...data.commits, ...data.pulls]
    .filter(item => Date.parse(item.date) >= start && Date.parse(item.date) <= end)
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))
  const totals = { commits: 0, open: 0, closed: 0, merged: 0 }
  for (const item of activity) {
    const kind = 'sha' in item ? 'commits' : 'pulls'
    totals['sha' in item ? 'commits' : item.state]++
    points[Math.floor((Date.parse(item.date) - start) / dayMs)].values[kind]++
    if (!item.author || item.author.endsWith('[bot]')) continue
    const key = item.author.toLowerCase()
    const author = people.get(key) ?? { login: item.author, commits: 0, pulls: 0 }
    author[kind]++
    people.set(key, author)
  }
  const authors = [...people.values()].sort((a, b) =>
    b.commits - a.commits || b.pulls - a.pulls || a.login.localeCompare(b.login),
  )
  return { ...totals, authors, points, activity }
}
