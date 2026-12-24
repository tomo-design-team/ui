'use client'
import { useState } from 'react'
import { Badge, Progress, cn } from '@tomo-design/ui'
import { ChevronDown, ChevronRight, GitFork } from 'lucide-react'
import { interactive, Panel } from '../shared.js'
import { clock, useElapsed } from './indicators.js'

export interface AgentNode {
  id: string
  name: string
  task: string
  status: 'running' | 'done' | 'waiting' | 'error'
  progress: number
  elapsed: number
  result?: string
  children?: AgentNode[]
}
export interface SubagentTreeProps {
  root?: AgentNode
  title?: string
  className?: string
}
const example: AgentNode = {
  id: 'root',
  name: 'Orchestrator',
  task: '修复用量图断点',
  status: 'running',
  progress: 68,
  elapsed: 156,
  children: [
    {
      id: 'research',
      name: 'Explorer',
      task: '定位缺失数据来源',
      status: 'done',
      progress: 100,
      elapsed: 32,
      result: '找到 2 处把 null 转成 0 的逻辑。',
    },
    {
      id: 'ui',
      name: 'Builder',
      task: '更新图表组件',
      status: 'running',
      progress: 75,
      elapsed: 119,
      children: [
        {
          id: 'line',
          name: 'Renderer',
          task: '拆分连续数据段',
          status: 'done',
          progress: 100,
          elapsed: 46,
          result: '已保留零值，断开缺失区间。',
        },
        {
          id: 'hover',
          name: 'Interaction',
          task: '校准悬停提示',
          status: 'running',
          progress: 52,
          elapsed: 41,
        },
      ],
    },
    {
      id: 'qa',
      name: 'Verifier',
      task: '回归 3 种外观',
      status: 'waiting',
      progress: 0,
      elapsed: 0,
      result: '等待 Builder 完成。',
    },
  ],
}
const states = {
  running: ['运行中', 'bg-select'],
  done: ['已完成', 'bg-success'],
  waiting: ['等待中', 'bg-track-strong'],
  error: ['失败', 'bg-danger'],
} as const
function Branch({ node, tick }: { node: AgentNode; tick: number }) {
  const [open, setOpen] = useState(true)
  const [status, color] = states[node.status]
  const children = node.children ?? []
  const Chevron = open ? ChevronDown : ChevronRight
  const label = (
    <>
      <span className={cn('size-2 rounded-full', color)} />
      <strong>{node.name}</strong>
      <span className="text-fg-muted">{node.task}</span>
    </>
  )
  return (
    <div data-name={node.name + ' · ' + node.task} className="min-w-0">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-2">
        {children.length ? (
          <button
            type="button"
            className={cn(interactive, 'flex flex-wrap items-center gap-2 text-left')}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            <Chevron xmlns={undefined} size={15} />
            {label}
          </button>
        ) : (
          <div className="flex flex-wrap items-center gap-2">{label}</div>
        )}
        <div className="ml-auto flex items-center gap-2 text-[.88em] text-fg-muted tabular-nums">
          <span>{status}</span>
          <Progress className="w-16" label={node.name + ' 任务进度'} value={node.progress} />
          <time>{clock(node.elapsed + (node.status === 'running' ? tick : 0))}</time>
        </div>
      </div>
      {node.result && (
        <p data-name="执行结果" className="ml-4 pb-1 text-[.9em] text-fg-muted">
          {node.result}
        </p>
      )}
      {open && !!children.length && (
        <ul className="ml-2">
          {children.map((child, index) => (
            <li key={child.id} className="relative pl-6">
              <span
                aria-hidden="true"
                className="absolute top-0 left-0 h-5 w-4 rounded-bl-lg border-b border-l border-track-strong"
              />
              {index < children.length - 1 && (
                <span aria-hidden="true" className="absolute top-5 bottom-0 left-0 w-px bg-track-strong" />
              )}
              <Branch node={child} tick={tick} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
export function SubagentTree({ root = example, title = '协作任务树', className }: SubagentTreeProps) {
  const tick = useElapsed(root.status === 'running')
  return (
    <Panel
      title={title}
      className={className}
      extra={
        <Badge variant="accent">
          <GitFork xmlns={undefined} size={14} />
          {root.progress}%
        </Badge>
      }
    >
      <Branch node={root} tick={tick} />
    </Panel>
  )
}
