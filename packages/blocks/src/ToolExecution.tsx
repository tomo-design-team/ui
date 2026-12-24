'use client'
import { Badge, cn, Surface, CodeBlock, useTomoLocale } from '@tomo-design/ui'
import { CircleCheck, Circle, LoaderCircle, CircleAlert, ChevronDown } from 'lucide-react'
import { Panel, interactive } from './shared.js'
import type { ToolExecutionProps } from './index.js'
type Steps = NonNullable<ToolExecutionProps['steps']>
const defaults: Steps = [
  {
    id: '1',
    tool: 'read_file',
    status: 'done',
    duration: '124 ms',
    input: '{"path":"src/usage.ts"}',
    output: '{"missing":"zero"}',
  },
  {
    id: '2',
    tool: 'search_docs',
    status: 'done',
    duration: '0.8 s',
    input: '{"query":"写入流量"}',
    output: '{"matches":2}',
  },
  { id: '3', tool: 'check_types', status: 'running', duration: '1.2 s', input: '{"target":"usage.ts"}' },
  { id: '4', tool: 'apply_patch', status: 'pending', duration: '—', input: '{"requiresApproval":true}' },
]
function format(value: string) {
  try {
    return JSON.stringify(JSON.parse(value), null, 2)
  } catch {
    return value
  }
}
export function ToolExecution({ steps: supplied, title, className }: ToolExecutionProps) {
  const { t, locale } = useTomoLocale()
  const steps = supplied ?? (locale === 'en'
    ? defaults.map(s => s.tool === 'search_docs' ? { ...s, input: '{"query":"write volume"}' } : s)
    : defaults)
  const states = {
    done: [CircleCheck, t('已完成', 'Done'), 'text-success-text'],
    error: [CircleAlert, t('失败', 'Failed'), 'text-danger-text'],
    pending: [Circle, t('等待中', 'Pending'), 'text-fg-subtle'],
    running: [LoaderCircle, t('运行中', 'Running'), 'animate-spin text-select-text'],
  } as const
  return (
    <Panel
      title={title ?? '工具执行'}
      titleEn={title ?? 'Tool calls'}
      className={className}
      extra={
        <Badge>
          {steps.filter((s) => s.status === 'done').length} / {steps.length}
        </Badge>
      }
    >
      <div data-name="执行时间线" className="relative grid gap-1">
        {steps.map((s, i) => {
          const [Icon, label, color] = states[s.status]
          return (
            <details
              key={s.id}
              data-name={s.tool}
              className={cn(
                'group relative min-w-0',
                i < steps.length - 1 &&
                  'after:absolute after:top-7 after:-bottom-3 after:left-[12px] after:w-px after:bg-track after:pointer-events-none',
              )}
              data-status={s.status}
            >
              <summary
                className={cn(
                  interactive,
                  'flex list-none flex-wrap items-center gap-2 py-2 pl-1 [&::-webkit-details-marker]:hidden',
                )}
              >
                <Icon size={17} className={color} />
                <code className="mr-auto text-[.94em] font-medium">{s.tool}</code>
                <small className="text-fg-muted">{label}</small>
                <Badge className="tabular-nums">{s.duration}</Badge>
                <ChevronDown
                  size={14}
                  className="text-fg-subtle transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="ml-7 grid min-w-0 gap-2 py-2">
                <CodeBlock language={t('输入', 'Input')} code={format(s.input)} className="min-w-0" />
                {s.output !== undefined ? (
                  <CodeBlock language={t('输出', 'Output')} code={format(s.output)} className="min-w-0" />
                ) : (
                  <Surface data-name="等待输出" material="inset" className="p-3 text-fg-muted">
                    {t('暂无输出', 'No output yet')}
                  </Surface>
                )}
              </div>
            </details>
          )
        })}
      </div>
    </Panel>
  )
}
