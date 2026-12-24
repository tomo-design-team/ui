import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import { unpackTomoArchive } from '../packages/cape-adapter/dist/browser.js'

const live = process.argv.includes('--live')
const origin = 'https://tomo.kenvoai.com'
const api = origin + '/api/contributions'
const root = 'apps/web/dist-public'
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

// Fix the clock to the response, including the first UTC instant of each range.
const fixture = {
  updatedAt: '2026-04-30T17:00:00.000Z',
  truncated: false,
  commits: [
    { sha: 'a'.repeat(40), date: '2026-04-30T10:00:00.000Z', title: 'Add a button', author: 'alice' },
    { sha: 'b'.repeat(40), date: '2026-04-24T00:00:00.000Z', title: 'Refine focus', author: 'alice' },
    { sha: 'c'.repeat(40), date: '2026-04-01T00:00:00.000Z', title: 'Add docs', author: null },
    { sha: 'd'.repeat(40), date: '2026-01-31T00:00:00.000Z', title: 'Add a demo', author: 'carol' },
  ],
  pulls: [
    { number: 3, date: '2026-04-23T23:59:59.000Z', title: 'Improve labels', author: 'alice', state: 'open', kind: 'component', slug: 'button' },
    { number: 2, date: '2026-04-19T12:00:00.000Z', title: 'Try tabs', author: 'bob', state: 'closed', kind: 'block', slug: 'custom-tabs' },
    { number: 1, date: '2026-04-12T12:00:00.000Z', title: 'Fix contrast', author: 'bob', state: 'merged' },
  ],
}

async function verifyContributions(page, verify) {
  const path = '/contributions'
  const range = page.locator('[data-range] [role="radio"]')
  const feed = page.locator('[data-feed] [role="radio"]')
  const activity = page.locator('[data-activity] a[href]')
  const refresh = page.locator('button[data-refresh]')
  const repo = 'https://github.com/tomo-design-team/ui/'
  const fallback = page.locator('[data-source="snapshot"], [data-source="unavailable"]').first()
  const counts = async () => Promise.all(['authors', 'commits', 'open', 'merged'].map(async key => {
    const text = await page.locator('[data-metric="' + key + '"] strong').innerText()
    assert.match(text, /^\d+$/)
    return Number(text)
  }))
  async function load(navigate) {
    const [response, document] = await Promise.all([page.waitForResponse(api), navigate()])
    if (document) assert.equal(document.status(), 200, path)
    assert.equal(response.request().method(), 'GET')
    await verify(path, '.contribution-page')
    if (live && response.status() === 503) {
      await fallback.waitFor()
      await refresh.waitFor()
      console.warn('Contribution API returned 503. Verified the degraded dashboard.')
      return await fallback.getAttribute('data-source') === 'snapshot'
    }
    assert.equal(response.status(), 200, api)
    await page.locator('[data-source="live"]').first().waitFor()
    const data = await response.json()
    assert.ok(Array.isArray(data.commits) && Array.isArray(data.pulls))
    assert.equal(await range.nth(1).getAttribute('aria-checked'), 'true')
    if (live) {
      const since = Date.parse(data.updatedAt.slice(0, 10)) - 29 * 86_400_000
      const current = row => Date.parse(row.date) >= since
      const pulls = data.pulls.filter(current)
      assert.deepEqual((await counts()).slice(1), [
        data.commits.filter(current).length,
        pulls.filter(row => row.state === 'open').length,
        pulls.filter(row => row.state === 'merged').length,
      ])
    } else assert.deepEqual(await counts(), [2, 3, 1, 1])
    return true
  }

  await load(() => page.locator('.desktop-nav a[href="/contributions"]').click())
  await load(() => page.goto(origin + path))
  const available = await load(() => page.reload())
  await page.setViewportSize({ width: 390, height: 844 })
  await page.evaluate(() => document.fonts.ready.then(() => true))
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'Mobile overflow')
  if (available) {
    await range.nth(2).click()
    if (!live) assert.deepEqual(await counts(), [3, 4, 1, 1])
    await feed.nth(2).click()
    const pulls = await activity.evaluateAll(links => links.map(link => link.href))
    if (!live) {
      assert.deepEqual(pulls.sort(), [1, 2, 3].map(n => repo + 'pull/' + n))
      assert.match(await activity.nth(0).innerText(), /Button/)
      assert.match(await activity.nth(1).innerText(), /custom-tabs/)
    }
    for (const href of pulls) assert.ok(href.startsWith(repo + 'pull/'), href)
    await range.nth(0).click()
    if (!live) {
      assert.deepEqual(await counts(), [1, 2, 0, 0])
      await page.locator('[data-empty]').first().waitFor()
      assert.equal(await activity.count(), 0)
    }
    await feed.nth(1).click()
    const commits = await activity.evaluateAll(links => links.map(link => link.href))
    if (!live) assert.deepEqual(commits.sort(), fixture.commits.slice(0, 2).map(row => repo + 'commit/' + row.sha))
    for (const href of commits) assert.ok(href.startsWith(repo + 'commit/'), href)
  }
  if (!live) {
    async function offline(action) {
      await page.route(api, route => route.abort('failed'), { times: 1 })
      await Promise.all([page.waitForEvent('requestfailed', req => req.url() === api), action()])
      await page.locator('button[data-refresh]:enabled').waitFor()
    }
    await offline(() => refresh.click())
    assert.deepEqual(await counts(), [1, 2, 0, 0], 'A failed refresh must preserve the previous result')
    await offline(() => page.reload())
    await fallback.waitFor()
    await load(() => refresh.click())
  }
  await page.setViewportSize({ width: 1440, height: 900 })
}

const browser = await chromium.launch({ executablePath: existsSync(chrome) ? chrome : undefined })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  const requests = []
  page.on('pageerror', err => errors.push(err.message))
  page.on('request', request => {
    const url = new URL(request.url())
    // The zone injects a versioned analytics script into browser navigations.
    // Keep local builds fully same-origin and reject every other external request.
    if (live && request.resourceType() === 'script' &&
        /^https:\/\/static\.cloudflareinsights\.com\/beacon\.min\.js\/v[a-f0-9]+$/.test(url.href)) return
    if (url.origin === origin) requests.push(url.pathname)
    else if (/^https?:$/.test(url.protocol)) errors.push('External request: ' + url.origin)
  })
  page.on('response', r => {
    // Only a handled upstream outage is acceptable. A missing route or a bad payload still fails.
    if (live && r.url() === api && r.status() === 503) return
    if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
  })
  if (!live) {
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      if (url.href === api) return route.fulfill({ json: fixture })
      const path = route.request().isNavigationRequest() ? 'index.html' : url.pathname
      const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
        '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp', '.json': 'application/json' }
      return route.fulfill({ path: join(root, path), contentType: types[extname(path)] })
    })
  }
  async function verify(path, selector) {
    await page.locator(selector).first().waitFor()
    assert.equal(page.url(), origin + path)
    assert.equal(await page.locator('a[href*="#/"]').count(), 0)
    assert.doesNotMatch(await page.locator('body').innerText(), /\bcape\b|bigo\.inner|git\.sysop/i)
    console.log('OK', path)
  }
  await page.goto(origin, { waitUntil: 'networkidle' })
  await verify('/', '.hero-art > img')
  assert.ok(!requests.some(name => /Page-|Detail-|Catalog-|\.zip$/.test(name)), 'Eager route download')
  await page.locator('.hero-actions a[href="/components"]').click()
  await verify('/components', 'main .stage-card')
  await page.goBack()
  await verify('/', '.hero')
  await page.goForward()
  await verify('/components', 'main .stage-card')
  await page.goto(origin)
  await verify('/', '.hero')
  await page.setViewportSize({ width: 761, height: 840 })
  await page.locator('.language-switch').click()
  await page.evaluate(() => document.fonts.ready.then(() => true))
  assert.ok(await page.evaluate(() => {
    const rect = selector => document.querySelector(selector).getBoundingClientRect()
    return rect('.desktop-nav').left - rect('.header-inner .brand').right >= 8 &&
      rect('.header-tools').left - rect('.desktop-nav').right >= 8
  }), 'English navigation needs room beside the logo and search button')
  await page.locator('.language-switch').click()
  await page.setViewportSize({ width: 1440, height: 900 })
  await verifyContributions(page, verify)
  for (const [path, selector] of [
    ['/components/button', '#section-tomo'],
    ['/blocks/empty-workspace', '.detail h1'],
    ['/templates/ai-agent-workbench', '.detail h1'],
    ['/docs/ai', 'article.prose'],
    ['/docs/cli', '.cli-download'],
    ['/friends', '.friends-page'],
    ['/workbench', '[data-board="05"]'],
  ]) {
    const response = await page.goto(origin + path)
    assert.equal(response.status(), 200, path)
    await verify(path, selector)
    if (path === '/components/button') {
      await page.reload()
      await verify(path, selector)
      await page.locator('.language-switch').click()
      await page.getByRole('heading', { name: '.tomo designs', exact: true }).waitFor()
      await page.locator('.language-switch').click()
    }
    if (path === '/workbench' || path === '/components/button') {
      const button = page.locator(path === '/workbench' ? '.gallery-actions' : '.detail-actions')
        .getByRole('button', { name: /^(导出|下载) \.tomo$/ })
      const [file] = await Promise.all([page.waitForEvent('download'), button.click()])
      const bytes = readFileSync(await file.path())
      const tomo = unpackTomoArchive(bytes)
      assert.equal(tomo.tomoMeta.app, 'Tomo')
      assert.doesNotMatch(bytes.toString().replace(/escape|landscape/gi, ''), /cape|bigo\.inner|git\.sysop/i)
      if (path === '/workbench') {
        assert.ok(bytes.equals(readFileSync('.artifacts/approved/Tomo-Workbench.tomo')))
        for (const frame of tomo.project.pages.flatMap(page => page.frames)) {
          const meta = JSON.parse(frame.html.match(/\/\*tomo-themes (.*?)\*\//)[1])
          assert.equal(meta.frame ?? 0, Number(['02', '06', '08'].includes(frame.id)))
        }
      }
    }
  }
  if (live) {
    for (const path of ['/assets/missing.js', '/r/missing.json', '/cli/missing.zip']) {
      const response = await page.request.get(origin + path)
      assert.equal(response.status(), 404, 'Missing file returned the SPA shell: ' + path)
      assert.doesNotMatch(response.headers()['cache-control'] ?? '', /immutable/)
    }
  }
  assert.deepEqual(errors, [])
  console.log(live ? 'Live History routes passed' : 'Local History routes passed')
} finally {
  await browser.close()
}
