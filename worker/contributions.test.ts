import { afterEach, describe, expect, it, vi } from 'vitest'
import worker, { fetchContributions } from './contributions'

const now = new Date('2026-12-24T11:00:00Z')
const first = '2026-09-26T00:00:00Z'
const previous = '2026-09-25T23:59:59Z'
const origin = 'https://tomo.kenvoai.com/api/contributions'
const sha = 'a'.repeat(40)
const next = { Link: '<https://other.example.org/never-follow>; rel="next"' }
const commit = {
  sha, author: { login: 'teammate', avatar_url: 'https://other.example.org/avatar' },
  commit: {
    committer: { date: first, email: 'private@example.org' },
    author: { date: previous, email: 'someone@example.org' },
    message: 'Fix tabs https://other.example.org private@example.org\nMore details',
  },
}
const pull = {
  number: 1, state: 'open', created_at: first, user: { login: 'teammate' },
  title: 'Improve focus', body: 'private details', html_url: 'https://other.example.org',
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

describe('public UI activity', () => {
  it('includes 90 UTC dates, uses the committer time and projects only public fields', async () => {
    const result = await fetchContributions({ now, fetch: async (input, init) => {
      const url = new URL(String(input))
      expect(url.origin).toBe('https://api.github.com')
      expect(url.searchParams.get('per_page')).toBe('100')
      expect(init?.redirect).toBe('manual')
      if (url.pathname.endsWith('/commits')) {
        expect(url.pathname).toBe('/repos/tomo-design-team/ui/commits')
        expect(url.searchParams.get('sha')).toBe('main')
        expect(url.searchParams.get('since')).toBe('2026-09-25T23:59:59.000Z')
        return Response.json([commit, ...[previous, '2026-12-24T11:00:01Z'].map(date => ({
          ...commit, sha: 'b'.repeat(40), commit: { ...commit.commit, committer: { date } },
        }))])
      }
      expect(url.pathname).toBe('/repos/tomo-design-team/ui/pulls')
      expect(Object.fromEntries(url.searchParams)).toMatchObject({
        base: 'main', state: 'all', sort: 'created', direction: 'desc', page: '1',
      })
      return Response.json([
        { ...pull, number: 4, created_at: '2026-12-24T11:00:01Z' },
        { ...pull, number: 3, created_at: now.toISOString(), state: 'closed', merged_at: now.toISOString(),
          user: { type: 'Bot', login: 'agent' }, title: '🔵'.repeat(135) },
        { ...pull, number: 2, state: 'closed', user: null },
        pull, { ...pull, number: 5, created_at: previous },
      ], { headers: next })
    } })
    expect(result).toEqual({
      updatedAt: now.toISOString(), truncated: false,
      commits: [{ sha, date: new Date(first).toISOString(), title: 'Fix tabs … …', author: 'teammate' }],
      pulls: [
        { number: 3, state: 'merged', date: now.toISOString(), author: 'agent[bot]', title: '🔵'.repeat(120) },
        { number: 2, state: 'closed', date: new Date(first).toISOString(), author: null, title: 'Improve focus' },
        { number: 1, state: 'open', date: new Date(first).toISOString(), author: 'teammate', title: 'Improve focus' },
      ],
    })
  })

  it('keeps activity counts when a public field cannot be included in the release', async () => {
    const { commits, pulls } = await fetchContributions({ now, fetch: async input =>
      Response.json(String(input).includes('/pulls?') ? [{
        ...pull, title: 'docs: Cape integration', user: { login: 'cape-project' },
        body: '- **Kind** component\n- **Slug or name** cape-widget',
      }] : [{ ...commit, commit: { ...commit.commit, message: 'Escape landscape mode' } }]),
    })
    expect(pulls).toEqual([{ number: 1, date: new Date(first).toISOString(), title: '', author: null, state: 'open' }])
    expect(commits[0].title).toBe('Escape landscape mode')
  })

  it('deduplicates pages and flags an incomplete result without following links to other hosts', async () => {
    const pages: string[] = []
    const result = await fetchContributions({ now, fetch: async input => {
      const url = new URL(String(input))
      expect(url.origin).toBe('https://api.github.com')
      const page = url.searchParams.get('page')
      if (url.pathname.endsWith('/commits')) {
        pages.push('commits/' + page)
        return Response.json([commit], { headers: next })
      }
      pages.push('pulls/' + page)
      return Response.json([pull], { headers: page === '1' ? next : {} })
    } })
    expect(pages.sort()).toEqual(['commits/1', 'commits/2', 'commits/3', 'pulls/1', 'pulls/2'])
    expect(result.commits).toHaveLength(1)
    expect(result.pulls).toHaveLength(1)
    expect(result.truncated).toBe(true)
  })

  it('exports only a complete kind + slug pair from the PR template', async () => {
    const bodies = [
      '## Summary\r\n- **Kind** component\r\n- **Slug or name** my-button\r\nDo not publish this text',
      '- **Kind:** `block`\n- **Slug or name**: `user-card-2`',
      '- Kind: template\n- Slug or name: sample-page',
      '- **Kind** `component` | `block`\n- **Slug or name** my-button',
      '- **Kind** component\n- **Slug or name** my-button private note',
      '- **Kind** component\n- **Slug or name** a--b',
      '- **Kind** unknown\n- **Slug or name** a',
      '- **Kind** component\n- **Slug or name** https://other.example.org',
      '- **Kind** tokens\n- **Slug or name** TitleCase',
      '- **Kind** docs\n- **Slug or name** a\n- **Slug or name** b',
      '- **Kind** component',
      null,
    ]
    const { pulls } = await fetchContributions({ now, fetch: async input =>
      Response.json(String(input).includes('/pulls?')
        ? bodies.map((body, i) => ({ ...pull, number: i + 1, body })) : []),
    })
    expect(pulls.map(({ number, date, title, author, state, ...metadata }) => metadata)).toEqual([
      { kind: 'component', slug: 'my-button' },
      { kind: 'block', slug: 'user-card-2' },
      { kind: 'template', slug: 'sample-page' },
      ...bodies.slice(3).map(() => ({})),
    ])
  })

  it('rejects failed or malformed upstream responses instead of reporting zero activity', async () => {
    for (const invalid of [Response.json({}), Response.json([{ ...pull, number: -1 }]),
      Response.json([{ ...pull, created_at: null }]), Response.redirect('https://example.org/unexpected'),
      new Response('rate limited', { status: 403 })]) {
      await expect(fetchContributions({ now, fetch: async input =>
        String(input).includes('/pulls?') ? invalid : Response.json([]),
      })).rejects.toThrow()
    }
  })
})

describe('contribution endpoint', () => {
  it('accepts only GET and HEAD on the exact route, with a shared cache and no client headers', async () => {
    vi.useFakeTimers()
    vi.setSystemTime(now)
    let cached: Response | undefined
    const cache = {
      match: vi.fn(async (key: Request) => {
        expect(key.url).toBe(origin)
        return cached?.clone()
      }),
      put: vi.fn(async (key: Request, value: Response) => {
        expect(key.url).toBe(origin)
        cached = value
      }),
    }
    vi.stubGlobal('caches', { default: cache })
    const request = vi.fn(async (url: string, init: RequestInit) => {
      expect(url).not.toContain('private')
      expect([...new Headers(init.headers).keys()].sort()).toEqual(['accept', 'user-agent'])
      return Response.json([])
    })
    vi.stubGlobal('fetch', request)
    expect((await worker.fetch(new Request(origin + '/'))).status).toBe(404)
    expect((await worker.fetch(new Request(origin, { method: 'POST' }))).status).toBe(405)
    expect(request).not.toHaveBeenCalled()
    const response = await worker.fetch(new Request(origin + '?private=1', {
      headers: { Cookie: 'private', Authorization: 'private' },
    }))
    expect(response.status).toBe(200)
    expect(response.headers.get('cache-control')).toBe('public, max-age=900')
    expect(await response.json()).toEqual({ updatedAt: now.toISOString(), truncated: false, commits: [], pulls: [] })
    const head = await worker.fetch(new Request(origin, { method: 'HEAD' }))
    expect(head.status).toBe(200)
    expect(head.body).toBeNull()
    expect(await (await worker.fetch(new Request(origin + '?page=1'))).json()).toHaveProperty('updatedAt')
    expect(request).toHaveBeenCalledTimes(2)
    expect(cache.put).toHaveBeenCalledTimes(1)
    expect(cache.match).toHaveBeenCalledTimes(3)
  })

  it('returns a safe non-cacheable error and retries on the next request', async () => {
    const cache = { match: vi.fn(async () => undefined), put: vi.fn(async () => undefined) }
    vi.stubGlobal('caches', { default: cache })
    vi.stubGlobal('fetch', vi.fn(async () => Response.json([])).mockRejectedValueOnce(new Error('private')))
    const response = await worker.fetch(new Request(origin))
    expect(response.status).toBe(503)
    expect(response.headers.get('cache-control')).toBe('no-store')
    expect(await response.text()).toBe('')
    expect(cache.put).not.toHaveBeenCalled()
    expect((await worker.fetch(new Request(origin))).status).toBe(200)
    expect(cache.put).toHaveBeenCalledOnce()
  })
})
