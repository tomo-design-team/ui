import assert from 'node:assert/strict'

export async function verifyGlobalControls(page) {
  const fab = page.locator('.appearance-fab')
  const language = page.locator('.language-switch')
  for (const control of [fab, language]) {
    await control.waitFor({ state: 'visible', timeout: 5000 })
    assert.equal(await control.count(), 1, 'Expected one ' + control + ' on ' + page.url())
    const bounds = await control.boundingBox()
    assert.ok(
      bounds && bounds.x >= -1 && bounds.x + bounds.width <= page.viewportSize().width + 1,
      'Clipped ' + control + ' on ' + page.url(),
    )
  }
  const duplicates = page.locator([
    '.topbar .lucide-sun', '.topbar .lucide-moon', '.quick-look', '.wall-accent', '.lab-settings',
    'main .appearance-controls', 'main .setting[data-axis]', 'main [role="group"][aria-label="accent"]',
    'main [role="group"][aria-label="backdrop"]', 'main [role="radiogroup"][aria-label="look"]',
    'main [role="radiogroup"][aria-label="mode"]', 'main [role="radiogroup"][aria-label="motion"]',
  ].join(', '))
  assert.equal(await duplicates.count(), 0, 'Duplicate appearance controls on ' + page.url())
}

export async function openAppearance(page, touch = false) {
  const trigger = page.locator('.appearance-fab')
  if (touch) await trigger.tap()
  else await trigger.click()
  const panel = page.locator('.appearance-popover')
  await panel.waitFor({ state: 'visible', timeout: 5000 })
  assert.equal(await panel.locator('.appearance-controls').count(), 1)
  return panel
}

export async function closeAppearance(page) {
  await page.keyboard.press('Escape')
  await page.locator('.appearance-popover').waitFor({ state: 'hidden', timeout: 5000 })
}

export async function selectPaletteTab(panel, name, touch = false) {
  const tab = panel.getByRole('tab', { name, exact: true })
  if (await tab.getAttribute('aria-selected') === 'true') return
  if (touch) await tab.tap()
  else await tab.click()
}

export async function verifyPaletteCorner(page) {
  const viewport = page.viewportSize()
  const trigger = page.locator('.appearance-fab')
  const panel = await openAppearance(page)
  const tab = panel.getByRole('tab', { selected: true })
  await tab.focus()
  for (const name of ['玻璃', '细节', '主题']) {
    await page.keyboard.press('ArrowRight')
    await page.keyboard.press('Enter')
    await panel.getByRole('tab', { name, selected: true }).waitFor({ timeout: 3000 })
  }
  for (const [width, height] of [[1440, 900], [1280, 720], [1024, 768], [844, 390], [390, 844], [320, 480]]) {
    await page.setViewportSize({ width, height })
    await page.waitForFunction(() => {
      const fab = document.querySelector('.appearance-fab').getBoundingClientRect()
      const box = document.querySelector('.appearance-popover').getBoundingClientRect()
      const art = document.querySelector('.hero-art > img').getBoundingClientRect()
      return Math.abs(fab.right - box.right) <= 2 && Math.abs(fab.top - box.bottom - 7) <= 1 &&
        box.left >= 0 && box.top >= art.top + art.height * .6
    }, null, { timeout: 3500 })
    const fab = await trigger.boundingBox()
    assert.ok(width - fab.x - fab.width <= 24 && height - fab.y - fab.height <= 24)
    assert.ok(await panel.evaluate(el => el.scrollWidth <= el.clientWidth + 1))
    // An absolute positioner can catch up on the next frame. Check the gap
    // synchronously as well as after layout, scrolling in both directions.
    const drift = await panel.evaluate(async el => {
      const button = document.querySelector('.appearance-fab')
      const gap = () => button.getBoundingClientRect().top - el.getBoundingClientRect().bottom
      const samples = []
      for (const top of [190, 63, 0]) {
        window.scrollTo({ top, behavior: 'instant' })
        samples.push({ top, scroll: window.scrollY, gap: gap() })
        await new Promise(requestAnimationFrame)
        samples.push({ top, scroll: window.scrollY, gap: gap() })
      }
      return samples.filter(s => Math.abs(s.scroll - s.top) > 1 || Math.abs(s.gap - 7) > 1)
    })
    assert.deepEqual(drift, [], 'Open palette moved while scrolling at ' + width + '×' + height)
  }
  await closeAppearance(page)
  await page.setViewportSize(viewport)
  const before = await trigger.boundingBox()
  await page.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'instant' }))
  assert.deepEqual(await trigger.boundingBox(), before, 'Palette must stay fixed while scrolling')
  await page.locator('.site-footer nav a').last().click({ trial: true })
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }))
}

export async function setAppearance(page, settings) {
  const panel = await openAppearance(page)
  for (const [axis, name] of Object.entries(settings)) {
    const group = axis === 'backdrop' ? 'glass' : ['size', 'radius', 'font', 'motion'].includes(axis) ? 'details' : 'theme'
    await panel.locator('[role="tab"][data-name="' + group + '"]').click()
    const role = axis === 'backdrop' || axis === 'accent' ? 'button' : 'radio'
    await panel.locator(`[data-axis="${axis}"]`).getByRole(role, { name, exact: true }).click()
  }
  await closeAppearance(page)
}

const characterArt = {
  classic: 'A-Glass', designer: 'Designer', developer: 'Developer', explorer: 'Explorer',
  music: 'Music', creator: 'Creator', assistant: 'Agent', reviewer: 'Search', dreamer: 'Dreamer',
}
export async function verifyHeroMode(page, dark) {
  const image = page.locator('.hero-art > img')
  await image.evaluate(img => img.decode())
  assert.equal(await page.locator('html').evaluate(el => el.classList.contains('dark')), dark)
  const role = await page.locator('.hero').getAttribute('data-character')
  const expected = dark && role === 'designer' ? 'B-Studio' : characterArt[role]
  assert.ok(expected && (await image.getAttribute('src')).endsWith('/' + expected + '.webp'), 'Wrong hero for ' + role)
  assert.ok((await page.locator('.hero-cursor img').getAttribute('src')).endsWith('-' + role + '.webp'))
  assert.equal(await page.locator('.hero').getAttribute('data-mode'), dark ? 'dark' : 'light')
  assert.equal(await page.locator('.hero-title').count(), dark ? 1 : 0)
  const logo = page.locator('.topbar .brand img')
  assert.match(await logo.getAttribute('src'), dark ? /Dark\.svg$/ : /Light\.svg$/)
  assert.deepEqual(await logo.evaluate(async img => {
    await img.decode()
    return [img.alt, img.naturalWidth, img.naturalHeight]
  }), ['Tomo', 220, 64])
}

async function verifyEnglishHero(page, mobile) {
  const viewport = page.viewportSize()
  const hero = page.locator('.hero-copy')
  // Exercise both sides of the split layout. offsetTop ignores the hover lift.
  for (const width of mobile ? [320] : [681, 741, viewport.width]) {
    await page.setViewportSize({ ...viewport, width })
    const rows = await hero.locator('.hero-actions, .hero-resources').evaluateAll(groups =>
      groups.map(group => new Set([...group.querySelectorAll('a, button')].map(item => item.offsetTop)).size),
    )
    assert.deepEqual(rows, [1, 1], 'Wrapped hero links at ' + width)
  }
  const activate = (control) => mobile ? control.tap() : control.click()
  const popup = page.locator('.hero-downloads')
  await activate(hero.getByRole('button', { name: 'Download CLI', exact: true }))
  await popup.waitFor()
  assert.doesNotMatch(await popup.innerText(), /\p{Script=Han}/u)
  for (const area of [hero, popup]) {
    const fits = await area.evaluate(el => {
      const bounds = el.getBoundingClientRect()
      return bounds.left >= -1 && bounds.right <= innerWidth + 1 && el.scrollWidth <= el.clientWidth + 1
    })
    assert.ok(fits, 'Clipped ' + area + ' at ' + page.viewportSize().width)
  }
  await page.keyboard.press('Escape')
  await popup.waitFor({ state: 'hidden' })
  for (const [name, heading] of [
    ['Connect agent', 'AI workflows'],
    ['Desktop design', 'Tomo Workbench'],
    ['Mobile design', 'Mobile design'],
  ]) {
    await activate(hero.getByRole('link', { name, exact: true }))
    await page.getByRole('heading', { level: 1, name: heading, exact: true }).waitFor()
    await activate(page.locator('.topbar .brand'))
    await hero.waitFor()
  }
  if (mobile) await page.setViewportSize(viewport)
}

async function verifyLanguage(page, mobile) {
  const root = page.locator('html')
  const language = page.locator('.topbar .language-switch')
  const toggle = () => (mobile ? language.tap() : language.click())
  const appearance = () => page.evaluate(() => JSON.parse(localStorage.getItem('tomo-ui-appearance')))
  const hero = page.locator('.hero h1')
  await verifyGlobalControls(page)
  assert.equal(await root.getAttribute('lang'), 'zh-CN')
  assert.equal(await language.getAttribute('aria-label'), '切换到英文')
  const chineseHeading = await hero.innerText()
  assert.equal(await page.title(), 'Tomo · 组件库与桌面端')
  assert.match(chineseHeading, /\p{Script=Han}/u)
  const original = await appearance()
  const dark = await root.evaluate(el => el.classList.contains('dark'))
  await toggle()
  await page.locator('html[lang="en"]').waitFor()
  assert.equal(await language.getAttribute('aria-label'), 'Switch to Chinese')
  assert.doesNotMatch(await hero.innerText(), /\p{Script=Han}/u)
  assert.match(await hero.innerText(), /[a-z]/i)
  assert.equal(await page.title(), 'Tomo · UI library and desktop app')
  const destinations = ['Components', 'Blocks', 'Templates', 'Docs', 'CLI', 'Desktop', 'Contributions']
  assert.deepEqual(await page.locator('.desktop-nav a').allTextContents(), destinations)
  await verifyEnglishHero(page, mobile)
  if (mobile) {
    const menu = page.getByRole('button', { name: 'Toggle navigation' })
    await menu.tap()
    const links = page.getByRole('navigation', { name: 'Mobile navigation' })
    await links.waitFor()
    assert.deepEqual(await links.getByRole('link').allTextContents(), destinations)
    await menu.tap()
  }
  assert.deepEqual(await appearance(), original)

  const panel = await openAppearance(page, mobile)
  assert.equal(await panel.locator('h3').innerText(), 'Appearance')
  assert.equal(await panel.getByRole('button', { name: 'Copy theme CSS' }).count(), 1)
  assert.equal(await panel.getByRole('group', { name: 'Accent', exact: true }).getByRole('button', { name: 'Blue' }).count(), 1)
  await selectPaletteTab(panel, 'Glass', mobile)
  assert.equal(await panel.getByRole('switch', { name: 'Opaque' }).count(), 1)
  await selectPaletteTab(panel, 'Theme', mobile)
  const beforeLook = await root.getAttribute('data-look')
  const avatar = page.locator('.hero-cursor img')
  const roleBefore = await avatar.getAttribute('src')
  await panel.getByRole('radiogroup', { name: 'Look' }).getByRole('radio', { name: 'Studio' }).click()
  const studioRole = await avatar.getAttribute('src')
  assert.equal(studioRole === roleBefore, beforeLook === 'studio')
  assert.equal(await panel.locator('.palette-title img').getAttribute('src'), studioRole)
  await closeAppearance(page)
  assert.equal(await root.getAttribute('lang'), 'en')
  await verifyHeroMode(page, dark)
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await root.getAttribute('data-look'), 'studio')
  await verifyHeroMode(page, dark)
  assert.equal(await avatar.getAttribute('src'), studioRole, 'Restoring a saved look must not move the preview')
  const memberGap = await page.locator('.wall-friends').evaluate(el => {
    const lastAvatar = [...el.querySelectorAll('img')].at(-1).getBoundingClientRect()
    const text = el.querySelector('.wall-count').getBoundingClientRect()
    const action = el.querySelector('.row').getBoundingClientRect()
    return (text.width ? text.left : action.left) - lastAvatar.right
  })
  assert.ok(memberGap >= 4, 'English member details should clear the avatars')

  // Follow a real link so both history and OSS hash routes exercise the same flow.
  await page.locator('.hero-actions').getByRole('link', { name: 'Browse components' }).click()
  await page.locator('article.stage-card[data-slug="button"]').waitFor()
  await verifyGlobalControls(page)
  assert.equal(await root.getAttribute('lang'), 'en')
  assert.equal(await root.getAttribute('data-look'), 'studio')
  await page.reload({ waitUntil: 'networkidle' })
  await verifyGlobalControls(page)
  assert.equal(await root.getAttribute('lang'), 'en')
  assert.equal(await root.getAttribute('data-look'), 'studio')
  // Keyboard users reach the palette before tabbing through every live demo.
  await language.focus()
  await page.keyboard.press('Tab')
  const github = page.locator('.header-tools a:focus')
  assert.equal(await github.getAttribute('aria-label'), 'View Tomo UI on GitHub')
  assert.equal(await github.getAttribute('href'), 'https://github.com/tomo-design-team/ui')
  await page.keyboard.press('Tab')
  if (await page.locator('.menu-toggle').isVisible()) await page.keyboard.press('Tab')
  assert.equal(await page.locator('.appearance-fab:focus').count(), 1)
  await page.keyboard.press('Enter')
  await page.locator('.appearance-popover').waitFor()
  await closeAppearance(page)
  await page.locator('.appearance-fab:focus').waitFor()
  const catalogHeading = page.locator('main .intro h1')
  assert.equal(await catalogHeading.innerText(), 'UI components')
  const studio = await appearance()
  await toggle()
  await page.locator('html[lang="zh-CN"]').waitFor()
  assert.equal(await catalogHeading.innerText(), '基础组件')
  assert.deepEqual(await appearance(), studio)
  await setAppearance(page, { look: 'Glass' })
  await page.locator('.topbar .brand').click()
  await hero.waitFor()
  assert.equal(await hero.innerText(), chineseHeading)
}

// Exercise the running site through its own links on both history and hash routes.
export async function verifyBrand(page, base, mobile = false) {
  const button = (name) => page.getByRole('button', { name, exact: true })
  const choose = (name) => page.getByRole('radio', { name, exact: true }).click()
  const logo = page.locator('.topbar .brand')
  const decode = async (selector) => {
    const images = page.locator(selector)
    await images.first().waitFor({ state: 'visible', timeout: 10000 })
    await images.evaluateAll((els) => Promise.all(els.map((img) => img.decode())))
  }
  const fit = async () => {
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
    assert(overflow <= 1, 'Page width overflow ' + overflow)
  }
  await page.goto(base, { waitUntil: 'networkidle' })
  await verifyLanguage(page, mobile)
  await decode('.hero-art img, .topbar .brand img')
  await fit()
  const dark = await page.locator('html').evaluate(el => el.classList.contains('dark'))
  await setAppearance(page, { mode: dark ? '浅色' : '深色' })
  await decode('.hero-art img, .topbar .brand img')
  await verifyHeroMode(page, !dark)
  await setAppearance(page, { mode: dark ? '深色' : '浅色' })
  const preview = await page.locator('.hero-cursor img').getAttribute('src')
  assert.match(preview, /\/avatars\/\d+-[a-z]+\.webp$/)
  await decode('.hero-cursor img')
  assert.equal(await page.locator('.hero-cursor img').evaluate(img => img.naturalWidth), 128)
  await page.locator('.hero-art').click()
  await decode('.friends-thumb img')
  await verifyGlobalControls(page)
  assert.equal(await page.locator('.friends-thumb img').count(), 9)
  // Match identities across the full-resolution gallery and the compact website avatars.
  assert.equal(await page.locator('.friends-grid button[aria-pressed=true] img').getAttribute('src'),
    preview.replace('/avatars/', '/brand/'))
  await button('梦想家').click()
  await button('圆角预览').click()
  await button('使用这个头像').click()
  await decode('.friends-current[data-shape="square"] img[src*="09-dreamer"]')
  const palette = await openAppearance(page, mobile)
  const choices = page.locator('.friends-grid button')
  for (const [i, look] of ['Standard', 'Studio', 'Glass', 'Standard', 'Studio', 'Glass', 'Standard', 'Studio', 'Glass'].entries()) {
    await palette.getByRole('radio', { name: look, exact: true }).click()
    const src = await choices.nth(i).locator('img').getAttribute('src')
    assert.equal(await choices.nth(i).getAttribute('aria-pressed'), 'true')
    assert.equal(await palette.locator('.palette-title img').getAttribute('src'), src.replace('/brand/', '/avatars/'))
    await page.locator('.friends-feature img[src="' + src + '"]').waitFor()
    assert.equal(await page.locator('.friends-current[data-shape="square"] img[alt="梦想家"]').count(), 1)
  }
  await closeAppearance(page)
  await button('设计师').click()
  await button('还原').click()
  assert.equal(await button('梦想家').getAttribute('aria-pressed'), 'true')
  await fit()
  await choose('空工作区')
  await decode('.friends-empty .friends-art')
  await page.getByRole('button', { name: /移动端原型/ }).click()
  assert.equal(await page.locator('.friends-boards > div').count(), 3)
  await button('返回').click()
  await fit()
  await choose('项目搜索')
  await page.getByText('没有找到匹配的项目', { exact: true }).waitFor()
  await decode('.friends-scene:visible .friends-art')
  await button('清除筛选').click()
  await page.getByRole('button', { name: /城市漫游 · 终版/ }).click()
  await button('返回搜索').click()
  await button('重置').click()
  await fit()
  await logo.click()
  await decode('.home [data-name="Avatar Stack"] img[src*="09-dreamer"]')
  assert.equal(await page.locator('.home-links').count(), 0)
  await page.locator('.site-footer').getByRole('link', { name: '助手', exact: true }).click()
  await decode('.ta-art img')
  await verifyGlobalControls(page)
  await button('运行示例').click()
  if (mobile) await button('切换预览').click()
  const chart = page.locator('.ta-plot')
  await chart.waitFor({ state: 'visible' })
  await chart.press('Home')
  for (let i = 0; i < 3; i++) await chart.press('ArrowRight')
  assert.match(await chart.getAttribute('aria-valuetext'), /暂无数据/)
  await chart.press('ArrowRight')
  await chart.press('ArrowRight')
  assert.match(await chart.getAttribute('aria-valuetext'), / · 0 MB/)
  await fit()
  await button('重置').click()
  await page.locator('.ta-welcome').waitFor()
  await button('全局搜索').click()
  const query = page.getByRole('combobox', { name: '搜索 Tomo', exact: true })
  await query.fill('zzz-no-such-tomo-component')
  await decode('.search-empty img')
  await button('清空关键词').click()
  assert.equal(await query.inputValue(), '')
  await query.fill('friends')
  await query.press('Enter')
  await page.locator('.friends-chooser').waitFor()
  await logo.click()
  await page.locator('.hero').waitFor()
}

export async function verifyHeroAccents(page) {
  const panel = await openAppearance(page)
  const choose = name => panel.getByRole('radio', { name, exact: true }).click()
  const swatches = panel.getByRole('group', { name: '强调色', exact: true })
  const names = ['紫色', '青绿', '橙色', '玫红', '石墨', '蓝色']
  const pick = name => swatches.getByRole('button', { name, exact: true }).click()
  const img = page.locator('.hero-art > img')
  const roles = Object.keys(characterArt)
  const current = () => page.locator('.hero').getAttribute('data-character')
  await choose('Standard')
  await choose('浅色')
  await pick('蓝色')
  for (const dark of [false, true]) {
    if (dark) await choose('深色')
    const first = roles.indexOf(await current())
    const illustrations = new Set()
    const colors = []
    for (let i = 0; i < roles.length; i++) {
      const name = names[i % names.length]
      await pick(name)
      await verifyHeroMode(page, dark)
      const role = await current()
      assert.equal(role, roles[(first + i + 1) % roles.length])
      illustrations.add(await img.getAttribute('src'))
      assert.equal(await panel.locator('.palette-title img').getAttribute('title'), await page.locator('.hero-cursor').innerText())
      if (i < names.length) {
        await page.evaluate(() => Promise.all(document.documentElement.getAnimations().map(a => a.finished)))
        const style = await page.locator('.hero').evaluate(el => {
          const css = selector => getComputedStyle(el.querySelector(selector))
          const action = css('.cta.primary')
          const canvas = document.createElement('canvas').getContext('2d')
          const luminance = color => {
            canvas.fillStyle = color
            canvas.fillRect(0, 0, 1, 1)
            const rgb = canvas.getImageData(0, 0, 1, 1).data.slice(0, 3)
            return rgb.reduce((sum, channel, i) => {
              const v = channel / 255
              return sum + [0.2126, 0.7152, 0.0722][i] * (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)
            }, 0)
          }
          const contrast = (luminance(action.color) + .05) / (luminance(action.backgroundColor) + .05)
          if (contrast < 4.5) throw new Error('Primary action contrast ' + contrast)
          return {
            title: css('h1 span').color,
            line: el.dataset.mode === 'dark' ? css('.hero-curves g').stroke : css('h1 svg').fill,
            button: action.backgroundColor,
            tool: css(el.dataset.mode === 'dark' ? '.hero-tools span:nth-child(3)' : '.hero-tools span').backgroundColor,
          }
        })
        assert.equal(style.button, style.tool)
        colors.push(style)
      }
    }
    assert.equal(illustrations.size, roles.length)
    for (const element of Object.keys(colors[0]))
      assert.equal(new Set(colors.map(style => style[element])).size, names.length, element + ' must follow each accent')
    await pick(names[2])
    assert.equal(await current(), roles[first], 'Clicking the same swatch must not advance')
    await pick('蓝色')
  }
  await choose('浅色')
  await closeAppearance(page)
  const previous = await img.getAttribute('src')
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await img.getAttribute('src'), previous, 'Reload must keep the selected artwork')
}

export async function verifyPreviewWall(page, base) {
  const original = page.viewportSize()
  await page.goto(base, { waitUntil: 'networkidle' })
  const wall = page.locator('.wall')
  const chart = wall.getByRole('slider', { name: '按左右方向键查看每天用量' })
  const chooseMetric = (name) => wall.getByRole('radio', { name, exact: true }).click()
  assert.deepEqual((await page.locator('.hero-resources a').allInnerTexts()).map(text => text.trim()), ['桌面端设计', '移动端设计'])
  await setAppearance(page, { look: 'Studio' })
  for (const width of [390, 856, 1440]) {
    await page.setViewportSize({ width, height: 900 })
    const metrics = await wall.evaluate(el => {
      const box = el.getBoundingClientRect()
      const rect = selector => el.querySelector(selector).getBoundingClientRect()
      return {
        inset: Math.min(rect('.bento').left - box.left, box.right - rect('.bento').right),
        overflow: Math.max(el.scrollWidth - el.clientWidth, document.documentElement.scrollWidth - innerWidth),
        sideBySide: Math.abs(rect('.wall-usage').top - rect('.wall-team').top) < 2,
        title: rect('.wall-heading').width,
      }
    })
    assert.ok(metrics.title > 0 && metrics.inset >= 10 && metrics.overflow <= 1, JSON.stringify({ width, metrics }))
    assert.equal(metrics.sideBySide, width > 720)
  }
  await page.setViewportSize({ width: 856, height: 900 })
  const root = page.locator('html')
  for (const [color, label] of [['violet', '紫色'], ['blue', '蓝色']]) {
    await setAppearance(page, { accent: label })
    assert.equal(await root.getAttribute('data-accent'), color)
    assert.equal(await root.getAttribute('data-look'), 'studio')
  }
  await page.reload({ waitUntil: 'networkidle' })
  assert.equal(await root.getAttribute('data-accent'), 'blue')
  assert.equal(await root.getAttribute('data-look'), 'studio')
  await wall.getByRole('tab', { name: '存储' }).click()
  await wall.getByText('6.4 / 10 GB', { exact: true }).waitFor()
  await wall.getByRole('tab', { name: '成员' }).click()
  await chart.press('Home')
  await chart.press('ArrowRight')
  assert.equal(await chart.getAttribute('aria-valuenow'), '2')
  await chooseMetric('写入流量')
  await chooseMetric('30 天')
  assert.equal(await chart.getAttribute('aria-valuemax'), '30')
  await wall.getByRole('link', { name: '更换 Tomo 角色头像' }).click()
  await page.locator('.friends-chooser').waitFor()
  await page.setViewportSize(original)
}
