'use client'
import { useState } from 'react'
import { Badge, Button, Surface, cn } from '@tomo-design/ui'
import { Check, FileCode2, Lightbulb, Undo2, X } from 'lucide-react'
import { Panel, interactive } from '../shared.js'

export interface ReviewHunk {
  id: string
  header: string
  rationale: string
  lines: string[]
}
export interface ReviewFile {
  path: string
  hunks: ReviewHunk[]
}
type Decision = 'accept' | 'reject'
export interface ChangesetReviewProps {
  files?: ReviewFile[]
  title?: string
  onDecision?: (path: string, id: string, decision: Decision | null) => void
  className?: string
}
const examples: ReviewFile[] = [
  {
    path: 'src/usage.ts',
    hunks: [
      {
        id: 'type',
        header: '@@ −8,2 +8,2 @@ UsageDay',
        rationale: '接口用 null 表示采样缺失，类型需要保留这个状态。',
        lines: ['   date: string', '-  writeMb: number', '+  writeMb: number | null'],
      },
      {
        id: 'map',
        header: '@@ −32 +32 @@ toPoint',
        rationale: '保留真实的 0，避免把断点画成用量骤降。',
        lines: ['-return row.writeMb ?? 0', '+return row.writeMb'],
      },
    ],
  },
  {
    path: 'src/usage.test.ts',
    hunks: [
      {
        id: 'test',
        header: '@@ −48 +48,2 @@ toPoint',
        rationale: '分别覆盖零值和缺失值，防止两者再次混淆。',
        lines: [' expect(toPoint(zero)).toBe(0)', '+expect(toPoint(missing)).toBeNull()'],
      },
    ],
  },
]
function hunkKey(file: ReviewFile, hunk: ReviewHunk) {
  return JSON.stringify([file.path, hunk.id, hunk.header, hunk.lines])
}
export function ChangesetReview({
  files = examples,
  title = '审阅变更',
  onDecision,
  className,
}: ChangesetReviewProps) {
  const [path, setPath] = useState(files[0]?.path),
    [decisions, setDecisions] = useState(new Map<string, Decision>())
  const active = files.find((f) => f.path === path) ?? files[0]
  const remaining = (f: ReviewFile) => f.hunks.filter((h) => !decisions.has(hunkKey(f, h))).length
  const count = files.reduce((n, f) => n + remaining(f), 0)
  function decide(h: ReviewHunk, value: Decision | null) {
    const next = new Map(decisions)
    const key = hunkKey(active, h)
    if (value) next.set(key, value)
    else next.delete(key)
    setDecisions(next)
    onDecision?.(active.path, h.id, value)
  }
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <Badge role="status" variant={count ? 'accent' : 'success'}>
          {count ? '剩余 ' + count + ' 处' : '已全部审阅'}
        </Badge>
      }
    >
      <nav data-name="变更文件" aria-label="选择变更文件" className="flex flex-wrap gap-1.5">
        {files.map((f) => (
          <button
            type="button"
            key={f.path}
            aria-pressed={active === f}
            className={cn(
              interactive,
              'flex items-center gap-2 px-2.5 py-1.5',
              active === f ? 'bg-select-soft text-select-text' : 'text-fg-muted',
            )}
            onClick={() => setPath(f.path)}
          >
            <FileCode2 xmlns={undefined} size={15} />
            <code>{f.path}</code>
            <small>{remaining(f) || '✓'}</small>
          </button>
        ))}
      </nav>
      {active?.hunks.map((h) => {
        const decision = decisions.get(hunkKey(active, h))
        return (
          <Surface
            material="inset"
            key={h.id}
            data-name={active.path + ' · ' + h.header}
            className="min-w-0 overflow-hidden"
          >
            <div className="flex flex-wrap items-center gap-2 px-3 py-2">
              <code className="mr-auto text-[.88em] text-fg-muted">{h.header}</code>
              {decision ? (
                <>
                  <Badge variant={decision === 'accept' ? 'success' : 'danger'}>
                    {decision === 'accept' ? '已接受' : '已拒绝'}
                  </Badge>
                  <Button size="sm" variant="ghost" onClick={() => decide(h, null)}>
                    <Undo2 xmlns={undefined} size={14} />
                    撤销
                  </Button>
                </>
              ) : (
                <>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger-text"
                    onClick={() => decide(h, 'reject')}
                  >
                    <X xmlns={undefined} size={14} />
                    拒绝
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => decide(h, 'accept')}>
                    <Check xmlns={undefined} size={14} />
                    接受
                  </Button>
                </>
              )}
            </div>
            {!decision && (
              <>
                <div data-name="代码差异" className="overflow-x-auto text-[.92em] leading-6">
                  <div className="min-w-max">
                    {h.lines.map((line, i) => (
                      <pre
                        key={i}
                        className={cn(
                          'px-3',
                          line.startsWith('+')
                            ? 'bg-success-soft text-success-text'
                            : line.startsWith('-')
                              ? 'bg-danger-soft text-danger-text'
                              : 'text-fg-muted',
                        )}
                      >
                        {line}
                      </pre>
                    ))}
                  </div>
                </div>
                <p
                  className="flex items-start gap-2 p-3 text-[.92em] text-fg-muted"
                  data-name="Agent 修改原因"
                >
                  <Lightbulb xmlns={undefined} size={15} className="mt-0.5 shrink-0 text-select-text" />
                  {h.rationale}
                </p>
              </>
            )}
          </Surface>
        )
      })}
      {!active?.hunks.length && <p className="text-fg-muted">没有待审阅的变更</p>}
    </Panel>
  )
}
