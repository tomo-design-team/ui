'use client'
import { useTomoLocale } from '../provider/locale.js'
import { isValidElement, type CSSProperties, type ReactNode } from 'react'
import { Dialog as D } from '@base-ui/react/dialog'
import { AlertDialog as A } from '@base-ui/react/alert-dialog'
import { Popover as P } from '@base-ui/react/popover'
import { Tooltip as Tip } from '@base-ui/react/tooltip'
import { Menu as M } from '@base-ui/react/menu'
import { ContextMenu as CM } from '@base-ui/react/context-menu'
import { X } from 'lucide-react'
import { usePortalContainer } from '../provider/portal.js'
import { Button, IconButton } from './Actions.js'
import { cn, focus, item, popup } from '../utils/cn.js'

export interface OverlayProps {
  trigger?: ReactNode
  open?: boolean
  defaultOpen?: boolean
  onOpenChange?: (open: boolean) => void
  children?: ReactNode
  className?: string
}
function OpenLabel() {
  const { t } = useTomoLocale()
  return t('打开', 'Open')
}
function triggerElement(trigger: ReactNode) {
  return isValidElement(trigger) ? trigger : <Button variant="secondary">{trigger ?? <OpenLabel />}</Button>
}
export interface DialogProps extends OverlayProps {
  title: ReactNode
  description?: ReactNode
  footer?: ReactNode
}
export type Side = 'left' | 'right' | 'top' | 'bottom'
const sheetSides = {
  left: ['inset-y-0 left-0 w-[min(90vw,26rem)]', 'translateX(-100%)'],
  right: ['inset-y-0 right-0 w-[min(90vw,26rem)]', 'translateX(100%)'],
  top: ['inset-x-0 top-0 max-h-[90dvh]', 'translateY(-100%)'],
  bottom: ['inset-x-0 bottom-0 max-h-[90dvh]', 'translateY(100%)'],
}
function Modal({
  trigger,
  title,
  description,
  footer,
  children,
  className,
  side,
  alert = false,
  ...root
}: DialogProps & { side?: Side; alert?: boolean }) {
  const container = usePortalContainer()
  const { t } = useTomoLocale()
  const Root = alert ? A.Root : D.Root
  const Trigger = alert ? A.Trigger : D.Trigger
  const name = alert ? 'Alert Dialog' : side ? 'Sheet' : 'Dialog'
  return (
    <Root {...root}>
      {trigger !== null && <Trigger data-name={name + ' Trigger'} render={triggerElement(trigger)} />}
      <D.Portal container={container}>
        <D.Backdrop
          data-name="Scrim"
          className="fixed inset-0 z-50 bg-scrim transition-opacity duration-(--motion-fade) data-ending-style:opacity-0 data-starting-style:opacity-0"
        />
        <D.Popup
          data-name={name}
          data-overlay=""
          data-side={side}
          style={side ? ({ '--tomo-from': sheetSides[side][1] } as CSSProperties) : undefined}
          className={cn(
            'tomo-surface-floating tomo-modal fixed z-[51] flex flex-col gap-4 overflow-y-auto p-6 text-foreground outline-none',
            side
              ? [sheetSides[side][0], 'rounded-none']
              : 'top-1/2 left-1/2 max-h-[90dvh] w-[min(92vw,28rem)] -translate-1/2 rounded-frame',
            className,
          )}
        >
          <div className="grid gap-1 pr-8">
            <D.Title data-name="Title" className="text-[1.2em] font-semibold tracking-tight">
              {title}
            </D.Title>
            {description && (
              <D.Description data-name="Description" className="text-muted-foreground">
                {description}
              </D.Description>
            )}
          </div>
          {children}
          {footer && (
            <div data-name="Actions" className="mt-auto flex justify-end gap-2 pt-2">
              {footer}
            </div>
          )}
          {!alert && (
            <D.Close
              render={
                <IconButton label={t('关闭', 'Close')} size="sm" className="absolute top-4 right-4">
                  <X size={17} />
                </IconButton>
              }
            />
          )}
        </D.Popup>
      </D.Portal>
    </Root>
  )
}
export function Dialog(props: DialogProps) {
  return <Modal {...props} />
}
export function AlertDialog({
  confirmLabel,
  cancelLabel,
  onConfirm,
  footer,
  ...props
}: DialogProps & { confirmLabel?: ReactNode; cancelLabel?: ReactNode; onConfirm?: () => void }) {
  const { t } = useTomoLocale()
  return (
    <Modal
      alert
      {...props}
      footer={
        footer ?? (
          <>
            <A.Close render={<Button variant="secondary">{cancelLabel ?? t('取消', 'Cancel')}</Button>} />
            <A.Close onClick={onConfirm} render={<Button variant="destructive">{confirmLabel ?? t('确认', 'Confirm')}</Button>} />
          </>
        )
      }
    />
  )
}
export function Sheet({ side = 'right', ...props }: DialogProps & { side?: Side }) {
  return <Modal side={side} {...props} />
}
export function Popover({
  trigger,
  children,
  className,
  title,
  side = 'bottom',
  positionMethod,
  ...root
}: OverlayProps & { title?: ReactNode; side?: Side; positionMethod?: P.Positioner.Props['positionMethod'] }) {
  const container = usePortalContainer()
  return (
    <P.Root {...root}>
      <P.Trigger data-name="Popover Trigger" render={triggerElement(trigger)} />
      <P.Portal container={container}>
        <P.Positioner side={side} sideOffset={7} positionMethod={positionMethod} className="z-50">
          <P.Popup data-name="Popover" data-overlay="" className={cn(popup, 'w-72 p-4', className)}>
            {title && <P.Title className="mb-2 font-medium">{title}</P.Title>}
            {children}
          </P.Popup>
        </P.Positioner>
      </P.Portal>
    </P.Root>
  )
}
export function Tooltip({
  content,
  children,
  trigger,
  side = 'top',
  delay = 400,
  className,
  ...root
}: OverlayProps & { content: ReactNode; side?: Side; delay?: number }) {
  const container = usePortalContainer()
  return (
    <Tip.Root {...root}>
      <Tip.Trigger data-name="Tooltip Trigger" delay={delay} render={triggerElement(trigger ?? children)} />
      <Tip.Portal container={container}>
        <Tip.Positioner className="z-[70]" side={side} sideOffset={6}>
          <Tip.Popup
            data-name="Tooltip"
            className={cn(
              'tomo-popup max-w-64 rounded-item bg-inverse px-2.5 py-1.5 text-[.9em] text-inverse-fg shadow-[var(--shadow-overlay)]',
              className,
            )}
          >
            {content}
          </Tip.Popup>
        </Tip.Positioner>
      </Tip.Portal>
    </Tip.Root>
  )
}
export interface MenuItem {
  label: string
  icon?: ReactNode
  shortcut?: ReactNode
  disabled?: boolean
  destructive?: boolean
  onSelect?: () => void
}
export interface MenuProps extends OverlayProps {
  items: readonly MenuItem[]
  label?: string
}
function MenuItems({ items, className, label }: MenuProps) {
  const { t } = useTomoLocale()
  return (
    <M.Popup aria-label={label ?? t('操作', 'Actions')} data-name="Menu" data-overlay="" className={cn(popup, 'min-w-44', className)}>
      {items.map((o, i) => (
        <M.Item
          key={i}
          data-name={o.label}
          label={o.label}
          disabled={o.disabled}
          onClick={o.onSelect}
          className={cn(
            item,
            o.destructive &&
              'text-danger-text data-highlighted:bg-danger-soft data-highlighted:text-danger-text',
          )}
        >
          {o.icon}
          {o.label}
          {o.shortcut && (
            <span className="ml-auto pl-4 text-[.85em] text-muted-foreground">{o.shortcut}</span>
          )}
        </M.Item>
      ))}
    </M.Popup>
  )
}
export function DropdownMenu({ trigger, items, label, className, children, ...root }: MenuProps) {
  const container = usePortalContainer()
  return (
    <M.Root {...root}>
      <M.Trigger data-name="Dropdown Trigger" render={triggerElement(trigger ?? children)} />
      <M.Portal container={container}>
        <M.Positioner className="z-50" sideOffset={6} align="start">
          <MenuItems items={items} label={label} className={className} />
        </M.Positioner>
      </M.Portal>
    </M.Root>
  )
}
export function ContextMenu({ trigger, items, label, className, children, ...root }: MenuProps) {
  const { t } = useTomoLocale()
  const container = usePortalContainer()
  return (
    <CM.Root {...root}>
      <CM.Trigger
        data-name="Context Menu Trigger"
        tabIndex={0}
        aria-haspopup="menu"
        className={cn(focus, 'rounded-item')}
        onKeyDown={(event) => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault()
            const rect = event.currentTarget.getBoundingClientRect()
            event.currentTarget.dispatchEvent(
              new MouseEvent('contextmenu', {
                bubbles: true,
                cancelable: true,
                button: 2,
                clientX: rect.left,
                clientY: rect.bottom,
              }),
            )
          }
        }}
      >
        {children ?? trigger ?? t('右键打开菜单', 'Right-click for menu')}
      </CM.Trigger>
      <CM.Portal container={container}>
        <CM.Positioner className="z-50" sideOffset={3}>
          <MenuItems items={items} label={label} className={className} />
        </CM.Positioner>
      </CM.Portal>
    </CM.Root>
  )
}
