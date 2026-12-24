'use client'
import { useTomoLocale } from '../provider/locale.js'
import type { ReactNode, ComponentProps } from 'react'
import { Toast as T } from '@base-ui/react/toast'
import { X } from 'lucide-react'
import { usePortalContainer } from '../provider/portal.js'
import { cn, focus } from '../utils/cn.js'

export const ToastProvider = T.Provider
export function useToast() {
  const manager = T.useToastManager()
  return { ...manager, toast: manager.add, dismiss: manager.close }
}
const base = 'tomo-surface-floating flex items-start gap-3 p-4 text-foreground'
export function Toast({
  title,
  description,
  className,
  children,
  onClose,
  ...props
}: Omit<ComponentProps<'div'>, 'title'> & {
  title?: ReactNode
  description?: ReactNode
  onClose?: () => void
}) {
  const { t } = useTomoLocale()
  return (
    <div data-name="Toast" role="status" className={cn(base, className)} {...props}>
      <div className="min-w-0 flex-1">
        {title && <strong className="block font-medium">{title}</strong>}
        {description && <div className="text-muted-foreground">{description}</div>}
        {children}
      </div>
      {onClose && (
        <button type="button" aria-label={t('关闭通知', 'Dismiss notification')} className={focus} onClick={onClose}>
          <X size={16} />
        </button>
      )}
    </div>
  )
}
export function Toaster({ className }: { className?: string }) {
  const { t } = useTomoLocale()
  const { toasts } = useToast()
  const container = usePortalContainer()
  return (
    <T.Portal container={container}>
      <T.Viewport
        data-name="Notifications"
        className={cn(
          'fixed right-4 bottom-4 z-[100] flex w-80 max-w-[calc(100vw-2rem)] flex-col-reverse gap-2 outline-none',
          className,
        )}
      >
        {toasts.map((toast) => (
          <T.Root
            data-name="Toast"
            key={toast.id}
            toast={toast}
            className={cn(base, 'tomo-popup data-limited:hidden')}
          >
            <T.Content className="min-w-0 flex-1">
              <T.Title data-name="Title" className="font-medium" />
              <T.Description data-name="Description" className="text-muted-foreground" />
              {toast.actionProps && <T.Action className={cn(focus, 'mt-2 font-medium text-select-text')} />}
            </T.Content>
            <T.Close aria-label={t('关闭通知', 'Dismiss notification')} className={cn(focus, 'rounded-full p-1 hover:bg-muted')}>
              <X size={16} />
            </T.Close>
          </T.Root>
        ))}
      </T.Viewport>
    </T.Portal>
  )
}
