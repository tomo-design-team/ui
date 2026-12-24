'use client'
import { useState } from 'react'
import { Badge, Button, Checkbox, Surface, Select, EmptyState } from '@tomo-design/ui'
import { ShieldCheck, FolderOpen, FilePenLine } from 'lucide-react'
import type { AuthPermissionsCardProps } from './index.js'
import { Panel, Mark, toggle } from './shared.js'
export function AuthPermissionsCard({
  grants: controlled,
  mode = 'oauth',
  clientName = 'OpenCode',
  accountName = '林溪',
  spaces = ['个人空间', '产品设计', '品牌资产'],
  onAuthorize,
  onRevoke,
  className,
}: AuthPermissionsCardProps) {
  const [space, setSpace] = useState(spaces[0]),
    [local, setGrants] = useState(
      ['Codex CLI', 'Claude Code', 'VS Code'].map((client, i) => ({
        client,
        space: spaces[i % spaces.length] ?? '个人空间',
      })),
    ),
    [selected, setSelected] = useState<string[]>([]),
    [failed, setFailed] = useState<string[]>([]),
    [message, setMessage] = useState('')
  const grants = controlled ?? local
  const active = spaces.includes(space) ? space : spaces[0]
  function revoke(names: string[], retry = false) {
    const errors = !retry && names.length > 1 ? [names[names.length - 1]] : []
    const removed = names.filter((n) => !errors.includes(n))
    setGrants(grants.filter((g) => !removed.includes(g.client)))
    setFailed([...failed.filter((n) => !names.includes(n)), ...errors])
    setSelected([])
    setMessage('已撤销 ' + removed.length + ' 项授权')
    onRevoke?.(removed)
  }
  return (
    <Panel
      title="授权管理"
      className={className}
      extra={
        <Badge variant="accent">
          <ShieldCheck size={14} />
          {mode === 'oauth' ? 'OAuth' : 'API Token'}
        </Badge>
      }
    >
      <Surface data-name="授权范围" material="inset" className="grid gap-3 p-4">
        <div className="flex items-center gap-2.5">
          <Mark name={clientName} />
          <div>
            <strong>{clientName}</strong> 请求访问
            <p className="text-[.9em] text-fg-muted">以 {accountName} 的身份授权一个空间</p>
          </div>
        </div>
        <Select
          label="授权空间"
          options={spaces}
          value={active ?? null}
          disabled={!spaces.length}
          onValueChange={(v) => {
            if (v) setSpace(v)
          }}
        />
        <p className="flex items-center gap-2 text-fg-muted">
          <FolderOpen size={16} />
          列出目录并读取文件
        </p>
        <p className="flex items-center gap-2 text-fg-muted">
          <FilePenLine size={16} />
          新建和更新文件，不含删除权限
        </p>
        <Button
          data-name="允许访问"
          disabled={!active}
          onClick={() => {
            setGrants([
              { client: clientName, space: active },
              ...grants.filter((g) => g.client !== clientName),
            ])
            setSelected([])
            setFailed(failed.filter((n) => n !== clientName))
            setMessage(clientName + ' 已授权连接 · ' + active)
            onAuthorize?.(active)
          }}
        >
          允许访问
        </Button>
      </Surface>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <b>已连接应用 · {grants.length}</b>
        <Button
          data-name="批量撤销"
          variant="secondary"
          className="text-danger-text"
          size="sm"
          disabled={!selected.length}
          onClick={() => revoke(selected)}
        >
          撤销所选 ({selected.length})
        </Button>
      </div>
      {grants.map((g) => (
        <label
          key={g.client}
          data-name={g.client + ' · 授权'}
          className="flex cursor-pointer items-center gap-2"
        >
          <Checkbox
            aria-label={'选择 ' + g.client}
            checked={selected.includes(g.client)}
            onCheckedChange={() => setSelected(toggle(selected, g.client))}
          />
          <Mark name={g.client} />
          <span className="flex-1 font-medium">{g.client}</span>
          <Badge>{g.space}</Badge>
        </label>
      ))}
      {!grants.length && <EmptyState title="尚无已授权的应用" />}
      {message && (
        <p role="status" className="text-success-text">
          {message}
        </p>
      )}
      {!!failed.length && (
        <div role="alert" className="grid gap-2 rounded-panel bg-warning-soft p-3 text-warning-text">
          {failed.join('、')} 撤销超时，仍有访问权限。
          <Button variant="secondary" onClick={() => revoke(failed, true)}>
            仅重试失败项
          </Button>
        </div>
      )}
    </Panel>
  )
}
