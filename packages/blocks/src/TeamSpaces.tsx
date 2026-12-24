'use client'
import { useState } from 'react'
import { Avatar, AvatarStack, Badge, Button, cn, Input, Surface, EmptyState } from '@tomo-design/ui'
import { FolderKanban, Plus, ArrowUpRight } from 'lucide-react'
import { interactive, Panel } from './shared.js'
import type { TeamSpaceItem, TeamSpacesProps } from './index.js'
const people = [
  { name: '林溪', initials: '林' },
  { name: '周言', initials: '周' },
  { name: 'Kai', initials: 'K' },
  { name: 'Mia', initials: 'M' },
]
export const demoSpaces: TeamSpaceItem[] = [
  {
    id: 'product',
    name: '产品设计',
    role: 'owner',
    members: people,
    fileCount: 128,
    storageLabel: '2.8 GB',
    updatedAt: '刚刚',
  },
  {
    id: 'brand',
    name: '品牌资产',
    role: 'editor',
    members: people.slice(1),
    fileCount: 86,
    storageLabel: '1.6 GB',
    updatedAt: '昨天',
  },
  {
    id: 'docs',
    name: '开发文档',
    role: 'viewer',
    members: people.slice(0, 2),
    fileCount: 42,
    storageLabel: '384 MB',
    updatedAt: '周一',
  },
]
export function newSpace(name: string): TeamSpaceItem {
  return {
    id: 'space:' + name,
    name,
    role: 'owner',
    members: people.slice(0, 1),
    storageLabel: '0 B',
    fileCount: 0,
    updatedAt: '刚刚',
  }
}
const roles = { owner: '所有者', editor: '编辑者', viewer: '查看者' }
export function TeamSpaces({
  spaces = demoSpaces,
  activeSpace,
  onOpenSpace,
  onCreateSpace,
  className,
}: TeamSpacesProps) {
  const [added, setAdded] = useState<TeamSpaceItem[]>([]),
    [name, setName] = useState(''),
    [creating, setCreating] = useState(false),
    [selected, setSelected] = useState('')
  const all = [...added.filter((a) => !spaces.some((s) => s.name === a.name)), ...spaces]
  const duplicate = all.some((s) => s.name.trim().toLowerCase() === name.trim().toLowerCase())
  return (
    <Panel
      title="协作空间"
      className={className}
      extra={
        <Button variant="secondary" size="sm" data-name="新建空间" onClick={() => setCreating(!creating)}>
          <Plus size={15} />
          新建空间
        </Button>
      }
    >
      {creating && (
        <Surface material="inset" data-name="创建空间" className="p-3">
          <form
            className="flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              const clean = name.trim()
              if (!clean || duplicate) return
              setAdded([newSpace(clean), ...added])
              onCreateSpace?.(clean)
              setName('')
              setCreating(false)
            }}
          >
            <Input
              autoFocus
              aria-label="空间名称"
              placeholder="空间名称"
              maxLength={48}
              className="min-w-32 flex-1"
              value={name}
              aria-invalid={duplicate}
              onChange={(e) => setName(e.target.value)}
            />
            <Button
              size="sm"
              variant="ghost"
              onClick={() => {
                setCreating(false)
                setName('')
              }}
            >
              取消
            </Button>
            <Button size="sm" type="submit" disabled={!name.trim() || duplicate}>
              创建
            </Button>
            {duplicate && (
              <p className="w-full text-danger-text" role="alert">
                已存在同名空间，请换一个名称。
              </p>
            )}
          </form>
        </Surface>
      )}
      <div
        className="grid gap-3 [grid-template-columns:repeat(auto-fit,minmax(min(100%,13rem),1fr))]"
        data-name="空间列表"
      >
        {all.map((s) => (
          <button
            key={s.id}
            type="button"
            data-name={s.name}
            aria-pressed={(activeSpace ?? selected) === s.name}
            className={cn(
              interactive,
              'flex min-w-0 flex-col gap-3 rounded-panel bg-glass-inset p-3.5 text-left aria-pressed:bg-select-soft aria-pressed:ring-1 aria-pressed:ring-select-line',
            )}
            onClick={() => {
              setSelected(s.name)
              onOpenSpace?.(s)
            }}
          >
            <span className="flex w-full items-center justify-between">
              <FolderKanban size={23} className="text-select-text" />
              <Badge>{roles[s.role]}</Badge>
            </span>
            <span>
              <strong className="block">{s.name}</strong>
              <span className="text-[.88em] text-fg-muted tabular-nums">
                {s.fileCount} 个文件 · {s.storageLabel}
              </span>
            </span>
            <span className="mt-auto flex w-full flex-wrap items-center justify-between gap-1">
              <AvatarStack className="[&>*]:size-7 [&>*]:ring-solid">
                {s.members.slice(0, 4).map((m, i) => (
                  <Avatar
                    key={i}
                    title={m.name}
                    alt={m.name}
                    fallback={m.initials}
                    className={
                      [
                        'bg-select-soft text-select-text',
                        'bg-success-soft text-success-text',
                        'bg-warning-soft text-warning-text',
                        'bg-muted text-fg',
                      ][i]
                    }
                  />
                ))}
                {s.members.length > 4 && <Avatar fallback={'+' + (s.members.length - 4)} />}
              </AvatarStack>
              <span className="flex items-center gap-1 text-[.85em] text-fg-muted">
                {s.updatedAt}
                <ArrowUpRight size={14} />
              </span>
            </span>
          </button>
        ))}
        {!all.length && <EmptyState title="还没有协作空间" />}
      </div>
    </Panel>
  )
}
