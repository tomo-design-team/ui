'use client'
import { useState } from 'react'
import { Avatar, AvatarStack, Badge, Button, Surface, cn } from '@tomo-design/ui'
import { ScanEye } from 'lucide-react'
import { interactive, Panel } from '../shared.js'

interface Member {
  id: string
  name: string
  location: string
  idle?: boolean
}
export interface PresenceBarProps {
  members?: Member[]
  onFollowChange?: (id: string | null) => void
  className?: string
}
const team: Member[] = [
  { id: '1', name: '乔安', location: '首页 · 品牌色板' },
  { id: '2', name: '林一', location: '详情页 · 路线信息' },
  { id: '3', name: '沈舟', location: '移动端 · 导航', idle: true },
  { id: '4', name: '陈星', location: '封面 · 插画' },
  { id: '5', name: '安禾', location: '素材库 · 图标' },
  { id: '6', name: '张言', location: '原型 · 预览', idle: true },
  { id: '7', name: '顾清', location: '组件 · 按钮' },
]
export function PresenceBar({ members = team, onFollowChange, className }: PresenceBarProps) {
  const [current, select] = useState(members[0]?.id)
  const [following, setFollowing] = useState<string | null>(null)
  const [more, setMore] = useState(false)
  const member = members.find((m) => m.id === current) ?? members[0]
  const target = members.find((m) => m.id === following)
  function follow(id: string | null) {
    setFollowing(id)
    onFollowChange?.(id)
  }
  return (
    <Panel
      title="协作成员"
      className={className}
      extra={<Badge variant="success">{members.filter((m) => !m.idle).length} 人活跃</Badge>}
    >
      <AvatarStack data-name="成员状态" className="flex-wrap gap-y-2">
        {members.slice(0, 4).map((m, i) => (
          <button
            type="button"
            key={m.id}
            aria-label={m.name + (m.idle ? ' 暂离' : ' 活跃')}
            aria-pressed={m === member}
            className={cn(
              interactive,
              'relative flex rounded-full hover:z-10 focus-visible:z-10',
              m === member && 'z-10 outline-2 outline-offset-2 outline-select',
            )}
            onClick={() => {
              select(m.id)
              setMore(false)
            }}
          >
            <Avatar
              fallback={m.name[0]}
              className="text-fg"
              style={{ background: 'color-mix(in srgb, var(--series-' + (i + 1) + ') 22%, var(--solid))' }}
            />
            <span
              className={cn(
                'absolute right-0 bottom-0 size-2.5 rounded-full ring-2 ring-solid',
                m.idle ? 'bg-warning' : 'bg-success',
              )}
            />
          </button>
        ))}
        {members.length > 4 && (
          <button
            type="button"
            className={cn(interactive, 'z-10 size-9 rounded-full bg-subtle text-[.88em] font-medium')}
            aria-expanded={more}
            aria-label="更多成员"
            onClick={() => setMore(!more)}
          >
            +{members.length - 4}
          </button>
        )}
      </AvatarStack>
      {more && (
        <Surface material="floating" data-name="更多成员" className="grid gap-1 p-1">
          {members.slice(4).map((m) => (
            <button
              type="button"
              className={cn(interactive, 'flex items-center justify-between p-2')}
              key={m.id}
              onClick={() => {
                select(m.id)
                setMore(false)
              }}
            >
              {m.name}
              <small className="text-fg-muted">{m.idle ? '暂离' : '活跃'}</small>
            </button>
          ))}
        </Surface>
      )}
      {member ? (
        <Surface material="inset" data-name="成员速览" className="flex flex-wrap items-center gap-3 p-3">
          <Avatar fallback={member.name[0]} />
          <div className="mr-auto">
            <strong>{member.name}</strong>{' '}
            <small className="text-fg-muted">{member.idle ? '暂离' : '活跃'}</small>
            <p className="text-[.9em] text-fg-muted">{member.location}</p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            disabled={target === member}
            onClick={() => follow(member.id)}
          >
            <ScanEye size={15} />
            {target === member ? '跟随中' : '跟随'}
          </Button>
        </Surface>
      ) : (
        <p>当前没有其他成员</p>
      )}
      {target && (
        <div
          role="status"
          data-name="跟随状态"
          className="flex flex-wrap items-center justify-center gap-1 rounded-control bg-select-soft p-1 text-select-text"
        >
          正在跟随 {target.name} ·{' '}
          <Button size="sm" variant="link" onClick={() => follow(null)}>
            停止
          </Button>
        </div>
      )}
    </Panel>
  )
}
