import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readdirSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, extname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const repo = fileURLToPath(new URL('..', import.meta.url))
const { build } = createRequire(join(repo, 'apps/web/package.json'))('vite')
const executable = process.platform === 'win32' ? 'tomo-ui.exe' : 'tomo-ui'
const cli = process.argv[2] ? resolve(process.argv[2]) : join(repo, '.artifacts', executable)
const root = realpathSync(mkdtempSync(join(tmpdir(), 'tomo-brand-cli-')))
const base = 'https://consumer.test/nested/app/'

function run(...args) {
  const stdout = execFileSync(cli, [...args, '--json'], {
    cwd: root, env: { HOME: root, PATH: root }, stdio: 'pipe', encoding: 'utf8',
  })
  return JSON.parse(stdout)
}

function exportKits() {
  const dirs = ['brand', 'friends', 'assistant']
  const slugs = run('list', '--kind', 'brand').items.map(item => item.slug)
  assert.deepEqual(run('search', 'assets/Designer.webp', '--kind', 'brand').items.map(item => item.slug), slugs)
  for (const dir of dirs) {
    const slug = 'tomo-' + dir
    assert.ok(slugs.includes(slug), 'Missing ' + slug)
    const detail = run('show', slug)
    assert.equal(detail.kind, 'brand')
    assert.ok(detail.dependencies.every(dep => !dep.startsWith('@tomo-design/')))
    assert.deepEqual(run('add', slug, '--out', dir).files, detail.files)
    assert.equal(readdirSync(join(root, dir, 'assets')).length, 24)
  }
  mkdirSync(join(root, 'occupied'))
  writeFileSync(join(root, 'occupied/keep.txt'), 'existing file')
  assert.throws(() => run('add', 'tomo-brand', '--out', 'occupied'), err => err.status === 1)
  assert.deepEqual(readdirSync(join(root, 'occupied')), ['keep.txt'])
}

// Link only public dependencies into a fresh consumer, outside the workspace.
async function buildConsumer() {
  for (const [pkg, dependencies] of [
    ['', ['@types/react', '@types/react-dom']],
    ['apps/web', ['vite']],
    ['packages/ui', ['react', 'react-dom', 'lucide-react', '@base-ui/react', 'clsx', 'motion', 'tailwind-merge']],
  ]) {
    for (const name of dependencies) {
      const dest = join(root, 'node_modules', name)
      mkdirSync(dirname(dest), { recursive: true })
      symlinkSync(realpathSync(join(repo, pkg, 'node_modules', name)), dest, 'junction')
    }
  }
  writeFileSync(join(root, 'index.html'), '<div id="root"></div><script type="module" src="./main.tsx"></script>')
  writeFileSync(join(root, 'main.tsx'), `
    import { useState } from 'react'
    import { createRoot } from 'react-dom/client'
    import { art, friends, TomoAvatar, TomoLogo, TomoIllustration } from './brand'
    import TomoFriends from './friends/TomoFriends'
    import TomoAssistant from './assistant/TomoAssistant'
    const locale = location.hash === '#en' ? 'en' : 'zh-CN'
    function FriendsHost() {
      const [studio, setStudio] = useState(false)
      const [dark, setDark] = useState(false)
      const [teal, setTeal] = useState(false)
      const [transparent, setTransparent] = useState(false)
      const [large, setLarge] = useState(false)
      const [english, setEnglish] = useState(locale === 'en')
      return <>
        <button onClick={() => setStudio(!studio)}>Change look</button>
        <button onClick={() => setDark(!dark)}>Change mode</button>
        <button onClick={() => setTeal(!teal)}>Change accent</button>
        <button onClick={() => { setStudio(!studio); setDark(!dark); setTeal(!teal) }}>Change all</button>
        <button onClick={() => setTransparent(!transparent)}>Change transparency</button>
        <button onClick={() => setLarge(!large)}>Change size</button>
        <button onClick={() => setEnglish(!english)}>Change language</button>
        <TomoFriends locale={english ? 'en' : 'zh-CN'} appearance={{
          look: studio ? 'studio' : 'glass', mode: dark ? 'dark' : 'light', size: large ? 'lg' : 'md',
          accent: teal ? 'teal' : 'blue', transparency: transparent ? 30 : null,
        }} />
      </>
    }
    createRoot(document.getElementById('root')!).render(<>
      <span id="host" className="hidden">Host content</span>
      <div id="kit"><TomoAvatar friend="designer" /><TomoLogo mode="dark" /><TomoIllustration scene="empty" /></div>
      <div id="art" hidden>
        {[...Object.values(art), ...friends.map(friend => friend.src)].map(src => <img key={src} src={src} />)}
      </div>
      <div id="scenes" hidden>
        {friends.map(friend => <TomoIllustration key={friend.id} scene={friend.scene}
          data-friend={friend.id} data-scene={friend.scene} data-url={art[friend.scene]} />)}
      </div>
      <FriendsHost />
      <TomoAssistant locale={locale} />
    </>)
  `)
  writeFileSync(join(root, 'tsconfig.json'), JSON.stringify({
    compilerOptions: {
      noUnusedLocals: true, noUnusedParameters: true, verbatimModuleSyntax: true, noUncheckedSideEffectImports: true,
      strict: true, noEmit: true, skipLibCheck: true, module: 'ESNext', moduleResolution: 'bundler',
      target: 'ES2023', jsx: 'react-jsx', types: ['vite/client'],
    },
  }))
  execFileSync(process.execPath, [fileURLToPath(import.meta.resolve('typescript/bin/tsc'))], { cwd: root, stdio: 'inherit' })
  const { output } = await build({
    root, base: new URL(base).pathname, configFile: false, publicDir: false, logLevel: 'error',
    build: { write: false, assetsInlineLimit: 0, minify: false },
  })
  return new Map(output.map(file => [file.fileName, file.type === 'asset' ? file.source : file.code]))
}

async function exercise(files) {
  const chrome = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
  const browser = await chromium.launch({ executablePath: existsSync(chrome) ? chrome : undefined })
  try {
    const page = await browser.newPage({ reducedMotion: 'reduce' })
    page.setDefaultTimeout(6000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    const mime = {
      '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css',
      '.webp': 'image/webp', '.svg': 'image/svg+xml',
    }
    await page.route('**/*', route => {
      const url = route.request().url()
      const name = url.slice(base.length) || 'index.html'
      if (!url.startsWith(base) || !files.has(name)) {
        errors.push('Unexpected request ' + url)
        return route.abort()
      }
      return route.fulfill({ contentType: mime[extname(name)], body: files.get(name) })
    })
    const click = name => page.getByRole('button', { name, exact: true }).click()
    const decode = async (selector, count = 1, visible = true) => {
      const images = page.locator(selector)
      if (visible) await images.first().scrollIntoViewIfNeeded()
      await images.nth(count - 1).waitFor({ state: visible ? 'visible' : 'attached' })
      const sources = await images.evaluateAll(async list => {
        await Promise.all(list.map(image => image.decode()))
        return list.map(image => image.currentSrc)
      })
      assert.equal(sources.length, count)
      assert.equal(new Set(sources).size, count)
    }
    await page.goto(base)
    await decode('#kit img', 3)
    assert.ok(await page.locator('#host').isVisible(), 'Tomo utilities leaked into the host')
    assert.ok(await page.locator('.tomo-demo').first().evaluate(el => getComputedStyle(el).getPropertyValue('--spacing').trim()))
    await decode('#art img', 24, false)
    await decode('#scenes img', 9, false)
    const pairs = await page.locator('#scenes img').evaluateAll(images => images.map(img => {
      if (img.src !== img.dataset.url || img.naturalWidth < 512) throw new Error('Missing hero art for ' + img.dataset.friend)
      return [img.dataset.friend, img.dataset.scene]
    }))
    assert.deepEqual(Object.fromEntries(pairs), {
      classic: 'glass', designer: 'designer', developer: 'developer', explorer: 'explorer', music: 'music',
      creator: 'creator', assistant: 'agent', reviewer: 'search', dreamer: 'dreamer',
    })
    assert.equal(await page.locator('.friends-choices .between').first().evaluate(el => getComputedStyle(el).display), 'flex')
    assert.equal(await page.locator('.friends-grid button').first().evaluate(el => getComputedStyle(el).borderTopWidth), '0px')
    assert.equal(await page.locator('.ta-prompt').evaluate(el => getComputedStyle(el).boxSizing), 'border-box')
    await decode('.friends-thumb img', 9)
    assert.equal(await page.locator('.friends-grid').evaluate(el => getComputedStyle(el).display), 'grid')
    const preview = async index => {
      const option = page.locator('.friends-grid button').nth(index)
      const src = await option.locator('img').getAttribute('src')
      await page.locator('.friends-feature img[src="' + src + '"]').waitFor()
      assert.equal(await page.locator('.friends-grid [aria-pressed="true"]').count(), 1)
      assert.equal(await option.getAttribute('aria-pressed'), 'true')
    }
    await preview(0)
    await click('梦想家')
    await click('圆角预览')
    await click('使用这个头像')
    await decode('.friends-current[data-shape="square"] img[alt="梦想家"]')
    // A single render changing look, mode and accent must advance only once.
    for (const [index, change] of ['look', 'mode', 'all', ...Array(6).fill('accent')].entries()) {
      await click('Change ' + change)
      await preview(index)
      assert.equal(await page.locator('.friends-current[data-shape="square"] img[alt="梦想家"]').count(), 1)
    }
    await click('设计师')
    await click('Change transparency')
    await preview(1)
    assert.equal(await page.locator('.tomo-demo').first().getAttribute('data-transparency'), '30')
    await click('Change size')
    await preview(1)
    await click('Change language')
    await decode('.friends-current[data-shape="square"] img[alt="Dreamer"]')
    await preview(1)
    await click('Change mode')
    await preview(2)
    await click('Change language')
    await click('还原')
    await preview(8)
    await page.getByRole('radio', { name: '空工作区' }).click()
    await decode('.friends-empty .friends-art')
    const picker = page.locator('.friends-empty input[type="file"]')
    assert.equal(await picker.getAttribute('accept'), '.tomo')
    const selectFile = name => picker.setInputFiles({ name, mimeType: 'application/zip', buffer: Buffer.from('demo') })
    await selectFile('old.cape')
    await page.locator('.friends-empty [role="alert"]').getByText('请选择 .tomo 格式的文件。').waitFor()
    await selectFile('example.TOMO')
    await page.locator('.friends-project h2').getByText('example.TOMO').waitFor()
    await click('返回')
    await page.getByRole('radio', { name: '项目搜索' }).click()
    await decode('.friends-scene:visible .friends-art')
    await decode('.ta-art img')
    const launch = page.getByRole('button', { name: '运行示例' })
    assert.match(await launch.evaluate(el => getComputedStyle(el).display), /^(inline-)?flex$/)
    await click('运行示例')
    const chart = page.locator('.ta-plot')
    await chart.waitFor()
    assert.match(await chart.getAttribute('aria-valuetext'), /暂无数据/)
    await click('批准')
    await page.getByText('已应用', { exact: true }).waitFor()
    await page.goto(base + '#en')
    await page.reload()
    await click('Dreamer')
    await click('Run demo')
    await click('Approve')
    await page.getByText('Applied', { exact: true }).waitFor()
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
}

try {
  exportKits()
  await exercise(await buildConsumer())
  console.log('Verified offline IP exports, standalone React typecheck, Vite subpath assets and scene interactions.')
} finally {
  rmSync(root, { recursive: true, force: true })
}
