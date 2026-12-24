import { expect, it } from 'vitest'
import { isContributionData, summarize } from './contributions'
const updatedAt = '2026-01-02T02:00:00Z'
const first = '2025-12-27T00:00:00Z'
const item = { title: 'Example', author: 'A', date: updatedAt }
const data = {
  updatedAt, truncated: false,
  commits: [
    { ...item, sha: '1'.repeat(40), date: first },
    { ...item, sha: '2'.repeat(40), author: null },
    { ...item, sha: '3'.repeat(40), author: 'check[bot]' },
    { ...item, sha: '4'.repeat(40), author: 'Earlier', date: '2025-12-26T23:59:59Z' },
    { ...item, sha: '5'.repeat(40), author: 'Future', date: '2026-01-02T02:00:01Z' },
  ],
  pulls: [
    { ...item, number: 1, author: 'a', state: 'merged' as const },
    { ...item, number: 2, author: 'B', state: 'open' as const },
    { ...item, number: 3, author: 'B', state: 'closed' as const },
  ],
}

it('uses UTC calendar days, counts linked authors once and keeps PR states distinct', () => {
  const weekly = summarize(data, 7)
  expect(weekly).toMatchObject({ commits: 3, merged: 1, open: 1, closed: 1 })
  expect(weekly.authors).toHaveLength(2)
  expect(weekly.authors[0]).toMatchObject({ commits: 1, pulls: 1 })
  expect(weekly.points).toHaveLength(7)
  expect(weekly.points[0].values.commits).toBe(1)
  expect(weekly.points[1].values).toEqual({ commits: 0, pulls: 0 })
  expect(weekly.points.at(-1)?.values).toEqual({ commits: 2, pulls: 3 })
  expect(summarize(data, 30).commits).toBe(4)
  expect(summarize({ ...data, commits: [], pulls: [] }, 90).authors).toHaveLength(0)
})

it('rejects invalid data before creating links or drawing a chart', () => {
  expect(isContributionData(data)).toBe(true)
  expect(isContributionData({ ...data, pulls: [{ ...data.pulls[0], kind: 'component', slug: 'my-button' }] })).toBe(true)
  for (const invalid of [null, {}, { updatedAt: 'invalid' }, { commits: [null] }, { pulls: [{ ...item, number: -1 }] },
    { pulls: [{ ...data.pulls[0], kind: 'component', slug: {} }] }, { pulls: [{ ...data.pulls[0], kind: 'block' }] },
    { commits: [{ ...item, sha: '../..' }] }, { pulls: [{ ...data.pulls[0], author: '../other' }] }])
    expect(isContributionData(invalid && Object.keys(invalid).length ? { ...data, ...invalid } : invalid)).toBe(false)
})
