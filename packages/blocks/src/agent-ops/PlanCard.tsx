'use client'
import { useEffect, useState } from 'react'
import { Badge, Button, Input, Surface, cn } from '@tomo-design/ui'
import {
  Check,
  CircleAlert,
  Clock3,
  FilePenLine,
  MessageSquarePlus,
  Pause,
  Play,
  RotateCcw,
  Search,
  Terminal,
} from 'lucide-react'
import { Panel } from '../shared.js'

const tools = { search: Search, edit: FilePenLine, run: Terminal }
export interface PlanStep {
  id: string
  tool: keyof typeof tools
  title: string
  detail: string
  comments?: string[]
}
export interface PlanCardProps {
  title?: string
  steps?: PlanStep[]
  estimate?: string
  cost?: number
  onComment?: (stepId: string, text: string) => void
  onStart?: () => void
  className?: string
}
const examples: PlanStep[] = [
  { id: 'find', tool: 'search', title: '核对数据契约', detail: '检查 API 返回值和图表转换函数。' },
  {
    id: 'edit',
    tool: 'edit',
    title: '按有效采样分段绘制',
    detail: '更新 UsageChart.tsx 和悬停提示。',
    comments: ['保留真实的 0，只有 null 才断开折线。'],
  },
  { id: 'test', tool: 'run', title: '运行单元测试', detail: '覆盖连续缺失、首尾缺失和零值。' },
]
const stepMs = 2400
const phases = {
  ready: ['等待确认', 'accent'],
  running: ['执行中', 'accent'],
  paused: ['已暂停', 'warning'],
  failed: ['执行失败', 'danger'],
  done: ['已完成', 'success'],
  submitted: ['已提交执行', 'default'],
  submitting: ['正在提交', 'default'],
} as const

export function PlanCard(props: PlanCardProps) {
  const id = props.steps?.map((step) => step.id)
  return <Plan key={JSON.stringify([id, !!props.onStart])} {...props} />
}

function Plan({
  title = '实施计划',
  steps = examples,
  estimate = '约 4 分钟',
  cost = 0.18,
  onComment,
  onStart,
  className,
}: PlanCardProps) {
  const [comments, setComments] = useState<Record<string, string[]>>({}),
    [editing, edit] = useState<string>(),
    [draft, setDraft] = useState(''),
    [phase, setPhase] = useState<keyof typeof phases>('ready'),
    [elapsed, setElapsed] = useState(0),
    [error, setError] = useState('')
  // A real plan is handed off once. Only the built-in fixture simulates a run.
  const demo = steps === examples && !onStart
  const totalMs = steps.length * stepMs
  const complete = Math.floor(elapsed / stepMs)
  const [label, tone] = phases[phase]

  useEffect(() => {
    if (!demo || phase !== 'running') return
    const start = performance.now() - elapsed
    const timer = setInterval(() => {
      const time = Math.min(performance.now() - start, totalMs)
      setElapsed(time)
      if (time >= totalMs) setPhase('done')
    }, 200)
    return () => clearInterval(timer)
  }, [demo, phase, totalMs])

  async function execute() {
    if (!demo) {
      if (!onStart || phase !== 'ready') return
      setPhase('submitting')
      setError('')
      try {
        await onStart()
        setPhase('submitted')
      } catch {
        setError('未能确认执行状态，请先核对任务记录。')
        setPhase('ready')
      }
      return
    }
    if (phase === 'done') setElapsed(0)
    if (phase === 'failed') setElapsed(complete * stepMs)
    setPhase(phase === 'running' ? 'paused' : 'running')
  }

  return (
    <Panel
      title={title}
      className={className}
      extra={
        <div className="flex items-center gap-2" role="status">
          <span className="text-[.88em] text-fg-muted tabular-nums">
            {demo ? '演示 · ' : ''}
            {phase === 'ready' || !demo ? steps.length + ' 步' : complete + ' / ' + steps.length}
          </span>
          <Badge variant={tone}>{label}</Badge>
        </div>
      }
    >
      <ol className="grid gap-1" data-name="计划步骤">
        {steps.map((s, i) => {
          const Icon = tools[s.tool]
          const current = demo && i === complete && phase !== 'ready'
          const failed = current && phase === 'failed'
          return (
            <li
              key={s.id}
              data-name={s.title}
              aria-current={current ? 'step' : undefined}
              className={cn(
                'relative flex gap-2.5 rounded-panel px-2 py-2.5',
                current && (failed ? 'bg-danger-soft' : 'bg-select-soft'),
              )}
            >
              <div className="flex w-7 shrink-0 flex-col items-center gap-2">
                <span
                  className={cn(
                    'grid size-7 place-items-center rounded-full text-[.9em] font-semibold tabular-nums',
                    i < complete
                      ? 'bg-success-soft text-success-text'
                      : failed
                        ? 'text-danger-text'
                        : current
                          ? 'bg-solid text-select-text ring-2 ring-select-line'
                          : 'bg-muted text-fg-muted',
                  )}
                >
                  {i < complete ? (
                    <Check xmlns={undefined} size={15} />
                  ) : failed ? (
                    <CircleAlert xmlns={undefined} size={17} />
                  ) : (
                    i + 1
                  )}
                </span>
                {i < steps.length - 1 && <span className="-mb-3 w-px flex-1 bg-border" />}
              </div>
              <div className="grid min-w-0 flex-1 gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <Icon xmlns={undefined} size={16} className="text-fg-muted" />
                  <b className="mr-auto font-semibold">{s.title}</b>
                  {demo && phase !== 'ready' && (
                    <span className={cn('text-[.88em]', failed ? 'text-danger-text' : 'text-fg-muted')}>
                      {i < complete ? '已完成' : current ? label : '等待中'}
                    </span>
                  )}
                  {phase === 'ready' && (
                    <Button
                      variant="ghost"
                      size="sm"
                      aria-expanded={editing === s.id}
                      aria-label={'批注步骤 ' + (i + 1)}
                      onClick={() => {
                        edit(editing === s.id ? undefined : s.id)
                        setDraft('')
                      }}
                    >
                      <MessageSquarePlus xmlns={undefined} size={15} />
                      批注
                    </Button>
                  )}
                </div>
                <p className="text-[.94em] text-fg-muted">{s.detail}</p>
                {failed && (
                  <p className="text-[.92em] text-danger-text" role="alert">
                    模拟连接超时。重试将从这一步开始，已完成的步骤会保留。
                  </p>
                )}
                {[...(s.comments ?? []), ...(Object.hasOwn(comments, s.id) ? comments[s.id] : [])].map(
                  (c, j) => (
                    <Surface key={j} material="inset" data-name="步骤批注" className="px-3 py-2 text-[.92em]">
                      <b className="mr-2 text-select-text">批注</b>
                      {c}
                    </Surface>
                  ),
                )}
                {editing === s.id && (
                  <form
                    data-name="添加批注"
                    className="flex flex-wrap gap-2"
                    onSubmit={(e) => {
                      e.preventDefault()
                      const text = draft.trim()
                      if (!text) return
                      setComments({
                        ...comments,
                        [s.id]: [...(Object.hasOwn(comments, s.id) ? comments[s.id] : []), text],
                      })
                      edit(undefined)
                      setDraft('')
                      onComment?.(s.id, text)
                    }}
                  >
                    <Input
                      autoFocus
                      className="min-w-0 flex-1 basis-40"
                      aria-label="步骤批注"
                      placeholder="补充这一步的要求"
                      value={draft}
                      onChange={(e) => setDraft(e.target.value)}
                    />
                    <Button variant="ghost" onClick={() => edit(undefined)}>
                      取消
                    </Button>
                    <Button type="submit" disabled={!draft.trim()}>
                      添加批注
                    </Button>
                  </form>
                )}
              </div>
            </li>
          )
        })}
      </ol>
      {error && (
        <p role="alert" className="text-danger-text">
          {error}
        </p>
      )}
      <footer
        data-name="时间与费用预估"
        className="flex flex-wrap items-center gap-2 border-t border-border-soft pt-3"
      >
        <div className="mr-auto flex flex-wrap items-center gap-2 text-[.92em] text-fg-muted tabular-nums">
          <Clock3 xmlns={undefined} size={16} />
          {demo && phase !== 'ready' ? (
            <span>
              演示用时 {(elapsed / 1000).toFixed(1)} s · 模拟费用 ${((cost * elapsed) / totalMs).toFixed(2)}
            </span>
          ) : (
            <span>
              {estimate} · 预计 ${cost.toFixed(2)}
            </span>
          )}
        </div>
        {demo && phase === 'running' && (
          <Button variant="ghost" size="sm" onClick={() => setPhase('failed')}>
            模拟失败
          </Button>
        )}
        {demo && (phase === 'done' || phase === 'paused' || phase === 'failed') && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setElapsed(0)
              setPhase('ready')
            }}
          >
            返回计划
          </Button>
        )}
        <Button
          disabled={phase === 'submitted' || !steps.length || editing !== undefined || (!demo && !onStart)}
          loading={phase === 'submitting'}
          onClick={execute}
          className="min-w-24"
        >
          {phase === 'running' ? (
            <Pause xmlns={undefined} size={14} />
          ) : phase === 'failed' || phase === 'done' ? (
            <RotateCcw xmlns={undefined} size={14} />
          ) : (
            <Play xmlns={undefined} size={14} />
          )}
          {
            {
              ready: '开始执行',
              running: '暂停',
              paused: '继续执行',
              failed: '重试',
              done: '重放',
              submitted: '已提交执行',
              submitting: '正在提交',
            }[phase]
          }
        </Button>
      </footer>
    </Panel>
  )
}
