'use client'
import { useState } from 'react'
import { Badge, Button, CopyButton, Input, Surface, Table } from '@tomo-design/ui'
import { KeyRound, Plus, ShieldAlert } from 'lucide-react'
import { Panel } from '../shared.js'

interface KeyRow {
  id: string
  name: string
  calls: number
  revoked?: boolean
}
export interface ApiKeysProps {
  initialKeys?: KeyRow[]
  onCreate?: (name: string) => void
  onRevoke?: (id: string) => void
  className?: string
}
const samples: KeyRow[] = [
  { id: 'demo-1', name: '设计站 · 预览构建', calls: 12480 },
  { id: 'demo-2', name: 'MCP 本地调试', calls: 867 },
  { id: 'demo-3', name: '归档任务', calls: 42, revoked: true },
]
export function ApiKeys({ initialKeys = samples, onCreate, onRevoke, className }: ApiKeysProps) {
  const [rows, setRows] = useState(initialKeys)
  const [name, setName] = useState('')
  const [reveal, setReveal] = useState<KeyRow>()
  const [confirm, setConfirm] = useState<string>()
  const title = name.trim()
  const duplicate = rows.some((row) => !row.revoked && row.name.toLowerCase() === title.toLowerCase())
  const placeholder = 'tm_demo_••••'
  function create() {
    if (!title || duplicate || reveal) return
    let n = rows.length + 1
    while (rows.some((row) => row.id === 'demo-' + n)) n++
    const row = { id: 'demo-' + n, name: title, calls: 0 }
    setRows([row, ...rows])
    setReveal(row)
    setConfirm(undefined)
    setName('')
    onCreate?.(title)
  }
  return (
    <Panel
      title="API Key 管理"
      className={className}
      extra={<Badge variant="accent">{rows.filter((r) => !r.revoked).length} 个有效</Badge>}
    >
      {reveal ? (
        <Surface material="inset" data-name="一次性展示" className="grid gap-2 p-3" role="status">
          <div className="flex items-start gap-2 text-warning-text">
            <ShieldAlert size={17} className="mt-0.5 shrink-0" />
            <span>「{reveal.name}」仅展示一次，请立即复制。演示密钥无法用于鉴权。</span>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <code className="select-all">{placeholder + '_' + reveal.id}</code>
            <CopyButton size="sm" text={placeholder + '_' + reveal.id} />
            <Button variant="secondary" size="sm" className="ml-auto" onClick={() => setReveal(undefined)}>
              完成并隐藏
            </Button>
          </div>
        </Surface>
      ) : (
        <form
          data-name="创建命名密钥"
          className="flex flex-wrap items-center gap-2"
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
        >
          <Input
            className="min-w-0 flex-1 basis-44"
            aria-label="密钥名称"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={48}
            placeholder="密钥名称，如自动化测试"
            aria-invalid={duplicate}
          />
          <Button type="submit" disabled={!title || duplicate}>
            <Plus size={16} />
            创建密钥
          </Button>
          {duplicate && (
            <span className="w-full text-[.9em] text-danger-text" role="alert">
              已存在同名密钥，请换个名称。
            </span>
          )}
        </form>
      )}
      <Table
        data-name="API Key 列表"
        aria-label="API Key 列表"
        headers={['名称', '本月调用', '状态', '操作']}
        className="text-[.94em] [&_th]:whitespace-nowrap"
      >
        <tbody>
          {rows.map((row) => (
            <tr key={row.id} data-name={row.name}>
              <td>
                <div className="flex min-w-32 items-center gap-2 font-medium">
                  <KeyRound size={15} className="shrink-0 text-fg-muted" />
                  {row.name}
                </div>
                <code className="ml-6 text-[.86em] text-fg-muted">{placeholder}</code>
              </td>
              <td className="tabular-nums">{row.calls.toLocaleString('en-US')}</td>
              <td>
                <Badge className="whitespace-nowrap" variant={row.revoked ? 'default' : 'success'}>
                  {row.revoked ? '已撤销' : '有效'}
                </Badge>
              </td>
              <td>
                {row.revoked ? (
                  '—'
                ) : confirm === row.id ? (
                  <div className="grid min-w-32 gap-1" data-name="撤销确认">
                    <span className="text-[.88em] text-danger-text">撤销后将立即失效</span>
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => {
                          setRows(rows.map((r) => (r.id === row.id ? { ...r, revoked: true } : r)))
                          if (reveal === row) setReveal(undefined)
                          setConfirm(undefined)
                          onRevoke?.(row.id)
                        }}
                      >
                        确认撤销
                      </Button>
                      <Button size="sm" variant="ghost" onClick={() => setConfirm(undefined)}>
                        取消
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger-text"
                    onClick={() => setConfirm(row.id)}
                  >
                    撤销
                  </Button>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
      {!rows.length && <p className="text-center text-fg-muted">尚未创建密钥</p>}
    </Panel>
  )
}
