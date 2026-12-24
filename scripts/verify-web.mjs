import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { mkdirSync, existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize, resolve } from 'node:path'
import { chromium } from 'playwright'
import {
  closeAppearance,
  openAppearance,
  selectPaletteTab,
  verifyPaletteCorner,
  setAppearance,
  verifyBrand,
  verifyGlobalControls,
  verifyHeroAccents,
  verifyHeroMode,
  verifyPreviewWall,
} from './verify-brand.mjs'
import { BLOCK_CATALOG } from '../packages/blocks/dist/catalog.js'
import { TEMPLATE_CATALOG } from '../packages/templates/dist/catalog.js'
import { auditCapeFrameHtml, unpackDesignArchive } from '../packages/cape-adapter/dist/browser.js'

const rootDir = resolve(process.cwd())
const outDir = join(rootDir, '.artifacts/screenshots/web')
mkdirSync(outDir, { recursive: true })

const port = 4180
const baseUrl = `http://127.0.0.1:${port}`

const server = spawn(
  'pnpm',
  ['--filter', '@tomo-design/web', 'preview', '--', '--host', '127.0.0.1', '--port', String(port), '--strictPort'],
  { cwd: rootDir, stdio: ['ignore', 'pipe', 'pipe'] },
)

async function waitForServer(timeoutMs = 15000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    try {
      const res = await fetch(baseUrl)
      if (res.ok) return
    } catch {
      // retry
    }
    await new Promise((r) => setTimeout(r, 200))
  }
  throw new Error('Preview server failed to start')
}

async function verifyNavigation(nav, selected) {
  await nav.locator(`button[aria-current="page"][aria-label="${selected}"]`).waitFor({ state: 'visible', timeout: 5000 })
  const layout = await nav.evaluate((el) => ({
    current: [...el.querySelectorAll('[aria-current="page"]')].map((b) => b.getAttribute('aria-label')),
    overflow: el.scrollWidth - el.clientWidth,
    buttons: [...el.querySelectorAll('button')].map((b) => {
      const { width, height } = b.getBoundingClientRect()
      return { name: b.getAttribute('aria-label'), width, height }
    }),
  }))
  assert.deepEqual(layout.current, [selected])
  assert.equal(layout.buttons.length, 4)
  assert.ok(layout.overflow <= 1, 'Navigation has horizontal overflow')
  for (const { name, width, height } of layout.buttons)
    assert.ok(width >= 44 && height >= 44, `Small navigation target ${name}: ${width} × ${height}`)
}

async function verifyMasonry(page, columns, kind = 'components', items) {
  const grid = page.locator(`.catalog.${kind}[data-masonry]`)
  await grid.waitFor()
  if (kind === 'templates') {
    // Each thumbnail fits its host on the frame following the resize observation.
    await page.waitForFunction(() => {
      const hosts = document.querySelectorAll('.catalog.templates .stage-preview-host')
      return hosts.length && [...hosts].every(host =>
        Math.abs(host.firstElementChild.getBoundingClientRect().width - host.clientWidth) <= 1,
      )
    }, null, { timeout: 5000 })
  }
  const cards = await grid.evaluate(async el => {
    // Let the browser deliver resize observations after filters, fonts or viewport changes.
    await document.fonts.ready
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)))
    return Array.from(el.querySelectorAll(':scope > .stage-card'), node => {
      const { x, y, width, height, bottom } = node.getBoundingClientRect()
      const host = node.querySelector('.stage-preview-host')
      if (host) {
        const box = host.getBoundingClientRect()
        const demo = host.firstElementChild.getBoundingClientRect()
        if (
          !demo.height || !demo.width || demo.left < box.left - 1 || demo.right > box.right + 1 ||
          demo.top < box.top - 1 || demo.bottom > Math.min(box.bottom, bottom) + 1
        ) throw new Error('Clipped preview: ' + node.dataset.slug)
        if (el.classList.contains('templates')) {
          const board = host.querySelector('[data-viewport="desktop"]')?.getBoundingClientRect()
          if (!board?.height || Math.abs(demo.height - board.height) > 1 || Math.abs(demo.height - box.height) > 1)
            throw new Error('Template does not fit its content: ' + node.dataset.slug)
          for (const pane of host.querySelectorAll('[data-name="工作区内容"], [data-name="对话记录"]')) {
            if (pane.scrollHeight > pane.clientHeight + 1)
              throw new Error('Clipped template pane: ' + node.dataset.slug + ' / ' + pane.dataset.name)
          }
        }
      }
      return { x, y, width, height, bottom, slug: node.dataset.slug, preview: !!host }
    })
  })
  if (items) {
    assert.deepEqual(cards.map(card => card.slug), items.map(item => item.slug))
    assert.ok(cards.every(card => card.preview))
    if (kind === 'blocks')
      assert.ok(new Set(cards.map(card => Math.round(card.height))).size >= Math.min(3, cards.length))
  } else {
    assert.equal(cards.length, 35)
    assert.ok(cards.some(card => card.height < 170) && cards.some(card => card.height > 180))
  }
  assert.equal(new Set(cards.map(card => card.x)).size, columns)
  const bottoms = new Map()
  for (const card of cards) {
    const previous = bottoms.get(card.x)
    if (previous) assert.ok(card.y >= previous + 13 && card.y <= previous + 19, 'Unexpected gap before ' + card.slug)
    assert.ok(card.x + card.width <= page.viewportSize().width + 1, 'Clipped ' + card.slug)
    bottoms.set(card.x, card.bottom)
  }
}

async function verifyGlass(page, transparent) {
  const controls = await page.locator('.appearance-popover, .appearance-fab').evaluateAll(nodes =>
    nodes.map(node => {
      const style = getComputedStyle(node)
      const ctx = document.createElement('canvas').getContext('2d')
      ctx.fillStyle = style.backgroundColor
      ctx.fillRect(0, 0, 1, 1)
      return { alpha: ctx.getImageData(0, 0, 1, 1).data[3] / 255, blur: style.backdropFilter }
    }),
  )
  assert.equal(controls.length, 2)
  for (const { alpha, blur } of controls) {
    if (transparent) {
      assert.ok(alpha > .35 && alpha < .8, 'Glass surface alpha ' + alpha)
      assert.match(blur, /blur\(/)
    } else {
      assert.equal(alpha, 1)
      assert.equal(blur, 'none')
    }
  }
}

// Exercise the rendered surfaces, not just the slider's stored value.
async function verifyTransparency(page) {
  const panel = await openAppearance(page)
  const row = panel.locator('[data-axis="transparency"]')
  const slider = row.getByRole('slider', { name: '透明度' })
  const opaque = panel.getByRole('switch', { name: '不透明' })
  const initialArt = await page.locator('.hero-art > img').getAttribute('src')
  async function check(percent, disabled = false) {
    await selectPaletteTab(panel, '玻璃')
    assert.equal(await row.locator('output').innerText(), percent + '%')
    assert.equal(await slider.isDisabled(), disabled)
    assert.equal(await row.getByRole('button').isDisabled(), disabled)
    // Color tokens transition on the document element. Read the settled material.
    await page.evaluate(() => Promise.all(document.documentElement.getAnimations().map(a => a.finished)))
    const surfaces = await page.locator('.appearance-popover, .topbar, .hero-tools, .cta:not(.primary), .wall-team').evaluateAll(nodes =>
      nodes.map(node => {
        const { backgroundColor, backdropFilter } = getComputedStyle(node)
        const canvas = document.createElement('canvas').getContext('2d')
        canvas.fillStyle = backgroundColor
        canvas.fillRect(0, 0, 1, 1)
        return [node.className, Math.round(100 * (1 - canvas.getImageData(0, 0, 1, 1).data[3] / 255)), backdropFilter]
      }))
    assert.equal(surfaces.length, 5)
    for (const [name, value, blur] of surfaces) {
      assert.equal(value, percent, 'Incorrect surface transparency on ' + name)
      assert.equal(blur.includes('blur('), percent > 0, 'Incorrect blur on ' + name)
    }
  }
  await check(44)
  await slider.press('Home')
  await check(0)
  await slider.press('End')
  await check(50)
  await slider.press('ArrowLeft')
  await check(49)
  await opaque.click()
  await check(0, true)
  await opaque.click()
  await check(49)
  assert.equal(await page.locator('.hero-art > img').getAttribute('src'), initialArt)
  await closeAppearance(page)
  await page.reload({ waitUntil: 'networkidle' })
  await openAppearance(page)
  await check(49)
  await row.getByRole('button', { name: '使用建议值 44%' }).click()
  await check(44)
  const choose = async (name, group = panel) => {
    await selectPaletteTab(panel, '主题')
    await group.getByRole('radio', { name, exact: true }).click()
  }
  const contrast = panel.getByRole('radiogroup', { name: '对比度' })
  await choose('深色')
  await check(40)
  await choose('高', contrast)
  await check(25)
  await choose('浅色')
  await check(22)
  await choose('默认', contrast)
  await check(44)
  const session = await page.context().newCDPSession(page)
  await session.send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-transparency', value: 'reduce' }] })
  await row.getByText('0%', { exact: true }).waitFor()
  await check(0, true)
  await session.send('Emulation.setEmulatedMedia', { features: [] })
  await session.detach()
  await row.getByText('44%', { exact: true }).waitFor()
  await check(44)
  for (const look of ['Studio', 'Standard']) {
    await choose(look)
    await check(0, true)
  }
  await choose('Glass')
  await check(44)
  await closeAppearance(page)
}

async function verifyBrandGuide(page, base, hashRouter = false) {
  await page.locator('.topbar .brand').click()
  await page.locator('.hero-actions').getByRole('link', { name: '接入 Agent', exact: true }).click()
  await page.waitForURL(base + (hashRouter ? '#/docs/ai' : 'docs/ai'))
  const article = page.locator('article.prose')
  const toggle = page.locator('.language-switch')
  await article.getByRole('heading', { name: '获取 Tomo 品牌素材与组件' }).waitFor()
  await verifyGlobalControls(page)
  await toggle.click()
  await article.getByRole('heading', { name: 'Get Tomo brand assets and components' }).waitFor()
  const example = article.locator('pre code').filter({ hasText: 'get_brand(' })
  const calls = await example.textContent()
  for (const snippet of ['get_skill({"topic":"brand"})', 'components/brand-kit.tsx', 'assets/02-designer.webp', 'assets/Designer.webp'])
    assert.ok(calls.includes(snippet), 'Missing brand guide example ' + snippet)
  for (const file of ['SKILL.md', 'llms.txt']) {
    const url = await article.getByRole('link', { name: file, exact: true }).evaluate((a) => a.href)
    assert.equal(url, base + file)
    const response = await fetch(url)
    assert.equal(response.status, 200, 'Cannot fetch ' + file)
    const text = await response.text()
    for (const term of ['get_brand', 'tomo-brand', 'tomo-friends', 'tomo-assistant'])
      assert.ok(text.includes(term), file + ' missing ' + term)
    if (file === 'SKILL.md')
      assert.equal(text, readFileSync(join(rootDir, 'packages/mcp/skills/tomo-ui/SKILL.md'), 'utf8'))
  }
  await toggle.click()
  await article.getByRole('heading', { name: '获取 Tomo 品牌素材与组件' }).waitFor()
}

async function verifyCliDownloads(page, base, hashRouter = false) {
  await page.locator('.topbar .brand').click()
  await page.locator('.hero-resources').getByRole('button', { name: '下载 CLI', exact: true }).click()
  const popup = page.locator('.hero-downloads')
  await popup.waitFor()
  const shortcuts = await popup.locator('a[download]').evaluateAll(links =>
    links.map(a => ({ platform: a.innerText.trim(), url: a.href, filename: a.download })),
  )
  await popup.getByRole('link', { name: /SHA-256/ }).click()
  await page.waitForURL(base + (hashRouter ? '#/docs/cli' : 'docs/cli'))
  await popup.waitFor({ state: 'hidden' })
  await verifyGlobalControls(page)
  const platform = page.getByRole('combobox', { name: '选择下载平台' })
  const link = page.locator('a.cli-download')
  const checksum = page.locator('.cli-checksum code')
  await platform.waitFor({ timeout: 10000 })
  const targets = ['darwin-amd64', 'darwin-arm64', 'linux-amd64', 'linux-arm64', 'windows-amd64']
  assert.deepEqual(await platform.locator('option').evaluateAll((items) => items.map((i) => i.value).sort()), targets)
  assert.equal(shortcuts.length, targets.length)

  // Verify each visible digest against its link before clicking a real download in each build.
  const seen = new Set()
  for (const target of targets) {
    await platform.selectOption(target)
    const executable = target.startsWith('windows') ? '.\\tomo-ui.exe' : './tomo-ui'
    assert.deepEqual(await page.locator('.cli-kits code').allTextContents(),
      ['tomo-brand', 'tomo-friends', 'tomo-assistant'].map(slug => executable + ' add ' + slug))
    await checksum.waitFor({ state: 'visible' })
    const sha256 = (await checksum.innerText()).trim()
    assert.match(sha256, /^[a-f0-9]{64}$/)
    seen.add(sha256)
    const url = base + 'cli/tomo-ui-' + target + '-' + sha256.slice(0, 16) + '.zip'
    assert.equal(await link.evaluate((a) => a.href), url, 'Unexpected CLI download URL for ' + target)
    const filename = url.split('/').at(-1)
    assert.equal(await link.getAttribute('download'), filename)
    const label = await platform.locator('option:checked').textContent()
    assert.deepEqual(shortcuts.find(item => item.platform === label), { platform: label, url, filename })
    assert.ok((await page.locator('article pre code').first().innerText()).endsWith(' ' + filename))
    if (target !== (hashRouter ? 'windows-amd64' : 'darwin-arm64')) continue
    const [download] = await Promise.all([
      page.waitForEvent('download', { timeout: 10000 }),
      link.click(),
    ])
    assert.equal(download.url(), url)
    assert.equal(await download.failure(), null)
    assert.equal(download.suggestedFilename(), filename)
    const zip = readFileSync(await download.path())
    assert.equal(zip.readUInt32LE(0), 0x04034b50, 'CLI download must be a ZIP file')
    assert.equal(createHash('sha256').update(zip).digest('hex'), sha256, 'CLI ZIP checksum mismatch for ' + target)
  }
  assert.equal(seen.size, targets.length, 'Duplicate CLI ZIP checksum across platforms')
  // Mock the write operation. Never touch the host clipboard in this test.
  await page.evaluate(() => {
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: undefined })
    document.execCommand = (action) => {
      const field = document.activeElement
      if (action !== 'copy' || !(field instanceof HTMLTextAreaElement)) return false
      window.testCopy = field.value.slice(field.selectionStart, field.selectionEnd)
      return true
    }
  })
  const copy = page.locator('.cli-checksum button')
  await copy.click()
  await page.locator('.cli-checksum button[title="已复制"]').waitFor({ timeout: 3000 })
  assert.equal(await page.evaluate(() => window.testCopy), await checksum.innerText())
  await page.locator('.cli-kits button').first().click()
  assert.equal(await page.evaluate(() => window.testCopy), await page.locator('.cli-kits code').first().textContent())
  assert.equal(await page.locator('textarea').count(), 0)
  await page.evaluate(() => {
    delete navigator.clipboard
    delete document.execCommand
    delete window.testCopy
  })
}

async function verifyButtonVersion(page) {
  const { version } = JSON.parse(readFileSync(join(rootDir, 'packages/ui/package.json'), 'utf8'))
  const detail = page.locator('main .source-info[data-detail="true"]')
  await detail.waitFor({ timeout: 5000 })
  assert.equal(await detail.locator('code').first().innerText(), 'v' + version)
}

const workbenchPages = [['01'], ['02', '03'], ['04', '05', '06'], ['07'], ['08']]
const darkBoards = new Set(['02', '06', '08'])
const illustratedBoards = new Set(['04', '07', '08'])

async function downloadDesign(page, actions, stem) {
  const trigger = actions.getByRole('button', { name: /^(导出|下载) \.tomo$/ })
  assert.equal(await trigger.getAttribute('data-variant'), 'primary')
  assert.equal(await actions.getByRole('button', { name: /其他格式|Other formats|\.cape/i }).count(), 0)
  assert.equal(await actions.locator('[aria-haspopup="menu"]').count(), 0)
  const [download] = await Promise.all([page.waitForEvent('download', { timeout: 10000 }), trigger.click()])
  const name = stem + '.tomo'
  assert.equal(download.suggestedFilename(), name)
  assert.equal(await download.failure(), null)
  const bytes = readFileSync(await download.path())
  const archive = unpackDesignArchive(bytes)
  assert.equal(archive.format, 'tomo')
  assert.equal(archive.meta.app, 'Tomo')
  return { name, bytes, archive }
}

async function verifyDesignActions(page, slug, template = false) {
  const actions = page.locator('.detail-actions')
  const section = page.locator('#section-tomo')
  await section.getByRole('button', { name: '复制 MCP', exact: true }).waitFor({ timeout: 5000 })
  assert.equal((await actions.getByRole('button').first().innerText()).trim(), '导出 .tomo')
  assert.equal(await section.locator('h2').innerText(), '.tomo 设计稿')
  const labels = await page.locator('.detail-header, .detail-section-head, .detail-toc').allInnerTexts()
  assert.doesNotMatch(labels.join(' '), /\bcape\b/i)
  assert.equal(await section.getByRole('combobox').count(), 0)
  const tools = await section.locator('pre code').last()
    .evaluate(el => JSON.parse(el.textContent).map(step => step.tool))
  assert.deepEqual(tools, ['set_tokens', 'write_html'])

  for (const location of [actions, section]) {
    const { archive } = await downloadDesign(page, location, slug)
    assert.ok(archive.tokens?.tokens.length)
    const frames = archive.project.pages.flatMap(p => p.frames)
    assert.deepEqual(frames.map(frame => frame.id), template ? [slug + '-desktop', slug + '-mobile'] : [slug])
    for (const frame of frames) {
      assert.ok(auditCapeFrameHtml(frame.html).ok, 'Invalid frame ' + frame.id)
      assert.match(frame.html, /<html lang="zh-CN">/)
      assert.doesNotMatch(frame.html, /@font-face|\.woff2/)
    }
    if (template) {
      assert.deepEqual(frames.map(frame => frame.width), [1440, 390])
      assert.match(frames[0].html, /data-viewport="desktop"/)
      assert.match(frames[1].html, /data-viewport="mobile"/)
    }
  }
}

async function verifyBlockAndTemplateExports(page, base) {
  await page.goto(base + '/blocks/agent-roster', { waitUntil: 'networkidle' })
  await page.getByRole('heading', { name: 'AgentRoster', exact: true }).waitFor()
  await verifyDesignActions(page, 'agent-roster')

  for (const item of TEMPLATE_CATALOG) {
    await page.goto(base + '/templates', { waitUntil: 'networkidle' })
    await verifyMasonry(page, 2, 'templates', TEMPLATE_CATALOG)
    if (item === TEMPLATE_CATALOG[0]) {
      const viewport = page.viewportSize()
      await page.setViewportSize({ width: 390, height: 844 })
      await verifyMasonry(page, 1, 'templates', TEMPLATE_CATALOG)
      await page.setViewportSize(viewport)
      await verifyMasonry(page, 2, 'templates', TEMPLATE_CATALOG)
    }
    await page.locator(`.catalog.templates [data-slug="${item.slug}"] .is-preview`).click()
    await page.getByRole('heading', { name: item.name, exact: true }).waitFor()
    await verifyDesignActions(page, item.slug, true)
  }
}

async function verifyWorkbenchDownloads(page, previews) {
  const actions = page.locator('.gallery-actions')
  assert.doesNotMatch(await page.locator('.workbench-gallery').innerText(), /\bcape\b/i)
  assert.equal(await actions.getByRole('button').count(), 1)
  const { name, bytes, archive } = await downloadDesign(page, actions, 'Tomo-Workbench')
  // The CLI release smoke test checks its offline export against the same bytes.
  assert.ok(bytes.equals(readFileSync(join(rootDir, '.artifacts/approved', name))), 'CLI mismatch: ' + name)
  assert.deepEqual(archive.project.pages.map((p) => p.frames.map((frame) => frame.id)), workbenchPages)
  assert.equal(archive.tokens?.tokens.length, 36)
  assert.deepEqual(archive.tokens.themes.map((theme) => theme.id), ['light', 'dark'])
  for (const frame of archive.project.pages.flatMap((p) => p.frames)) {
    assert.ok(previews.get(frame.id) === frame.html, name + ' differs from preview ' + frame.id)
    const meta = JSON.parse(frame.html.match(/\/\*cape-themes (.*?)\*\//)?.[1] ?? '{}')
    assert.deepEqual(meta.names, ['Light', 'Dark'])
    assert.equal(meta.frame ?? 0, Number(darkBoards.has(frame.id)), 'Wrong theme on ' + frame.id)
    const audit = auditCapeFrameHtml(frame.html)
    assert.ok(audit.ok && audit.dataNameCount > 0, 'Invalid editable frame ' + frame.name)
  }
}

async function verifyWorkbench(page, { mobile = false } = {}) {
  await page.locator('main h1').filter({ hasText: 'Tomo 工作台' }).waitFor({ timeout: 10000 })
  await verifyGlobalControls(page)
  const ids = workbenchPages.flat()
  const previews = new Map()
  const controls = page.locator('button[data-frame-id]')
  await controls.first().waitFor({ state: 'attached', timeout: 5000 })
  assert.deepEqual(await controls.evaluateAll((els) => els.map((el) => el.dataset.frameId).sort()), ids)
  async function checkBoard(id) {
    const preview = page.locator(`main iframe[sandbox][data-board="${id}"]`)
    await preview.waitFor({ timeout: 5000 })
    assert.equal(await page.locator('main iframe').count(), 1)
    assert.doesNotMatch(await preview.getAttribute('sandbox'), /allow-scripts/i)
    const active = page.locator('button[data-frame-id][aria-pressed="true"]')
    assert.equal(await active.count(), 1)
    assert.equal(await active.getAttribute('data-frame-id'), id)
    previews.set(id, await preview.getAttribute('srcdoc'))
    const frame = preview.contentFrame()
    await frame.locator('body [data-name]').first().waitFor({ state: 'attached', timeout: 5000 })
    const viewport = await frame.locator('html').evaluate(() => [innerWidth, innerHeight])
    assert.deepEqual(viewport, [1440, 900], 'Clipped sandbox viewport on board ' + id)
    assert.equal(await frame.locator('script').count(), 0)
    const accent = await frame.locator('html').evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--accent').trim().toLowerCase(),
    )
    assert.equal(accent, darkBoards.has(id) ? '#0787fb' : '#007aff', 'Wrong theme on board ' + id)
    const images = frame.locator('img')
    if (illustratedBoards.has(id)) await images.first().waitFor({ state: 'visible', timeout: 5000 })
    const decoded = await images.evaluateAll(async (els) => {
      await Promise.all(els.map((img) => img.decode()))
      return els.every((img) => img.src.startsWith('data:image/') && img.naturalWidth > 0 && img.naturalHeight > 0)
    })
    assert.ok(decoded, 'Broken or external image on board ' + id)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Workbench overflow on board ' + id + ' at ' + page.viewportSize().width,
    )
  }

  await checkBoard('05')
  if (mobile) {
    for (const [width, id] of [...ids.map((id) => [320, id]), [390, '03'], [768, '05']]) {
      await page.setViewportSize({ width, height: 844 })
      await page.locator(`button[data-frame-id="${id}"]`).tap()
      await checkBoard(id)
      if (width === 390) await page.screenshot({ path: join(outDir, 'workbench-mobile.png') })
    }
  } else {
    for (const id of ids) {
      await page.locator(`button[data-frame-id="${id}"]`).click()
      await checkBoard(id)
    }
  }
  await verifyWorkbenchDownloads(page, previews)
}

async function assertPillContrast(locator, { backdropLum, label, expectDarkGlass = false, expectDarkStudio = false }) {
  const metrics = await locator.evaluate((track, baseLum) => {
    const parseColor = (str) => {
      const m = str.match(/rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+))?\s*\)/i)
      if (!m) return null
      return { r: Number(m[1]), g: Number(m[2]), b: Number(m[3]), a: m[4] === undefined ? 1 : Number(m[4]) }
    }
    const lum = (c) => 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b
    const indicator = track.querySelector('[data-name="Active Indicator"]')
    const activeItem = track.querySelector('[role="radio"][aria-checked="true"], [role="tab"][aria-selected="true"]')
    const inactiveItem = track.querySelector('[role="radio"][aria-checked="false"], [role="tab"][aria-selected="false"]')
    const trackStyle = getComputedStyle(track)
    const indStyle = indicator ? getComputedStyle(indicator) : null
    const tc = parseColor(trackStyle.backgroundColor)
    const ic = indStyle ? parseColor(indStyle.backgroundColor) : null
    const trackLum = tc ? lum(tc) * tc.a + baseLum * (1 - tc.a) : -1
    const indicatorLum = ic ? lum(ic) * ic.a + trackLum * (1 - ic.a) : -1
    return {
      trackBg: trackStyle.backgroundColor,
      indicatorBg: indStyle?.backgroundColor ?? '',
      indicatorShadow: indStyle?.boxShadow ?? '',
      activeColor: activeItem ? getComputedStyle(activeItem).color : '',
      inactiveColor: inactiveItem ? getComputedStyle(inactiveItem).color : '',
      trackLum,
      indicatorLum,
    }
  }, backdropLum)
  assert.ok(
    metrics.indicatorLum > metrics.trackLum + 15,
    `${label}: expected active indicator brighter than track (indicator=${metrics.indicatorLum.toFixed(1)}, track=${metrics.trackLum.toFixed(1)}, bg=${metrics.indicatorBg} on ${metrics.trackBg})`,
  )
  if (expectDarkGlass) {
    assert.equal(metrics.trackBg, 'rgba(0, 0, 0, 0.28)', `${label}: expected dark glass smoky track`)
    assert.equal(metrics.indicatorBg, 'rgba(68, 68, 72, 0.78)', `${label}: expected dark glass raised indicator`)
    assert.equal(metrics.activeColor, 'rgb(255, 255, 255)', `${label}: expected crisp white active text in dark glass`)
  } else {
    assert.equal(metrics.trackBg, 'rgb(31, 31, 31)', `${label}: expected #1f1f1f dark track`)
    assert.equal(metrics.indicatorBg, 'rgb(51, 51, 51)', `${label}: expected #333 dark raised indicator`)
  }
  if (expectDarkStudio) {
    assert.ok(
      metrics.indicatorShadow.includes('rgba(255, 255, 255, 0.08)'),
      `${label}: expected subtle 1px inset highlight on dark studio indicator, got "${metrics.indicatorShadow}"`,
    )
  }
}

async function verifyDarkMode(browser, consoleErrors, pageErrors, badResponses) {
  const darkCtx = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 2 })
  const darkPage = await darkCtx.newPage()
  darkPage.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push('[dark] ' + msg.text())
  })
  darkPage.on('pageerror', (err) => pageErrors.push('[dark] ' + String(err)))
  darkPage.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`[dark] ${res.status()} ${res.url()}`)
  })

  try {
    // 1. Legacy conflicting cache { mode: 'dark', backdrop: 'dawn', look: 'glass' } -> auto-normalized to dark + plain
    await darkPage.goto(baseUrl + '/', { waitUntil: 'networkidle' })
    await darkPage.evaluate(() => {
      localStorage.setItem('tomo-ui-appearance', JSON.stringify({ mode: 'dark', backdrop: 'dawn', look: 'glass' }))
    })
    await darkPage.reload({ waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(350)

    const sanitized = await darkPage.evaluate(() => {
      const root = document.documentElement
      const wall = document.querySelector('.wall')
      const stored = JSON.parse(localStorage.getItem('tomo-ui-appearance') || '{}')
      return {
        isDark: root.classList.contains('dark'),
        look: root.getAttribute('data-look'),
        backdrop: root.getAttribute('data-backdrop'),
        storedBackdrop: stored.backdrop,
        wallBgImage: wall ? getComputedStyle(wall).backgroundImage : '',
        bodyBg: getComputedStyle(document.body).backgroundColor,
      }
    })
    assert.equal(sanitized.isDark, true, 'Legacy dark+dawn cache must stay dark')
    assert.equal(sanitized.look, 'glass', 'Legacy dark+dawn cache must stay glass')
    assert.equal(sanitized.backdrop, 'plain', `Expected legacy dark+dawn data-backdrop="plain", got ${sanitized.backdrop}`)
    assert.equal(sanitized.storedBackdrop, 'plain', 'Expected sanitized plain backdrop persisted back to localStorage')
    assert.equal(sanitized.bodyBg, 'rgb(17, 17, 17)', `Expected dark --site-bg #111111, got ${sanitized.bodyBg}`)
    assert.ok(
      sanitized.wallBgImage.includes('data:image/svg+xml') && !sanitized.wallBgImage.includes('195, 211, 246'),
      `Expected Dark Glass noise gray .wall background instead of Dawn, got "${sanitized.wallBgImage}"`,
    )

    // 2. Dark Glass, Standard and Studio contrast and wallpaper isolation.
    await verifyGlobalControls(darkPage)
    await darkPage.screenshot({ path: join(outDir, 'home-dark-glass.png'), fullPage: false })
    const popover = await openAppearance(darkPage)
    await verifyGlass(darkPage, true)
    const look = popover.getByRole('radiogroup', { name: '风格' })
    const mode = popover.getByRole('radiogroup', { name: '模式' })
    const swatches = popover.getByRole('group', { name: '背景', exact: true })
    const swatchNames = { Plain: '纯色', Night: '夜色', Dawn: '破晓' }
    const swatch = (name) => swatches.getByRole('button', { name: swatchNames[name], exact: true })
    const chooseTheme = async (group, name) => {
      await selectPaletteTab(popover, '主题')
      await group.getByRole('radio', { name, exact: true }).click()
      await darkPage.waitForTimeout(250)
    }
    const checkBackdrop = async (name, isDark) => {
      await selectPaletteTab(popover, '玻璃')
      const state = await darkPage.locator('html').evaluate((el) => ({
        isDark: el.classList.contains('dark'),
        backdrop: el.dataset.backdrop,
        look: el.dataset.look,
      }))
      assert.deepEqual(state, { isDark, backdrop: name.toLowerCase(), look: 'glass' })
      await verifyHeroMode(darkPage, isDark)
      assert.equal(await swatches.getAttribute('data-inactive'), null)
      assert.equal(await swatch(name).getAttribute('aria-pressed'), 'true')
      const check = await swatch(name).locator('svg').evaluate((svg) => ({
        color: getComputedStyle(svg).color,
        filter: getComputedStyle(svg).filter,
      }))
      assert.equal(check.color, isDark ? 'rgb(255, 255, 255)' : 'rgb(24, 24, 27)', name + ' swatch check color')
      if (!isDark) assert.equal(check.filter, 'none', name + ' light swatch check shadow')
    }
    const checkSolidLook = async (name, isDark, color) => {
      await chooseTheme(look, name)
      await verifyGlass(darkPage, false)
      await verifyHeroMode(darkPage, isDark)
      const state = await darkPage.locator('.wall').evaluate((wall) => ({
        look: document.documentElement.dataset.look,
        isDark: document.documentElement.classList.contains('dark'),
        color: getComputedStyle(wall).backgroundColor,
        image: getComputedStyle(wall).backgroundImage,
      }))
      assert.deepEqual(state, { look: name.toLowerCase(), isDark, color, image: 'none' })
      await selectPaletteTab(popover, '玻璃')
      assert.equal(await swatches.getAttribute('data-inactive'), 'true')
      assert.equal(await popover.locator('.setting-tag').isVisible(), true, 'Expected Glass-only wallpaper hint')
      await selectPaletteTab(popover, '主题')
    }
    await assertPillContrast(look, { backdropLum: 56, label: 'Dark Glass palette', expectDarkGlass: true })
    await selectPaletteTab(popover, '玻璃')
    const groups = await swatches.locator('.backdrop-group').evaluateAll((rows) =>
      rows.map((row) => [...row.querySelectorAll('button')].map((button) => button.getAttribute('aria-label'))),
    )
    assert.deepEqual(groups, [
      ['纯色', '破晓', '泻湖', '暮色', '薄雾', '草甸', '沙丘'],
      ['夜色', '极光', '余烬'],
    ])
    await swatch('Night').click()
    await darkPage.waitForTimeout(250)
    await checkBackdrop('Night', true)
    await checkSolidLook('Standard', true, 'rgb(26, 26, 26)')
    await assertPillContrast(look, { backdropLum: 26, label: 'Dark Standard palette' })
    await checkSolidLook('Studio', true, 'rgb(20, 20, 22)')
    await assertPillContrast(look, { backdropLum: 20, label: 'Dark Studio palette', expectDarkStudio: true })
    await closeAppearance(darkPage)
    await darkPage.screenshot({ path: join(outDir, 'home-dark-studio.png'), fullPage: false })

    // 3. Changing mode clears an incompatible wallpaper. Solid looks must stay opaque after Dawn.
    await openAppearance(darkPage)
    await chooseTheme(look, 'Glass')
    await checkBackdrop('Night', true)
    await chooseTheme(mode, '浅色')
    await checkBackdrop('Plain', false)
    await swatch('Dawn').click()
    await darkPage.waitForTimeout(250)
    await checkBackdrop('Dawn', false)
    await checkSolidLook('Standard', false, 'rgb(244, 244, 245)')
    await checkSolidLook('Studio', false, 'rgb(236, 236, 238)')
    await closeAppearance(darkPage)
    await darkPage.screenshot({ path: join(outDir, 'home-light-studio-after-dawn.png'), fullPage: false })

    // Selecting a wallpaper also sets its matching look and mode.
    await openAppearance(darkPage)
    await chooseTheme(look, 'Standard')
    await selectPaletteTab(popover, '玻璃')
    await swatch('Night').click()
    await darkPage.waitForTimeout(300)
    await checkBackdrop('Night', true)
    await darkPage.screenshot({ path: join(outDir, 'popover-dark.png'), fullPage: false })
    await swatch('Dawn').click()
    await darkPage.waitForTimeout(250)
    await checkBackdrop('Dawn', false)
    await chooseTheme(mode, '深色')
    await checkBackdrop('Plain', true)
    await closeAppearance(darkPage)

    // 4. Dark Glass sub-pages & pill Tabs verification + screenshots
    await darkPage.goto(baseUrl + '/components', { waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(300)
    await darkPage.screenshot({ path: join(outDir, 'components-dark-glass.png'), fullPage: false })

    await darkPage.goto(baseUrl + '/components/button', { waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(350)
    await assertPillContrast(
      darkPage.locator('.detail-stage-bar [data-name="Tabs"][data-variant="pill"] > [data-name="Tab List"]'),
      { backdropLum: 56, label: 'Dark Glass Button Detail Pill Tabs', expectDarkGlass: true },
    )
    await darkPage.screenshot({ path: join(outDir, 'button-dark-glass.png'), fullPage: false })

    await darkPage.goto(baseUrl + '/blocks', { waitUntil: 'networkidle' })
    await verifyGlobalControls(darkPage)
    await darkPage.waitForTimeout(300)
    await darkPage.screenshot({ path: join(outDir, 'blocks-dark-glass.png'), fullPage: false })

    // 4b. Dark Glass / Dark Standard + Graphite contrast check on Slider, Checkbox & Switch
    await darkPage.evaluate(() => {
      localStorage.setItem(
        'tomo-ui-appearance',
        JSON.stringify({ mode: 'dark', look: 'glass', backdrop: 'plain', accent: 'graphite' }),
      )
    })
    await darkPage.goto(baseUrl + '/components/slider', { waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(350)
    const darkGlassSlider = await darkPage.evaluate(() => {
      const stage = document.querySelector('.component-frame')
      const track = stage?.querySelector('[data-name="Track"]')
      const fill = stage?.querySelector('[data-name="Fill"]')
      const thumb = stage?.querySelector('[data-name="Thumb 1"]')
      const control = track?.parentElement
      const motionTrack = document.querySelector('#section-motion .demo-stage [data-name="Track"]')
      const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize)
      return {
        isDark: document.documentElement.classList.contains('dark'),
        look: document.documentElement.getAttribute('data-look'),
        accent: document.documentElement.getAttribute('data-accent'),
        trackBg: track ? getComputedStyle(track).backgroundColor : '',
        fillBg: fill ? getComputedStyle(fill).backgroundColor : '',
        thumbBg: thumb ? getComputedStyle(thumb).backgroundColor : '',
        thumbShadow: thumb ? getComputedStyle(thumb).boxShadow : '',
        rootFont,
        thumbW: thumb?.getBoundingClientRect().width ?? 0,
        thumbH: thumb?.getBoundingClientRect().height ?? 0,
        controlH: control?.getBoundingClientRect().height ?? 0,
        motionTrackW: Math.round(motionTrack?.getBoundingClientRect().width ?? 0),
      }
    })
    assert.equal(darkGlassSlider.isDark, true)
    assert.equal(darkGlassSlider.look, 'glass')
    assert.equal(darkGlassSlider.accent, 'graphite')
    assert.equal(darkGlassSlider.trackBg, 'rgb(72, 72, 72)', `Expected Dark Glass --track-strong rgb(72, 72, 72), got ${darkGlassSlider.trackBg}`)
    assert.equal(darkGlassSlider.fillBg, 'rgb(133, 133, 143)', `Expected Dark Graphite --select rgb(133, 133, 143), got ${darkGlassSlider.fillBg}`)
    assert.equal(darkGlassSlider.thumbBg, 'rgb(255, 255, 255)', `Expected crisp white thumb, got ${darkGlassSlider.thumbBg}`)
    assert.ok(
      Math.abs(darkGlassSlider.thumbW - darkGlassSlider.rootFont * 1.25) <= 0.5 &&
        Math.abs(darkGlassSlider.thumbH - darkGlassSlider.rootFont * 1.25) <= 0.5,
      `Expected size-5 (1.25rem) thumb, got ${darkGlassSlider.thumbW}x${darkGlassSlider.thumbH} (rootFont=${darkGlassSlider.rootFont})`,
    )
    assert.ok(
      Math.abs(darkGlassSlider.controlH - darkGlassSlider.rootFont * 1.75) <= 0.5,
      `Expected h-7 (1.75rem) control height, got ${darkGlassSlider.controlH} (rootFont=${darkGlassSlider.rootFont})`,
    )
    assert.ok(
      darkGlassSlider.thumbShadow.includes('rgba(0, 0, 0, 0.08)') &&
        darkGlassSlider.thumbShadow.includes('rgba(0, 0, 0, 0.16)'),
      `Expected sharp UI Stacks thumb shadow, got "${darkGlassSlider.thumbShadow}"`,
    )
    assert.ok(
      darkGlassSlider.motionTrackW >= 240,
      `Expected roomy Motion preview slider width >= 240px, got ${darkGlassSlider.motionTrackW}px`,
    )
    await darkPage.screenshot({ path: join(outDir, 'slider-dark-glass-graphite.png'), fullPage: false })

    await setAppearance(darkPage, { look: 'Standard' })
    await darkPage.waitForTimeout(300)
    const darkStandardSlider = await darkPage.evaluate(() => {
      const stage = document.querySelector('.component-frame')
      const track = stage?.querySelector('[data-name="Track"]')
      const fill = stage?.querySelector('[data-name="Fill"]')
      return {
        look: document.documentElement.getAttribute('data-look'),
        accent: document.documentElement.getAttribute('data-accent'),
        trackBg: track ? getComputedStyle(track).backgroundColor : '',
        fillBg: fill ? getComputedStyle(fill).backgroundColor : '',
      }
    })
    assert.equal(darkStandardSlider.look, 'standard')
    assert.equal(darkStandardSlider.accent, 'graphite')
    assert.equal(darkStandardSlider.trackBg, 'rgb(72, 72, 72)')
    assert.equal(darkStandardSlider.fillBg, 'rgb(133, 133, 143)')
    await darkPage.screenshot({ path: join(outDir, 'slider-dark-standard-graphite.png'), fullPage: false })

    await setAppearance(darkPage, { look: 'Glass' })
    await darkPage.waitForTimeout(250)

    await darkPage.goto(baseUrl + '/components/checkbox', { waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(250)
    const darkGraphiteCheckbox = await darkPage.evaluate(() => {
      const stage = document.querySelector('.component-frame')
      const checked = stage?.querySelector('[data-name="Checkbox"][data-checked]')
      const indeterminate = stage?.querySelector('[data-name="Checkbox"][data-indeterminate]')
      return {
        checkedBg: checked ? getComputedStyle(checked).backgroundColor : '',
        checkedColor: checked ? getComputedStyle(checked).color : '',
        indeterminateBg: indeterminate ? getComputedStyle(indeterminate).backgroundColor : '',
        indeterminateColor: indeterminate ? getComputedStyle(indeterminate).color : '',
      }
    })
    assert.equal(darkGraphiteCheckbox.checkedBg, 'rgb(133, 133, 143)')
    assert.equal(darkGraphiteCheckbox.checkedColor, 'rgb(255, 255, 255)')
    assert.equal(darkGraphiteCheckbox.indeterminateBg, 'rgb(133, 133, 143)')
    assert.equal(darkGraphiteCheckbox.indeterminateColor, 'rgb(255, 255, 255)')

    await darkPage.goto(baseUrl + '/components/switch', { waitUntil: 'networkidle' })
    await darkPage.waitForTimeout(250)
    const darkGraphiteSwitch = await darkPage.evaluate(() => {
      const stage = document.querySelector('.component-frame')
      const on = stage?.querySelector('[data-name="Switch"][data-checked]')
      const off = stage?.querySelector('[data-name="Switch"]:not([data-checked])')
      const thumb = on?.querySelector('[data-name="Switch Thumb"]')
      return {
        onBg: on ? getComputedStyle(on).backgroundColor : '',
        offBg: off ? getComputedStyle(off).backgroundColor : '',
        thumbBg: thumb ? getComputedStyle(thumb).backgroundColor : '',
      }
    })
    assert.equal(darkGraphiteSwitch.onBg, 'rgb(133, 133, 143)')
    assert.equal(darkGraphiteSwitch.offBg, 'rgb(72, 72, 72)')
    assert.equal(darkGraphiteSwitch.thumbBg, 'rgb(255, 255, 255)')
  } finally {
    await darkCtx.close()
  }

  // 5. Mobile Dark Glass Home (Plain) + Night screenshots & legacy cache guard
  const darkMobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
  })
  const darkMobilePage = await darkMobileCtx.newPage()
  darkMobilePage.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push('[dark-mobile] ' + msg.text())
  })
  darkMobilePage.on('pageerror', (err) => pageErrors.push('[dark-mobile] ' + String(err)))
  darkMobilePage.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`[dark-mobile] ${res.status()} ${res.url()}`)
  })

  try {
    await darkMobilePage.goto(baseUrl + '/', { waitUntil: 'networkidle' })
    await darkMobilePage.evaluate(() => {
      localStorage.setItem('tomo-ui-appearance', JSON.stringify({ mode: 'dark', backdrop: 'dawn', look: 'glass' }))
    })
    await darkMobilePage.reload({ waitUntil: 'networkidle' })
    await darkMobilePage.waitForTimeout(350)

    const mobState = await darkMobilePage.evaluate(() => ({
      isDark: document.documentElement.classList.contains('dark'),
      backdrop: document.documentElement.getAttribute('data-backdrop'),
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    assert.equal(mobState.isDark, true)
    assert.equal(mobState.backdrop, 'plain')
    assert.ok(mobState.scrollWidth <= mobState.innerWidth + 2, `Dark mobile horizontal overflow: ${mobState.scrollWidth}`)
    await verifyGlobalControls(darkMobilePage)
    await darkMobilePage.screenshot({ path: join(outDir, 'mobile-dark-home.png'), fullPage: false })
    const palette = await openAppearance(darkMobilePage, true)
    await assertPillContrast(palette.getByRole('radiogroup', { name: '风格' }), {
      backdropLum: 56,
      label: 'Mobile Dark Glass palette',
      expectDarkGlass: true,
    })
    await selectPaletteTab(palette, '玻璃', true)
    await palette.getByRole('group', { name: '背景', exact: true }).getByRole('button', { name: '夜色' }).tap()
    await closeAppearance(darkMobilePage)
    await darkMobilePage.waitForTimeout(300)
    const mobNight = await darkMobilePage.evaluate(() => {
      const wall = document.querySelector('.wall')
      return {
        isDark: document.documentElement.classList.contains('dark'),
        backdrop: document.documentElement.getAttribute('data-backdrop'),
        wallBgImage: wall ? getComputedStyle(wall).backgroundImage : '',
        scrollWidth: document.documentElement.scrollWidth,
        innerWidth: window.innerWidth,
      }
    })
    assert.equal(mobNight.isDark, true)
    assert.equal(mobNight.backdrop, 'night')
    assert.ok(
      mobNight.wallBgImage.includes('rgb(4, 6, 15)') || mobNight.wallBgImage.includes('#04060f'),
      `Expected Night gradient on mobile .wall, got "${mobNight.wallBgImage}"`,
    )
    assert.ok(mobNight.scrollWidth <= mobNight.innerWidth + 2, `Dark Night mobile horizontal overflow: ${mobNight.scrollWidth}`)
    await darkMobilePage.screenshot({ path: join(outDir, 'mobile-dark-night.png'), fullPage: false })

    // Scroll the glass settings on short screens without moving the header actions.
    await darkMobilePage.setViewportSize({ width: 320, height: 480 })
    await verifyGlobalControls(darkMobilePage)
    await openAppearance(darkMobilePage, true)
    await selectPaletteTab(palette, '玻璃', true)
    const settings = palette.getByRole('tabpanel')
    const slider = settings.locator('[data-axis="transparency"] [data-name="Slider"]')
    await slider.scrollIntoViewIfNeeded()
    const fit = await settings.evaluate((tab) => {
      const panel = tab.closest('.appearance-popover')
      const box = panel.getBoundingClientRect()
      const content = tab.getBoundingClientRect()
      const last = tab.querySelector('[data-name="Slider"]').getBoundingClientRect()
      const copy = panel.querySelector('[aria-label="复制主题 CSS"]').getBoundingClientRect()
      return {
        inBounds: box.left >= -1 && box.top >= -1 && box.right <= innerWidth + 1 && box.bottom <= innerHeight + 1,
        copyVisible: copy.top >= box.top - 1 && copy.bottom <= content.top + 1,
        lastRowVisible: last.top >= content.top - 1 && last.bottom <= Math.min(content.bottom, box.bottom) + 1,
        scrolled: tab.scrollHeight > tab.clientHeight && tab.scrollTop > 0 && panel.scrollTop === 0,
        overflow: Math.max(panel.scrollWidth - panel.clientWidth, tab.scrollWidth - tab.clientWidth),
      }
    })
    assert.ok(fit.inBounds && fit.copyVisible && fit.lastRowVisible && fit.scrolled && fit.overflow <= 1, JSON.stringify(fit))
    await palette.getByRole('button', { name: '复制主题 CSS', exact: true }).tap({ trial: true })
    await closeAppearance(darkMobilePage)
  } finally {
    await darkMobileCtx.close()
  }
}

async function verifyMobile(page) {
  await page.goto(baseUrl + '/docs/mobile', { waitUntil: 'networkidle' })
  const guide = page.locator('article.prose')
  await guide.getByRole('heading', { name: '移动适配规范', exact: true }).waitFor()
  const text = await guide.innerText()
  for (const rule of ['780px', '44 × 44', '安全区', '后台更新', 'pulse={false}'])
    assert.ok(text.includes(rule), 'Missing mobile guidance: ' + rule)
  for (const href of ['/components/mobile-tab-bar', '/blocks/responsive-workspace'])
    assert.equal(await guide.locator(`a[href="${href}"]`).count(), 1)
  const bar = guide.getByRole('navigation', { name: '移动导航' })
  await bar.getByRole('button', { name: '项目' }).tap()
  for (const width of [320, 390, 768, 1440]) {
    await page.setViewportSize({ width, height: 844 })
    await verifyNavigation(bar, '项目')
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
      'Mobile guide horizontal overflow at ' + width,
    )
    if (width === 390) await page.screenshot({ path: join(outDir, 'docs-mobile.png') })
  }
  await bar.getByRole('button', { name: '收藏' }).press('Enter')
  await verifyNavigation(bar, '收藏')

  await page.goto(baseUrl + '/components/mobile-tab-bar', { waitUntil: 'networkidle' })
  const standalone = page.locator('.component-frame').getByRole('navigation')
  await standalone.getByRole('button', { name: '我的' }).click()
  await verifyNavigation(standalone, '我的')
  const disabled = page.locator('#section-variants .variants article').filter({ hasText: 'disabled' })
  await disabled.waitFor({ state: 'visible', timeout: 5000 })
  assert.ok(await disabled.getByRole('button', { name: '收藏' }).isDisabled())

  // Narrow-screen autoFit & auto-height check on all 6 benchmark Blocks at 390px
  await page.setViewportSize({ width: 390, height: 844 })
  for (const { slug, title } of [
    { slug: 'approval-request', title: 'ApprovalRequest' },
    { slug: 'approvals-inbox', title: 'ApprovalsInbox' },
    { slug: 'plan-card', title: 'PlanCard' },
    { slug: 'trace-waterfall', title: 'TraceWaterfall' },
    { slug: 'file-browser', title: 'FileBrowser' },
    { slug: 'notifications-inbox', title: 'NotificationsInbox' },
  ]) {
    await page.goto(baseUrl + '/blocks/' + slug, { waitUntil: 'networkidle' })
    await page.waitForTimeout(350)
    assert.ok(
      await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 2),
      `${title} mobile horizontal overflow at 390px`,
    )
    const blockFrame = page.locator(`iframe[title="${title}"]`)
    await blockFrame.waitFor({ state: 'visible', timeout: 5000 })
    const box = await blockFrame.evaluate((el) => {
      const content = el.contentDocument?.querySelector('.frame-content')
      return {
        attrWidth: Number(el.getAttribute('width')),
        attrHeight: Number(el.getAttribute('height')),
        scrollHeight: content?.scrollHeight ?? 0,
        scrollWidth: content?.scrollWidth ?? 0,
        clientWidth: content?.clientWidth ?? 0,
      }
    })
    assert.ok(box.attrWidth <= 390, `Expected autoFit width <= 390 on mobile ${title}, got ${box.attrWidth}`)
    assert.ok(
      box.attrHeight + 2 >= box.scrollHeight,
      `${title} clipped on mobile: iframe height ${box.attrHeight} < content ${box.scrollHeight}`,
    )
    assert.ok(
      box.scrollWidth <= box.clientWidth + 2,
      `${title} inner horizontal overflow at 390px: ${box.scrollWidth} > ${box.clientWidth}`,
    )
    if (slug === 'approval-request') {
      const approveBtn = blockFrame.contentFrame().getByRole('button', { name: /批准/ })
      await approveBtn.waitFor({ state: 'visible', timeout: 5000 })
      await page.screenshot({ path: join(outDir, 'mobile-approval-request.png'), fullPage: false })
    }
  }
  await page.setViewportSize({ width: 1440, height: 844 })

  await page.goto(baseUrl + '/blocks/responsive-workspace', { waitUntil: 'networkidle' })
  const preview = page.frameLocator('iframe[title="ResponsiveWorkspace"]')
  const workspace = preview.locator('[data-name="Responsive Workspace"]')
  const area = workspace.locator('[data-name="工作区内容"]')
  const task = area.locator('[data-name="Checkbox"][aria-label="检查横屏与安全区"]')
  const nav = workspace.getByRole('navigation')
  await verifyNavigation(nav, '概览')
  await task.press('Space')
  await area.getByText('已完成 4 / 6').waitFor()
  await nav.getByRole('button', { name: '任务' }).click()
  await area.getByRole('heading', { name: '任务' }).waitFor()
  const mounted = await area.elementHandle()

  // Change the actual container inside the same wide iframe. A viewport-only
  // media query or a second, independently mounted mobile page would fail here.
  for (const width of [320, 390, 768, 779, 780, 960]) {
    await workspace.evaluate((el, w) => {
      el.style.width = w + 'px'
    }, width)
    assert.equal(await workspace.evaluate((el) => el.clientWidth), width)
    assert.equal(await nav.count(), 1, 'Expected a single navigation at ' + width)
    assert.equal(await nav.getAttribute('aria-label'), width < 780 ? '移动导航' : '工作区')
    await verifyNavigation(nav, '任务')
    assert.ok(await mounted.evaluate((el) => el.isConnected), 'Content remounted at ' + width)
    assert.equal(await task.getAttribute('aria-checked'), 'true', 'Task lost checked state at ' + width)
    const layout = await area.evaluate((el) => {
      el.scrollTop = el.scrollHeight
      const region = el.getBoundingClientRect()
      const last = el.querySelector('label:last-of-type').getBoundingClientRect()
      const root = el.closest('[data-name="Responsive Workspace"]')
      const bar = root.querySelector('[data-name="Mobile Tab Bar"]')
      return {
        overflow: Math.max(el.scrollWidth - el.clientWidth, root.scrollWidth - root.clientWidth),
        lastVisible: last.top >= region.top - 1 && last.bottom <= region.bottom + 1,
        overlaps: bar.clientHeight > 0 && bar.getBoundingClientRect().top < region.bottom - 1,
      }
    })
    assert.ok(
      layout.overflow <= 1 && layout.lastVisible && !layout.overlaps,
      `Workspace layout at ${width}: ${JSON.stringify(layout)}`,
    )
  }
  await workspace.evaluate((el) => el.style.removeProperty('width'))
  for (const width of [390, 768, 1440]) {
    await page.getByRole('radio', { name: width + 'px', exact: true }).click()
    await workspace.getByRole('navigation', { name: width < 780 ? '移动导航' : '工作区' }).waitFor()
    await verifyNavigation(nav, '任务')
    assert.equal(await task.getAttribute('aria-checked'), 'true')
    if (width === 390) {
      await nav.getByRole('button', { name: '日程' }).press('Enter')
      await area.getByRole('heading', { name: '日程' }).waitFor()
      await nav.getByRole('button', { name: '成员' }).click()
      await area.getByRole('heading', { name: '成员' }).waitFor()
      await nav.getByRole('button', { name: '任务' }).click()
      await area.getByRole('heading', { name: '任务' }).waitFor()
    }
    await workspace.screenshot({ path: join(outDir, 'responsive-workspace-' + width + '.png') })
  }
}

function startOssServer(ossDir, prefix = '/fs/p/tomo/ui/') {
  assert.ok(existsSync(join(ossDir, 'index.html')), 'Missing apps/web/dist-oss/index.html — run pnpm build:oss')
  const mimeMap = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.gz': 'application/gzip',
    '.zip': 'application/zip',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.webp': 'image/webp',
    '.woff2': 'font/woff2',
    '.txt': 'text/plain; charset=utf-8',
  }
  const ossServer = createServer((req, res) => {
    const reqPath = (req.url || '').split('?')[0]
    if (!reqPath.startsWith(prefix)) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const rel = reqPath.slice(prefix.length) || 'index.html'
    const candidate = resolve(ossDir, normalize(rel))
    if (!candidate.startsWith(ossDir) || !existsSync(candidate) || !statSync(candidate).isFile()) {
      res.writeHead(404)
      res.end('Not found')
      return
    }
    const mime = mimeMap[extname(candidate)] || 'application/octet-stream'
    res.writeHead(200, { 'Content-Type': mime })
    res.end(readFileSync(candidate))
  })
  return new Promise((resolveServer) => {
    ossServer.listen(0, '127.0.0.1', () => {
      const ossPort = ossServer.address().port
      resolveServer({
        server: ossServer,
        base: `http://127.0.0.1:${ossPort}${prefix}`,
      })
    })
  })
}

async function verifyBootLoading(browser, { ossDir, ossBase, consoleErrors, pageErrors, badResponses }) {
  // 1. Regular Vite preview: Light & Dark Zero-FOUC boot splash
  for (const { mode, expectedBg, screenshot } of [
    { mode: 'light', expectedBg: 'rgb(253, 253, 253)', screenshot: 'boot-light.png' },
    { mode: 'dark', expectedBg: 'rgb(17, 17, 17)', screenshot: 'boot-dark.png' },
  ]) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 2 })
    if (mode === 'dark') {
      await ctx.addInitScript(() => {
        localStorage.setItem('tomo-ui-language', 'en')
        localStorage.setItem(
          'tomo-ui-appearance',
          JSON.stringify({ mode: 'dark', look: 'glass', backdrop: 'plain' }),
        )
      })
    }
    const page = await ctx.newPage()
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(`[boot-${mode}] ` + msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(`[boot-${mode}] ` + String(err)))
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon'))
        badResponses.push(`[boot-${mode}] ${res.status()} ${res.url()}`)
    })

    let markRequested
    const entryRequested = new Promise((r) => {
      markRequested = r
    })
    let releaseEntry
    const holdEntry = new Promise((r) => {
      releaseEntry = r
    })

    try {
      await page.route(/\/assets\/index-[^/]+\.js$/, async (route) => {
        markRequested()
        await holdEntry
        await route.continue()
      })
      await page.goto(baseUrl + '/', { waitUntil: 'commit' })
      await entryRequested
      await page.locator('#tomo-boot').waitFor({ state: 'visible', timeout: 5000 })
      await page.evaluate(
        () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))),
      )

      const bootState = await page.evaluate(() => {
        const boot = document.getElementById('tomo-boot')
        const svg = boot?.querySelector('.tomo-boot-mark svg')
        const svgBox = svg?.getBoundingClientRect()
        return {
          isDark: document.documentElement.classList.contains('dark'),
          htmlBg: getComputedStyle(document.documentElement).backgroundColor,
          bootBg: boot ? getComputedStyle(boot).backgroundColor : '',
          title: boot?.querySelector('.tomo-boot-title')?.textContent?.trim() ?? '',
          status: boot?.querySelector('.tomo-boot-status')?.textContent?.trim() ?? '',
          svgWidth: Math.round(svgBox?.width ?? 0),
          svgHeight: Math.round(svgBox?.height ?? 0),
        }
      })
      assert.equal(bootState.isDark, mode === 'dark', `Boot ${mode}: unexpected html.dark state`)
      assert.equal(bootState.htmlBg, expectedBg, `Boot ${mode}: html background mismatch`)
      assert.equal(bootState.bootBg, expectedBg, `Boot ${mode}: #tomo-boot background mismatch`)
      assert.equal(bootState.title, 'Tomo', `Boot ${mode}: missing brand label`)
      assert.equal(bootState.status, mode === 'dark' ? 'Loading Tomo…' : '正在加载 Tomo…', `Boot ${mode}: unexpected status text`)
      assert.equal(await page.title(), mode === 'dark' ? 'Tomo · UI library and desktop app' : 'Tomo · 组件库与桌面端')
      assert.deepEqual([bootState.svgWidth, bootState.svgHeight], [40, 40], `Boot ${mode}: emblem must be 40x40`)

      await page.screenshot({ path: join(outDir, screenshot), fullPage: false })

      releaseEntry()
      await page.locator('#tomo-boot').waitFor({ state: 'detached', timeout: 10000 })
      await page.locator('header a.brand').waitFor({ state: 'visible', timeout: 10000 })
      await page.waitForLoadState('networkidle')
      const mountedState = await page.evaluate(() => ({
        isDark: document.documentElement.classList.contains('dark'),
        bodyBg: getComputedStyle(document.body).backgroundColor,
      }))
      assert.equal(mountedState.isDark, mode === 'dark', `Mounted ${mode}: dark class drifted after React mount`)
      assert.equal(mountedState.bodyBg, expectedBg, `Mounted ${mode}: body background drifted after React mount`)
    } finally {
      releaseEntry?.()
      await ctx.close()
    }
  }

  // 2. OSS bundle: real chunk download progress on Dark-mode mobile (390x844)
  const ossChunkFiles = readdirSync(join(ossDir, 'assets'))
    .map((name) => ({ name, match: name.match(/-(\d+)\.gz$/) }))
    .filter((item) => item.match)
    .sort((a, b) => Number(a.match[1]) - Number(b.match[1]))
  const lastChunkName = ossChunkFiles.at(-1)?.name
  assert.ok(lastChunkName, 'Expected at least one gzipped JS chunk in dist-oss/assets')
  assert.ok(ossChunkFiles.length <= 3, 'Excessive blocking JS requests')

  const ossMobileCtx = await browser.newContext({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    hasTouch: true,
  })
  await ossMobileCtx.addInitScript(() => {
    localStorage.setItem(
      'tomo-ui-appearance',
      JSON.stringify({ mode: 'dark', look: 'glass', backdrop: 'plain' }),
    )
  })
  const ossMobilePage = await ossMobileCtx.newPage()
  ossMobilePage.on('console', (msg) => {
    if (msg.type() === 'error') consoleErrors.push('[boot-oss-dark-mobile] ' + msg.text())
  })
  ossMobilePage.on('pageerror', (err) => pageErrors.push('[boot-oss-dark-mobile] ' + String(err)))
  ossMobilePage.on('response', (res) => {
    if (res.status() >= 400 && !res.url().includes('favicon'))
      badResponses.push(`[boot-oss-dark-mobile] ${res.status()} ${res.url()}`)
  })

  let markChunkRequested
  const chunkRequested = new Promise((r) => {
    markChunkRequested = r
  })
  let releaseChunk
  const holdChunk = new Promise((r) => {
    releaseChunk = r
  })

  try {
    await ossMobilePage.route(`**/${lastChunkName}`, async (route) => {
      markChunkRequested()
      await holdChunk
      await route.continue()
    })
    await ossMobilePage.goto(ossBase, { waitUntil: 'domcontentloaded' })
    await chunkRequested
    await ossMobilePage.locator('#tomo-boot').waitFor({ state: 'visible', timeout: 5000 })
    await ossMobilePage.waitForFunction(
      () => {
        const fill = document.querySelector('#tomo-boot .tomo-boot-fill')
        const status = document.querySelector('#tomo-boot .tomo-boot-status')
        const pct = fill ? parseFloat(fill.style.width) : 0
        return Boolean(status?.textContent?.includes('%')) && pct > 50 && pct < 95
      },
      null,
      { timeout: 10000 },
    )
    // Wait for the 220ms progress bar width transition to settle before measuring & screenshotting.
    await ossMobilePage.waitForTimeout(280)

    const progressState = await ossMobilePage.evaluate(() => {
      const boot = document.getElementById('tomo-boot')
      const track = boot?.querySelector('.tomo-boot-track')
      const fill = boot?.querySelector('.tomo-boot-fill')
      const status = boot?.querySelector('.tomo-boot-status')
      const trackW = track?.getBoundingClientRect().width ?? 0
      const fillW = fill?.getBoundingClientRect().width ?? 0
      return {
        isDark: document.documentElement.classList.contains('dark'),
        htmlBg: getComputedStyle(document.documentElement).backgroundColor,
        bootBg: boot ? getComputedStyle(boot).backgroundColor : '',
        title: boot?.querySelector('.tomo-boot-title')?.textContent?.trim(),
        statusText: status?.textContent?.trim() ?? '',
        inlinePct: fill ? parseFloat(fill.style.width) : 0,
        renderedPct: trackW > 0 ? (fillW / trackW) * 100 : 0,
      }
    })
    assert.equal(progressState.title, 'Tomo')
    assert.equal(progressState.isDark, true, 'OSS dark mobile boot must set html.dark before first paint')
    assert.equal(progressState.htmlBg, 'rgb(17, 17, 17)', 'OSS dark mobile html background must be #111111')
    assert.equal(progressState.bootBg, 'rgb(17, 17, 17)', 'OSS dark mobile #tomo-boot background must be #111111')
    assert.ok(progressState.statusText.includes('%'), `Expected percentage in OSS status, got "${progressState.statusText}"`)
    assert.ok(
      progressState.inlinePct > 50 && progressState.inlinePct < 95,
      `Expected OSS partial progress 50 < pct < 95, got ${progressState.inlinePct}%`,
    )
    assert.ok(
      progressState.renderedPct > 50 && progressState.renderedPct < 95,
      `Expected OSS rendered bar width 50 < pct < 95, got ${progressState.renderedPct.toFixed(1)}%`,
    )

    await ossMobilePage.screenshot({ path: join(outDir, 'boot-oss-dark-mobile.png'), fullPage: false })

    releaseChunk()
    await ossMobilePage.locator('#tomo-boot').waitFor({ state: 'detached', timeout: 15000 })
    await ossMobilePage.locator('header a.brand').waitFor({ state: 'visible', timeout: 15000 })
    await ossMobilePage.waitForLoadState('networkidle')
    assert.equal(
      await ossMobilePage.evaluate(() => getComputedStyle(document.body).backgroundColor),
      'rgb(17, 17, 17)',
      'OSS dark mobile body must remain #111111 after React mount',
    )
  } finally {
    releaseChunk?.()
    await ossMobileCtx.close()
  }

  // 3. OSS bundle: error state & retry button on an isolated disposable context
  const errorCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
  const errorPage = await errorCtx.newPage()
  let abortCount = 0
  try {
    let routeRequests = 0
    await errorPage.route('**/assets/routes-*.js.gz', route => {
      routeRequests++
      return routeRequests === 1 ? route.fulfill({ status: 503 }) : route.continue()
    })
    let boardRequests = 0
    await errorPage.route('**/assets/workbench-*.json.gz', route => {
      boardRequests++
      return boardRequests === 1 ? route.fulfill({ status: 503 }) : route.continue()
    })
    await errorPage.route(`**/${lastChunkName}`, async (route) => {
      if (abortCount === 0) {
        abortCount += 1
        await route.abort('failed')
        return
      }
      await route.continue()
    })
    await errorPage.goto(ossBase, { waitUntil: 'domcontentloaded' })
    const errorBoot = errorPage.locator('#tomo-boot[data-state="error"]')
    await errorBoot.waitFor({ state: 'visible', timeout: 10000 })
    const retryBtn = errorBoot.getByRole('button', { name: '重新加载' })
    await retryBtn.waitFor({ state: 'visible', timeout: 5000 })
    const errorState = await errorBoot.evaluate((el) => {
      const status = el.querySelector('.tomo-boot-status')
      const track = el.querySelector('.tomo-boot-track')
      return {
        statusText: status?.textContent?.trim() ?? '',
        statusColor: status ? getComputedStyle(status).color : '',
        trackDisplay: track ? getComputedStyle(track).display : '',
      }
    })
    assert.ok(
      errorState.statusText.startsWith('加载 Tomo 失败。'),
      `Expected clear OSS error prefix, got "${errorState.statusText}"`,
    )
    assert.equal(errorState.statusColor, 'rgb(196, 47, 53)', 'Expected muted light danger color #c42f35')
    assert.equal(errorState.trackDisplay, 'none', 'Progress track should hide cleanly in error state')
    assert.equal(await retryBtn.isEnabled(), true, 'Retry button must be enabled')

    // Click retry and confirm the app recovers and mounts cleanly
    await retryBtn.click()
    await errorPage.locator('#tomo-boot').waitFor({ state: 'detached', timeout: 15000 })
    await errorPage.locator('header a.brand').waitFor({ state: 'visible', timeout: 15000 })
    await errorPage.waitForLoadState('networkidle')
    assert.equal(routeRequests, 0, 'Keep route implementation code off the home page')
    assert.equal(boardRequests, 0, 'The home page must not load workbench data')
    await errorPage.locator('.hero-actions a[href$="/components"]').click()
    await errorPage.locator('main [role=alert]').getByRole('button', { name: '重试' }).click()
    await errorPage.locator('.stage-card').first().waitFor()
    assert.equal(routeRequests, 2, 'Retry a failed route without reloading the whole app')
    assert.equal(await errorPage.evaluate(async () =>
      (await document.fonts.load('400 13px "JetBrains Mono"', 'code')).length), 1)
    await errorPage.goto(ossBase + '#/workbench', { waitUntil: 'commit' })
    await errorPage.locator('main [role=alert]').getByRole('button', { name: '重试' }).waitFor()
    await errorPage.locator('.language-switch').click()
    await errorPage.getByRole('button', { name: 'Retry' }).click()
    await errorPage.locator('[data-board="05"]').waitFor()
    assert.equal(boardRequests, 2)
    await errorPage.locator('.topbar .brand').click()
    await errorPage.locator('.hero').waitFor()
    await errorPage.goto(ossBase + '#/workbench', { waitUntil: 'commit' })
    await errorPage.locator('[data-board="05"]').waitFor()
    assert.equal(boardRequests, 2, 'Opening the same boards should reuse the loaded data')
    const [manifest] = await Promise.all([
      errorPage.waitForResponse(ossBase + 'releases/latest.json'),
      errorPage.locator('.desktop-nav').getByRole('link', { name: 'Desktop', exact: true }).click(),
    ])
    assert.equal(manifest.status(), 200)
    assert.ok((await manifest.json()).channels)
    assert.equal(errorPage.url(), ossBase + '#/desktop')
    await errorPage.getByRole('heading', { level: 1, name: 'Tomo for Mac', exact: true }).waitFor()
    await errorPage.locator('iframe[data-board]').waitFor()
    assert.equal(await errorPage.locator('main img[src$="tomo-mac.webp"]').evaluate(async img => {
      await img.decode()
      return img.src
    }), ossBase + 'tomo-mac.webp')
    assert.equal(boardRequests, 2, 'Desktop preview should reuse the workbench data')
    assert.equal(routeRequests, 2, 'Opening another route must reuse the route bundle')
  } finally {
    await errorCtx.close()
  }
}

async function run() {
  let browser
  let ossServer
  const consoleErrors = []
  const pageErrors = []
  const badResponses = []

  try {
    await waitForServer()

    // 1. Check static Registry & AI endpoints
    for (const path of [
      '/registry.json',
      '/r/registry.json',
      '/r/button.json',
      '/r/mobile-tab-bar.json',
      '/r/responsive-workspace.json',
      '/r/approval-request.json',
      '/r/agent-oss-workspace.json',
      '/r/prompt-input.json',
      '/r/subagent-tree.json',
      '/r/comment-pins.json',
      '/r/token-budget.json',
      '/llms.txt',
    ]) {
      const res = await fetch(baseUrl + path)
      assert.equal(res.status, 200, `Expected 200 for ${path}, got ${res.status}`)
      const text = await res.text()
      assert.ok(text.length > 50, `Expected non-empty body for ${path}`)
      if (path.endsWith('.json')) {
        const item = JSON.parse(text)
        for (const slug of ['mobile-tab-bar', 'responsive-workspace']) {
          if (path.endsWith('/registry.json')) assert.ok(item.items.some((entry) => entry.name === slug))
          if (path === '/r/' + slug + '.json') {
            assert.equal(item.name, slug)
            assert.ok(item.files.some((file) => file.content.includes('export function ' + item.title)))
            if (slug === 'responsive-workspace') assert.ok(item.registryDependencies.includes('mobile-tab-bar'))
          }
        }
      }
    }

    const launchOpts = { headless: true }
    const sysChrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    const { existsSync } = await import('node:fs')
    if (existsSync(sysChrome)) launchOpts.executablePath = sysChrome
    // Chrome's out-of-process sandbox frames inherit the browser scale factor.
    // Match it to the high-DPI contexts so the iframe retains its full CSS viewport.
    browser = await chromium.launch({ ...launchOpts, args: ['--force-device-scale-factor=2'] })
    const context = await browser.newContext({ viewport: { width: 1440, height: 960 }, deviceScaleFactor: 2 })
    const page = await context.newPage()

    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text())
    })
    page.on('pageerror', (err) => pageErrors.push(String(err)))
    page.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) badResponses.push(`${res.status()} ${res.url()}`)
    })

    // 2. Home — Glass (default)
    await page.goto(baseUrl + '/', { waitUntil: 'networkidle' })
    await verifyGlobalControls(page)
    assert.match(await page.locator('.hero-copy').innerText(), /\.tomo/)
    assert.doesNotMatch(await page.locator('.home').innerText(), /\bcape\b/i)
    await page.waitForTimeout(350)
    const rootLook = await page.evaluate(() => document.documentElement.getAttribute('data-look'))
    assert.equal(rootLook, 'glass', `Expected default data-look="glass", got ${rootLook}`)
    const updated = page.locator('main time.site-update')
    assert.match(await updated.innerText(), /最后更新.*\d{4}/)
    assert.ok(Number.isFinite(Date.parse(await updated.getAttribute('datetime'))), 'Invalid site update timestamp')
    const glassBackdrop = await page.evaluate(() => {
      const card = document.querySelector('[data-slot="card"], .tomo-surface-regular')
      return card ? getComputedStyle(card).backdropFilter : ''
    })
    assert.ok(glassBackdrop.includes('blur'), `Expected blur backdrop-filter in glass mode, got "${glassBackdrop}"`)
    await verifyPaletteCorner(page)
    await verifyTransparency(page)
    await page.screenshot({ path: join(outDir, 'home-glass.png'), fullPage: false })
    await page.screenshot({ path: join(outDir, 'home-glass-full.png'), fullPage: true })

    // 3. Switch to Standard from the global palette
    await setAppearance(page, { look: 'Standard' })
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-look')), 'standard')
    await page.screenshot({ path: join(outDir, 'home-standard.png'), fullPage: false })

    // 4. Switch to Studio from the global palette
    await setAppearance(page, { look: 'Studio' })
    await page.waitForTimeout(250)
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-look')), 'studio')
    await page.screenshot({ path: join(outDir, 'home-studio.png'), fullPage: false })

    // 5. Return to Glass and test floating Appearance popover (Opaque + Reduced Motion) & site chrome isolation
    await setAppearance(page, { look: 'Glass' })
    await page.waitForTimeout(200)
    const chromeIsolation = await page.evaluate(() => {
      const wallpaper = document.querySelector('.site > .tomo-wallpaper')
      const bodyBg = getComputedStyle(document.body).backgroundColor
      const fab = document.querySelector('.appearance-fab')
      return {
        wallpaperOpacity: wallpaper ? getComputedStyle(wallpaper).opacity : '0',
        bodyBg,
        hasFab: Boolean(fab),
      }
    })
    assert.equal(chromeIsolation.wallpaperOpacity, '0', 'Site wallpaper must stay hidden (opacity: 0)')
    assert.equal(chromeIsolation.bodyBg, 'rgb(253, 253, 253)', `Expected clean --site-bg #fdfdfd, got ${chromeIsolation.bodyBg}`)
    assert.equal(chromeIsolation.hasFab, true, 'Expected floating right appearance button (.appearance-fab)')
    const palette = await openAppearance(page)
    await verifyGlass(page, true)
    assert.equal(await palette.getByRole('group', { name: '强调色', exact: true }).getByRole('button', { name: '蓝色' }).count(), 1)
    await selectPaletteTab(palette, '玻璃')
    const opaqueSwitch = palette.getByRole('switch', { name: '不透明' })
    await opaqueSwitch.click()
    await page.waitForTimeout(200)
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-opaque')), 'true')
    await verifyGlass(page, false)
    const opaqueBlur = await page.evaluate(() => {
      const card = document.querySelector('[data-slot="card"], .tomo-surface-regular')
      return card ? getComputedStyle(card).backdropFilter : ''
    })
    assert.ok(!opaqueBlur.includes('blur'), `Expected opaque mode to drop blur, got "${opaqueBlur}"`)
    await opaqueSwitch.click()
    await selectPaletteTab(palette, '细节')
    const motion = palette.getByRole('radiogroup', { name: '动效' })
    await motion.getByRole('radio', { name: '减少' }).click()
    await page.waitForTimeout(150)
    assert.equal(await page.evaluate(() => document.documentElement.getAttribute('data-motion')), 'reduced')
    await motion.getByRole('radio', { name: '完整' }).click()
    await closeAppearance(page)
    await page.waitForTimeout(150)

    // 6a. Live component masonry retains DOM order and responds to dynamic height changes.
    await page.goto(baseUrl + '/components', { waitUntil: 'networkidle' })
    await verifyGlobalControls(page)
    await page.waitForTimeout(300)
    const buttonCard = page.locator('article.stage-card[data-slug="button"]')
    await buttonCard.waitFor({ state: 'visible', timeout: 5000 })
    const liveCardState = await buttonCard.evaluate((el) => ({
      hasInertDescendant: Boolean(el.querySelector('[inert]')),
      radius: getComputedStyle(el).borderRadius,
    }))
    assert.equal(liveCardState.hasInertDescendant, false, 'Component catalog card must not be inert')
    assert.equal(liveCardState.radius, '20px')
    const typography = () => buttonCard.evaluate(async el => {
      const title = getComputedStyle(el.querySelector('.stage-card-title'))
      const button = getComputedStyle(el.querySelector('.sample button'))
      await document.fonts.ready
      return {
        title: [title.fontSize, title.lineHeight, title.fontWeight],
        button: [button.height, button.paddingLeft, button.lineHeight, button.fontWeight],
        inter: (await document.fonts.load('500 15px Inter', 'Button')).length,
      }
    })
    const expected = (weight) => ({
      title: ['15px', '22px', '500'],
      button: ['36px', '14px', '20px', weight],
      inter: 1,
    })
    assert.deepEqual(await typography(), expected('400'))
    await page.locator('.language-switch').click()
    await buttonCard.getByRole('button', { name: 'Send report' }).waitFor()
    assert.deepEqual(await typography(), expected('500'))
    await page.locator('.language-switch').click()
    await verifyMasonry(page, 3)
    const sendBtn = buttonCard.getByRole('button', { name: '发送报告' })
    await sendBtn.waitFor({ state: 'visible', timeout: 3000 })
    const beforeBox = await sendBtn.boundingBox()
    assert.ok(beforeBox && beforeBox.width > 0, 'Expected measurable "发送报告" button width')
    await sendBtn.click()
    const loadingBtn = buttonCard.locator('button[aria-busy="true"]').first()
    await loadingBtn.waitFor({ state: 'visible', timeout: 1000 })
    const loadingBox = await loadingBtn.boundingBox()
    assert.ok(
      loadingBox && Math.abs(loadingBox.width - beforeBox.width) <= 1,
      `Expected zero-jitter loading button width: before=${beforeBox.width}, loading=${loadingBox?.width}`,
    )
    const sentBtn = buttonCard.getByRole('button', { name: '已发送' })
    await sentBtn.waitFor({ state: 'visible', timeout: 3000 })
    await sentBtn.click()
    await sendBtn.waitFor({ state: 'visible', timeout: 3000 })
    await page.screenshot({ path: join(outDir, 'components-catalog.png'), fullPage: false })

    // Expanded demos must make room below them while search keeps the same DOM order.
    const disclosure = page.locator('article[data-slug="collapsible"]')
    const expanded = await disclosure.boundingBox()
    await disclosure.getByRole('button').click()
    await disclosure.locator('[data-name="Content"]').waitFor({ state: 'hidden', timeout: 3000 })
    assert.ok((await disclosure.boundingBox()).height < expanded.height)
    await verifyMasonry(page, 3)
    await disclosure.getByRole('button').click()
    await page.waitForFunction(h => document.querySelector('[data-slug="collapsible"]').offsetHeight >= h - 1, expanded.height, { timeout: 3000 })
    await page.waitForTimeout(100)
    await verifyMasonry(page, 3)
    const search = page.locator('.sidebar input[type="search"]')
    await search.fill('combobox')
    await page.locator('article[data-slug="combobox"]').waitFor()
    assert.equal(await page.locator('.catalog .stage-card').count(), 1)
    await search.clear()
    await page.setViewportSize({ width: 881, height: 900 })
    await page.waitForTimeout(120)
    await verifyMasonry(page, 2)
    await page.setViewportSize({ width: 1440, height: 960 })

    // 6b. Component detail page with single-layer 28px stage (Preview/Code) + vertical doc sections
    await page.goto(baseUrl + '/components/button', { waitUntil: 'networkidle' })
    await verifyGlobalControls(page)
    await verifyButtonVersion(page)
    await page.waitForTimeout(350)
    const stageRadius = await page.locator('.detail-stage').evaluate((el) => getComputedStyle(el).borderRadius)
    assert.equal(stageRadius, '28px', `Expected 28px detail-stage radius, got ${stageRadius}`)
    const frameWidth = await page.locator('.component-frame').evaluate((el) => el.getBoundingClientRect().width)
    assert.ok(frameWidth >= 420, `Expected Button component-frame width >= 420px, got ${frameWidth}`)
    const installText = await page.locator('.detail-install code').innerText()
    assert.equal(installText.trim(), './tomo-ui add button', `Expected offline CLI command, got ${installText}`)
    await page.locator('.detail-stage').screenshot({ path: join(outDir, 'components-button-stage.png') })
    const stageTabs = page.locator('.detail-stage-bar')
    await stageTabs.getByRole('tab', { name: '代码', exact: true }).click()
    await page.waitForTimeout(200)
    await page.locator('.detail-code-body').getByText('React · TSX').waitFor({ state: 'visible', timeout: 3000 })
    await stageTabs.getByRole('tab', { name: '预览', exact: true }).click()
    await page.waitForTimeout(200)
    for (const sectionId of ['#section-variants', '#section-props', '#section-motion', '#section-tomo']) {
      await page.locator(sectionId).waitFor({ state: 'visible', timeout: 5000 })
    }
    assert.ok(await page.locator('#section-variants .variants article').count() > 0, 'Expected Variants cards')
    assert.ok(await page.locator('#section-props table tbody tr').count() > 0, 'Expected Props rows')
    await page.locator('#section-tomo').getByText('无脚本').waitFor({ state: 'visible', timeout: 5000 })
    await page.locator('#section-tomo').getByText('无外链').waitFor({ state: 'visible', timeout: 5000 })
    await page.screenshot({ path: join(outDir, 'component-detail.png'), fullPage: false })
    await page.screenshot({ path: join(outDir, 'component-detail-full.png'), fullPage: true })
    await verifyDesignActions(page, 'button')

    // 6c. SegmentedControl spring indicator + Slider dual-thumb range verification
    await page.goto(baseUrl + '/components/segmented-control', { waitUntil: 'networkidle' })
    await page.waitForTimeout(250)
    const segStage = page.locator('.component-frame')
    assert.equal(
      await segStage.locator('[data-name="Active Indicator"]').count(),
      1,
      'Expected single spring Active Indicator in SegmentedControl',
    )
    const analyticsRadio = segStage.getByRole('radio', { name: '分析' })
    await analyticsRadio.click()
    await page.waitForTimeout(200)
    assert.equal(await analyticsRadio.getAttribute('aria-checked'), 'true')
    assert.equal(await segStage.locator('[data-name="Active Indicator"]').count(), 1)

    await page.goto(baseUrl + '/components/slider', { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    const sliderStage = page.locator('.component-frame')
    assert.equal(
      await sliderStage.locator('input[type="range"]').count(),
      3,
      'Expected dual-thumb range + single slider (3 range inputs total)',
    )
    await sliderStage.getByText('¥240 – ¥760').waitFor({ state: 'visible', timeout: 3000 })
    await sliderStage.getByText('64%').waitFor({ state: 'visible', timeout: 3000 })
    const lightSliderMetrics = await page.evaluate(() => {
      const stage = document.querySelector('.component-frame')
      const track = stage?.querySelector('[data-name="Track"]')
      const fill = stage?.querySelector('[data-name="Fill"]')
      const thumb = stage?.querySelector('[data-name="Thumb 1"]')
      const control = track?.parentElement
      const motionStage = document.querySelector('#section-motion .demo-stage')
      const motionTrack = motionStage?.querySelector('[data-name="Track"]')
      const motionHeaders = [...(motionStage?.querySelectorAll('.flex.items-center.justify-between') ?? [])].map(
        (row) => {
          const [left, right] = [...row.children].map((c) => c.getBoundingClientRect())
          return {
            height: Math.round(row.getBoundingClientRect().height),
            gap: left && right ? Math.round(right.left - left.right) : 0,
          }
        },
      )
      const rootFont = parseFloat(getComputedStyle(document.documentElement).fontSize)
      return {
        trackBg: track ? getComputedStyle(track).backgroundColor : '',
        fillBg: fill ? getComputedStyle(fill).backgroundColor : '',
        thumbBg: thumb ? getComputedStyle(thumb).backgroundColor : '',
        rootFont,
        thumbW: thumb?.getBoundingClientRect().width ?? 0,
        thumbH: thumb?.getBoundingClientRect().height ?? 0,
        controlH: control?.getBoundingClientRect().height ?? 0,
        motionTrackW: Math.round(motionTrack?.getBoundingClientRect().width ?? 0),
        motionHeaders,
      }
    })
    assert.equal(lightSliderMetrics.trackBg, 'rgb(212, 212, 216)', `Expected Light --track-strong rgb(212, 212, 216), got ${lightSliderMetrics.trackBg}`)
    assert.equal(lightSliderMetrics.fillBg, 'rgb(30, 106, 241)', `Expected Light blue --select rgb(30, 106, 241), got ${lightSliderMetrics.fillBg}`)
    assert.equal(lightSliderMetrics.thumbBg, 'rgb(255, 255, 255)')
    assert.ok(
      Math.abs(lightSliderMetrics.thumbW - lightSliderMetrics.rootFont * 1.25) <= 0.5 &&
        Math.abs(lightSliderMetrics.thumbH - lightSliderMetrics.rootFont * 1.25) <= 0.5,
      `Expected size-5 (1.25rem) thumb, got ${lightSliderMetrics.thumbW}x${lightSliderMetrics.thumbH} (rootFont=${lightSliderMetrics.rootFont})`,
    )
    assert.ok(
      Math.abs(lightSliderMetrics.controlH - lightSliderMetrics.rootFont * 1.75) <= 0.5,
      `Expected h-7 (1.75rem) control height, got ${lightSliderMetrics.controlH} (rootFont=${lightSliderMetrics.rootFont})`,
    )
    assert.ok(
      lightSliderMetrics.motionTrackW >= 240 && lightSliderMetrics.motionTrackW <= 362,
      `Expected Motion preview slider width in [240, 362], got ${lightSliderMetrics.motionTrackW}`,
    )
    assert.equal(lightSliderMetrics.motionHeaders.length, 2)
    for (const h of lightSliderMetrics.motionHeaders) {
      assert.ok(h.gap >= 12, `Expected header label/value gap >= 12px in Motion preview, got ${h.gap}px`)
      assert.ok(h.height <= 30, `Expected single-line header row in Motion preview, got height ${h.height}px`)
    }
    await page.screenshot({ path: join(outDir, 'slider-light-glass.png'), fullPage: true })

    // 7. Blocks ConnectApps search alias test
    await page.goto(baseUrl + '/blocks/connect-apps', { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    const searchInput = page.locator('input[placeholder*="搜索"], input[type="search"]').first()
    if (await searchInput.count()) {
      await searchInput.fill('cursor')
      await page.waitForTimeout(200)
    }
    await page.screenshot({ path: join(outDir, 'blocks-connect-apps.png'), fullPage: false })

    // 7b. Blocks catalog + new batch block detail pages
    await page.goto(baseUrl + '/blocks', { waitUntil: 'networkidle' })
    await page.waitForTimeout(300)
    await verifyMasonry(page, 3, 'blocks', BLOCK_CATALOG)
    await page.screenshot({ path: join(outDir, 'blocks-catalog.png'), fullPage: false })
    const categories = page.getByRole('navigation', { name: '区块分类' })
    const agentBlocks = BLOCK_CATALOG.filter(item => item.category === 'Agent OSS')
    await categories.getByRole('button', { name: /Agent OSS/ }).click()
    await verifyMasonry(page, 3, 'blocks', agentBlocks)
    const blockSearch = page.getByRole('searchbox', { name: '搜索区块' })
    await blockSearch.fill('agent-roster')
    await verifyMasonry(page, 1, 'blocks', agentBlocks.filter(item => item.slug === 'agent-roster'))
    await blockSearch.clear()
    await categories.getByRole('button', { name: /全部/ }).click()
    await page.setViewportSize({ width: 881, height: 900 })
    await verifyMasonry(page, 2, 'blocks', BLOCK_CATALOG)
    await page.setViewportSize({ width: 1440, height: 960 })

    for (const [slug, file] of [
      ['app-shell', 'blocks-app-shell.png'],
      ['subagent-tree', 'blocks-subagent-tree.png'],
      ['comment-pins', 'blocks-comment-pins.png'],
    ]) {
      await page.goto(baseUrl + '/blocks/' + slug, { waitUntil: 'networkidle' })
      await page.waitForTimeout(300)
      await page.screenshot({ path: join(outDir, file), fullPage: false })
    }

    // 7c. 6 benchmark Blocks at 1280px: no overflow + screenshots
    await page.setViewportSize({ width: 1280, height: 860 })
    for (const [slug, title, file] of [
      ['approval-request', 'ApprovalRequest', 'blocks-approval-request.png'],
      ['approvals-inbox', 'ApprovalsInbox', 'blocks-approvals-inbox.png'],
      ['plan-card', 'PlanCard', 'blocks-plan-card.png'],
      ['trace-waterfall', 'TraceWaterfall', 'blocks-trace-waterfall.png'],
      ['file-browser', 'FileBrowser', 'blocks-file-browser.png'],
      ['notifications-inbox', 'NotificationsInbox', 'blocks-notifications-inbox.png'],
    ]) {
      await page.goto(baseUrl + '/blocks/' + slug, { waitUntil: 'networkidle' })
      await page.waitForTimeout(350)
      assert.ok(
        await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),
        `${title} horizontal overflow at 1280px`,
      )
      const frame = page.locator(`iframe[title="${title}"]`)
      await frame.waitFor({ state: 'visible', timeout: 5000 })
      const inner = await frame.evaluate((el) => {
        const content = el.contentDocument?.querySelector('.frame-content')
        return {
          scrollWidth: content?.scrollWidth ?? 0,
          clientWidth: content?.clientWidth ?? 0,
        }
      })
      assert.ok(
        inner.scrollWidth <= inner.clientWidth + 2,
        `${title} inner horizontal overflow at 1280px: ${inner.scrollWidth} > ${inner.clientWidth}`,
      )
      await page.screenshot({ path: join(outDir, file), fullPage: false })
    }
    await page.setViewportSize({ width: 1440, height: 960 })

    await verifyBlockAndTemplateExports(page, baseUrl)

    // 8. Playground 3-look compare + Dark mode
    await page.goto(baseUrl + '/playground', { waitUntil: 'networkidle' })
    await verifyGlobalControls(page)
    await page.waitForTimeout(300)
    await page.getByRole('radio', { name: '三风格并排对照' }).click()
    await page.waitForTimeout(300)
    const labLightStages = await page.evaluate(() =>
      Object.fromEntries(
        ['standard', 'glass', 'studio'].map((look) => {
          const el = document.querySelector(`.lab-stage[data-look="${look}"]`)
          const s = el ? getComputedStyle(el) : null
          return [look, { bg: s?.backgroundColor, img: s?.backgroundImage }]
        }),
      ),
    )
    assert.equal(labLightStages.standard.bg, 'rgb(244, 244, 245)')
    assert.equal(labLightStages.standard.img, 'none')
    assert.equal(labLightStages.studio.bg, 'rgb(236, 236, 238)')
    assert.equal(labLightStages.studio.img, 'none')
    assert.notEqual(labLightStages.glass.img, 'none')
    await page.screenshot({ path: join(outDir, 'playground-compare.png'), fullPage: false })

    await setAppearance(page, { mode: '深色', backdrop: '夜色' })
    await page.waitForTimeout(300)
    assert.equal(await page.evaluate(() => document.documentElement.classList.contains('dark')), true)
    const labDarkStages = await page.evaluate(() =>
      Object.fromEntries(
        ['standard', 'glass', 'studio'].map((look) => {
          const el = document.querySelector(`.lab-stage[data-look="${look}"]`)
          const s = el ? getComputedStyle(el) : null
          return [look, { bg: s?.backgroundColor, img: s?.backgroundImage }]
        }),
      ),
    )
    assert.equal(labDarkStages.standard.bg, 'rgb(26, 26, 26)')
    assert.equal(labDarkStages.standard.img, 'none')
    assert.equal(labDarkStages.studio.bg, 'rgb(20, 20, 22)')
    assert.equal(labDarkStages.studio.img, 'none')
    assert.notEqual(labDarkStages.glass.img, 'none')
    await page.screenshot({ path: join(outDir, 'playground-dark.png'), fullPage: false })

    // 9. Docs theming live CSS generation
    await page.goto(baseUrl + '/docs/theming', { waitUntil: 'networkidle' })
    await verifyGlobalControls(page)
    await page.waitForTimeout(300)
    const themeCode = page.locator('article pre code')
    assert.match(await themeCode.textContent(), /--select/)
    assert.match(await themeCode.textContent(), /color-scheme: dark/)
    await page.screenshot({ path: join(outDir, 'docs-theming.png'), fullPage: false })
    await setAppearance(page, { mode: '浅色' })
    assert.match(await themeCode.textContent(), /color-scheme: light/)

    // 10. Global Cmd+K search
    await page.keyboard.press('Meta+k')
    await page.waitForTimeout(250)
    const cmdInput = page.locator('[role="dialog"] input').first()
    if (await cmdInput.count()) {
      await cmdInput.fill('approval')
      await page.waitForTimeout(200)
      await page.keyboard.press('Escape')
    }

    // Keep frequently used destinations in the header and demos in the footer.
    assert.deepEqual(await page.locator('.desktop-nav a').allTextContents(), ['组件', '区块', '模板', '文档', 'CLI', '桌面端', '贡献'])
    const navigation = page.getByRole('navigation', { name: '更多资源' })
    assert.deepEqual((await navigation.getByRole('link').allTextContents()).slice(0, 4), ['工作台', '实验室', '角色', '助手'])
    await navigation.getByRole('link', { name: '工作台', exact: true }).click()
    await page.waitForURL(baseUrl + '/workbench')
    await verifyWorkbench(page)
    await verifyBrandGuide(page, baseUrl + '/')
    await verifyCliDownloads(page, baseUrl + '/')

    // 11. Mobile 390x844 (reset back to Light Glass Dawn first)
    await page.evaluate(() => localStorage.removeItem('tomo-ui-appearance'))
    const mobileCtx = await browser.newContext({
      viewport: { width: 390, height: 844 },
      deviceScaleFactor: 2,
      hasTouch: true,
    })
    const mobilePage = await mobileCtx.newPage()
    mobilePage.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push('[mobile] ' + msg.text())
    })
    mobilePage.on('pageerror', (err) => pageErrors.push('[mobile] ' + String(err)))
    await mobilePage.goto(baseUrl + '/', { waitUntil: 'networkidle' })
    await mobilePage.waitForTimeout(350)
    const overflow = await mobilePage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
    }))
    assert.ok(
      overflow.scrollWidth <= overflow.innerWidth + 2,
      `Mobile horizontal overflow: ${overflow.scrollWidth} > ${overflow.innerWidth}`,
    )
    await mobilePage.screenshot({ path: join(outDir, 'mobile-home.png'), fullPage: false })
    await verifyBrand(mobilePage, baseUrl + '/', true)
    await verifyMobile(mobilePage)
    await mobilePage.setViewportSize({ width: 390, height: 844 })
    await mobilePage.goto(baseUrl + '/components', { waitUntil: 'networkidle' })
    await verifyMasonry(mobilePage, 1)
    await mobilePage.goto(baseUrl + '/blocks', { waitUntil: 'networkidle' })
    await verifyMasonry(mobilePage, 1, 'blocks', BLOCK_CATALOG)
    await mobilePage.goto(baseUrl + '/templates', { waitUntil: 'networkidle' })
    await verifyMasonry(mobilePage, 1, 'templates', TEMPLATE_CATALOG)
    await mobilePage.goto(baseUrl + '/components/slider', { waitUntil: 'networkidle' })
    await mobilePage.waitForTimeout(250)
    const mobileSlider = await mobilePage.evaluate(() => ({
      scrollWidth: document.documentElement.scrollWidth,
      innerWidth: window.innerWidth,
      motionTrackW: Math.round(
        document.querySelector('#section-motion .demo-stage [data-name="Track"]')?.getBoundingClientRect().width ?? 0,
      ),
    }))
    assert.ok(
      mobileSlider.scrollWidth <= mobileSlider.innerWidth + 1,
      `Slider mobile horizontal overflow at 390px: ${mobileSlider.scrollWidth} > ${mobileSlider.innerWidth}`,
    )
    assert.ok(
      mobileSlider.motionTrackW >= 240,
      `Slider mobile Motion preview width too narrow: ${mobileSlider.motionTrackW}px`,
    )
    await mobilePage.goto(baseUrl + '/workbench', { waitUntil: 'networkidle' })
    await verifyWorkbench(mobilePage, { mobile: true })
    await mobileCtx.close()

    // 11b. Dark Mode coupling, legacy cache guard, 3-look segmented contrast & screenshots
    await verifyDarkMode(browser, consoleErrors, pageErrors, badResponses)

    // 11c. Zero-FOUC boot splash (Vite preview Light/Dark) & OSS chunk progress / retry
    const ossDir = join(rootDir, 'apps/web/dist-oss')
    const startedOss = await startOssServer(ossDir)
    ossServer = startedOss.server
    const ossBase = startedOss.base
    await verifyBootLoading(browser, { ossDir, ossBase, consoleErrors, pageErrors, badResponses })

    await browser.close()

    // 12. Verify Agent OSS subpath static hosting (/fs/p/tomo/ui/) from dist-oss
    browser = await chromium.launch({ ...launchOpts, args: ['--force-device-scale-factor=1'] })
    const ossCtx = await browser.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1 })
    const ossPage = await ossCtx.newPage()
    const ossBad = []
    const ossErrors = []
    ossPage.on('console', (msg) => {
      if (msg.type() === 'error') ossErrors.push(msg.text())
    })
    ossPage.on('pageerror', (err) => ossErrors.push(String(err)))
    ossPage.on('response', (res) => {
      if (res.status() >= 400 && !res.url().includes('favicon')) ossBad.push(`${res.status()} ${res.url()}`)
    })
    try {
      for (const p of ['registry.json', 'r/subagent-tree.json', 'r/mobile-tab-bar.json', 'r/responsive-workspace.json', 'llms.txt']) {
        const res = await fetch(ossBase + p)
        assert.equal(res.status, 200, `Expected 200 for OSS ${p}, got ${res.status}`)
      }
      await verifyBrand(ossPage, ossBase)
      await verifyHeroAccents(ossPage)
      await verifyPreviewWall(ossPage, ossBase)
      await ossPage.goto(ossBase + '#/workbench', { waitUntil: 'networkidle' })
      await verifyWorkbench(ossPage)
      await verifyBrandGuide(ossPage, ossBase, true)
      await verifyCliDownloads(ossPage, ossBase, true)
      await ossPage.goto(ossBase, { waitUntil: 'networkidle' })
      await ossPage.waitForSelector('header a.brand, h1', { timeout: 10000 })
      await ossPage.goto(ossBase + '#/blocks/subagent-tree', { waitUntil: 'networkidle' })
      await ossPage.waitForSelector('h1', { timeout: 10000 })
      await ossPage.waitForTimeout(300)
      const h1Block = await ossPage.textContent('h1')
      assert.ok(h1Block?.includes('SubagentTree'), `Expected SubagentTree heading on OSS hash route, got ${h1Block}`)
      const iframeReady = await ossPage.evaluate(() => {
        const frame = document.querySelector('iframe')
        return Boolean(frame?.contentDocument?.body?.innerText?.includes('协作任务树'))
      })
      assert.equal(iframeReady, true, 'Expected SubagentTree preview iframe to mount with injected CSS')
      await ossPage.goto(ossBase + '#/components/button', { waitUntil: 'networkidle' })
      await ossPage.waitForSelector('h1', { timeout: 10000 })
      await ossPage.waitForTimeout(250)
      const h1Comp = await ossPage.textContent('h1')
      assert.ok(h1Comp?.includes('Button'), `Expected Button heading on OSS hash route, got ${h1Comp}`)
      await verifyButtonVersion(ossPage)
      await verifyDesignActions(ossPage, 'button')
      await verifyBlockAndTemplateExports(ossPage, ossBase + '#')
      assert.equal(ossBad.length, 0, `OSS subpath bad responses: ${ossBad.join(' | ')}`)
      assert.equal(ossErrors.length, 0, `OSS subpath errors: ${ossErrors.join(' | ')}`)
    } finally {
      await ossCtx.close()
    }

    assert.equal(consoleErrors.length, 0, `Console errors: ${consoleErrors.join(' | ')}`)
    assert.equal(pageErrors.length, 0, `Page errors: ${pageErrors.join(' | ')}`)
    assert.equal(badResponses.length, 0, `Bad responses: ${badResponses.join(' | ')}`)

    console.log(
      JSON.stringify(
        {
          passed: true,
          screenshotsDir: outDir,
          checks: [
            'registry+llms endpoints',
            'bilingual MCP brand guide, published skill and brand index on site and OSS',
            'Tomo artwork and wordmarks, nine avatars, workspace templates, search, and assistant flow on mobile and OSS',
            'Glass percentage, suggested values, keyboard, persistence and opacity overrides',
            'six accents, nine matching character illustrations, mode-specific wordmarks and light Studio reload',
            'reduced motion toggle',
            'fixed corner palette, clear hero portrait, keyboard tabs and 320px panel scrolling',
            'Chinese/English language switch independent of appearance across navigation and reload on mobile and OSS',
            'responsive masonry components catalog (async zero-jitter button, spring segmented control, dual-thumb slider)',
            'native .tomo downloads only and Tomo MCP tools on component, AgentRoster and template details on site and OSS',
            '6 benchmark Blocks at 1280px and 390px without overflow or clipping',
            'connect-apps alias search',
            'playground 3-look compare + dark night',
            'docs theming live CSS',
            'site update time and component package version',
            'brand commands by platform, clipboard fallback and the responsive preview wall',
            'workbench 01–08, sandbox, themes, embedded images, mobile switching and five-page .tomo parity with CLI on site and OSS',
            'bilingual hero links, CLI popover, five platform shortcuts, ZIP downloads and SHA-256 checks on site and OSS',
            'block masonry with one to three columns, full previews, category and search reflow, and three detail pages',
            'template masonry on desktop and mobile, full previews and dual-frame .tomo exports',
            'mobile 390px no overflow',
            'mobile guide and tab bar at 320, 390, 768 and 1440px',
            'B56 navigation, 44px touch targets, last row and state across 779/780px',
            'dark mode legacy dark+dawn cache guard, mode/backdrop coupling, 3-look segmented & pill-tabs contrast, dark graphite slider/checkbox/switch contrast, desktop & mobile dark regression screenshots',
            'zero-FOUC light/dark boot splash + OSS chunk progress & retry loader',
            'OSS /fs/p/tomo/ui/ subpath hash routing & registry',
          ],
          consoleErrors: consoleErrors.length,
          pageErrors: pageErrors.length,
          badResponses: badResponses.length,
        },
        null,
        2,
      ),
    )
  } finally {
    await browser?.close()
    ossServer?.close()
    server.kill('SIGTERM')
    await new Promise((r) => setTimeout(r, 300))
    if (!server.killed) server.kill('SIGKILL')
  }
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})
