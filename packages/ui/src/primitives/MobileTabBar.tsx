'use client'
import { useTomoLocale } from '../provider/locale.js'
import { useState, type ReactNode } from 'react'
import { cn, focus } from '../utils/cn.js'

export interface MobileTabItem {
  key: string
  label: string
  icon?: ReactNode
  disabled?: boolean
}

export interface MobileTabBarProps {
  items: readonly MobileTabItem[]
  activeKey?: string
  defaultActiveKey?: string
  onNavigate?: (key: string) => void
  label?: string
  className?: string
}

// Page navigation, not a tablist. Leave positioning to the host so a bar can
// live inside a split pane, a design frame, or a full-screen app.
export function MobileTabBar({
  items,
  activeKey,
  defaultActiveKey,
  onNavigate,
  label,
  className,
}: MobileTabBarProps) {
  const { t } = useTomoLocale()
  const [local, setLocal] = useState(defaultActiveKey)
  if (!items.length) return null
  const selected = activeKey ?? (
    items.some((item) => item.key === local && !item.disabled)
      ? local
      : items.find((item) => !item.disabled)?.key
  )
  return (
    <nav
      data-name="Mobile Tab Bar"
      data-material="floating"
      aria-label={label ?? t('移动导航', 'Mobile navigation')}
      className={cn(
        'tomo-surface-floating flex min-w-0 shrink-0 items-stretch gap-0.5 overflow-x-auto p-1.5',
        'pb-[calc(0.375rem+env(safe-area-inset-bottom,0px))]',
        className,
      )}
    >
      {items.map(({ key, icon, label, disabled }) => (
        <button
          key={key}
          type="button"
          data-name={label}
          title={label}
          aria-label={label}
          aria-current={key === selected ? 'page' : undefined}
          disabled={disabled}
          className={cn(
            focus,
            'flex min-h-[48px] min-w-[44px] flex-1 cursor-pointer flex-col items-center justify-center gap-1 rounded-item px-0.5 py-1 text-[.8em] font-medium text-fg-muted',
            'transition-colors duration-(--motion-swap) aria-[current=page]:bg-select-soft aria-[current=page]:text-select-text',
          )}
          onClick={() => {
            if (activeKey === undefined) setLocal(key)
            onNavigate?.(key)
          }}
        >
          {icon && <span className="shrink-0" aria-hidden="true">{icon}</span>}
          <span className="max-w-full truncate">{label}</span>
        </button>
      ))}
    </nav>
  )
}
