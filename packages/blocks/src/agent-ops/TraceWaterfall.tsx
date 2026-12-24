'use client'
import { useEffect, useState } from 'react'
import { Badge, Surface, cn } from '@tomo-design/ui'
import { useTomoMotion } from '@tomo-design/motion'
import { CornerDownRight, Pause, Play, RotateCcw, Timer } from 'lucide-react'
import { Panel, interactive } from '../shared.js'

export interface TraceSpan {
  id: string
  name: string
  startMs: number
  durationMs: number
  running?: boolean
  tokens: number
  cost: number
  input: string
  output?: string
  children?: TraceSpan[]
  gaps?: { startMs: number; durationMs: number }[]
}
export interface TraceWaterfallProps {
  title?: string
  spans?: TraceSpan[]
  defaultSpanId?: string
  selectedSpanId?: string
  onSelect?: (id: string) => void
  className?: string
}
const demo: TraceSpan[] = [
  {
    id: 'main',
    name: 'Orchestrator',
    startMs: 0,
    durationMs: 4800,
    tokens: 3840,
    cost: 0.042,
    input: '分析用量图的缺失采样，生成修复。',
    output: '已完成修复，24 项测试通过。',
    gaps: [{ startMs: 1600, durationMs: 400 }],
    children: [
      {
        id: 'explore',
        name: 'Explorer',
        startMs: 140,
        durationMs: 1460,
        tokens: 1280,
        cost: 0.009,
        input: '定位 writeMb 的读取位置',
        output: '找到 3 个文件，涉及 7 处引用。',
        children: [
          {
            id: 'search',
            name: 'MCP · search',
            startMs: 350,
            durationMs: 540,
            tokens: 0,
            cost: 0,
            input: 'query=writeMb, path=src',
            output: 'usage.ts, UsageChart.tsx, usage.test.ts',
          },
        ],
      },
      {
        id: 'build',
        name: 'Builder',
        startMs: 2000,
        durationMs: 2150,
        tokens: 2120,
        cost: 0.03,
        input: '保留零值，拆分缺失区间',
        output: '2 个文件 · +28 −9',
        children: [
          {
            id: 'patch',
            name: 'apply_patch',
            startMs: 2980,
            durationMs: 780,
            tokens: 0,
            cost: 0,
            input: 'src/usage.ts, src/usage.test.ts',
            output: '2 个补丁已应用',
          },
        ],
      },
      {
        id: 'test',
        name: 'Verifier',
        startMs: 3630,
        durationMs: 1170,
        tokens: 440,
        cost: 0.003,
        input: 'pnpm test usage',
        output: '24 项测试通过',
      },
    ],
  },
]
function flatten(spans: TraceSpan[], depth = 0): { span: TraceSpan; depth: number }[] {
  return spans.flatMap((span) => [{ span, depth }, ...flatten(span.children ?? [], depth + 1)])
}
const hatch = {
  backgroundImage: 'repeating-linear-gradient(125deg, var(--track-strong) 0 2px, var(--solid) 2px 5px)',
}
function latency(ms: number) {
  return ms >= 1000 ? (ms / 1000).toFixed(2) + ' s' : ms + ' ms'
}
const grid =
  'grid grid-cols-[38%_minmax(0,1fr)_4.5rem] @min-[480px]:grid-cols-[11rem_minmax(0,1fr)_4.5rem] items-center px-2'

export function TraceWaterfall(props: TraceWaterfallProps) {
  return <Trace key={props.spans ? 'external' : 'sample'} {...props} />
}

function Trace({
  title = '调用时间线',
  spans = demo,
  defaultSpanId,
  selectedSpanId,
  onSelect,
  className,
}: TraceWaterfallProps) {
  const [selected, select] = useState(defaultSpanId)
  const [cursor, setCursor] = useState<number>()
  const [playing, setPlaying] = useState(false)
  const { reduced } = useTomoMotion()
  const rows = flatten(spans)
  const active = rows.find((r) => r.span.id === (selectedSpanId ?? selected))?.span ?? rows[0]?.span
  const total = rows.reduce((max, { span }) => Math.max(max, span.startMs + span.durationMs), 0)
  const sample = spans === demo
  const time = sample ? (cursor ?? total) : total
  const replaying = time < total
  const paused = replaying && !playing
  const offset = (ms: number) => Math.min(100, Math.max(0, (100 * ms) / (total || 1))) + '%'
  const duration = (span: TraceSpan) => Math.max(0, Math.min(span.durationMs, time - span.startMs))
  const pending = (span: TraceSpan) => span.startMs > time
  const running = (span: TraceSpan) => !pending(span) && (span.running || duration(span) < span.durationMs)
  const live = rows.some(({ span }) => running(span))
  const finished = rows.filter(({ span }) => !pending(span) && !running(span))
  // Compare individual steps, excluding the enclosing orchestration span.
  const enclosingRoot = spans.length === 1 && !!spans[0]?.children?.length
  const slow = finished.reduce<TraceSpan | undefined>((longest, { span, depth }) => {
    if ((enclosingRoot && depth === 0) || span.durationMs <= (longest?.durationMs ?? 0)) return longest
    return span
  }, undefined)
  // Tokens and charges are per-span, never prorated from the final totals during playback.
  const recorded = sample ? finished : rows
  const tokens = recorded.reduce((sum, { span }) => sum + span.tokens, 0)
  const cost = recorded.reduce((sum, { span }) => sum + span.cost, 0)

  useEffect(() => {
    if (!sample || !playing) return
    const start = performance.now() - (cursor ?? 0)
    const timer = setInterval(() => {
      const next = Math.min(total, Math.round(performance.now() - start))
      setCursor(next)
      if (next >= total) setPlaying(false)
    }, 100)
    return () => clearInterval(timer)
  }, [sample, playing, total])

  return (
    <Panel
      title={title}
      className={className}
      extra={
        active && (
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant={paused ? 'default' : live ? 'accent' : 'success'} role="status">
              {paused ? '已暂停' : live ? '运行中' : '已完成'}
            </Badge>
            {sample && (
              <button
                type="button"
                className={cn(interactive, 'flex items-center gap-1.5 px-2 py-1 text-[.9em]')}
                onClick={() => {
                  if (!replaying) setCursor(0)
                  setPlaying(!playing)
                }}
              >
                {playing ? (
                  <Pause xmlns={undefined} size={14} />
                ) : replaying ? (
                  <Play xmlns={undefined} size={14} />
                ) : (
                  <RotateCcw xmlns={undefined} size={14} />
                )}
                {playing ? '暂停' : replaying ? '继续' : '重放演示'}
              </button>
            )}
          </div>
        )
      }
    >
      {active ? (
        <>
          <dl data-name="运行概览" className="grid grid-cols-2 gap-2 @min-[410px]:grid-cols-4">
            {[
              ['总耗时', latency(time)],
              ['调用进度', finished.length + ' / ' + rows.length],
              ['Token', tokens.toLocaleString('en-US')],
              ['费用', '$' + cost.toFixed(4)],
            ].map(([label, value]) => (
              <div key={label} className="rounded-control bg-subtle px-3 py-2">
                <dt className="text-[.84em] text-fg-muted">{label}</dt>
                <dd className="mt-0.5 text-[1.1em] font-semibold tracking-tight tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>
          <div data-name="嵌套调用瀑布图">
            <div className={cn(grid, 'pb-2 text-[.8em] text-fg-muted tabular-nums')}>
              <span>Agent / 工具</span>
              <div className="flex justify-between gap-1">
                {[0, 0.25, 0.5, 0.75, 1].map((f) => (
                  <span key={f} className={cn(f !== 0 && f !== 1 && 'hidden @min-[480px]:inline')}>
                    {latency(Math.round(total * f))}
                  </span>
                ))}
              </div>
              <span className="text-right">耗时</span>
            </div>
            {rows.map(({ span: s, depth }) => {
              const current = running(s)
              return (
                <button
                  type="button"
                  key={s.id}
                  data-name={'span · ' + s.name}
                  aria-pressed={s === active}
                  onClick={() => {
                    if (selectedSpanId === undefined) select(s.id)
                    onSelect?.(s.id)
                  }}
                  className={cn(
                    interactive,
                    grid,
                    'w-full text-left text-[.92em]',
                    s === active ? 'bg-select-soft text-select-text' : pending(s) && 'text-fg-muted',
                  )}
                >
                  <span
                    className="flex min-w-0 items-center gap-1 pr-2"
                    style={{ paddingLeft: Math.min(depth, 3) * 7 }}
                  >
                    {depth > 0 && (
                      <CornerDownRight
                        xmlns={undefined}
                        size={13}
                        className="hidden shrink-0 text-fg-subtle @min-[480px]:inline"
                      />
                    )}
                    <span className="truncate" title={s.name}>
                      {s.name}
                    </span>
                    {current && <span className="sr-only">{paused ? '已暂停' : '运行中'}</span>}
                  </span>
                  <span
                    className={cn(
                      'relative h-9 border-r border-border-soft',
                      sample &&
                        cursor === undefined &&
                        !reduced &&
                        'transition-[clip-path] duration-(--motion-sheet) ease-(--motion-sheet-ease) [clip-path:inset(0)] starting:[clip-path:inset(0_100%_0_0)]',
                    )}
                    style={{
                      backgroundImage: 'linear-gradient(to right, var(--border-soft) 1px, transparent 1px)',
                      backgroundSize: '25% 100%',
                    }}
                  >
                    <span
                      className={cn(
                        'absolute top-3 h-3 rounded-sm',
                        current && 'bg-select ring-2 ring-select-line',
                      )}
                      style={{
                        left: offset(s.startMs),
                        width: offset(duration(s)),
                        backgroundColor: current ? undefined : 'var(--series-' + ((depth % 5) + 1) + ')',
                      }}
                    />
                    {s.gaps?.map(
                      (gap, i) =>
                        gap.startMs < time && (
                          <span
                            key={i}
                            data-name="未追踪区间"
                            title={'未追踪 ' + latency(gap.durationMs)}
                            className="absolute top-3 h-3"
                            style={{
                              ...hatch,
                              left: offset(gap.startMs),
                              width: offset(Math.min(gap.durationMs, time - gap.startMs)),
                            }}
                          />
                        ),
                    )}
                    {replaying && !reduced && (
                      <span className="absolute inset-y-0 w-px bg-select" style={{ left: offset(time) }} />
                    )}
                    {current && (
                      <span
                        aria-hidden="true"
                        data-name="进度标记"
                        className={cn(
                          'absolute top-1/2 size-2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-select ring-2 ring-primary-foreground',
                          !paused && !reduced && 'motion-safe:animate-pulse',
                        )}
                        style={{ left: offset(s.startMs + duration(s)) }}
                      />
                    )}
                  </span>
                  <span className="text-right text-[.9em] tabular-nums">
                    {pending(s) ? '等待中' : latency(duration(s))}
                  </span>
                </button>
              )
            })}
          </div>
          <div
            data-name="时间线图例"
            className="flex flex-wrap items-center gap-2 text-[.86em] text-fg-muted"
          >
            {slow && (
              <span className="mr-auto flex min-w-0 items-center gap-1.5 font-medium text-fg">
                <Timer xmlns={undefined} size={14} className="shrink-0 text-warning-text" />
                最慢步骤 · {slow.name} · {latency(slow.durationMs)}
              </span>
            )}
            {rows.some(({ span }) => span.gaps?.length) && (
              <span className="flex items-center gap-2">
                <span className="h-2.5 w-4 rounded-sm" style={hatch} />
                未追踪区间
              </span>
            )}
          </div>
          <Surface
            material="inset"
            data-name="Span 详情"
            className="grid min-w-0 grid-cols-1 gap-3 p-3"
            aria-live="polite"
          >
            <div className="flex flex-wrap items-center gap-2 tabular-nums">
              <b className="mr-auto">{active.name}</b>
              {sample && (pending(active) || running(active)) ? (
                <Badge>{pending(active) ? '等待中' : playing ? '执行中' : '已暂停'}</Badge>
              ) : (
                <div className="flex flex-wrap items-center gap-1.5 text-[.94em] @min-[360px]:text-[1em]">
                  <Badge>{active.tokens.toLocaleString('en-US')} Token</Badge>
                  <Badge>{latency(active.durationMs)}</Badge>
                  <Badge>{'$' + active.cost.toFixed(4)}</Badge>
                </div>
              )}
            </div>
            <div className="grid grid-cols-1 gap-3 @min-[480px]:grid-cols-2">
              {[
                ['输入', active.input],
                [
                  '输出',
                  pending(active)
                    ? '尚未开始'
                    : sample && running(active)
                      ? '等待返回…'
                      : (active.output ?? (active.running ? '等待返回…' : '无输出')),
                ],
              ].map(([label, value]) => (
                <div key={label} data-name={label}>
                  <p className="mb-1 text-[.88em] text-fg-muted">{label}</p>
                  <code className="block whitespace-pre-wrap">{value}</code>
                </div>
              ))}
            </div>
          </Surface>
        </>
      ) : (
        <p className="text-fg-muted">暂无调用记录</p>
      )}
    </Panel>
  )
}
