'use client'
import { useTomoLocale } from '../provider/locale.js'
import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Check, CircleAlert, Copy, Eye, EyeOff, TriangleAlert } from 'lucide-react'
import { useTomoMotion } from '@tomo-design/motion'
import type { SurfaceMaterial } from '@tomo-design/tokens'
import { cn, focus } from '../utils/cn.js'
import { IconButton } from './Actions.js'
import { Badge, Skeleton, type Tone } from './Display.js'
import { Surface } from './Surface.js'

export interface StatCardProps {
  label: ReactNode
  value: ReactNode
  unit?: ReactNode
  delta?: ReactNode
  tone?: Tone
  caption?: ReactNode
  icon?: ReactNode
  action?: ReactNode
  loading?: boolean
  material?: SurfaceMaterial
  className?: string
}
export function StatCard({
  label,
  value,
  unit,
  delta,
  tone,
  caption,
  icon,
  action,
  loading,
  material,
  className,
}: StatCardProps) {
  return (
    <Surface
      data-name="Stat Card"
      material={material}
      aria-busy={loading || undefined}
      className={cn('flex w-full min-w-0 flex-col gap-2 p-4 text-fg [overflow-wrap:anywhere]', className)}
    >
      <div className="flex items-center gap-2 text-fg-muted">
        {icon}
        <span className="mr-auto font-medium">{label}</span>
        {action}
      </div>
      {loading ? (
        <Skeleton className="h-9 w-2/3" />
      ) : (
        <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1 tabular-nums">
          <strong className="text-[2em] leading-tight font-semibold tracking-tight">{value}</strong>
          {unit != null && <span className="text-fg-muted">{unit}</span>}
          {delta != null && (
            <Badge variant={tone} className="ml-auto self-center">
              {delta}
            </Badge>
          )}
        </div>
      )}
      {caption != null &&
        (loading ? (
          <Skeleton className="w-1/2" />
        ) : (
          <div className="text-[.87em] text-fg-muted">{caption}</div>
        ))}
    </Surface>
  )
}

export interface CopyFieldProps {
  value: string
  label?: string
  copyLabel?: string
  copiedLabel?: string
  secret?: boolean
  defaultRevealed?: boolean
  monospace?: boolean
  onCopied?: () => void
  className?: string
}
export function CopyField(props: CopyFieldProps) {
  // A replacement value must not inherit the previous value's reveal or clipboard state.
  return <CopyFieldContent key={props.value} {...props} />
}
function CopyFieldContent({
  value,
  label,
  copyLabel,
  copiedLabel,
  secret = false,
  defaultRevealed = false,
  monospace = true,
  onCopied,
  className,
}: CopyFieldProps) {
  const { t } = useTomoLocale()
  const [revealed, setRevealed] = useState(defaultRevealed)
  const [state, setState] = useState<'idle' | 'copying' | 'copied' | 'manual'>('idle')
  const fallback = useRef<HTMLTextAreaElement>(null)
  const masked = secret && !revealed
  const copied = state === 'copied'
  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setState('idle'), 1800)
    return () => clearTimeout(timer)
  }, [copied])
  useEffect(() => {
    if (state === 'manual' && !masked) fallback.current?.select()
  }, [state, masked])
  async function copy() {
    setState('copying')
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      setState('manual')
      return
    }
    setState('copied')
    onCopied?.()
  }
  const feedback =
    state === 'manual' ? (masked ? t('复制失败，请显示内容后手动复制', 'Copy failed. Reveal the value to copy it manually.') : t('复制失败，请手动复制', 'Copy failed. Copy the value manually.')) : ''
  const buttonLabel = copied ? copiedLabel ?? t('已复制', 'Copied') : copyLabel ?? t('复制', 'Copy')
  const box = cn(
    focus,
    'min-w-0 flex-1 rounded-item bg-transparent px-1 select-text',
    monospace && 'font-mono',
  )
  return (
    <div data-name="Copy Field" className={cn('grid w-full min-w-0 gap-1.5 text-fg', className)}>
      {label && <span className="text-[.9em] font-medium">{label}</span>}
      <Surface material="inset" className="flex min-w-0 items-center gap-1 py-1 pr-1 pl-2">
        {state === 'manual' && !masked ? (
          <textarea
            ref={fallback}
            readOnly
            aria-label={label ?? t('手动复制', 'Copy manually')}
            rows={2}
            className={box}
            value={value}
          />
        ) : (
          <input
            readOnly
            aria-label={label ?? t('内容', 'Content')}
            className={box}
            value={masked ? '••••••••••••' : value}
          />
        )}
        {secret && (
          <IconButton
            size="sm"
            label={masked ? t('显示内容', 'Show value') : t('隐藏内容', 'Hide value')}
            aria-pressed={revealed}
            onClick={() => setRevealed(!revealed)}
          >
            {masked ? <Eye size={16} /> : <EyeOff size={16} />}
          </IconButton>
        )}
        <IconButton
          size="sm"
          label={buttonLabel}
          title={buttonLabel}
          onClick={copy}
          disabled={state === 'copying'}
        >
          {copied ? <Check className="text-success-text" size={16} /> : <Copy size={16} />}
        </IconButton>
      </Surface>
      <span aria-live="polite" className={feedback ? 'text-[.87em] text-warning-text' : 'sr-only'}>
        {copied ? copiedLabel : feedback}
      </span>
    </div>
  )
}

export interface PipelineStep {
  id: string
  label: string
  status: 'done' | 'active' | 'pending' | 'warning' | 'error'
  detail?: string
}
export interface StepPipelineProps {
  steps: PipelineStep[]
  compact?: boolean
  pulse?: boolean
  className?: string
}
const stepColors = {
  done: 'success',
  active: 'select',
  pending: 'track',
  warning: 'warning',
  error: 'danger',
}
export function StepPipeline({ steps, compact, pulse = true, className }: StepPipelineProps) {
  const { t } = useTomoLocale()
  const stepLabels = {
    done: t('已完成', 'Done'), active: t('进行中', 'In progress'), pending: t('等待中', 'Pending'),
    warning: t('警告', 'Warning'), error: t('失败', 'Failed'),
  }
  const { reduced } = useTomoMotion()
  return (
    <ol
      data-name="Step Pipeline"
      aria-label={t('流程步骤', 'Workflow steps')}
      className={cn(
        'flex min-w-0 flex-wrap items-center gap-y-3 text-fg',
        compact && 'text-[.86em]',
        className,
      )}
    >
      {steps.map(({ id, label, status, detail }, index) => {
        const active = status === 'active'
        const Icon =
          status === 'done'
            ? Check
            : status === 'error'
              ? CircleAlert
              : status === 'warning'
                ? TriangleAlert
                : null
        const color = 'var(--' + stepColors[status] + ')'
        return (
          <li
            key={id}
            data-name={label}
            data-status={status}
            aria-current={active ? 'step' : undefined}
            className={cn('flex min-w-0 items-center gap-2', status === 'pending' && 'text-fg-muted')}
          >
            <span
              aria-hidden="true"
              className={cn(
                'relative grid shrink-0 place-items-center rounded-full border-2',
                compact ? 'size-5' : 'size-6',
              )}
              style={{ borderColor: color }}
            >
              {Icon ? (
                <Icon size={13} strokeWidth={2.5} style={{ color }} />
              ) : (
                <span
                  className={cn('size-2 rounded-full', active && pulse && !reduced && 'motion-safe:animate-pulse')}
                  style={{ backgroundColor: color }}
                />
              )}
            </span>
            <span className="min-w-0 font-medium [overflow-wrap:anywhere]">
              {label}
              <span className="sr-only"> · {stepLabels[status]}</span>
              {detail && (
                <span className={cn('block text-[.86em] font-normal text-fg-muted', compact && 'sr-only')}>
                  {detail}
                </span>
              )}
            </span>
            {index < steps.length - 1 && (
              <span aria-hidden="true" className={cn('mr-2 h-px bg-track', compact ? 'w-3' : 'w-5')} />
            )}
          </li>
        )
      })}
    </ol>
  )
}

export interface MeterSegment {
  id: string
  label: string
  value: number
  detail?: string
  color?: string
}
export interface MeterBarProps {
  value?: number
  max?: number
  segments?: MeterSegment[]
  label?: string
  showLegend?: boolean
  warningAt?: number
  dangerAt?: number
  className?: string
}
const positive = (n: number) => (Number.isFinite(n) ? Math.max(0, n) : 0)
export function MeterBar({
  value = 0,
  max = 100,
  segments,
  label,
  showLegend = true,
  warningAt = 75,
  dangerAt = 90,
  className,
}: MeterBarProps) {
  const { t } = useTomoLocale()
  const parts = segments?.map((part, i) => ({
    ...part,
    value: positive(part.value),
    color: part.color ?? 'var(--series-' + ((i % 5) + 1) + ')',
  }))
  const total = parts?.reduce((sum, part) => sum + part.value, 0) ?? positive(max)
  const current = Math.min(positive(value), total)
  const percent = total ? (current / total) * 100 : 0
  const color =
    percent >= dangerAt ? 'var(--danger)' : percent >= warningAt ? 'var(--warning)' : 'var(--select)'
  const track = 'flex h-2 w-full overflow-hidden rounded-full bg-track'
  return (
    <div data-name="Meter Bar" className={cn('grid w-full min-w-0 gap-2 text-fg tabular-nums', className)}>
      {label && (
        <div className="flex justify-between gap-2 text-[.9em] font-medium">
          {label}
          {!parts && <span className="text-fg-muted">{Math.round(percent)}%</span>}
        </div>
      )}
      {parts ? (
        <>
          <div
            className={track}
            role="img"
            aria-label={[label ?? t('分布', 'Distribution'), ...parts.map((p) => p.label + ' ' + p.value)].join(' · ')}
          >
            {parts.map((p) => (
              <span
                key={p.id}
                data-name={p.label}
                style={{ backgroundColor: p.color, width: (total ? (p.value / total) * 100 : 0) + '%' }}
              />
            ))}
          </div>
          {showLegend && (
            <ul className="flex flex-wrap gap-x-4 gap-y-1 text-[.88em] text-fg-muted">
              {parts.map((p) => (
                <li key={p.id} className="flex items-center gap-1.5">
                  <span className="size-2 shrink-0 rounded-full" style={{ backgroundColor: p.color }} />
                  {p.label}
                  <span className="font-medium text-fg">{p.detail ?? p.value}</span>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : (
        <div
          className={track}
          role="meter"
          aria-label={label ?? t('容量', 'Capacity')}
          aria-valuemin={0}
          aria-valuemax={total || 1}
          aria-valuenow={current}
        >
          <span
            data-name="Meter Fill"
            className="rounded-full transition-[width] duration-(--motion-reveal)"
            style={{ backgroundColor: color, width: percent + '%' }}
          />
        </div>
      )}
    </div>
  )
}
