'use client'
import { useState } from 'react'
import { Button, CodeBlock, Surface, cn } from '@tomo-design/ui'
import { ChevronDown, CircleCheck, CloudOff, RotateCw } from 'lucide-react'

export interface LoadErrorProps {
  section?: string
  cause?: string
  diagnostic?: Record<string, unknown>
  onRetry?: () => void | Promise<void>
  className?: string
}
export function LoadError({
  section = '版本历史',
  cause = '连接超时，暂时无法获取最新版本。请检查网络后重试。',
  diagnostic = { code: 'SYNC_TIMEOUT', operation: 'versions.list', requestId: 'demo-2412', timeoutMs: 10000 },
  onRetry,
  className,
}: LoadErrorProps) {
  const [state, setState] = useState<'error' | 'retrying' | 'ready'>('error')
  const [expanded, setExpanded] = useState(false)
  async function retry() {
    setState('retrying')
    try {
      if (onRetry) await onRetry()
      else await new Promise((resolve) => setTimeout(resolve, 900))
      setState('ready')
    } catch {
      setState('error')
    }
  }
  return (
    <Surface
      className={cn('grid min-w-0 gap-3 p-5 text-fg [overflow-wrap:anywhere]', className)}
      data-name="区块加载错误"
    >
      {state === 'ready' ? (
        <div role="status" className="flex items-center gap-2 text-success-text">
          <CircleCheck size={19} />
          {section}已重新加载
        </div>
      ) : (
        <>
          <div className="flex flex-wrap items-center gap-4" data-name="加载失败原因">
            <span className="grid size-11 place-items-center rounded-panel bg-danger-soft text-danger-text">
              <CloudOff size={23} />
            </span>
            <div className="min-w-0 flex-1 basis-52" role="alert">
              <h3 className="font-semibold">无法加载{section}</h3>
              <p className="mt-1 text-[.94em] text-fg-muted">{cause}</p>
            </div>
            <Button variant="secondary" loading={state === 'retrying'} onClick={retry}>
              {state === 'retrying' ? (
                '正在重试…'
              ) : (
                <>
                  <RotateCw size={15} />
                  重试
                </>
              )}
            </Button>
          </div>
          <div className="min-w-0 border-t border-border-soft pt-2">
            <Button variant="ghost" size="sm" aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
              <ChevronDown className={expanded ? 'rotate-180' : ''} size={15} />
              诊断详情
            </Button>
            {expanded && (
              <CodeBlock
                data-name="诊断 JSON"
                className="mt-2 text-[.9em]"
                code={JSON.stringify(diagnostic, null, 2)}
                language="JSON"
              />
            )}
          </div>
        </>
      )}
    </Surface>
  )
}
