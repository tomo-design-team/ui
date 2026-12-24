'use client'
import { useState } from 'react'
import { Badge, Button, Surface, Switch } from '@tomo-design/ui'
import { ShieldAlert, SquareTerminal, Play, X } from 'lucide-react'
import { Panel } from '../shared.js'

export interface PendingCommand {
  id: string
  command: string
  reason: string
  cwd: string
  outsideSandbox?: boolean
  risky?: boolean
  destructive?: boolean
  /** Only explicitly trusted, tokenized prefixes can be remembered. */
  safePrefix?: string
}
export interface AgentTerminalProps {
  commands?: PendingCommand[]
  title?: string
  onDecision?: (command: PendingCommand, run: boolean, rememberPrefix?: string) => void
  className?: string
}
const examples: PendingCommand[] = [
  {
    id: 'clean',
    command: 'rm -r ../preview-cache',
    reason: '清理工作区外的旧预览。此操作会永久删除缓存目录。',
    cwd: '~/workspace/charts',
    outsideSandbox: true,
    destructive: true,
  },
  {
    id: 'test',
    command: 'pnpm test usage',
    safePrefix: 'pnpm test',
    cwd: '~/workspace/charts',
    reason: '验证缺失采样和零值的显示。',
  },
  {
    id: 'diff',
    command: 'git diff --stat',
    safePrefix: 'git diff',
    cwd: '~/workspace/charts',
    reason: '汇总本次变更的文件和行数。',
  },
]
export function AgentTerminal({
  commands = examples,
  title = '终端审批',
  onDecision,
  className,
}: AgentTerminalProps) {
  const [history, setHistory] = useState<{ id: string; command: string; run: boolean; prefix?: string }[]>([])
  const [remember, setRemember] = useState<string>()
  const queue = commands.filter((c) => !history.some((h) => h.id === c.id)),
    current = queue[0]
  const prefix = current?.safePrefix?.trim()
  // The host classifies commands. Never persist a broad shell or arbitrary executable prefix.
  const trusted =
    prefix === 'pnpm test' || prefix === 'git diff' || prefix === 'git status' || prefix === 'pnpm typecheck'
  const canRemember =
    trusted &&
    !current.outsideSandbox &&
    !current.risky &&
    !current.destructive &&
    (current.command === prefix || current.command.startsWith(prefix + ' ')) &&
    /^[A-Za-z0-9_./-]+(?: [A-Za-z0-9_./-]+)*$/.test(current.command)
  function resolve(run: boolean) {
    const allowed = run && canRemember && remember === current.id ? prefix : undefined
    setHistory([...history, { id: current.id, command: current.command, run, prefix: allowed }])
    setRemember(undefined)
    onDecision?.(current, run, allowed)
  }
  return (
    <Panel
      title={title}
      className={className}
      extra={<Badge variant={queue.length ? 'warning' : 'success'}>{queue.length} 条待审批</Badge>}
    >
      {current ? (
        <>
          <Surface data-name="待执行命令" material="inset" className="grid gap-2 p-3">
            <span className="flex items-center gap-2 text-[.88em] text-fg-muted">
              <SquareTerminal xmlns={undefined} size={15} />
              {current.cwd}
            </span>
            <code className="whitespace-pre-wrap">
              <span className="text-select-text">$ </span>
              {current.command}
            </code>
          </Surface>
          {current.outsideSandbox || current.risky || current.destructive ? (
            <div
              data-name="命令风险提示"
              role="alert"
              className="flex items-start gap-2 rounded-panel bg-danger-soft p-3 text-danger-text"
            >
              <ShieldAlert xmlns={undefined} size={18} className="mt-0.5 shrink-0" />
              <div>
                <b>{current.outsideSandbox ? '超出 sandbox 范围' : '高风险命令'} · 仅限本次审批</b>
                <p>{current.reason}</p>
              </div>
            </div>
          ) : (
            <p className="text-fg-muted">{current.reason}</p>
          )}
          <div className="flex flex-wrap items-center gap-2" data-name="命令决策">
            <label className="mr-auto flex flex-wrap items-center gap-2 text-[.9em]">
              <Switch
                aria-label="对此前缀始终允许"
                disabled={!canRemember}
                checked={canRemember && remember === current.id}
                onCheckedChange={(v) => setRemember(v ? current.id : undefined)}
              />
              对此前缀始终允许{canRemember && <code className="text-select-text">{prefix}</code>}
            </label>
            <Button size="sm" variant="secondary" onClick={() => resolve(false)}>
              <X xmlns={undefined} size={14} />
              拒绝
            </Button>
            <Button
              size="sm"
              variant={
                current.outsideSandbox || current.risky || current.destructive ? 'destructive' : 'primary'
              }
              onClick={() => resolve(true)}
            >
              <Play xmlns={undefined} size={14} />
              运行
            </Button>
          </div>
          {queue.length > 1 && (
            <div
              data-name="后续命令"
              className="grid gap-2 border-t border-border-soft pt-3 text-[.9em] text-fg-muted"
            >
              {queue.slice(1).map((c, i) => (
                <code key={c.id}>
                  #{i + 2}　{c.command}
                </code>
              ))}
            </div>
          )}
        </>
      ) : (
        <p role="status">已全部处理</p>
      )}
      <div aria-live="polite" data-name="审批记录" className="grid gap-1 empty:hidden">
        {history.map((h) => (
          <div key={h.id} className="flex flex-wrap items-center gap-2">
            <Badge variant={h.run ? 'success' : 'default'}>{h.run ? '已允许运行' : '已拒绝'}</Badge>
            <code>{h.command}</code>
            {h.prefix && <small>已允许前缀 {h.prefix}</small>}
          </div>
        ))}
      </div>
    </Panel>
  )
}
