import { createElement as h, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACCENT_PRESETS, type AppearanceConfig } from '@tomo-design/tokens'
import { TomoProvider } from '@tomo-design/ui'
// @tomo-design/cape-adapter is built before blocks but isn't linked in its node_modules.
import { auditCapeFrameHtml } from '../../../cape-adapter/dist/index.js'
import * as blocks from './index.js'

const catalog = blocks.LAYOUT_CHAT_CATALOG
it('publishes B18–B29 in order with complete editable sources', () => {
  expect(catalog).toHaveLength(12)
  expect(new Set(catalog.map((b) => b.slug)).size).toBe(12)
  expect(new Set(catalog.map((b) => b.name)).size).toBe(12)
  catalog.forEach((b, index) => {
    expect(b.code).toBe('B' + (18 + index))
    expect(b.category).toBe(index < 5 ? 'Layout' : 'AI Chat')
    expect(b.looks).toEqual(['standard', 'glass', 'studio'])
    expect(b.sourceFile).toBe('packages/blocks/src/layout-chat/' + b.name + '.tsx')
    expect(b.exampleCode).toContain('<' + b.name)
  })
})
function render(name: string, appearance: Partial<AppearanceConfig>) {
  const Component = blocks[name as keyof typeof blocks] as ComponentType
  const html = renderToStaticMarkup(h(TomoProvider, { appearance, children: h(Component) }))
  expect(html).toMatch(/data-name="(?!Tomo")[^"]+"/)
  // SVG namespace declarations are identifiers, not network resources.
  expect(html.replaceAll('xmlns="http://www.w3.org/2000/svg"', '')).not.toMatch(/<script|https?:\/\//i)
  expect(auditCapeFrameHtml(html)).toMatchObject({
    ok: true,
    errors: [],
    hasScript: false,
    hasExternalResource: false,
  })
  return html
}
for (const look of ['standard', 'glass', 'studio'] as const)
  for (const mode of ['light', 'dark'] as const) {
    describe(look + ' · ' + mode, () => {
      it.each(catalog)('$slug renders editable offline HTML', ({ name }) => {
        const html = render(name, { look, mode })
        expect(html).toContain('data-look="' + look + '"')
        expect(html.split('>', 1)[0].includes('class="dark"')).toBe(mode === 'dark')
      })
      it.each(ACCENT_PRESETS)('supports $key with opaque surfaces and reduced motion', ({ key: accent }) => {
        for (const { name } of catalog) {
          const html = render(name, { look, mode, accent, motion: 'reduced', opaque: true })
          expect(html).toContain('data-accent="' + accent + '"')
          expect(html).toContain('data-motion="reduced"')
          expect(html).toContain('data-opaque="true"')
        }
      })
    })
  }
it.each([
  [79, 'select'],
  [80, 'warning'],
  [94, 'warning'],
  [95, 'danger'],
  [100, 'danger'],
] as const)('colors the usage ring at %i percent', (system, tone) => {
  const html = renderToStaticMarkup(
    h(blocks.ContextMeter, { capacity: 100, usage: { system, files: 0, chat: 0, tools: 0 } }),
  )
  expect(html).toContain('stroke="var(--' + tone + ')"')
})
it('includes inline record details without a portal and respects a closed initial state', () => {
  expect(renderToStaticMarkup(h(blocks.RecordSideSheet, { inline: true, defaultOpenId: 'PR-41' }))).toContain(
    '陈舟更新了命名表',
  )
  expect(renderToStaticMarkup(h(blocks.RecordSideSheet, { defaultOpenId: null }))).not.toContain('最近活动')
})
it('shows the initial picker and selected version without executing supplied code', () => {
  expect(renderToStaticMarkup(h(blocks.MentionPrompt, { defaultValue: '/rev' }))).toContain('/review')
  expect(renderToStaticMarkup(h(blocks.ArtifactPanel, { defaultVersion: 1 }))).toContain('准备中')
  const source = '<script>alert(1)</script>'
  const html = renderToStaticMarkup(h(blocks.ArtifactPanel, { versions: [{ source, preview: '内容' }] }))
  expect(html).toContain('&lt;script&gt;')
  expect(auditCapeFrameHtml(html).ok).toBe(true)
})
it('keeps unchanged lines between separate edits and recognizes mentions after Chinese text', () => {
  const html = renderToStaticMarkup(
    h(blocks.ArtifactPanel, {
      versions: [
        { source: 'a\nshared\nb', preview: null },
        { source: 'x\nshared\ny', preview: null },
      ],
    }),
  )
  expect(html.match(/<code>shared<\/code>/g)).toHaveLength(1)
  expect(html.match(/bg-success-soft/g)).toHaveLength(2)
  expect(html.match(/bg-danger-soft/g)).toHaveLength(2)
  expect(renderToStaticMarkup(h(blocks.MentionPrompt, { defaultValue: '请@林' }))).toContain('@林溪')
})
it('handles empty data, compact displays and submitted states', () => {
  expect(renderToStaticMarkup(h(blocks.ModelPicker, { models: [] }))).toContain('暂无可用模型')
  expect(renderToStaticMarkup(h(blocks.ModelPicker, { defaultCompare: true }))).toContain('模型指标对比')
  expect(renderToStaticMarkup(h(blocks.SplitDetailLayout, { items: [] }))).toContain('没有匹配的记录')
  expect(renderToStaticMarkup(h(blocks.AppShell, { defaultCollapsed: true }))).toContain('展开侧栏')
  expect(renderToStaticMarkup(h(blocks.PromptInput, { streaming: true }))).toContain('停止生成')
  expect(renderToStaticMarkup(h(blocks.ClarifyingQuestion, { defaultAnswer: '暂缓修改' }))).toContain(
    '已提交答案',
  )
})
