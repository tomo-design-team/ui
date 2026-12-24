'use client'
import { useState } from 'react'
import { Button, Surface, cn } from '@tomo-design/ui'
import { useTomoMotion } from '@tomo-design/motion'
import { MousePointer2, Pause, Scan } from 'lucide-react'
import { clock, useElapsed } from './indicators.js'

export interface LivePillProps {
  agent?: string
  target?: string
  elapsed?: number
  defaultFollowing?: boolean
  onFollowChange?: (following: boolean) => void
  className?: string
}
export function LivePill({
  agent = 'Codex',
  target = '用量概览 / 折线图',
  elapsed = 86,
  defaultFollowing = false,
  onFollowChange,
  className,
}: LivePillProps) {
  const [following, setFollowing] = useState(defaultFollowing)
  const tick = useElapsed(true),
    { reduced } = useTomoMotion(),
    Icon = following ? Pause : Scan
  return (
    <Surface
      material="floating"
      data-name="Agent 实时位置"
      className={cn('flex w-fit max-w-full items-center gap-2 rounded-full p-1.5 pl-3 text-fg', className)}
    >
      <span className="relative grid size-7 shrink-0 place-items-center rounded-full bg-select-soft text-select-text">
        <MousePointer2 xmlns={undefined} size={16} />
        <span
          className={cn(
            'absolute right-0 bottom-0 size-2 rounded-full bg-success ring-2 ring-surface',
            !reduced && 'animate-pulse',
          )}
        />
      </span>
      <span className="min-w-0 truncate" title={agent + ' · ' + target} data-name="活动画板或文件">
        <b>{agent}</b>
        <span className="mx-1.5 text-fg-muted">正在编辑</span>
        {target}
      </span>
      <time className="shrink-0 text-[.87em] text-fg-muted tabular-nums">{clock(elapsed + tick)}</time>
      <Button
        size="sm"
        variant={following ? 'secondary' : 'accent'}
        className="rounded-full"
        aria-pressed={following}
        onClick={() => {
          setFollowing(!following)
          onFollowChange?.(!following)
        }}
      >
        <Icon xmlns={undefined} size={14} />
        {following ? '暂停' : '跟随'}
      </Button>
    </Surface>
  )
}
