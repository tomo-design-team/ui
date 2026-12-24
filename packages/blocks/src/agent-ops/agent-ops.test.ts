import { createElement as h, type ComponentType } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { ACCENT_PRESETS, type AppearanceConfig } from '@tomo-design/tokens'
import { TomoProvider, UI_COMPONENT_CATALOG } from '@tomo-design/ui'
// Use the public entry of @tomo-design/cape-adapter without adding a runtime dependency to blocks.
import { auditCapeFrameHtml } from '../../../cape-adapter/dist/index.js'
import * as blocks from './index.js'

const catalog = blocks.AGENT_OPS_CATALOG
it('exports 14 distinct blocks B30–B43 and valid registry metadata', () => {
  expect(catalog).toHaveLength(14)
  expect(new Set(catalog.map((b) => b.slug)).size).toBe(14)
  expect(new Set(catalog.map((b) => b.name)).size).toBe(14)
  const primitives = new Set(UI_COMPONENT_CATALOG.map((c) => c.slug))
  catalog.forEach((b, i) => {
    expect(b.code).toBe('B' + (30 + i))
    expect(b.category).toBe(i === 13 ? 'LLM Ops' : 'AI Agents')
    expect(b.looks).toEqual(['standard', 'glass', 'studio'])
    expect(b.sourceFile).toBe('packages/blocks/src/agent-ops/' + b.name + '.tsx')
    expect(b.exampleCode).toContain('<' + b.name)
    for (const slug of b.registryDependencies) expect(primitives.has(slug), slug).toBe(true)
  })
})
function render(name: string, appearance: Partial<AppearanceConfig>) {
  const Component = blocks[name as keyof typeof blocks] as ComponentType
  return renderToStaticMarkup(h(TomoProvider, { appearance, children: h(Component) }))
}
for (const look of ['standard', 'glass', 'studio'] as const)
  for (const mode of ['light', 'dark'] as const) {
    describe(look + ' · ' + mode, () => {
      it.each(catalog)('$code $slug renders offline with editable layers', ({ name }) => {
        const html = render(name, { look, mode })
        expect(html).toContain('data-look="' + look + '"')
        expect(html.split('>', 1)[0].includes('class="dark"')).toBe(mode === 'dark')
        expect(html).toMatch(/data-name="(?!Tomo")[^"]+"/)
        expect(html).not.toMatch(/<script|https?:[/][/]|NaN|Infinity/i)
        const report = auditCapeFrameHtml(html)
        expect(report.errors).toEqual([])
        expect(report.ok).toBe(true)
        expect(report.dataNameCount).toBeGreaterThan(2)
      })
    })
  }
it.each(ACCENT_PRESETS)(
  'supports $key across looks, modes, opacity and motion settings',
  ({ key: accent }) => {
    for (const look of ['standard', 'glass', 'studio'] as const)
      for (const mode of ['light', 'dark'] as const)
        for (const opaque of [true, false])
          for (const motion of ['full', 'reduced'] as const)
            for (const { name } of catalog) {
              const html = render(name, { look, mode, accent, motion, opaque })
              expect(html).toContain('data-accent="' + accent + '"')
              expect(html).toContain('data-opaque="' + opaque + '"')
              expect(html).toContain('data-motion="' + motion + '"')
              expect(
                auditCapeFrameHtml(html).errors,
                [name, look, mode, accent, opaque, motion].join(' / '),
              ).toEqual([])
            }
  },
)
it('never offers persisted approval for unsafe commands or mismatched prefixes', () => {
  const command = {
    id: 'cmd',
    command: 'pnpm test usage',
    safePrefix: 'pnpm test',
    cwd: 'project',
    reason: '回归测试',
  }
  function disabled(overrides: Partial<blocks.PendingCommand>) {
    const html = renderToStaticMarkup(h(blocks.AgentTerminal, { commands: [{ ...command, ...overrides }] }))
    const control = html.match(/<[^>]*role="switch"[^>]*>/)?.[0]
    expect(control).toBeDefined()
    return control?.includes('aria-disabled="true"')
  }
  expect(disabled({})).toBe(false)
  for (const patch of [
    { command: 'rm -rf output', safePrefix: 'rm' },
    { risky: true },
    { destructive: true },
    { outsideSandbox: true },
    { safePrefix: 'pnpm t' },
    { safePrefix: undefined },
    { command: 'pnpm test && echo next' },
  ])
    expect(disabled(patch)).toBe(true)
})
it('keeps incomplete approvals and expired checkpoints blocked', () => {
  const inbox = renderToStaticMarkup(h(blocks.ApprovalsInbox))
  expect(inbox).toContain('目标分支')
  expect(inbox).toMatch(/<button[^>]* disabled=""[^>]*>[^]*?批准/)
  expect(renderToStaticMarkup(h(blocks.ApprovalsInbox, { requests: [] }))).toContain('已全部处理')
  const expired = renderToStaticMarkup(h(blocks.HumanCheckpoint, { seconds: 0 }))
  expect(expired).toContain('已超时')
  expect(expired).toMatch(/<button[^>]* disabled=""[^>]*>[^]*?继续执行/)
  expect(expired).not.toMatch(/NaN|Infinity/)
})
it('treats arbitrary item keys as data and does not pre-approve a sensitive scope', () => {
  const html = renderToStaticMarkup(
    h(blocks.AgentPermissions, {
      scopes: [{ id: 'constructor', group: '写入', label: '删除工作区文件', sensitive: true }],
    }),
  )
  expect(html).toContain('已允许 0 / 1 项')
  expect(html).toContain('每次需审批')
  const mcp = renderToStaticMarkup(
    h(blocks.McpServers, { servers: [{ id: '__proto__', name: '本地文档', tools: 2, status: 'failed' }] }),
  )
  expect(mcp).toContain('连接失败')
})
it('keeps empty collections empty and handles zero-duration spans', () => {
  expect(renderToStaticMarkup(h(blocks.TraceWaterfall, { spans: [] }))).toContain('暂无调用记录')
  expect(
    renderToStaticMarkup(
      h(blocks.TraceWaterfall, {
        spans: [{ id: 'zero', name: 'Zero', tokens: 0, cost: 0, input: 'sample', startMs: 0, durationMs: 0 }],
      }),
    ),
  ).not.toMatch(/NaN|Infinity/)
  expect(renderToStaticMarkup(h(blocks.AgentTerminal, { commands: [] }))).toContain('已全部处理')
  expect(renderToStaticMarkup(h(blocks.McpServers, { servers: [] }))).toContain('暂无 MCP 服务')
  expect(renderToStaticMarkup(h(blocks.ChangesetReview, { files: [] }))).toContain('没有待审阅的变更')
})
