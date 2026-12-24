import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { join, relative, resolve } from 'node:path'
import { gunzipSync, gzipSync } from 'node:zlib'

// Keep blocking downloads within one HTTP/1.1 connection window alongside the font and hero.
const CHUNK_LIMIT = 160 * 1024
const FILE_LIMIT = 48 * 1024 // Keep web resources small. CLI ZIPs have their own integrity checks.

const rootDir = resolve(process.cwd())
const ossDir = join(rootDir, 'apps/web/dist-oss')
const assetsDir = join(ossDir, 'assets')
const jsPath = join(assetsDir, 'app.js')
const cssPath = join(assetsDir, 'app.css')

// Keep the OSS boot page and the regular site on the same title and description.
const entry = readFileSync(join(ossDir, 'index.html'), 'utf8')
const title = entry.match(/<title>[^<]+<\/title>/)?.[0]
const description = entry.match(/<meta\s+name="description"[^>]*>/)?.[0]
assert.ok(title && description, 'Expected a title and description in the website entry')

const fontFaces = entry.match(/<style id="tomo-fonts">[\s\S]*?<\/style>/)?.[0]
assert.ok(fontFaces, 'Missing site font declarations')
for (const name of ['InterVariable', 'JetBrainsMonoVariable']) {
  const relative = fontFaces.replaceAll('url("./', 'url("')
  assert.ok(relative.includes('url("fonts/' + name + '.woff2")'), 'Expected a subpath-relative font URL for ' + name)
}
// Rollup emits flat named AMD modules. Keep their factories scoped to the
// two importable blobs, never to window. The second blob contains only code
// reached through dynamic imports, with no additional HTTP dependency chain.
function bundle(names) {
  const modules = names.map(name => {
    const text = readFileSync(join(assetsDir, name), 'utf8')
    assert.ok(text.includes('define("assets/' + name.slice(0, -3) + '",['), 'Unexpected module: ' + name)
    return '(() => {\n' + text + '\n})();'
  })
  return Buffer.from('export default function(define) {\n' + modules.join('\n') + '\n}')
}
const routes = readdirSync(assetsDir).filter(name => name.endsWith('.js') && name !== 'app.js').sort()
assert.ok(routes.includes('ComponentsPage.js') && routes.includes('WorkbenchPage.js') && routes.includes('DesktopPage.js'))
const rawJs = bundle(['app.js'])
const rawRoutes = bundle(routes)
const gzRoutes = gzipSync(rawRoutes, { level: 9 })
assert.ok(gzRoutes.length <= CHUNK_LIMIT, 'Keep lazy routes within one request')
const rawCss = readFileSync(cssPath)

const gzCss = gzipSync(rawCss, { level: 9 })
const gzJs = gzipSync(rawJs, { level: 9 })
assert.ok(gzJs.length <= 2 * CHUNK_LIMIT, 'Keep the home script within 320 KiB')
const sha256 = (buf) => createHash('sha256').update(buf).digest('hex')

// Remove uncompressed bundles before writing gzipped chunks
rmSync(jsPath)
for (const name of routes) rmSync(join(assetsDir, name))
rmSync(cssPath)
for (const name of readdirSync(assetsDir)) {
  if (/^app(?:-[a-f0-9]{16})?(?:-\d+|\.css)\.gz$/.test(name)) rmSync(join(assetsDir, name))
}

// Version the bytes served by OSS so the previous index keeps loading during deployment.
const cssName = `app-${sha256(gzCss).slice(0, 16)}.css.gz`
writeFileSync(join(assetsDir, cssName), gzCss)
const routesName = `routes-${sha256(gzRoutes).slice(0, 16)}.js.gz`
writeFileSync(join(assetsDir, routesName), gzRoutes)
const chunkNames = []
// Balance the three parallel transfers instead of leaving a long tail.
const partSize = Math.ceil(gzJs.length / 3)
for (let offset = 0, index = 0; offset < gzJs.length; offset += partSize, index++) {
  const chunk = gzJs.subarray(offset, offset + partSize)
  const name = `app-${sha256(chunk).slice(0, 16)}-${index}.gz`
  writeFileSync(join(assetsDir, name), chunk)
  chunkNames.push(name)
}

// Minify registry indices so they stay under the 48 KB direct-upload limit
for (const rel of ['registry.json', 'r/registry.json']) {
  const full = join(ossDir, rel)
  const minified = JSON.stringify(JSON.parse(readFileSync(full, 'utf8')))
  writeFileSync(full, minified, 'utf8')
}

const workbenchFiles = readdirSync(assetsDir).filter(name => /^workbench-[a-f0-9]{16}\.json\.gz$/.test(name))
assert.equal(workbenchFiles.length, 1)
const workbench = 'assets/' + workbenchFiles[0]
const data = readFileSync(join(ossDir, workbench))
assert.equal(workbench, 'assets/workbench-' + sha256(data).slice(0, 16) + '.json.gz')
assert.deepEqual(gunzipSync(data), readFileSync(join(rootDir, '.artifacts/workbench.json')))
assert.ok(!rawJs.includes('./' + workbench) && rawRoutes.includes('./' + workbench))

const chunkListJson = JSON.stringify(chunkNames.map((name) => './assets/' + name))
const brandMark = readFileSync(join(ossDir, 'brand/Tomo-Logo.svg'), 'utf8').trim()
const bootCss = [
  'html{background:#fdfdfd;color-scheme:light}html.dark{background:#111111;color-scheme:dark}body{margin:0}',
  '#tomo-boot{min-height:100dvh;display:grid;place-items:center;padding:24px;box-sizing:border-box;background:#fdfdfd;color:#18181b;font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",system-ui,sans-serif;-webkit-font-smoothing:antialiased}',
  'html.dark #tomo-boot{background:#111111;color:#ededed}',
  '#tomo-boot .tomo-boot-stack{display:grid;gap:14px;justify-items:center;text-align:center;max-width:320px}',
  '#tomo-boot .tomo-boot-mark{width:40px;height:40px;filter:drop-shadow(0 4px 8px rgb(33 110 244/.16))}',
  '#tomo-boot .tomo-boot-mark svg{width:40px;height:40px;display:block}',
  '#tomo-boot .tomo-boot-title{margin:0;font-size:15px;line-height:1.3;font-weight:600;letter-spacing:-.02em}',
  '#tomo-boot .tomo-boot-track{position:relative;width:148px;height:3px;border-radius:9999px;overflow:hidden;background:rgb(0 0 0/.08)}',
  'html.dark #tomo-boot .tomo-boot-track{background:rgb(255 255 255/.12)}',
  '#tomo-boot .tomo-boot-fill{width:6%;height:100%;border-radius:9999px;background:#18181b;transition:width 220ms cubic-bezier(.23,1,.32,1)}',
  'html.dark #tomo-boot .tomo-boot-fill{background:#ededed}',
  '#tomo-boot .tomo-boot-status{margin:0;font-size:12px;line-height:1.5;font-variant-numeric:tabular-nums;color:#71717a}',
  'html.dark #tomo-boot .tomo-boot-status{color:#929292}',
  '#tomo-boot[data-state="error"] .tomo-boot-track{display:none}',
  '#tomo-boot[data-state="error"] .tomo-boot-status{color:#c42f35;max-width:280px;overflow-wrap:anywhere}',
  'html.dark #tomo-boot[data-state="error"] .tomo-boot-status{color:#f06464}',
  '#tomo-boot .tomo-boot-retry{appearance:none;border:0;border-radius:9999px;padding:0 18px;height:36px;font-family:inherit;font-size:13px;font-weight:500;line-height:1;background:#18181b;color:#fff;box-shadow:0 1px 2px rgb(0 0 0/.12);cursor:pointer;transition:opacity 150ms ease}',
  '#tomo-boot .tomo-boot-retry:hover{opacity:.88}',
  '#tomo-boot .tomo-boot-retry:focus-visible{outline:2px solid #007aff;outline-offset:2px}',
  'html.dark #tomo-boot .tomo-boot-retry{background:#ededed;color:#111111;box-shadow:0 1px 2px rgb(0 0 0/.45)}',
  '@media (prefers-reduced-motion:reduce){#tomo-boot .tomo-boot-fill,#tomo-boot .tomo-boot-retry{transition:none}}',
].join('')
const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<script>try{if(localStorage.getItem('tomo-ui-language')==='en')document.documentElement.lang='en';var a=JSON.parse(localStorage.getItem('tomo-ui-appearance')||'null');if(a&&a.mode==='dark')document.documentElement.classList.add('dark');}catch(e){}</script>
${fontFaces}
<style>${bootCss}</style>
<script>
  try {
    // A font preload before the first paint can block the entire loading screen.
    if (!a || !a.font || a.font === 'inter') {
      requestAnimationFrame(() => requestAnimationFrame(() => {
        if (document.getElementById('tomo-boot')) document.fonts.load('400 16px Inter').catch(() => {});
      }));
    }
    if (location.hash === '' || location.hash === '#/') {
      const role = sessionStorage.getItem('tomo-ui-friend-preview');
      if (!role || role === 'classic') {
        const link = document.createElement('link');
        link.rel = 'preload';
        link.as = 'image';
        link.href = './brand/A-Glass.webp';
        document.head.appendChild(link);
      }
    }
  } catch (e) {}
</script>
<link rel="icon" href="./tomo.svg?friends" type="image/svg+xml" />
${description}
${title}
</head>
<body>
<div id="root"><div id="tomo-boot" role="status" aria-live="polite"><div class="tomo-boot-stack"><div class="tomo-boot-mark" aria-hidden="true">${brandMark}</div><div class="tomo-boot-title">Tomo</div><div class="tomo-boot-track" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="6"><div class="tomo-boot-fill" style="width:6%"></div></div><p class="tomo-boot-status">正在加载资源…</p></div></div></div>
<script>
(async () => {
  const t = (zh, en) => document.documentElement.lang === 'en' ? en : zh;
  if (document.documentElement.lang === 'en') document.title = 'Tomo · UI library and desktop app';
  const boot = document.getElementById('tomo-boot');
  const stack = boot ? boot.querySelector('.tomo-boot-stack') : null;
  const track = boot ? boot.querySelector('.tomo-boot-track') : null;
  const fill = boot ? boot.querySelector('.tomo-boot-fill') : null;
  const status = boot ? boot.querySelector('.tomo-boot-status') : null;
  let failed = false;
  const setProgress = (pct, text) => {
    if (failed) return;
    if (fill) fill.style.width = pct + '%';
    if (track) track.setAttribute('aria-valuenow', String(pct));
    if (status) status.textContent = text;
  };
  try {
    const chunks = ${chunkListJson};
    const totalSteps = 1 + chunks.length;
    let done = 0;
    setProgress(6, t('正在加载资源…', 'Loading resources…'));
    const get = async (url, blocking = true) => {
      const response = await fetch(url);
      if (!response.ok) throw new Error(url + ' HTTP ' + response.status);
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (blocking) {
        const pct = Math.round(6 + (++done / totalSteps) * 78);
        setProgress(pct, t('正在加载资源 · ', 'Loading resources · ') + pct + '%');
      }
      return bytes;
    };
    const decoded = (parts) => {
      const [first] = parts;
      const stream = new Blob(parts).stream();
      return new Response(first[0] === 0x1f && first[1] === 0x8b
        ? stream.pipeThrough(new DecompressionStream('gzip')) : stream);
    };
    const modules = new Map();
    function define(id, deps, factory) {
      modules.set(id.replace('assets/', './'), { deps, factory });
    }
    function resolve(id) {
      const mod = modules.get(id);
      if (!mod) throw new Error('Unknown module ' + id);
      if (!mod.exports) {
        const exports = mod.exports = {};
        const args = { exports, require: load, module: { uri: document.baseURI } };
        try {
          mod.factory(...mod.deps.map(key => args[key] || resolve(key)));
        } catch (err) {
          delete mod.exports;
          throw err;
        }
      }
      return mod.exports;
    }
    async function register(parts) {
      const blob = await decoded(parts).blob();
      const url = URL.createObjectURL(new Blob([blob], { type: 'text/javascript' }));
      try { (await import(url)).default(define); }
      finally { URL.revokeObjectURL(url); }
    }
    let routes;
    function fetchRoutes() {
      return routes ??= get('./assets/${routesName}', false).then(bytes => register([bytes]));
    }
    function load(ids, ok, fail) {
      // Optional synchronous dependencies (e.g. Motion's prop validator) are
      // not dynamic imports. Fail synchronously if they are not bundled.
      if (typeof ids === 'string') return resolve(ids);
      const request = fetchRoutes();
      request.then(() => ok(...ids.map(resolve))).catch(error => {
        if (routes === request) routes = undefined;
        fail(error);
      });
    }
    const scripts = Promise.all(chunks.map(url => get(url))).then(register);
    const css = get('./assets/${cssName}').then(bytes => decoded([bytes]).text());
    if (location.hash.startsWith('#/') && location.hash.length > 2) {
      // Direct links must start fetching their route before the shell mounts.
      fetchRoutes().catch(() => {});
    }
    const [, cssText] = await Promise.all([scripts, css]);
    const style = document.createElement('style');
    style.textContent = cssText;
    document.head.appendChild(style);
    setProgress(98, t('正在启动 Tomo…', 'Starting Tomo…'));
    resolve('./app');
  } catch (err) {
    failed = true;
    const reason = err && err.message ? err.message : String(err);
    if (boot) {
      boot.dataset.state = 'error';
      boot.setAttribute('role', 'alert');
      if (status) status.textContent = t('加载 Tomo 失败。', 'Failed to load Tomo. ') + reason;
      if (stack && !stack.querySelector('.tomo-boot-retry')) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'tomo-boot-retry';
        btn.textContent = t('重新加载', 'Reload');
        btn.addEventListener('click', () => location.reload());
        stack.appendChild(btn);
      }
    } else {
      const root = document.getElementById('root');
      if (root) root.textContent = t('加载 Tomo 失败。', 'Failed to load Tomo. ') + reason;
    }
    console.error(err);
  }
})();
</script>
</body>
</html>
`
writeFileSync(join(ossDir, 'index.html'), html, 'utf8')

// Only verified CLI downloads and bounded, fingerprinted gzip assets have separate limits.
function walk(dir) {
  const out = []
  for (const name of readdirSync(dir)) {
    const full = join(dir, name)
    if (statSync(full).isDirectory()) out.push(...walk(full))
    else out.push(full)
  }
  return out
}
const allFiles = walk(ossDir)
const { downloads } = JSON.parse(readFileSync(join(rootDir, '.artifacts/site-meta.json'), 'utf8'))
const cliFiles = downloads.map(({ os, arch, path, sha256: digest, bytes }) => {
  assert.match(path, /^cli\/tomo-ui-(?:darwin|linux|windows)-(?:amd64|arm64)-[a-f0-9]{16}\.zip$/)
  const data = readFileSync(join(ossDir, path))
  assert.equal(path, 'cli/tomo-ui-' + os + '-' + arch + '-' + digest.slice(0, 16) + '.zip')
  assert.equal(sha256(data), digest)
  assert.equal(data.length, bytes)
  return path
})
assert.equal(new Set(cliFiles).size, 5, 'Expected five distinct CLI downloads')
const compressed = new Set([workbench, 'assets/' + routesName, ...chunkNames.map(name => 'assets/' + name)])
const oversized = allFiles
  .map((file) => ({ path: relative(ossDir, file), size: statSync(file).size }))
  .filter((item) => !cliFiles.includes(item.path) && item.size > (compressed.has(item.path) ? CHUNK_LIMIT : FILE_LIMIT))
assert.equal(oversized.length, 0, 'Oversized files in dist-oss: ' + JSON.stringify(oversized))

const brandFiles = readdirSync(join(ossDir, 'brand')).sort().map((name) => 'brand/' + name)
const registryFiles = readdirSync(join(ossDir, 'r')).filter(name => name.endsWith('.json')).sort().map(name => 'r/' + name)
const fontFiles = readdirSync(join(ossDir, 'fonts')).sort().map(name => 'fonts/' + name)
const avatars = brandFiles.filter(name => /^brand\/\d+-/.test(name)).map(name => name.replace('brand/', 'avatars/'))
const uploadSet = [
  ...cliFiles, 'releases/latest.json', 'tomo-mac.webp', 'llms.txt', 'SKILL.md', 'tomo.svg', ...brandFiles, ...avatars, ...fontFiles,
  'registry.json', ...registryFiles, 'assets/' + cssName, ...compressed, 'index.html',
]
assert.equal(new Set(uploadSet).size, allFiles.length, 'Unlisted files in the OSS build')
const manifest = uploadSet.map((rel) => {
  const buf = readFileSync(join(ossDir, rel))
  return { path: rel, bytes: buf.length, sha256: sha256(buf) }
})

console.log(
  JSON.stringify(
    {
      totalFiles: allFiles.length,
      rawJsBytes: rawJs.length,
      gzJsBytes: gzJs.length,
      gzRoutesBytes: gzRoutes.length,
      rawCssBytes: rawCss.length,
      gzCssBytes: gzCss.length,
      chunkCount: chunkNames.length,
      workbenchBytes: data.length,
      uploadFiles: manifest,
    },
    null,
    2,
  ),
)
