'use client'
import { useState } from 'react'
import { Badge, Button, SegmentedControl, Switch } from '@tomo-design/ui'
import { BookOpen, FilePenLine, Send, ShieldCheck } from 'lucide-react'
import { Panel, Mark } from '../shared.js'

const groups = { 读取: BookOpen, 写入: FilePenLine, 发送: Send }
const expiries = ['1 小时', '1 天', '7 天', '撤销前']
export interface AgentScope {
  id: string
  group: keyof typeof groups
  label: string
  sensitive?: boolean
  allowed?: boolean
}
export interface AgentPermissionsProps {
  title?: string
  agent?: string
  scopes?: AgentScope[]
  onAllow?: (ids: string[], expiry: string) => void
  onDeny?: () => void
  className?: string
}
const examples: AgentScope[] = [
  { id: 'source', group: '读取', label: '浏览当前项目文件', allowed: true },
  { id: 'logs', group: '读取', label: '查看测试日志', allowed: true },
  { id: 'edit', group: '写入', label: '修改工作区源码', allowed: true },
  { id: 'delete', group: '写入', label: '删除文件', sensitive: true },
  { id: 'pr', group: '发送', label: '创建远程 PR', sensitive: true },
]
export function AgentPermissions({
  title = 'Agent 权限',
  agent = 'Codex CLI',
  scopes = examples,
  onAllow,
  onDeny,
  className,
}: AgentPermissionsProps) {
  const [overrides, setOverrides] = useState<Record<string, boolean>>({}),
    [expiry, setExpiry] = useState(expiries[0]),
    [result, setResult] = useState('')
  const enabled = (s: AgentScope) =>
    result !== '已拒绝' && (Object.hasOwn(overrides, s.id) ? overrides[s.id] : (s.allowed ?? false))
  const ids = scopes.filter(enabled).map((s) => s.id)
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <Badge role="status" variant="accent">
          已允许 {ids.length} / {scopes.length} 项
        </Badge>
      }
    >
      <div className="flex items-center gap-2">
        <Mark name={agent} />
        <b>{agent}</b>
        <span className="text-fg-muted">请求以下权限</span>
      </div>
      {Object.entries(groups).map(([group, Icon]) => {
        const items = scopes.filter((s) => s.group === group)
        return (
          items.length > 0 && (
            <section
              key={group}
              data-name={group + '权限'}
              className="grid gap-2.5 border-t border-border-soft pt-3"
            >
              <h4 className="flex items-center gap-2 text-[.88em] font-semibold text-fg-muted">
                <Icon xmlns={undefined} size={14} />
                {group}
              </h4>
              {items.map((s) => (
                <div key={s.id} data-name={s.label} className="flex items-center gap-2">
                  <span className="mr-auto">{s.label}</span>
                  {s.sensitive && <Badge variant="warning">每次需审批</Badge>}
                  <Switch
                    aria-label={s.label}
                    checked={enabled(s)}
                    disabled={!!result}
                    onCheckedChange={(v) => setOverrides({ ...overrides, [s.id]: v })}
                  />
                </div>
              ))}
            </section>
          )
        )
      })}
      {result ? (
        <p data-name="授权结果" role="status" className="rounded-panel bg-subtle p-3">
          {result}
        </p>
      ) : (
        <>
          <div
            data-name="授权期限"
            className="flex flex-wrap items-center justify-between gap-2 border-t border-border-soft pt-3"
          >
            <b>有效期</b>
            <SegmentedControl
              className="max-w-full flex-wrap text-[.9em]"
              label="有效期"
              options={expiries}
              value={expiry}
              onValueChange={setExpiry}
            />
          </div>
          <footer className="flex justify-end gap-2">
            <Button
              variant="secondary"
              onClick={() => {
                setResult('已拒绝')
                onDeny?.()
              }}
            >
              拒绝
            </Button>
            <Button
              disabled={!ids.length}
              onClick={() => {
                setResult('已授权 · ' + expiry)
                onAllow?.(ids, expiry)
              }}
            >
              <ShieldCheck xmlns={undefined} size={15} />
              允许
            </Button>
          </footer>
        </>
      )}
    </Panel>
  )
}
