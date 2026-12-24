import { isPublicText } from '../scripts/public-text.mjs'

type Activity = { date: string, title: string, author: string | null }
type Commit = Activity & { sha: string }
const kinds = ['component', 'block', 'template', 'tokens', 'docs'] as const
type Pull = Activity & {
  number: number
  state: 'open' | 'merged' | 'closed'
  kind?: typeof kinds[number]
  slug?: string
}

export type ContributionData = {
  updatedAt: string
  truncated: boolean
  commits: Commit[]
  pulls: Pull[]
}

const api = 'https://api.github.com/repos/tomo-design-team/ui'
const snapshotUrl = 'https://raw.githubusercontent.com/tomo-design-team/ui/contribution-data/contributions.json'
const pageLimit = 3
const cacheSeconds = 900
const cacheControl = 'public, max-age=' + cacheSeconds
const day = 86_400_000
const windowStart = (time: number) => new Date(Math.floor(time / day) * day - 89 * day)

class UpstreamError extends Error {
  status: number
  constructor(status: number) {
    super('GitHub returned ' + status)
    this.status = status
  }
}

// GitHub returns commit authors, email addresses, signatures, PR descriptions and
// links together. Project each record onto the public fields before caching it.
function author(user: { login?: unknown, type?: unknown } | null): string | null {
  const login = user?.login
  if (typeof login !== 'string' || !/^[a-z\d][a-z\d_-]{0,99}(?:\[bot\])?$/i.test(login) || !isPublicText(login)) return null
  return user?.type === 'Bot' && !login.endsWith('[bot]') ? login + '[bot]' : login
}

function title(message: string): string {
  const line = message.slice(0, 512).split(/[\r\n\u2028\u2029]/, 1)[0]
    .replace(/(?:[a-z][\w+.-]*:\/\/|\/\/|www\.)\S+|\S+@\S+|\b[\w-]+(?:\.[\w-]+)*\.[a-z]{2,}\b\S*/gi, '…')
    .replace(/[\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]+/g, ' ').trim()
  const result = Array.from(line).slice(0, 120).join('')
  return isPublicText(result) ? result : ''
}

function timestamp(value: string) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T/.test(value)) throw new Error('Invalid activity date')
  return new Date(value).toISOString()
}

function validSlug(slug: unknown): slug is string {
  return typeof slug === 'string' && slug.length <= 128 && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && isPublicText(slug)
}

// Only accept the two complete template rows together. Ignore the default
// multiple-choice prompt, prose, links and ambiguous or malformed submissions.
function pullMetadata(body: unknown): Pick<Pull, 'kind' | 'slug'> {
  if (typeof body !== 'string') return {}
  const lines = body.split(/\r?\n/)
  const fields = new Map<string, string>()
  for (const line of lines) {
    if (line.length > 200) continue
    const row = /^\s*-\s+(?:\*\*)?(Kind|Slug or name):?(?:\*\*)?(?:\s*:\s*|\s+)(`?)([a-z0-9-]+)\2\s*$/.exec(line)
    if (!row) continue
    if (fields.has(row[1])) return {}
    fields.set(row[1], row[3])
  }
  const kind = kinds.find(value => fields.get('Kind') === value)
  const slug = fields.get('Slug or name')
  if (!kind || !validSlug(slug)) return {}
  return { kind, slug }
}

type Options = { fetch?: typeof fetch, now?: Date }

export async function fetchContributions(options: Options = {}): Promise<ContributionData> {
  const request = options.fetch ?? fetch
  const now = options.now ?? new Date()
  const updatedAt = now.toISOString()
  const start = windowStart(now.getTime())
  const since = start.toISOString()
  const commits = new Map<string, Commit>()
  const pulls = new Map<number, Pull>()
  const signal = AbortSignal.timeout(10_000)

  async function collect(kind: 'commits' | 'pulls'): Promise<boolean> {
    // Include the whole boundary second even if GitHub treats 'since' as exclusive.
    const query = kind === 'commits'
      ? new URLSearchParams({ sha: 'main', since: new Date(start.getTime() - 1000).toISOString() })
      : new URLSearchParams({ base: 'main', state: 'all', sort: 'created', direction: 'desc' })
    query.set('per_page', '100')
    for (let page = 1; page <= pageLimit; page++) {
      query.set('page', String(page))
      const response = await request(api + '/' + kind + '?' + query, {
        headers: { 'User-Agent': 'Tomo-UI-Contributions', Accept: 'application/vnd.github+json' },
        // Workers can reject redirect: 'error' before sending the request.
        // Reject 3xx below, without following the Location header.
        redirect: 'manual', signal,
      })
      if (response.status !== 200) throw new UpstreamError(response.status)
      const rows: unknown = await response.json()
      if (!Array.isArray(rows)) throw new Error('Invalid GitHub response')
      for (const row of rows) {
        if (kind === 'commits') {
          const date = timestamp(row.commit.committer.date)
          if (date < since || date > updatedAt) continue
          if (typeof row.sha !== 'string' || !/^[a-f0-9]{40}$/.test(row.sha)) throw new Error('Invalid commit')
          commits.set(row.sha, { sha: row.sha, date, title: title(row.commit.message), author: author(row.author) })
        } else {
          const date = timestamp(row.created_at)
          if (date < since) return false // Sorted by creation date, newest first.
          if (date > updatedAt) continue
          if (!Number.isSafeInteger(row.number) || row.number <= 0 || !['open', 'closed'].includes(row.state))
            throw new Error('Invalid pull request')
          pulls.set(row.number, {
            number: row.number, date, title: title(row.title), author: author(row.user),
            state: row.merged_at ? 'merged' : row.state,
            ...pullMetadata(row.body),
          })
        }
      }
      // Never follow an upstream URL. Only the presence of the next relation matters.
      if (!/\brel="next"/i.test(response.headers.get('Link') ?? '')) return false
    }
    return true
  }

  const results = await Promise.all([collect('commits'), collect('pulls')])
  const newest = (a: Activity, b: Activity) => b.date.localeCompare(a.date)
  return {
    updatedAt, truncated: results.some(Boolean),
    commits: [...commits.values()].sort(newest), pulls: [...pulls.values()].sort(newest),
  }
}

// The scheduled Action uses fetchContributions directly. Treat the published
// JSON as untrusted input and project every row again before serving it.
async function fetchSnapshot(): Promise<ContributionData> {
  const response = await fetch(snapshotUrl, { redirect: 'manual', signal: AbortSignal.timeout(4000) })
  if (response.status !== 200) throw new Error('Snapshot unavailable')
  const data: Partial<ContributionData> | null = await response.json()
  if (!data || typeof data.updatedAt !== 'string' || typeof data.truncated !== 'boolean' ||
      !Array.isArray(data.commits) || !Array.isArray(data.pulls) ||
      data.commits.length > pageLimit * 100 || data.pulls.length > pageLimit * 100)
    throw new Error('Invalid snapshot')

  const updatedAt = timestamp(data.updatedAt)
  const time = Date.parse(updatedAt)
  const age = Date.now() - time
  if (updatedAt !== data.updatedAt || age < 0 || age > 36 * 60 * 60 * 1000)
    throw new Error('Invalid snapshot time')
  const since = windowStart(time).toISOString()
  function activity(row: Activity): Activity {
    const date = timestamp(row.date)
    const login = author({ login: row.author })
    if (date !== row.date || date < since || date > updatedAt || typeof row.title !== 'string' ||
        (row.author !== null && login === null))
      throw new Error('Invalid snapshot activity')
    return { date, title: title(row.title), author: login }
  }

  const hashes = new Set<string>()
  const numbers = new Set<number>()
  const commits = data.commits.map(row => {
    if (typeof row.sha !== 'string' || !/^[a-f0-9]{40}$/.test(row.sha) || hashes.has(row.sha))
      throw new Error('Invalid snapshot commit')
    hashes.add(row.sha)
    return { sha: row.sha, ...activity(row) }
  })
  const pulls = data.pulls.map(row => {
    const { number, state, kind, slug } = row
    if (!Number.isSafeInteger(number) || number <= 0 || numbers.has(number) ||
        !['open', 'merged', 'closed'].includes(state))
      throw new Error('Invalid snapshot pull request')
    numbers.add(number)
    const pull = { number, state, ...activity(row) }
    if (kind === undefined && slug === undefined) return pull
    if (!kind || !kinds.includes(kind) || !validSlug(slug)) throw new Error('Invalid snapshot metadata')
    return { ...pull, kind, slug }
  })
  return { updatedAt, truncated: data.truncated, commits, pulls }
}

export default {
  async fetch(request: Request): Promise<Response> {
    const url = new URL(request.url)
    if (url.pathname !== '/api/contributions') return new Response(null, { status: 404 })
    if (request.method !== 'GET' && request.method !== 'HEAD')
      return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } })

    const cache = (globalThis.caches as (CacheStorage & { default?: Cache }) | undefined)?.default
    const key = new Request(url.origin + url.pathname)
    let response = await cache?.match(key).catch(() => undefined)
    // The edge may rewrite max-age to the zone-wide browser TTL on a cache hit.
    // Preserve Age so a browser never grants a cached response another 15 minutes.
    if (response && Number(response.headers.get('Age')) >= cacheSeconds) response = undefined
    if (!response) {
      try {
        const snapshot = await fetchSnapshot().catch(() => null)
        response = Response.json(snapshot ?? await fetchContributions(), {
          headers: {
            'Cache-Control': cacheControl, 'X-Content-Type-Options': 'nosniff',
            'X-Contributions-Source': snapshot ? 'actions' : 'github',
          },
        })
        await cache?.put(key, response.clone()).catch(() => undefined)
      } catch (error) {
        // Return a coarse failure category only, never the response body or request details.
        const reason = error instanceof UpstreamError ? 'github-' + error.status :
          error instanceof TypeError ? 'network' : 'unavailable'
        return new Response(null, { status: 503, headers: {
          'Cache-Control': 'no-store', 'X-Contributions-Error': reason,
        } })
      }
    }
    const headers = new Headers(response.headers)
    headers.set('Cache-Control', cacheControl)
    return new Response(request.method === 'HEAD' ? null : response.body, { headers })
  },
}
