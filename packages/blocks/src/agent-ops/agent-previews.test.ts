import { createElement as h } from 'react'
import { renderToStaticMarkup as render } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import { TomoMotionProvider } from '@tomo-design/motion'
import { ApprovalRequest } from '../ApprovalRequest.js'
import { PlanCard } from './PlanCard.js'
import { TraceWaterfall, type TraceSpan } from './TraceWaterfall.js'

it('keeps the plan idle until interaction and never starts the host while rendering', () => {
  const onStart = vi.fn()
  const sample = render(h(PlanCard))
  expect(sample).toContain('演示 · 3 步')
  expect(sample).toContain('批注步骤 2')
  expect(sample).toContain('等待确认')
  const external = render(h(PlanCard, { onStart, steps: [] }))
  expect(external).toContain('0 步')
  expect(external).toMatch(/<button[^>]* disabled=""/)
  expect(external).not.toContain('演示')
  expect(onStart).not.toHaveBeenCalled()
})

it('keeps replays in sample data and summarizes overlapping external spans without adding their times', () => {
  const sample = render(h(TraceWaterfall))
  expect(sample).toContain('重放演示')
  expect(sample).toContain('6 / 6')
  expect(sample).not.toMatch(/进度标记|运行中|animate-pulse/)
  const step: TraceSpan = {
    name: 'Step',
    id: 'step',
    tokens: 30,
    cost: 0.001,
    input: 'selected input',
    startMs: 100,
    durationMs: 400,
  }
  const html = render(
    h(TraceWaterfall, {
      spans: [
        {
          ...step,
          id: 'root',
          name: 'Run',
          input: 'agent input',
          startMs: 0,
          durationMs: 900,
          running: true,
          children: [step],
        },
      ],
      defaultSpanId: 'root',
      selectedSpanId: 'step',
    }),
  )
  expect(html).toContain('900 ms')
  expect(html).toContain('1 / 2')
  expect(html).toContain('$0.0020')
  expect(html).toContain('最慢步骤 · Step · 400 ms')
  expect(html).toContain('selected input')
  expect(html.match(/data-name="进度标记"/g)).toHaveLength(1)
  expect(html).toContain('motion-safe:animate-pulse')
  expect(html).not.toMatch(/重放演示|agent input|已完成修复/)
})

it('keeps a static marker and live output for a reduced-motion trace with no elapsed time', () => {
  const span: TraceSpan = {
    name: 'Stream',
    id: 'stream',
    tokens: 0,
    cost: 0,
    input: 'query',
    output: 'partial output',
    startMs: 0,
    durationMs: 0,
    running: true,
  }
  const reduced = render(
    h(TomoMotionProvider, { reduced: true, children: h(TraceWaterfall, { spans: [span] }) }),
  )
  expect(reduced).toContain('运行中')
  expect(reduced).toContain('partial output')
  expect(reduced).toContain('data-name="进度标记"')
  expect(reduced).not.toMatch(/animate-pulse|NaN|Infinity|重放演示/)
  const done = render(h(TraceWaterfall, { spans: [{ ...span, running: false }] }))
  expect(done).toContain('已完成')
  expect(done).not.toMatch(/进度标记|animate-pulse/)
})

it('preserves file scope and renders untrusted diff text as inert content', () => {
  const onApprove = vi.fn()
  const html = render(
    h(ApprovalRequest, {
      action: 'src/one.ts',
      onApprove,
      diffLines: [{ kind: 'add', text: '<script>example</script>' }],
    }),
  )
  expect(html).toContain('src/one.ts')
  expect(html).toContain('授权范围仅限本次文件变更')
  expect(html).toContain('&lt;script&gt;example&lt;/script&gt;')
  expect(html).not.toMatch(/<script|https?:[/][/]|已批准/)
  const buttons = html.match(/<button[^>]*>/g) ?? []
  const disabled = buttons.filter((button) => button.includes(' disabled=""'))
  expect(disabled).toHaveLength(2)
  expect(disabled.join('')).toContain('data-name="请求修改"')
  expect(disabled.join('')).toContain('data-name="拒绝"')
  expect(onApprove).not.toHaveBeenCalled()
})
