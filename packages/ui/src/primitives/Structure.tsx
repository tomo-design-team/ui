import { Accordion as A } from '@base-ui/react/accordion'
import { Collapsible as C } from '@base-ui/react/collapsible'
import { ChevronDown, Inbox } from 'lucide-react'
import type { ReactNode, ComponentProps } from 'react'
import { cn, focus } from '../utils/cn.js'

const disclosure = cn(
  focus,
  'flex w-full cursor-pointer items-center justify-between gap-2 rounded-item py-2 text-left font-medium [&[aria-expanded=true]>svg]:rotate-180',
)
export function Collapsible({
  trigger,
  children,
  className,
  ...props
}: Omit<ComponentProps<typeof C.Root>, 'className'> & { trigger: ReactNode; className?: string }) {
  return (
    <C.Root data-name="Collapsible" className={className} {...props}>
      <C.Trigger data-name="Disclosure" className={disclosure}>
        {trigger}
        <ChevronDown size={16} className="transition-transform" />
      </C.Trigger>
      <C.Panel data-name="Content" className="tomo-disclosure">
        <div className="py-2 text-muted-foreground">{children}</div>
      </C.Panel>
    </C.Root>
  )
}
export interface AccordionItem {
  value: string
  title: ReactNode
  content: ReactNode
  disabled?: boolean
}
export function Accordion({
  items,
  className,
  ...props
}: Omit<A.Root.Props<string>, 'children' | 'className'> & {
  items: readonly AccordionItem[]
  className?: string
}) {
  return (
    <A.Root<string> data-name="Accordion" className={cn('divide-y divide-border-soft', className)} {...props}>
      {items.map((i) => (
        <A.Item data-name={i.value} key={i.value} value={i.value} disabled={i.disabled}>
          <A.Header>
            <A.Trigger className={disclosure}>
              {i.title}
              <ChevronDown size={16} className="transition-transform" />
            </A.Trigger>
          </A.Header>
          <A.Panel data-name="Content" className="tomo-disclosure">
            <div className="pb-3 text-muted-foreground">{i.content}</div>
          </A.Panel>
        </A.Item>
      ))}
    </A.Root>
  )
}
export function Table({
  className,
  children,
  caption,
  headers,
  rows,
  ...props
}: ComponentProps<'table'> & {
  caption?: ReactNode
  headers?: readonly ReactNode[]
  rows?: readonly (readonly ReactNode[])[]
}) {
  return (
    <div data-name="Table Container" className="w-full overflow-x-auto">
      <table
        data-name="Table"
        className={cn(
          'w-full border-collapse text-left [&_td]:px-3 [&_td]:py-2.5 [&_th]:px-3 [&_th]:py-2 [&_th]:font-medium [&_th]:text-muted-foreground [&_tr]:border-b [&_tr]:border-border-soft [&_tbody_tr:hover]:bg-subtle',
          className,
        )}
        {...props}
      >
        {caption && <caption className="pb-2 text-left font-semibold">{caption}</caption>}
        {headers && (
          <thead data-name="Table Header">
            <tr>
              {headers.map((cell, i) => (
                <th scope="col" key={i}>
                  {cell}
                </th>
              ))}
            </tr>
          </thead>
        )}
        {rows && (
          <tbody>
            {rows.map((row, i) => (
              <tr data-name="Row" key={i}>
                {row.map((cell, j) => (
                  <td key={j}>{cell}</td>
                ))}
              </tr>
            ))}
          </tbody>
        )}
        {children}
      </table>
    </div>
  )
}
export function EmptyState({
  title,
  description,
  children,
  icon = <Inbox aria-hidden size={28} />,
  className,
  ...props
}: Omit<ComponentProps<'div'>, 'title'> & { title: ReactNode; description?: ReactNode; icon?: ReactNode }) {
  return (
    <div
      data-name="Empty State"
      className={cn('flex flex-col items-center gap-2 p-8 text-center', className)}
      {...props}
    >
      <span className="mb-1 text-muted-foreground">{icon}</span>
      <h3 className="font-semibold">{title}</h3>
      {description && <p className="max-w-sm text-muted-foreground">{description}</p>}
      {children}
    </div>
  )
}
