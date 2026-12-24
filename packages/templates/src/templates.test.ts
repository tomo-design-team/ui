import { createElement as h } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { TomoProvider } from '@tomo-design/ui'
import { BLOCK_CATALOG } from '@tomo-design/blocks'
import { TEMPLATE_CATALOG, AgentOssWorkspaceTemplate, AiAgentWorkbenchTemplate } from './index.js'
const templates = { AgentOssWorkspaceTemplate, AiAgentWorkbenchTemplate }
it('publishes both templates and references known blocks', () => {
  expect(TEMPLATE_CATALOG).toHaveLength(2)
  expect(TEMPLATE_CATALOG.map((t) => t.name)).toEqual(Object.keys(templates))
  for (const t of TEMPLATE_CATALOG)
    for (const slug of t.blocks) expect(BLOCK_CATALOG.some((b) => b.slug === slug)).toBe(true)
})
for (const look of ['standard', 'glass', 'studio'] as const)
  for (const mode of ['light', 'dark'] as const)
    for (const viewport of ['desktop', 'mobile'] as const)
      for (const Component of Object.values(templates)) {
        it([Component.name, look, mode, viewport].join(' '), () => {
          const html = renderToStaticMarkup(
            h(TomoProvider, { defaultAppearance: { look, mode }, children: h(Component, { viewport }) }),
          )
          expect(html).toContain('data-look="' + look + '"')
          expect(html).toContain('data-viewport="' + viewport + '"')
          expect(html).toMatch(/data-name="(?!Tomo")[^"]+"/)
          expect(html).not.toMatch(/<script|src=["']http|url\(["']?https?:/i)
          expect(html).toContain(Component === AgentOssWorkspaceTemplate ? '我的 Agent' : '变更审批')
          if (viewport === 'mobile' && Component === AgentOssWorkspaceTemplate) {
            expect(html).not.toContain('工作区侧栏')
            expect(html).toContain('data-name="Mobile Tab Bar"')
            const bar = html.split('<nav data-name="Mobile Tab Bar"')[1].split('</nav>')[0]
            expect(bar.match(/aria-current="page"/g)).toHaveLength(1)
          }
        })
      }
for (const defaultSection of ['connect', 'usage', 'spaces'] as const)
  it('can open ' + defaultSection, () => {
    const html = renderToStaticMarkup(
      h(TomoProvider, { children: h(AgentOssWorkspaceTemplate, { defaultSection }) }),
    )
    expect(html).toContain({ connect: '授权范围', usage: '用量趋势', spaces: '空间列表' }[defaultSection])
  })
