'use client'
import { useId, useState, type MouseEvent, type ReactNode } from 'react'
import { EmptyState, SegmentedControl, Surface } from '@tomo-design/ui'
import { Panel } from './shared.js'

export interface MetricTrendPoint {
  date: string
  values: Record<string, number | null>
  meta?: string
}
export interface MetricTrendMetric {
  key: string
  label: string
  unit?: string
  format?: (v: number) => string
  color?: string
}
export interface MetricTrendRange {
  value: string
  label: string
  days?: number
}
export interface MetricTrendChartProps {
  title?: string
  subtitle?: string
  points?: MetricTrendPoint[]
  metrics?: MetricTrendMetric[]
  defaultMetric?: string
  ranges?: MetricTrendRange[]
  defaultRange?: string
  summaryValue?: (points: MetricTrendPoint[], metricKey: string) => ReactNode
  emptyTitle?: string
  className?: string
}
const demoMetrics: MetricTrendMetric[] = [
  { key: 'requests', label: '请求', unit: '次' },
  { key: 'hits', label: '命中', unit: '次' },
  { key: 'latency', label: '延迟', unit: 'ms' },
]
const demoPoints: MetricTrendPoint[] = Array.from({ length: 30 }, (_, i) => {
  const requests = Math.round(840 + 16 * i + 195 * Math.sin(i * 1.4))
  return {
    date: new Date(Date.UTC(2026, 11, i - 7)).toISOString().slice(0, 10),
    values: {
      requests,
      hits: i === 26 ? null : Math.round(requests * (0.7 + Math.sin(i) * 0.1)),
      latency: 32 + ((i * 7) % 23),
    },
  }
})
const demoRanges = [7, 14, 30].map((days) => ({ value: days + 'd', label: days + ' 天', days }))
function inRange(points: MetricTrendPoint[], days?: number) {
  if (!days || days < 1 || !points.length) return points
  // Daily ISO observations may skip dates. For arbitrary labels, use the latest N samples.
  const dates = points.map((p) => Date.parse(p.date.slice(0, 10) + 'T00:00:00Z'))
  if (dates.some(Number.isNaN)) return points.slice(-days)
  const cutoff = dates[dates.length - 1] - (days - 1) * 86400000
  return points.filter((_, i) => dates[i] >= cutoff)
}
function read(point: MetricTrendPoint, key: string) {
  const value = point.values[key]
  return Number.isFinite(value) ? value : null
}
function format(metric: MetricTrendMetric, value: number | null) {
  if (value === null) return '暂无数据'
  return (metric.format?.(value) ?? value.toLocaleString('en-US')) + (metric.unit ? ' ' + metric.unit : '')
}
function runs(points: MetricTrendPoint[], key: string) {
  const result: { index: number; value: number }[][] = []
  let run: { index: number; value: number }[] = []
  points.forEach((point, index) => {
    const value = read(point, key)
    if (value === null) {
      run = []
      return
    }
    if (!run.length) result.push(run)
    run.push({ index, value })
  })
  return result
}
function TrendPlot({
  points,
  metrics,
  metric,
}: {
  points: MetricTrendPoint[]
  metrics: MetricTrendMetric[]
  metric: MetricTrendMetric
}) {
  const gradient = 'trend-' + useId().replace(/[^a-z0-9]/gi, '')
  const [position, setPosition] = useState<number>()
  const last = points.length - 1
  const active = Math.min(position ?? last, last)
  const point = points[active]
  // Only compare series on a shared axis when their units match.
  const series = metrics
    .filter((m) => m.unit === metric.unit)
    .map((m) => ({
      ...m,
      color: m.color ?? 'var(--series-' + ((metrics.indexOf(m) % 5) + 1) + ')',
      paths: runs(points, m.key),
    }))
  const primary = series.find((s) => s.key === metric.key)!
  let min = 0,
    max = 0
  for (const s of series)
    for (const path of s.paths)
      for (const p of path) {
        min = Math.min(min, p.value)
        max = Math.max(max, p.value)
      }
  const x = (i: number) => (last === 0 ? 300 : (i * 600) / last)
  const y = (v: number) => 150 - ((v - min) / (max - min || 1)) * 140
  const percent = x(active) / 6 + '%'
  const ticks = [...new Set([0, Math.floor(last / 2), last])]
  const caption = [
    point.date,
    ...series.map((m) => m.label + ' ' + format(m, read(point, m.key))),
    point.meta,
  ]
    .filter(Boolean)
    .join(' · ')
  function pick(e: MouseEvent<HTMLDivElement>) {
    const box = e.currentTarget.getBoundingClientRect()
    setPosition(
      Math.max(0, Math.min(last, Math.round(((e.clientX - box.left) / Math.max(1, box.width)) * last))),
    )
  }
  return (
    <div className="min-w-0 tabular-nums">
      <div
        data-name="Trend Plot"
        role="slider"
        tabIndex={0}
        aria-label={metric.label + '，按方向键查看趋势'}
        aria-valuemin={1}
        aria-valuemax={points.length}
        aria-valuenow={active + 1}
        aria-valuetext={caption}
        className="mx-1 cursor-crosshair touch-pan-y rounded-item focus-visible:outline-2 focus-visible:outline-select"
        onPointerMove={pick}
        onPointerDown={pick}
        onClick={pick}
        onKeyDown={(e) => {
          const keys: Record<string, number> = {
            ArrowLeft: active - 1,
            ArrowRight: active + 1,
            Home: 0,
            End: last,
          }
          if (!Object.hasOwn(keys, e.key)) return
          e.preventDefault()
          setPosition(Math.min(last, Math.max(0, keys[e.key])))
        }}
      >
        <Surface
          data-name="Trend Readout"
          material="floating"
          className="pointer-events-none relative z-10 flex w-max max-w-full flex-wrap items-center gap-x-3 gap-y-1 px-2.5 py-1 text-[.86em]"
          style={{ left: percent, transform: 'translateX(-' + percent + ')' }}
        >
          <span className="text-fg-muted">{point.date}</span>
          {series.map((s) => (
            <span key={s.key} className="flex items-center gap-1 font-medium">
              <i aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: s.color }} />
              {s.label} {format(s, read(point, s.key))}
            </span>
          ))}
          {point.meta && <span className="text-fg-muted">{point.meta}</span>}
        </Surface>
        <div className="relative">
          <svg
            data-name="Trend Lines"
            aria-hidden="true"
            viewBox="0 0 600 160"
            preserveAspectRatio="none"
            className="h-40 w-full overflow-visible"
          >
            <defs>
              <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
                <stop stopColor={primary.color} stopOpacity=".26" />
                <stop offset="1" stopColor={primary.color} stopOpacity=".02" />
              </linearGradient>
            </defs>
            {[10, 57, 103, 150].map((pos) => (
              <path key={pos} d={'M0 ' + pos + 'H600'} stroke="var(--track)" strokeDasharray="4 4" />
            ))}
            {series.map((s) => (
              <g key={s.key} data-name={s.label}>
                {s.paths.map((path) => {
                  const start = path[0]
                  if (path.length === 1)
                    return (
                      <circle
                        key={start.index}
                        cx={x(start.index)}
                        cy={y(start.value)}
                        r="4"
                        fill={s.color}
                      />
                    )
                  const d = 'M' + path.map((p) => x(p.index) + ',' + y(p.value)).join('L')
                  return (
                    <g key={start.index}>
                      {s === primary && (
                        <path
                          d={d + 'V' + y(0) + 'H' + x(start.index) + 'Z'}
                          fill={'url(#' + gradient + ')'}
                        />
                      )}
                      <path
                        d={d}
                        fill="none"
                        stroke={s.color}
                        strokeWidth={s === primary ? 2.5 : 1.5}
                        strokeLinejoin="round"
                        vectorEffect="non-scaling-stroke"
                      />
                    </g>
                  )
                })}
              </g>
            ))}
            <path
              d={'M' + x(active) + ' 0V150'}
              stroke={primary.color}
              strokeDasharray="3 3"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
          {series.map((s) => {
            const value = read(point, s.key)
            return (
              value !== null && (
                <span
                  key={s.key}
                  aria-hidden
                  className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-[3px] border-solid shadow-[var(--shadow-control)]"
                  style={{
                    left: percent,
                    top: y(value) / 1.6 + '%',
                    backgroundColor: s.color,
                    borderColor: 'var(--solid)',
                  }}
                />
              )
            )
          })}
        </div>
      </div>
      <div className="mt-1 flex justify-between gap-2 text-[.82em] text-fg-muted">
        {ticks.map((i) => (
          <span key={i} className="truncate">
            {points[i].date.replace(/^[0-9]{4}-/, '')}
          </span>
        ))}
      </div>
    </div>
  )
}
export function MetricTrendChart({
  title = '服务趋势',
  subtitle,
  points: input,
  metrics: definitions,
  defaultMetric,
  ranges = demoRanges,
  defaultRange,
  summaryValue,
  emptyTitle = '暂无趋势数据',
  className,
}: MetricTrendChartProps) {
  const points = input ?? (definitions ? [] : demoPoints)
  const metrics =
    definitions ??
    (input
      ? Array.from(new Set(points.flatMap((p) => Object.keys(p.values))), (key) => ({ key, label: key }))
      : demoMetrics)
  const [metricKey, setMetric] = useState(defaultMetric)
  const [rangeKey, setRange] = useState(defaultRange)
  const metric = metrics.find((m) => m.key === metricKey) ?? metrics[0]
  const range = ranges.find((r) => r.value === rangeKey) ?? ranges[0]
  const visible = inRange(points, range?.days)
  const hasData = metric && visible.some((p) => read(p, metric.key) !== null)
  return (
    <Panel
      name="Metric Trend Chart"
      title={title}
      className={className}
      extra={
        ranges.length > 1 && (
          <SegmentedControl
            label="时间范围"
            options={ranges}
            value={range.value}
            onValueChange={setRange}
            className="max-w-full flex-wrap text-[.86em]"
          />
        )
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-[.88em] text-fg-muted">
            {subtitle ?? (metric && metric.label + (summaryValue ? '' : ' · 最新'))}
          </div>
          {hasData && (
            <div
              data-name="Metric Summary"
              className="text-[1.8em] leading-tight font-semibold tracking-tight tabular-nums"
            >
              {summaryValue
                ? summaryValue(visible, metric.key)
                : format(metric, read(visible[visible.length - 1], metric.key))}
            </div>
          )}
        </div>
        {metrics.length > 1 && (
          <SegmentedControl
            label="趋势指标"
            options={metrics.map((m) => ({ value: m.key, label: m.label }))}
            value={metric.key}
            onValueChange={setMetric}
            className="max-w-full flex-wrap text-[.9em]"
          />
        )}
      </div>
      {hasData ? (
        <TrendPlot key={range?.value} points={visible} metrics={metrics} metric={metric} />
      ) : (
        <EmptyState title={emptyTitle} />
      )}
    </Panel>
  )
}
