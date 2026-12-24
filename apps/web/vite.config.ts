import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, type Plugin } from 'vite'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { gzipSync } from 'node:zlib'
import { prepareDesktopRelease } from '../../scripts/desktop-artifacts.mjs'

const skill = () => readFileSync(new URL('../../packages/mcp/skills/tomo-ui/SKILL.md', import.meta.url))
const artifact = (name: string) => readFileSync(new URL('../../.artifacts/' + name, import.meta.url))
const { versions, version, downloads } = JSON.parse(artifact('site-meta.json').toString())
const snapshot = new URL('../../.artifacts/contributions.json', import.meta.url)

// Keep the standalone executable out of the browser bundle. The design data is
// also consumed by the offline CLI and can be lazy-loaded by the web build.
function showcaseFiles(): Plugin {
  let desktopManifest: string | undefined
  return {
    name: 'tomo-showcase-files',
    transformIndexHtml(html) {
      const mark = readFileSync(new URL('./public/brand/Tomo-Logo.svg', import.meta.url), 'utf8')
      return html.replace('<!--tomo-brand-mark-->', mark)
    },
    resolveId(id) {
      if (id === 'virtual:tomo-workbench') return '\0' + id
    },
    load(id) {
      if (id !== '\0virtual:tomo-workbench') return
      const project = artifact('workbench.json')
      // Keep the board data independent of both the home and the shared route bundle.
      if (!ossSingle || this.meta.watchMode) return 'export default ' + project.toString()
      const source = gzipSync(project, { level: 9 })
      const hash = createHash('sha256').update(source).digest('hex').slice(0, 16)
      const fileName = `assets/workbench-${hash}.json.gz`
      this.emitFile({ type: 'asset', fileName, source })
      return 'export default ' + JSON.stringify('./' + fileName)
    },
    configureServer(server) {
      server.middlewares.use('/SKILL.md', (_req, res) => {
        res.setHeader('Content-Type', 'text/markdown; charset=utf-8')
        res.end(skill())
      })
      for (const { path } of downloads) {
        server.middlewares.use('/' + path, (_req, res) => {
          res.setHeader('Content-Type', 'application/zip')
          res.end(artifact(path))
        })
      }
    },
    async generateBundle(_, bundle) {
      if (process.env.TOMO_UI_PUBLIC === '1' && !ossSingle) {
        const desktop = await prepareDesktopRelease(
          readFileSync(new URL('./desktop-releases.json', import.meta.url), 'utf8'), artifact)
        desktopManifest = desktop.manifest
        for (const [fileName, source] of desktop.files) this.emitFile({ type: 'asset', fileName, source })
        // A wildcard would also give a missing chunk's 404 a year-long cache lifetime.
        const immutable = [
          ...Object.keys(bundle).filter(path => path.startsWith('assets/')),
          ...downloads.map(({ path }: { path: string }) => path),
        ].sort().map(path => '/' + path + '\n  Cache-Control: public, max-age=31536000, immutable\n')
        this.emitFile({
          type: 'asset', fileName: '_headers',
          source: readFileSync(new URL('./public-headers.txt', import.meta.url), 'utf8') + immutable.join('') + desktop.headers,
        })
        // Explicit page rewrites also support clients without Sec-Fetch-Mode: navigate.
        this.emitFile({
          type: 'asset', fileName: '_redirects',
          source: readFileSync(new URL('./public-redirects.txt', import.meta.url)),
        })
      }
      this.emitFile({ type: 'asset', fileName: 'SKILL.md', source: skill() })
      for (const { path } of downloads) {
        this.emitFile({ type: 'asset', fileName: path, source: artifact(path) })
      }
    },
    writeBundle({ dir }) {
      // Replace Vite's copy of the empty preview manifest only after all downloads have been written.
      if (desktopManifest === undefined) return
      if (!dir) throw new Error('Missing public output directory')
      writeFileSync(join(dir, 'releases/latest.json'), desktopManifest)
    },
  }
}

// When the Registry has already been built, its generated llms.txt is authoritative.
// A web-only build can still expose links to all live examples without a Registry build.
function catalogIndex(): Plugin {
  const generated = () => existsSync(new URL('./public/llms.txt', import.meta.url))
  async function source() {
    const { searchIndex } = await import('./src/catalog')
    return [
      '# Tomo UI',
      '',
      '> React 19 · Standard / Glass / Studio · Editable .tomo designs',
      '',
      ...searchIndex.map((item) => '- [' + item.name + '](' + item.path + ') — ' + item.section),
      '',
    ].join('\n')
  }
  return {
    name: 'showcase-catalog-index',
    configureServer(server) {
      server.middlewares.use('/llms.txt', async (_request, response, next) => {
        if (generated()) return next()
        try {
          response.setHeader('Content-Type', 'text/plain; charset=utf-8')
          response.end(await source())
        } catch (error) {
          next(error)
        }
      })
    },
    async generateBundle() {
      if (!generated()) this.emitFile({ type: 'asset', fileName: 'llms.txt', source: await source() })
    },
  }
}

const ossSingle = process.env.VITE_OSS_SINGLE === '1'

export default defineConfig({
  base: ossSingle ? './' : process.env.VITE_BASE_PATH || '/',
  plugins: [tailwindcss(), react(), catalogIndex(), showcaseFiles()],
  define: {
    __TOMO_CONTRIBUTIONS__: existsSync(snapshot) ? JSON.stringify(JSON.parse(readFileSync(snapshot, 'utf8'))) : 'null',
    __TOMO_CONTRIBUTIONS_API__: process.env.TOMO_UI_PUBLIC === '1',
    __TOMO_SOURCE_INFO__: JSON.stringify(versions),
    __TOMO_RELEASE__: JSON.stringify({ version, downloads, updatedAt: new Date().toISOString() }),
  },
  server: {
    host: '127.0.0.1',
    port: 5180,
  },
  build: {
    outDir: process.env.VITE_OUT_DIR || (ossSingle ? 'dist-oss' : 'dist'),
    emptyOutDir: true,
    ...(ossSingle ? { cssCodeSplit: false, modulePreload: false } : {}),
    rollupOptions: {
      // These local libraries re-export components from pure JS barrels. A reference
      // to their catalogs must not pull every demo implementation into the shell.
      treeshake: {
        moduleSideEffects: (id) => !/\/packages\/(ui|blocks|templates)\/dist\/index\.js$/.test(id),
      },
      output: ossSingle
        ? {
            format: 'amd',
            amd: { autoId: true },
            chunkFileNames: 'assets/[name].js',
            entryFileNames: 'assets/app.js',
            assetFileNames: 'assets/app[extname]',
          }
        : {
            manualChunks(id) {
              if (/\/node_modules\/(motion|motion-dom|motion-utils|framer-motion)\//.test(id)) return 'motion'
              if (id.includes('/node_modules/@tanstack/')) return 'router'
              if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
            },
          },
    },
  },
})
