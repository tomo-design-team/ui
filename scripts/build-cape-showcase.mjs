import { spawnSync } from 'node:child_process'
import { mkdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const rootDir = resolve(process.cwd())
const outFile = join(rootDir, '.artifacts/build-cape-bundle.mjs')
mkdirSync(join(rootDir, '.artifacts'), { recursive: true })

const require = createRequire(import.meta.url)
const esbuild = require(join(rootDir, 'node_modules/.pnpm/esbuild@0.25.12/node_modules/esbuild/lib/main.js'))

await esbuild.build({
  entryPoints: [join(rootDir, 'scripts/cape-showcase-entry.tsx')],
  bundle: true,
  platform: 'node',
  format: 'esm',
  target: 'node22',
  jsx: 'automatic',
  conditions: ['import', 'module', 'default'],
  nodePaths: [join(rootDir, 'apps/web/node_modules'), join(rootDir, 'node_modules')],
  banner: {
    js: 'import { createRequire } from "node:module"; const require = createRequire(import.meta.url);',
  },
  outfile: outFile,
})

const run = spawnSync(process.execPath, [outFile], { stdio: 'inherit', cwd: rootDir })
if (run.status !== 0) process.exit(run.status ?? 1)
