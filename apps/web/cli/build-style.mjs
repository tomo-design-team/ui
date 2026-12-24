import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import tailwindcss from '@tailwindcss/vite'

// Compile the same tokens and utility classes as the site, without its router or shell.
export async function demoStyles() {
  const root = fileURLToPath(new URL('..', import.meta.url))
  const { output } = await build({
    root,
    configFile: false,
    publicDir: false,
    logLevel: 'error',
    plugins: [tailwindcss()],
    build: {
      write: false,
      rollupOptions: { input: root + 'cli/tomo.css' },
    },
  })
  const css = output.find((entry) => entry.fileName.endsWith('.css'))?.source
  if (!css || !css.includes('.tomo-demo') || !css.includes('.tomo-surface')) {
    throw new Error('Missing offline Tomo styles')
  }
  // A host may use the same utility names and custom properties as Tomo.
  // Resolve theme defaults against each demo wrapper, never the host document.
  return '@scope (.tomo-scope) {\n' + css.replaceAll(':root', ':scope') + '\n}\n'
}
