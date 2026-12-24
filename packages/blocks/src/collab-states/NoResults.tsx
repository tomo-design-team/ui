'use client'
import { useState } from 'react'
import { Badge, Button, EmptyState, Surface, cn } from '@tomo-design/ui'
import { ArrowUpLeft, SearchX, X } from 'lucide-react'
import { interactive } from '../shared.js'

export interface NoResultsProps {
  query?: string
  initialFilters?: string[]
  suggestions?: string[]
  onSearch?: (query: string, filters: string[]) => void
  className?: string
}
export function NoResults({
  query = '城市漫游 终版',
  initialFilters = ['仅我的项目', '最近 7 天', '画板'],
  suggestions = ['城市漫游 · 评审稿', '城市漫游 · 路线详情', '城市指南 · 终版'],
  onSearch,
  className,
}: NoResultsProps) {
  const [filters, setFilters] = useState(initialFilters)
  const [picked, pick] = useState('')
  function change(next: string[]) {
    setFilters(next)
    onSearch?.(query, next)
  }
  return (
    <Surface
      className={cn('grid min-w-0 gap-4 p-5 text-fg [overflow-wrap:anywhere]', className)}
      data-name="搜索空状态"
    >
      <EmptyState
        icon={<SearchX size={30} />}
        className="p-2"
        title={picked ? '已选择「' + picked + '」' : query ? '没有找到「' + query + '」' : '没有匹配的结果'}
        description={
          picked
            ? '已切换搜索词'
            : filters.length
              ? '尝试移除筛选条件，或选择相近的项目。'
              : '试试更短的关键词。'
        }
      >
        {picked ? (
          <Button
            size="sm"
            variant="link"
            onClick={() => {
              pick('')
              onSearch?.(query, filters)
            }}
          >
            返回原搜索
          </Button>
        ) : (
          filters.length > 0 && (
            <div data-name="生效中的筛选" className="mt-2 flex flex-wrap items-center justify-center gap-2">
              {filters.map((f, i) => (
                <button
                  key={i}
                  type="button"
                  aria-label={'移除 ' + f}
                  className={cn(interactive, 'rounded-full')}
                  onClick={() => change(filters.filter((_, n) => n !== i))}
                >
                  <Badge className="px-2.5 py-1">
                    {f}
                    <X size={13} />
                  </Badge>
                </button>
              ))}
              <Button size="sm" variant="link" onClick={() => change([])}>
                清空全部筛选
              </Button>
            </div>
          )
        )}
      </EmptyState>
      {!picked && suggestions.length > 0 && (
        <div className="grid gap-1 border-t border-border-soft pt-3" data-name="相近项目">
          <h4 className="px-2 text-[.88em] font-medium text-fg-muted">你可能在找</h4>
          {suggestions.map((s, i) => (
            <button
              key={i}
              type="button"
              className={cn(interactive, 'flex items-center justify-between gap-2 p-2 text-left')}
              onClick={() => {
                pick(s)
                onSearch?.(s, [])
              }}
            >
              {s}
              <ArrowUpLeft size={15} className="shrink-0 text-fg-muted" />
            </button>
          ))}
        </div>
      )}
    </Surface>
  )
}
