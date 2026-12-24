import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import { unpackTomoArchive } from '../packages/cape-adapter/dist/browser.js'

const manifest = '/releases/latest.json'
const live = process.argv.includes('--live')
const origin = 'https://tomo.kenvoai.com'
const repository = 'https://github.com/tomo-design-team/ui'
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
  const repo = repository + '/'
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
  assert.ok(!requests.some(name => /Page-|Detail-|Catalog-|workbench|tomo-mac|^\/releases\/|\.zip$/i.test(name)),
    'Eager route, preview or installer download')
  assert.equal(await page.locator('.topbar .brand').getAttribute('aria-label'), 'Tomo 首页')
  assert.equal(await page.locator('.topbar .brand img').getAttribute('alt'), 'Tomo')
  await verifyRepositoryLink(page)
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
  await verifyRepositoryLink(page)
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
  await page.locator('.desktop-nav a[href="/desktop"]').click()
  await verify('/desktop', 'iframe[data-board="05"]')
  assert.equal((await page.reload({ waitUntil: 'networkidle' })).status(), 200)
  await verify('/desktop', 'iframe[data-board="05"]')
  const reads = requests.filter(path => path === manifest).length
  assert.ok(reads > 0)
  assert.equal(await page.locator('main h1').innerText(), 'Tomo for Mac')
  assert.match(await page.title(), /桌面端.* · Tomo$/)
  await verifyNavigation(page, '桌面端')
  const scenes = page.locator('.desktop-scenes').getByRole('radio')
  assert.equal(await scenes.count(), 3)
  const sceneLeft = async () => (await scenes.first().boundingBox()).x
  const left = await sceneLeft()
  for (const [i, id] of ['05', '06', '07'].entries()) {
    await scenes.nth(i).click()
    const frame = page.locator('iframe[data-board="' + id + '"]')
    await frame.waitFor()
    assert.equal(await frame.getAttribute('sandbox'), '')
    assert.ok(Math.abs(await sceneLeft() - left) < 1, 'Scene controls moved after selection')
    assert.equal(await page.locator('iframe[data-board]').count(), 1)
  }
  const releases = page.locator('.desktop-releases')
  const published = JSON.parse(readFileSync('apps/web/desktop-releases.json')).channels
  const current = published.stable.latest ?? published.beta.latest
  const unpublished = !current
  if (current) {
    const buttons = releases.locator('a[download]')
    assert.deepEqual(await buttons.evaluateAll(links => links.map(link => link.href)),
      current.artifacts.map(file => origin + file.path))
    assert.ok((await releases.innerText()).includes(current.version))
    assert.ok((await releases.innerText()).includes('macOS ' + current.minimumMacOS + '+'))
    if (!published.stable.latest) assert.match(await releases.innerText(), /测试版/)
    if (!current.notarized) assert.match(await releases.innerText(), /未经 Apple 公证/)
    for (const [i, file] of current.artifacts.entries()) {
      const details = releases.locator('details').nth(i)
      await details.locator('summary').click()
      assert.equal(await details.locator('code').innerText(), file.sha256)
      await details.locator('summary').click()
    }
  }
  if (unpublished) assert.match(await releases.innerText(), /macOS 安装包暂未开放下载/)
  await page.locator('.language-switch').click()
  await page.locator('html[lang="en"]').waitFor()
  assert.doesNotMatch(await page.locator('main').innerText(), /\p{Script=Han}/u)
  if (unpublished) assert.match(await releases.innerText(), /macOS downloads are not available yet/i)
  if (current && !current.notarized) assert.match(await releases.innerText(), /not been notarized/)
  await verifyNavigation(page, 'Desktop')
  assert.equal(requests.filter(path => path === manifest).length, reads, 'Unnecessary desktop release refresh')
  await page.locator('.desktop-preview-link').click()
  await verify('/workbench?board=07', '.gallery-stage iframe[data-board="07"]')
  await page.locator('.search-trigger').click()
  const search = page.getByRole('combobox', { name: 'Search Tomo' })
  await search.fill('mac 下载')
  await page.getByRole('option', { name: /Tomo for Mac/ }).click()
  await verify('/desktop', '.desktop-releases')
  await page.locator('.language-switch').click()
  await page.locator('html[lang="zh-CN"]').waitFor()
  if (!live) await verifyDesktopReleases(page)
  assert.ok(!requests.some(path => /\.(?:dmg|zip)$/i.test(path)), 'Unexpected installer request')
  if (live) {
    if (current) {
      const listing = await page.request.get(origin + manifest)
      assert.equal(listing.status(), 200)
      assert.deepEqual((await listing.json()).channels, published)
      assert.match(listing.headers()['cache-control'], /no-store/)
      for (const [i, file] of current.artifacts.entries()) {
        const [download] = await Promise.all([
          page.waitForEvent('download'), releases.locator('a[download]').nth(i).click(),
        ])
        assert.equal(download.suggestedFilename(), file.path.split('/').pop())
        const bytes = readFileSync(await download.path())
        assert.equal(bytes.length, file.bytes)
        assert.equal(createHash('sha256').update(bytes).digest('hex'), file.sha256)
        console.log('Verified desktop download', download.suggestedFilename(), bytes.length, 'bytes')
      }
    }
    for (const path of ['/assets/missing.js', '/r/missing.json', '/cli/missing.zip', '/releases/missing.dmg']) {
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

async function verifyRepositoryLink(page) {
  const link = page.locator('.header-tools').getByRole('link', { name: /GitHub/i })
  assert.equal(await link.count(), 1)
  const label = await page.locator('html').getAttribute('lang') === 'en'
    ? 'View Tomo UI on GitHub' : '在 GitHub 查看 Tomo UI 仓库'
  assert.equal(await link.getAttribute('aria-label'), label)
  assert.equal(await link.getAttribute('title'), label)
  assert.ok(await link.isVisible(), 'GitHub link hidden at ' + page.viewportSize().width + 'px')
  assert.equal(await link.getAttribute('href'), repository)
  assert.equal(await link.getAttribute('target'), '_blank')
  const rel = (await link.getAttribute('rel') ?? '').split(/\s+/)
  assert.ok(rel.includes('noopener') && rel.includes('noreferrer'))
}

async function verifyNavigation(page, desktopLabel) {
  const viewport = page.viewportSize()
  const menu = page.locator('.menu-toggle')
  for (const width of [320, 390, 760, 761, 821, 881, 981, 1181, viewport.width]) {
    await page.setViewportSize({ ...viewport, width })
    await verifyRepositoryLink(page)
    const mobile = await menu.isVisible()
    if (width <= 390 || width >= 1181) assert.equal(mobile, width <= 390, 'Unexpected menu at ' + width)
    if (mobile) await menu.click()
    const nav = page.locator(mobile ? '.mobile-nav' : '.desktop-nav')
    const desktop = nav.locator('a[href="/docs/cli"] + a.active[href="/desktop"]')
    await desktop.waitFor()
    assert.equal(await desktop.innerText(), desktopLabel)
    const problem = await page.locator('.topbar').evaluate(async header => {
      await document.fonts.ready
      if (document.documentElement.scrollWidth > innerWidth + 1) return 'Horizontal overflow'
      const visible = [...header.querySelectorAll('a, button')].filter(el => el.getClientRects().length)
      for (const [i, el] of visible.entries()) {
        const a = el.getBoundingClientRect()
        if (a.left < -1 || a.right > innerWidth + 1 || el.scrollWidth > el.clientWidth + 1)
          return 'Clipped ' + el.outerHTML
        for (const other of visible.slice(i + 1)) {
          const b = other.getBoundingClientRect()
          if (a.right > b.left + 1 && b.right > a.left + 1 && a.bottom > b.top + 1 && b.bottom > a.top + 1)
            return 'Overlapping ' + el.outerHTML + ' and ' + other.outerHTML
        }
      }
    })
    assert.ok(!problem, desktopLabel + ' at ' + width + 'px: ' + problem)
    if (mobile) await menu.click()
  }
}

// These fixtures only run against the local build. Inspect links without downloading installers.
async function verifyDesktopReleases(page) {
  const releases = page.locator('.desktop-releases')
  const links = releases.locator('a[download]')
  const stable = { version: '1.2.3', artifacts: [
    { arch: 'arm64', format: 'dmg', path: '/releases/arm64.dmg' },
    { arch: 'x64', format: 'zip', path: '/releases/x64.zip' },
    { arch: 'universal', format: 'dmg', path: 'https://example.org/releases/foreign.dmg' },
  ] }
  const beta = { version: '2.0.0-beta.1', artifacts: [
    { arch: 'universal', format: 'dmg', path: '/releases/beta/Tomo.dmg' },
  ] }
  const data = (stable, beta) => ({ channels: { stable: { latest: stable }, beta: { latest: beta } } })
  const fixtures = [data(null, null), {}, data(stable, beta)]
  let reads = 0
  await page.route(origin + manifest, route => route.fulfill({ json: fixtures[reads++] ?? {} }))
  await page.reload()
  await releases.getByText('macOS 安装包暂未开放下载').waitFor()
  assert.equal(await links.count(), 0)
  await page.reload()
  const retry = releases.getByRole('button', { name: '重试' })
  await retry.waitFor()
  assert.equal(await links.count(), 0)
  await retry.click()
  const channels = releases.getByRole('radio')
  const hrefs = () => links.evaluateAll(items => items.map(item => item.href).sort())
  await channels.first().waitFor()
  assert.deepEqual(await channels.allTextContents(), ['稳定版', '测试版'])
  assert.deepEqual(await hrefs(), [origin + '/releases/arm64.dmg', origin + '/releases/x64.zip'])
  assert.match(await links.first().innerText(), /Apple silicon.*DMG/is)
  assert.match(await links.last().innerText(), /Intel.*ZIP/is)
  assert.match(await releases.innerText(), /1\.2\.3/)
  await channels.nth(1).click()
  assert.deepEqual(await hrefs(), [origin + '/releases/beta/Tomo.dmg'])
  assert.match(await links.innerText(), /Universal.*DMG/is)
  assert.match(await releases.innerText(), /2\.0\.0-beta\.1/)
  await channels.first().click()
  assert.equal(await links.count(), 2)
  assert.equal(reads, fixtures.length)
  await page.unroute(origin + manifest)
}
