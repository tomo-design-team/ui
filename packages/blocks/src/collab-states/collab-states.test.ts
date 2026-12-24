import { createElement as h, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { TomoProvider } from '@tomo-design/ui'
import { ACCENT_PRESETS, type AppearanceConfig } from '@tomo-design/tokens'
// The blocks package has no direct dependency on @tomo-design/cape-adapter. Use its built public entry.
import { auditCapeFrameHtml } from '../../../cape-adapter/dist/index.js'
import * as blocks from './index.js'
import { acceptsDesignFile } from './EmptyWorkspace.js'

const catalog = blocks.COLLAB_STATES_CATALOG
it('publishes B44–B55 with distinct components, slugs and source paths', () => {
  expect(catalog).toHaveLength(12)
  expect(new Set(catalog.map((b) => b.slug)).size).toBe(12)
  expect(new Set(catalog.map((b) => b.name)).size).toBe(12)
  catalog.forEach((b, i) => {
    expect(b.code).toBe('B' + (44 + i))
    expect(b.looks).toEqual(['standard', 'glass', 'studio'])
    expect(b.sourceFile).toBe('packages/blocks/src/collab-states/' + b.name + '.tsx')
    expect(b.exampleCode).toContain('<' + b.name)
  })
})
it('prefers .tomo for workspace actions and sample designs', () => {
  const workspace = renderToStaticMarkup(h(blocks.EmptyWorkspace))
  expect(workspace).toContain('导入 .tomo')
  expect(workspace).toContain('accept=".tomo"')
  expect(catalog.find((item) => item.slug === 'empty-workspace')?.description).toContain('.tomo')
  expect(catalog.find((item) => item.slug === 'version-history')?.exampleCode).toContain('城市漫游.tomo')
  expect(renderToStaticMarkup(h(blocks.VersionHistory))).toContain('城市漫游.tomo')
  expect(renderToStaticMarkup(h(blocks.AuditLog))).toContain('城市漫游.tomo')
})
it('accepts non-empty native designs only, regardless of extension case', () => {
  for (const name of ['设计稿.tomo', 'file.ToMo']) {
    expect(acceptsDesignFile({ name, size: 1 })).toBe(true)
    expect(acceptsDesignFile({ name, size: 0 })).toBe(false)
  }
  for (const name of ['旧版.cape', 'draft.CAPE', 'file.tomo.zip', 'draft.cape.txt', 'tomo', 'draftcape', 'image.png'])
    expect(acceptsDesignFile({ name, size: 1 })).toBe(false)
})
function render(name: string, appearance: Partial<AppearanceConfig>) {
  const Block = blocks[name as keyof typeof blocks] as ComponentType
  return renderToStaticMarkup(h(TomoProvider, { appearance, children: h(Block) }))
}
for (const look of ['standard', 'glass', 'studio'] as const)
  for (const mode of ['light', 'dark'] as const) {
    describe(look + ' · ' + mode, () => {
      it.each(catalog)('$slug exports editable offline HTML', ({ name }) => {
        const html = render(name, { look, mode })
        expect(html).toContain('data-look="' + look + '"')
        expect(html.split('>', 1)[0]).toContain(mode === 'dark' ? 'class="dark"' : 'class=""')
        expect(html).toMatch(/data-name="(?!Tomo")[^"]+"/)
        expect(html.replaceAll('xmlns="http://www.w3.org/2000/svg"', '')).not.toMatch(/<script|https?:\/\//i)
        const report = auditCapeFrameHtml(html)
        expect(report.errors).toEqual([])
        expect(report.ok).toBe(true)
        expect(report.dataNameCount).toBeGreaterThan(2)
      })
    })
  }
it.each(ACCENT_PRESETS)('renders $key with opaque surfaces and reduced motion', ({ key: accent }) => {
  for (const { name } of catalog) {
    const html = render(name, { accent, opaque: true, motion: 'reduced' })
    expect(html).toContain('data-accent="' + accent + '"')
    expect(html).toContain('data-opaque="true"')
    expect(html).toContain('data-motion="reduced"')
    expect(auditCapeFrameHtml(html).ok).toBe(true)
  }
})
it('handles empty lists and zero budgets without invalid totals', () => {
  expect(renderToStaticMarkup(h(blocks.PresenceBar, { members: [] }))).toContain('当前没有其他成员')
  expect(renderToStaticMarkup(h(blocks.CommentPins, { initialThreads: [] }))).toContain('0 条待处理')
  expect(renderToStaticMarkup(h(blocks.AuditLog, { events: [] }))).toContain('没有符合条件的事件')
  const html = renderToStaticMarkup(
    h(blocks.TokenBudget, { agents: [{ name: '本地', used: 12, budget: 0 }], elapsedDays: 0 }),
  )
  expect(html).not.toMatch(/NaN|Infinity/)
  expect(html).toContain('未分配')
})
