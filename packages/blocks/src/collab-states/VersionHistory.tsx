'use client'
import { useState } from 'react'
import { Badge, Button, Surface, Switch, Toast, cn } from '@tomo-design/ui'
import { Bookmark, GitCompare, RotateCcw, Undo2 } from 'lucide-react'
import { Panel, interactive } from '../shared.js'

interface Version {
  id: string
  day: string
  time: string
  author: string
  summary: string
  snapshot?: string
  frames: number
  layers: number
}
export interface VersionHistoryProps {
  documentName?: string
  versions?: Version[]
  onRestore?: (id: string) => void
  onUndo?: (id: string) => void
  className?: string
}
const history: Version[] = [
  {
    id: 'v24',
    day: '今天',
    time: '15:08',
    author: '乔安',
    summary: '补充路线总长与步行时间',
    frames: 8,
    layers: 132,
  },
  {
    id: 'v23',
    day: '今天',
    time: '11:42',
    author: '林一',
    summary: '更新封面插画，统一标题间距',
    snapshot: '评审稿',
    frames: 8,
    layers: 128,
  },
  {
    id: 'v22',
    day: '昨天',
    time: '18:20',
    author: '沈舟',
    summary: '增加两张移动端画板',
    frames: 8,
    layers: 110,
  },
  {
    id: 'v21',
    day: '昨天',
    time: '10:15',
    author: '乔安',
    summary: '整理路线详情页和图标',
    snapshot: '初稿',
    frames: 6,
    layers: 92,
  },
]
function delta(n: number) {
  return n > 0 ? '+' + n : String(n)
}
export function VersionHistory({
  documentName = '城市漫游.tomo',
  versions = history,
  onRestore,
  onUndo,
  className,
}: VersionHistoryProps) {
  const [current, setCurrent] = useState(versions[0]?.id)
  const [selected, select] = useState(versions[1]?.id)
  const [previous, setPrevious] = useState<string>()
  const [compare, setCompare] = useState(false)
  const [confirm, setConfirm] = useState(false)
  const head = versions.find((v) => v.id === current) ?? versions[0]
  const choice = versions.find((v) => v.id === selected) ?? head
  return (
    <Panel
      title="版本历史"
      className={className}
      extra={
        <label className="flex items-center gap-2 text-[.9em]">
          <GitCompare size={15} />
          对比当前版本
          <Switch checked={compare} onCheckedChange={setCompare} />
        </label>
      }
    >
      <div className="text-fg-muted">
        {documentName} · {versions.length} 个版本
      </div>
      {Array.from(new Set(versions.map((v) => v.day)), (day) => (
        <section key={day} data-name={day + '的版本'}>
          <h4 className="mb-1 text-[.86em] font-semibold text-fg-muted">{day}</h4>
          {versions
            .filter((v) => v.day === day)
            .map((v) => (
              <button
                key={v.id}
                type="button"
                className={cn(
                  interactive,
                  'flex w-full items-start gap-3 px-3 py-2 text-left',
                  choice === v && 'bg-select-soft hover:bg-select-soft',
                )}
                aria-pressed={choice === v}
                onClick={() => {
                  select(v.id)
                  setConfirm(false)
                }}
              >
                <span
                  className={cn(
                    'mt-2 size-2 shrink-0 rounded-full',
                    head === v ? 'bg-success' : choice === v ? 'bg-select' : 'bg-track-strong',
                  )}
                />
                <span className="grid gap-1">
                  <span className="flex flex-wrap items-center gap-2">
                    <b className="tabular-nums">{v.time}</b>
                    {v.author}
                    {v.snapshot && (
                      <Badge variant="accent">
                        <Bookmark size={12} />
                        {v.snapshot}
                      </Badge>
                    )}
                    {head === v && <Badge variant="success">当前版本</Badge>}
                  </span>
                  <span className="text-[.92em] text-fg-muted">{v.summary}</span>
                </span>
              </button>
            ))}
        </section>
      ))}
      {choice && (
        <Surface material="inset" data-name="版本操作" className="grid gap-3 p-3">
          {compare && (
            <div data-name="差异摘要" className="flex flex-wrap gap-3 text-[.9em] tabular-nums">
              <span className="text-fg-muted">
                {head.id} → {choice.id}
              </span>
              <span>画板 {delta(choice.frames - head.frames)}</span>
              <span>图层 {delta(choice.layers - head.layers)}</span>
            </div>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-auto">
              {confirm ? '确认恢复到 ' : ''}
              {choice.day} {choice.time} · {choice.id}
              {confirm ? '？' : ''}
            </span>
            {confirm && (
              <Button size="sm" variant="ghost" onClick={() => setConfirm(false)}>
                取消
              </Button>
            )}
            <Button
              size="sm"
              disabled={choice === head}
              onClick={() => {
                if (!confirm) {
                  setConfirm(true)
                  return
                }
                setPrevious(head.id)
                setCurrent(choice.id)
                setConfirm(false)
                onRestore?.(choice.id)
              }}
            >
              <RotateCcw size={14} />
              {confirm ? '确认恢复' : '恢复此版本'}
            </Button>
          </div>
        </Surface>
      )}
      {previous && (
        <Toast data-name="恢复通知" onClose={() => setPrevious(undefined)}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            已恢复至 {head?.id}
            <Button
              variant="link"
              size="sm"
              onClick={() => {
                setCurrent(previous)
                onUndo?.(previous)
                setPrevious(undefined)
                setConfirm(false)
              }}
            >
              <Undo2 size={14} />
              撤销
            </Button>
          </div>
        </Toast>
      )}
    </Panel>
  )
}
