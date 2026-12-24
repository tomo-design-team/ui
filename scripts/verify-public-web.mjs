import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { extname, join } from 'node:path'
import { chromium } from 'playwright'
import { unpackTomoArchive } from '../packages/cape-adapter/dist/browser.js'

const live = process.argv.includes('--live')
const origin = 'https://tomo.kenvoai.com'
const root = 'apps/web/dist-public'
const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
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
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()) })
  if (!live) {
    await page.route('**/*', route => {
      const url = new URL(route.request().url())
      if (url.origin !== origin) return route.abort()
      const path = route.request().isNavigationRequest() ? 'index.html' : url.pathname
      const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8',
        '.woff2': 'font/woff2', '.svg': 'image/svg+xml', '.webp': 'image/webp' }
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
