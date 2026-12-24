'use client'
import { useId, useState, type MouseEvent } from 'react'
import { Badge, EmptyState, SegmentedControl, Surface, useTomoLocale } from '@tomo-design/ui'
import { HardDrive } from 'lucide-react'
import { Panel } from './shared.js'
import type { UsageOverviewProps, UsageDayPoint } from './index.js'
const history: UsageDayPoint[] = Array.from({ length: 90 }, (_, i) => ({
  date: new Date(Date.UTC(2026, 11, 22 - 89 + i)).toISOString().slice(0, 10),
  calls:
    [954, 756, 1012, 847, 1406, 990, 1097][i - 83] ??
    Math.round(510 + i * 6 + Math.sin(i * 1.25) * 211 + Math.cos(i * 0.48) * 149),
  writeMb: i % 28 === 0 ? null : Math.round(80 + Math.sin(i * 0.82) * 37 + (i % 6) * 13),
}))
function Plot({ points, metric }: { points: UsageDayPoint[]; metric: 'calls' | 'writeMb' }) {
  const { t } = useTomoLocale()
  const gradient = useId().replace(/[^a-z0-9]/gi, '')
  const [index, setIndex] = useState<number>()
  if (!points.length) return <EmptyState title={t('暂无用量记录', 'No usage data')} />
  const values = points.map((p) => p[metric]),
    max = Math.max(1, ...values.map((n) => n ?? 0)) * 1.15
  const active = Math.min(index ?? points.length - 1, points.length - 1)
  const x = (i: number) => (points.length === 1 ? 300 : (i * 600) / (points.length - 1))
  const y = (v: number) => 155 - (v / max) * 145
  const format = (n: number | null) =>
    n === null
      ? t('暂无数据', 'No data')
      : n.toLocaleString('en-US') + (metric === 'calls' ? t(' 次', n === 1 ? ' call' : ' calls') : ' MB')
  const caption = points[active].date + ' · ' + format(values[active])
  const pick = (e: MouseEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect()
    setIndex(
      Math.max(
        0,
        Math.min(
          points.length - 1,
          Math.round(((e.clientX - box.left) / Math.max(1, box.width)) * (points.length - 1)),
        ),
      ),
    )
  }
  // A missing day breaks the line. The gap must never look like a zero-byte write.
  const runs: number[][] = []
  values.forEach((v, i) => {
    if (v === null) return
    if (i === 0 || values[i - 1] === null) runs.push([])
    runs[runs.length - 1].push(i)
  })
  const ticks = [...new Set([0, Math.floor((points.length - 1) / 2), points.length - 1])]
  return (
    <div data-name="用量趋势" className="min-w-0">
      <div
        data-name="交互图表"
        role="slider"
        aria-label={t('按左右方向键查看每天用量', 'Use the left and right arrow keys to explore daily usage')}
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={active + 1}
        aria-valuetext={caption}
        tabIndex={0}
        className="relative mx-2 cursor-crosshair touch-pan-y pt-8 focus-visible:outline-2 focus-visible:outline-select"
        onClick={pick}
        onPointerMove={pick}
        onPointerDown={pick}
        onKeyDown={(e) => {
          const keys: Record<string, number> = {
            ArrowLeft: active - 1,
            ArrowRight: active + 1,
            Home: 0,
            End: points.length - 1,
          }
          if (Object.hasOwn(keys, e.key)) {
            e.preventDefault()
            setIndex(Math.max(0, Math.min(keys[e.key], points.length - 1)))
          }
        }}
      >
        <Surface
          material="floating"
          data-name="当日用量"
          className="pointer-events-none absolute top-0 z-10 w-max max-w-full px-2.5 py-1 text-[.84em] font-medium tabular-nums"
          style={{ left: x(active) / 6 + '%', transform: 'translateX(-' + x(active) / 6 + '%)' }}
        >
          {caption}
        </Surface>
        <svg
          data-name="用量面积图"
          viewBox="0 0 600 160"
          preserveAspectRatio="none"
          className="h-36 w-full overflow-visible @min-[760px]:h-56"
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop stopColor="var(--series-1)" stopOpacity=".28" />
              <stop offset="1" stopColor="var(--series-1)" stopOpacity=".015" />
            </linearGradient>
          </defs>
          {[5, 55, 105, 155].map((pos) => (
            <path key={pos} d={'M0 ' + pos + 'H600'} stroke="var(--track)" strokeDasharray="4 4" />
          ))}
          {runs.map((run) => {
            const first = run[0],
              last = run[run.length - 1],
              d = 'M' + run.map((i) => x(i) + ',' + y(values[i]!)).join('L')
            return (
              <g key={first}>
                <path d={d + 'V155H' + x(first) + 'Z'} fill={'url(#' + gradient + ')'} />
                <path
                  d={d}
                  fill="none"
                  stroke="var(--series-1)"
                  strokeWidth="2.5"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                />
                {first === last && (
                  <circle cx={x(first)} cy={y(values[first]!)} r="4" fill="var(--series-1)" />
                )}
              </g>
            )
          })}
          <path
            d={'M' + x(active) + ' 0V155'}
            stroke="var(--series-1)"
            strokeDasharray="3 3"
            vectorEffect="non-scaling-stroke"
          />
        </svg>
        {values[active] !== null && (
          <span
            className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] bg-series-1 shadow-[var(--shadow-control)]"
            style={{
              left: x(active) / 6 + '%',
              top: 'calc(2rem + (100% - 2rem) * ' + y(values[active]!) / 160 + ')',
              borderColor: 'var(--solid)',
            }}
          />
        )}
      </div>
      <div className="mt-2 flex justify-between text-[.82em] text-fg-subtle tabular-nums">
        {ticks.map((i) => (
          <span key={i}>{points[i].date.slice(-5)}</span>
        ))}
      </div>
    </div>
  )
}
export function UsageOverview({
  spaceName,
  daily = history,
  defaultMetric = 'calls',
  defaultRange = '7d',
  className,
}: UsageOverviewProps) {
  const { t } = useTomoLocale()
  const metrics = [
    { value: 'calls', label: t('调用次数', 'Calls') },
    { value: 'writeMb', label: t('写入流量', 'Writes') },
  ]
  const ranges = ['7', '30', '90'].map((v) => ({ value: v + 'd', label: v + t(' 天', 'd') }))
  const [range, setRange] = useState<string>(defaultRange),
    [metric, setMetric] = useState(defaultMetric)
  const points = daily.slice(-parseInt(range, 10)),
    known = points.filter((p) => p[metric] !== null)
  const sum = known.reduce((n, p) => n + (p[metric] ?? 0), 0)
  const distribution = metric === 'calls' ? [54, 30, 13, 3] : [40, 32, 17, 11]
  return (
    <Panel
      title="用量概览"
      titleEn="Usage overview"
      className={className}
      extra={
        <SegmentedControl
          label={t('时间范围', 'Time range')}
          value={range}
          onValueChange={setRange}
          options={ranges}
          className="text-[.86em]"
        />
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="text-[.88em] text-fg-muted">
            {spaceName ?? t('全部空间', 'All spaces')} · {known.length === points.length ? t('合计', 'Total') : t('已记录', 'Recorded')}
          </span>
          <div
            data-name="用量合计"
            className="text-[2em] leading-tight font-semibold tracking-tight tabular-nums"
          >
            {known.length ? sum.toLocaleString('en-US') : '—'}{' '}
            <span className="text-[.5em] font-normal text-fg-muted">{metric === 'calls' ? t('次', sum === 1 ? 'call' : 'calls') : 'MB'}</span>
          </div>
        </div>
        <SegmentedControl
          label={t('用量指标', 'Usage metric')}
          className="text-[.9em]"
          value={metric}
          onValueChange={(v) => setMetric(v as typeof metric)}
          options={metrics}
        />
      </div>
      <Plot key={range} points={points} metric={metric} />
      {known.length < points.length && (
        <Badge className="self-start" variant="warning">
          {t('部分历史写入数据缺失', 'Some write data is missing')}
        </Badge>
      )}
      <div className="grid gap-4 @min-[430px]:grid-cols-2">
        <div data-name="客户端占比" className="grid gap-2 text-[.9em]">
          <b>{t('客户端占比 · 示例', 'Share by client · Sample')}</b>
          {['Codex CLI', 'Claude Code', 'VS Code', t('其他', 'Other')].map((s, i) => (
            <div key={s} className="flex items-center gap-2">
              <span className="w-20">{s}</span>
              <div className="h-1.5 flex-1 rounded-full bg-track">
                <div
                  className="h-full rounded-full"
                  style={{ background: 'var(--series-' + (i + 1) + ')', width: distribution[i] + '%' }}
                />
              </div>
              <span className="tabular-nums">{distribution[i]}%</span>
            </div>
          ))}
        </div>
        <Surface
          material="inset"
          data-name="存储构成"
          className="flex flex-col justify-center gap-3 p-3 text-[.9em]"
        >
          <b className="flex items-center gap-2">
            <HardDrive size={15} />
            {t('存储空间', 'Storage')}
          </b>
          <div className="tabular-nums">
            6.4 GB <span className="text-fg-muted">/ 10 GB</span>
          </div>
          <div className="flex h-2 gap-0.5 overflow-hidden rounded-full bg-track">
            {[32, 20, 12].map((n, i) => (
              <span key={n} style={{ width: n + '%', background: 'var(--series-' + (i + 1) + ')' }} />
            ))}
          </div>
          <div className="flex flex-wrap gap-3 text-fg-muted">
            {[t('图片', 'Images'), t('文档', 'Documents'), t('其他', 'Other')].map((s, i) => (
              <span key={s} className="flex items-center gap-1">
                <i className="size-2 rounded-full" style={{ background: 'var(--series-' + (i + 1) + ')' }} />
                {s}
              </span>
            ))}
          </div>
        </Surface>
      </div>
    </Panel>
  )
}
