'use client'
import { useTomoLocale } from '../provider/locale.js'
import { Avatar as A } from '@base-ui/react/avatar'
import { Separator as BaseSeparator } from '@base-ui/react/separator'
import { Progress as P } from '@base-ui/react/progress'
import { CircleAlert, CircleCheck, Info, TriangleAlert } from 'lucide-react'
import type { ComponentProps, ReactNode } from 'react'
import { cn } from '../utils/cn.js'
import { Surface, type SurfaceProps } from './Surface.js'

const tones = {
  default: 'bg-muted text-foreground',
  accent: 'bg-accent text-accent-foreground',
  success: 'bg-success-soft text-success-text',
  warning: 'bg-warning-soft text-warning-text',
  danger: 'bg-danger-soft text-danger-text',
}
export type Tone = keyof typeof tones
export function Badge({
  variant = 'default',
  className,
  ...props
}: ComponentProps<'span'> & { variant?: Tone }) {
  return (
    <span
      data-name="Badge"
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[.86em] font-medium',
        tones[variant],
        className,
      )}
      {...props}
    />
  )
}
export function Avatar({
  src,
  alt = '',
  fallback,
  children,
  className,
  ...props
}: ComponentProps<'span'> & { src?: string; alt?: string; fallback?: ReactNode }) {
  return (
    <A.Root
      data-name="Avatar"
      className={cn(
        'relative inline-flex size-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent text-accent-foreground',
        className,
      )}
      {...props}
    >
      {src && <A.Image data-name="Portrait" className="size-full object-cover" src={src} alt={alt} />}
      <A.Fallback
        role={alt ? 'img' : undefined}
        aria-label={alt || undefined}
        className="text-[.9em] font-semibold"
      >
        {fallback ?? children ?? alt.slice(0, 2)}
      </A.Fallback>
    </A.Root>
  )
}
export function AvatarStack({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-name="Avatar Stack"
      className={cn('flex -space-x-2 [&>*]:ring-2 [&>*]:ring-solid', className)}
      {...props}
    />
  )
}
export function Card({ className, ...props }: SurfaceProps) {
  return (
    <Surface
      data-name="Card"
      data-slot="card"
      className={cn('flex flex-col gap-4 p-5', className)}
      {...props}
    />
  )
}
export function CardHeader({ className, ...props }: ComponentProps<'div'>) {
  return <div data-name="Card Header" className={cn('grid gap-1', className)} {...props} />
}
export function CardTitle({ className, ...props }: ComponentProps<'h3'>) {
  return (
    <h3
      data-name="Card Title"
      className={cn('text-[1.14em] leading-snug font-semibold tracking-tight', className)}
      {...props}
    />
  )
}
export function CardDescription({ className, ...props }: ComponentProps<'p'>) {
  return <p data-name="Card Description" className={cn('text-muted-foreground', className)} {...props} />
}
export function CardContent(props: ComponentProps<'div'>) {
  return <div data-name="Card Content" {...props} />
}
export function CardFooter({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div data-name="Card Footer" className={cn('mt-auto flex items-center gap-2', className)} {...props} />
  )
}
export function CardAction({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-name="Card Action"
      className={cn('col-start-2 row-span-2 row-start-1 self-start justify-self-end', className)}
      {...props}
    />
  )
}
export function Alert({
  variant = 'accent',
  title,
  children,
  className,
  ...props
}: Omit<ComponentProps<'div'>, 'title'> & { variant?: Tone; title?: ReactNode }) {
  const Icon =
    variant === 'danger'
      ? CircleAlert
      : variant === 'warning'
        ? TriangleAlert
        : variant === 'success'
          ? CircleCheck
          : Info
  return (
    <div
      data-name="Alert"
      role={variant === 'danger' ? 'alert' : 'status'}
      className={cn('flex items-start gap-3 rounded-panel px-4 py-3', tones[variant], className)}
      {...props}
    >
      <Icon aria-hidden size={18} className="mt-0.5 shrink-0" />
      <div>
        {title && (
          <strong data-name="Alert Title" className="block font-semibold">
            {title}
          </strong>
        )}
        {children}
      </div>
    </div>
  )
}
export function Progress({
  value,
  max = 100,
  label,
  className,
  ...props
}: Omit<ComponentProps<typeof P.Root>, 'className'> & { label?: string; className?: string }) {
  const { t } = useTomoLocale()
  return (
    <P.Root
      data-name="Progress"
      value={value}
      max={max}
      aria-label={label ?? t('进度', 'Progress')}
      className={cn('w-full', className)}
      {...props}
    >
      <P.Track className="h-1.5 overflow-hidden rounded-full bg-track">
        <P.Indicator
          data-name="Progress Fill"
          className={cn(
            'h-full rounded-full bg-select transition-[width] duration-(--motion-reveal)',
            value === null && 'w-1/3 animate-pulse',
          )}
        />
      </P.Track>
    </P.Root>
  )
}
export function Skeleton({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      data-name="Skeleton"
      aria-hidden="true"
      className={cn('h-4 animate-pulse rounded-item bg-muted', className)}
      {...props}
    />
  )
}
export function Separator({
  orientation = 'horizontal',
  className,
  ...props
}: Omit<ComponentProps<typeof BaseSeparator>, 'className'> & { className?: string }) {
  return (
    <BaseSeparator
      data-name="Separator"
      orientation={orientation}
      className={cn(
        'shrink-0 bg-[var(--studio-line,var(--border))]',
        orientation === 'vertical' ? 'w-px self-stretch' : 'h-px w-full',
        className,
      )}
      {...props}
    />
  )
}
