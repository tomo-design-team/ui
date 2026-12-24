import { readFileSync } from 'node:fs'
import { assertSafeHtml, compileTokensCss } from '../packages/cape-adapter/dist/browser.js'

// The site, both downloadable formats and the offline CLI share this Cape project.
export function workbenchProject() {
  const read = (name) => readFileSync(new URL('../designs/workbench/' + name, import.meta.url), 'utf8')
  const publicSite = process.env.TOMO_UI_PUBLIC === '1'
  const prefix = publicSite ? 'tomo' : 'cape'
  const project = JSON.parse(read('project.json'))
  const { tokens } = project
  const dark = {},
    groups = {}
  for (const token of tokens.tokens) {
    if (token.themes?.dark) dark[token.name] = token.themes.dark
    if (token.group) groups[token.name] = token.group
  }
  const base = compileTokensCss(tokens)
  for (const page of project.pages) {
    page.frames = page.frames.map(({ style, theme, ...frame }) => {
      // Cape reads the theme override. Tomo's page-level theme also needs an explicit
      // per-frame CSS override when both appearances are placed on one page.
      const meta = { names: tokens.themes.map((t) => t.name), values: { 1: dark }, groups }
      let override = ''
      if (theme === 'dark') {
        meta.frame = 1
        override =
          ':root:root {' +
          Object.entries(dark)
            .map(([name, value]) => name + ':' + value + ' !important;')
            .join('') +
          '}'
      }
      const html = [
        '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">',
        `<style data-${prefix}-themes>/*${prefix}-themes ` + JSON.stringify(meta) + '*/' + override + '</style>',
        `<style data-${prefix}-tokens>` + base + '</style>',
        '<style>html,body{margin:0}' + read(style + '.css') + '</style></head>',
        '<body style="width:' + frame.width + 'px;min-height:' + frame.height + 'px">',
        publicSite ? read(frame.id + '.html').replaceAll('CAPE INUBO', 'INUBOSAKI') : read(frame.id + '.html'),
        '</body></html>',
      ].join('\n')
      assertSafeHtml(html)
      return { ...frame, html }
    })
  }
  return project
}
