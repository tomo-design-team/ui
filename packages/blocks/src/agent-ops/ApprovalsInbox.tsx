'use client'
import { useState } from 'react'
import { Badge, Button, Input, Surface, cn } from '@tomo-design/ui'
import { Check, CheckCheck, Clock3, History, ShieldAlert, X } from 'lucide-react'
import { interactive, Mark, Panel } from '../shared.js'

export interface InboxRequest {
  id: string
  agent: string
  title: string
  action: string
  detail: string
  history: string[]
  missingField?: string
  risk?: 'low' | 'medium' | 'high'
  impact?: string
  /** Time since the request was queued, supplied by the host. */
  waitMinutes?: number
}
export interface ApprovalsInboxProps {
  requests?: InboxRequest[]
  title?: string
  onDecision?: (id: string, approved: boolean, field?: string) => void
  className?: string
}
const examples: InboxRequest[] = [
  {
    id: 'pr',
    agent: 'Codex CLI',
    title: '创建草稿 PR',
    action: '提交用量图修复',
    detail: '从 fix/chart-gaps 创建草稿 PR，包含图表和测试文件。',
    history: ['读取仓库约定', '更新用量图和测试', '24 项单元测试通过'],
    missingField: '目标分支',
    risk: 'medium',
    impact: '仓库成员可见，不会自动合并。',
    waitMinutes: 8,
  },
  {
    id: 'write',
    agent: 'Claude Code',
    title: '写入设计稿',
    action: '替换用量概览画板',
    detail: '更新图表和空值说明，保留其他画板。',
    history: ['读取画板结构', '生成浅色和深色预览'],
    risk: 'low',
    impact: '仅修改当前项目的 1 张画板。',
    waitMinutes: 5,
  },
  {
    id: 'share',
    agent: 'Gemini CLI',
    title: '发送评审摘要',
    action: '发送至产品设计群',
    detail: '发送本次修复摘要和回归结果，不附带源码。',
    history: ['汇总本地 diff', '生成评审摘要'],
    risk: 'high',
    impact: '群内所有成员都能阅读和转发摘要。',
    waitMinutes: 2,
  },
]
const risks = {
  low: ['低风险', 'default'],
  medium: ['中风险', 'warning'],
  high: ['高风险', 'danger'],
} as const

type Decision = Pick<InboxRequest, 'id' | 'title' | 'agent'> & { approved: boolean }

function waiting(minutes?: number) {
  if (minutes == null || !Number.isFinite(minutes) || minutes < 0) return null
  return minutes < 1 ? '刚刚' : Math.floor(minutes) + ' 分钟'
}

export function ApprovalsInbox({
  requests = examples,
  title = '审批收件箱',
  onDecision,
  className,
}: ApprovalsInboxProps) {
  const [decisions, setDecisions] = useState<Decision[]>([]),
    [selected, select] = useState<string>(),
    [fields, setFields] = useState<Record<string, string>>({})
  const handled = new Set(decisions.map((d) => d.id))
  const pending = requests.filter((r) => !handled.has(r.id)),
    active = pending.find((r) => r.id === selected) ?? pending[0]
  const value = active && Object.hasOwn(fields, active.id) ? fields[active.id] : ''
  const oldest = pending.reduce(
    (max, { waitMinutes = 0 }) => (Number.isFinite(waitMinutes) ? Math.max(max, waitMinutes) : max),
    0,
  )
  function decide(approved: boolean) {
    if (!active || (approved && active.missingField && !value.trim())) return
    const { id, title: itemTitle, agent } = active
    onDecision?.(id, approved, approved && active.missingField ? value.trim() : undefined)
    setDecisions((previous) => [{ id, title: itemTitle, agent, approved }, ...previous])
    setFields(({ [id]: _, ...remaining }) => remaining)
    select(undefined)
  }
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <div className="flex flex-wrap items-center gap-3 tabular-nums" role="status">
          {oldest >= 1 && (
            <span className="flex items-center gap-1.5 text-[.9em] text-fg-muted">
              <Clock3 xmlns={undefined} aria-hidden size={14} /> 最长等待 {waiting(oldest)}
            </span>
          )}
          <Badge variant={pending.length ? 'warning' : 'success'}>{pending.length} 项待处理</Badge>
        </div>
      }
    >
      {active ? (
        <div className="grid items-start gap-3 @min-[520px]:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
          <nav
            data-name="待审批请求"
            aria-label="待审批请求"
            className="grid max-h-60 min-w-0 content-start gap-1 overflow-y-auto p-1 @min-[520px]:max-h-96"
          >
            {pending.map((r) => (
              <button
                type="button"
                key={r.id}
                aria-pressed={r === active}
                onClick={() => select(r.id)}
                className={cn(
                  interactive,
                  'flex min-w-0 items-center gap-2.5 p-2.5 text-left',
                  r === active && 'bg-select-soft text-select-text ring-1 ring-inset ring-select/15',
                )}
              >
                <Mark name={r.agent} />
                <span className="grid min-w-0 flex-1 gap-1">
                  <span className="flex items-center gap-1 font-medium">
                    <span className="truncate">{r.title}</span>
                    {r.risk === 'high' && (
                      <ShieldAlert
                        xmlns={undefined}
                        size={14}
                        aria-label="高风险"
                        className="shrink-0 text-danger-text"
                      />
                    )}
                  </span>
                  <span className="flex flex-wrap items-center justify-between gap-x-2 text-[.88em] text-fg-muted">
                    {r.agent}
                    <span className="tabular-nums">{waiting(r.waitMinutes)}</span>
                  </span>
                </span>
              </button>
            ))}
          </nav>
          <Surface material="inset" data-name="当前请求" className="grid min-w-0 gap-3 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h4 className="font-semibold">{active.action}</h4>
              {active.risk && <Badge variant={risks[active.risk][1]}>{risks[active.risk][0]}</Badge>}
            </div>
            <div className="grid gap-1 text-[.94em] text-fg-muted">
              <p>{active.detail}</p>
              {active.impact && (
                <p data-name="影响范围" className={active.risk === 'high' ? 'text-danger-text' : 'text-fg'}>
                  {active.impact}
                </p>
              )}
            </div>
            {active.history.length > 0 && (
              <div
                data-name="先前执行记录"
                className="grid gap-1.5 border-t border-border-soft pt-3 text-[.9em]"
              >
                <h5 className="flex items-center gap-2 font-medium">
                  <History xmlns={undefined} aria-hidden size={15} />
                  执行记录
                </h5>
                {active.history.map((text, i) => (
                  <p key={i} className="flex items-start gap-2 text-fg-muted">
                    <Check
                      xmlns={undefined}
                      aria-hidden
                      size={14}
                      className="mt-0.5 shrink-0 text-success-text"
                    />
                    {text}
                  </p>
                ))}
              </div>
            )}
            {active.missingField && (
              <label className="grid min-w-0 gap-1.5 text-[.94em] font-medium">
                {active.missingField}（必填）
                <Input
                  required
                  aria-label={active.missingField}
                  placeholder={'请填写' + active.missingField}
                  value={value}
                  onChange={(e) => setFields({ ...fields, [active.id]: e.target.value })}
                />
              </label>
            )}
            <footer className="flex flex-wrap justify-end gap-2">
              <Button variant="secondary" onClick={() => decide(false)}>
                <X xmlns={undefined} size={14} />
                拒绝
              </Button>
              <Button disabled={!!active.missingField && !value.trim()} onClick={() => decide(true)}>
                <Check xmlns={undefined} size={14} />
                批准
              </Button>
            </footer>
          </Surface>
        </div>
      ) : (
        <div role="status" data-name="审批空状态" className="grid justify-items-center gap-2 py-8">
          <CheckCheck xmlns={undefined} size={28} className="text-success-text" />
          <b>已全部处理</b>
          <p className="text-fg-muted">暂无等待审批的任务</p>
        </div>
      )}
      {decisions.length > 0 && (
        <section data-name="审批记录" className="grid gap-2 border-t border-border-soft pt-3 text-[.92em]">
          <h4 className="font-medium">本次已处理 · {decisions.length}</h4>
          <ol aria-live="polite" className="max-h-32 space-y-2 overflow-y-auto">
            {decisions.map((decision) => (
              <li key={decision.id} className="flex flex-wrap items-center gap-2">
                <Badge variant={decision.approved ? 'success' : 'default'}>
                  {decision.approved ? '已批准' : '已拒绝'}
                </Badge>
                {decision.title}
                <span className="ml-auto text-fg-muted">{decision.agent}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </Panel>
  )
}
