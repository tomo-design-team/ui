// Explicit release step only. Normal builds and visitors never need a GitHub login.
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync } from 'node:fs'
import { fetchContributions } from '../worker/contributions.ts'

const repo = 'repos/tomo-design-team/ui'
const api = (...args) => execFileSync('gh', ['api', '--hostname', 'github.com', ...args], {
  encoding: 'utf8', maxBuffer: 16 * 1024 * 1024, timeout: 20_000,
  env: { ...process.env, GH_PROMPT_DISABLED: '1' },
})
const metadata = JSON.parse(api(repo))
if (metadata.full_name !== 'tomo-design-team/ui' || metadata.visibility !== 'public')
  throw new Error('Expected the public Tomo UI repository')

const data = await fetchContributions({
  async fetch(input) {
    const url = new URL(input)
    if (url.origin !== 'https://api.github.com' || !['/' + repo + '/commits', '/' + repo + '/pulls'].includes(url.pathname))
      throw new Error('Unexpected snapshot endpoint')
    const result = api('--include', url.pathname + url.search)
    const header = result.split(/\r?\n\r?\n/, 1)[0]
    const next = /^link:.*rel="next"/im.test(header)
    return new Response(result.slice(header.length).trimStart(), {
      headers: next ? { Link: '<next>; rel="next"' } : {},
    })
  },
})
mkdirSync('.artifacts', { recursive: true })
writeFileSync('.artifacts/contributions.json', JSON.stringify(data) + '\n')
console.log('GitHub snapshot', data.updatedAt, data.commits.length, 'commits,', data.pulls.length, 'pull requests')
