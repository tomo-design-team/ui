'use client'
import { useState } from 'react'
import { Badge, Button, Progress, Surface, cn } from '@tomo-design/ui'
import { ChartNoAxesColumn, CirclePause, Eraser, Feather } from 'lucide-react'
import { Panel } from '../shared.js'

export interface LimitReachedProps {
  action?: string
  onClearCache?: () => void | Promise<void>
  onSwitchModel?: () => void | Promise<void>
  onViewQuota?: () => void
  className?: string
}
export function LimitReached({
  action = '生成画板预览',
  onClearCache,
  onSwitchModel,
  onViewQuota,
  className,
}: LimitReachedProps) {
  const [cleared, clear] = useState(false),
    [lite, switchModel] = useState(false),
    [details, show] = useState(false)
  const [busy, setBusy] = useState<'cache' | 'model'>(),
    [error, setError] = useState(false)
  const paused = !cleared && !lite
  async function recover(kind: 'cache' | 'model') {
    setBusy(kind)
    setError(false)
    try {
      if (kind === 'cache') {
        await onClearCache?.()
        clear(true)
      } else {
        await onSwitchModel?.()
        switchModel(true)
      }
    } catch {
      setError(true)
    } finally {
      setBusy(undefined)
    }
  }
  const limits = [
    { label: '本地缓存', value: cleared ? 68 : 100, amount: (cleared ? '6.8' : '10') + ' / 10 GB' },
    { label: '云端存储', value: 62, amount: '12.4 / 20 GB' },
    { label: '本月模型调用', value: 84, amount: '4,200 / 5,000 次' },
  ]
  return (
    <Panel
      className={className}
      title={cleared ? '缓存空间已释放' : '本地缓存已满'}
      name="配额上限"
      extra={<Badge variant={paused ? 'warning' : 'success'}>{paused ? '已暂停' : '可继续'}</Badge>}
    >
      <div
        data-name="任务状态"
        role="status"
        className={cn(
          'flex items-start gap-3 rounded-panel p-3',
          paused ? 'bg-warning-soft text-warning-text' : 'bg-success-soft text-success-text',
        )}
      >
        {paused ? <CirclePause size={20} className="shrink-0" /> : <Feather size={20} className="shrink-0" />}
        <div>
          <b>{action}</b>
          <p className="mt-1 text-[.92em]">
            {paused
              ? '没有足够的缓存空间。清理临时文件，或使用无需本地缓存的轻量模型。'
              : lite
                ? '已切换到轻量模型，无需本地缓存。'
                : '已清理 3.2 GB 临时文件，可以继续生成。'}
          </p>
        </div>
      </div>
      <div data-name="配额用量" className="grid gap-4">
        {limits.map(({ label, value, amount }) => (
          <div key={label} className="grid gap-2">
            <div className="flex flex-wrap justify-between gap-2 text-[.94em]">
              <span>{label}</span>
              <span className="text-fg-muted tabular-nums">{amount}</span>
            </div>
            <Progress
              label={label}
              value={value}
              className={value === 100 ? '[&>div>div]:bg-warning' : undefined}
            />
          </div>
        ))}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          loading={busy === 'cache'}
          disabled={!!busy || cleared}
          onClick={() => recover('cache')}
        >
          <Eraser size={14} />
          {cleared ? '已清理缓存' : '清理缓存'}
        </Button>
        <Button
          size="sm"
          variant="secondary"
          disabled={!!busy || lite}
          loading={busy === 'model'}
          onClick={() => recover('model')}
        >
          <Feather size={14} />
          {lite ? '已用轻量模型' : '切换轻量模型'}
        </Button>
        <Button
          size="sm"
          variant="link"
          aria-expanded={details}
          onClick={() => {
            if (!details) onViewQuota?.()
            show(!details)
          }}
        >
          <ChartNoAxesColumn size={15} />
          {details ? '收起配额' : '查看配额'}
        </Button>
      </div>
      {error && (
        <p role="alert" className="text-danger-text">
          暂时无法完成操作，请稍后重试。
        </p>
      )}
      {details && (
        <Surface material="inset" data-name="配额说明" className="p-3 text-[.9em] text-fg-muted">
          团队方案 · 每月 1 日重置模型调用次数。存储和本地缓存按实际占用计算。清理缓存不会移除项目文件。
        </Surface>
      )}
    </Panel>
  )
}
