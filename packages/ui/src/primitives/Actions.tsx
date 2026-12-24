'use client'
import { useTomoLocale } from '../provider/locale.js'
import { useState, useRef, useEffect, type ReactNode, type ComponentProps } from 'react'
import { Button as BaseButton } from '@base-ui/react/button'
import { motion } from 'motion/react'
import { MOTION_PRESS_SCALE, MOTION_TRANSITIONS, useTomoMotion } from '@tomo-design/motion'
import { Check, Copy, LoaderCircle, X } from 'lucide-react'
import { cn, focus } from '../utils/cn.js'

const variants = {
  primary:
    '[background:var(--grad-primary)] text-primary-foreground shadow-[var(--shadow-btn-primary)] hover:brightness-110',
  secondary:
    'bg-[var(--studio-btn,var(--surface))] text-foreground shadow-[var(--shadow-btn-secondary)] hover:bg-muted',
  outline: 'border border-border hover:bg-subtle',
  ghost: 'hover:bg-muted',
  destructive: 'bg-destructive text-destructive-foreground hover:brightness-95',
  accent: 'bg-accent text-accent-foreground hover:brightness-95',
  link: 'text-select-text hover:underline',
}
const sizes = {
  sm: 'min-h-[2.25em] px-3 text-[.92em]',
  md: 'min-h-[calc(36em/14)] px-[1em] leading-[calc(20/14)]',
  lg: 'min-h-[2.85em] px-5 text-[1.06em]',
}
export type ButtonProps = ComponentProps<'button'> & {
  variant?: keyof typeof variants
  size?: keyof typeof sizes
  loading?: boolean
}
export function Spinner({
  className,
  label,
  ...props
}: ComponentProps<'span'> & { label?: string }) {
  const { t } = useTomoLocale()
  return (
    <span
      data-name="Spinner"
      role="status"
      aria-label={label ?? t('加载中', 'Loading')}
      className={cn('inline-flex', className)}
      {...props}
    >
      <LoaderCircle aria-hidden size="1.15em" className="animate-spin" />
    </span>
  )
}
export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  className,
  children,
  type = 'button',
  ...props
}: ButtonProps) {
  const { reduced } = useTomoMotion()
  const { locale } = useTomoLocale()
  return (
    <BaseButton
      data-name="Button"
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      data-variant={variant}
      className={cn(
        focus,
        'inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full font-medium whitespace-nowrap transition-colors [&_svg]:shrink-0',
        variants[variant],
        sizes[size],
        size === 'md' && (locale === 'zh-CN' ? 'font-normal tracking-normal' : 'tracking-[-.006em]'),
        loading && 'relative',
        className,
      )}
      render={
        <motion.button
          whileTap={!reduced && !disabled && !loading ? { scale: MOTION_PRESS_SCALE } : undefined}
          transition={MOTION_TRANSITIONS.press}
        />
      }
      {...props}
    >
      {loading ? (
        <>
          <span className="inline-flex items-center gap-[inherit] opacity-0">{children}</span>
          <Spinner className="absolute inset-0 m-auto size-fit" />
        </>
      ) : (
        children
      )}
    </BaseButton>
  )
}
export type IconButtonProps = ButtonProps & ({ label: string } | { 'aria-label': string; label?: string })
export function IconButton({ label, className, variant = 'ghost', ...props }: IconButtonProps) {
  return (
    <Button
      variant={variant}
      data-name="Icon Button"
      aria-label={label}
      className={cn('aspect-square px-0', className)}
      {...props}
    />
  )
}
export function Kbd({ className, ...props }: ComponentProps<'kbd'>) {
  return (
    <kbd
      data-name="Key"
      className={cn(
        'inline-flex min-w-5 items-center justify-center rounded-md border border-border-soft bg-subtle px-1.5 py-0.5 font-mono text-[.82em] leading-tight text-muted-foreground shadow-[var(--shadow-hairline)]',
        className,
      )}
      {...props}
    />
  )
}
export async function copyText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text)
  } else {
    // On an HTTP intranet the Clipboard API may be absent. Copy only on
    // the click itself, never as a retry after a denied permission.
    const active = document.activeElement
    const field = document.createElement('textarea')
    field.value = text
    field.readOnly = true
    field.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none'
    document.body.append(field)
    try {
      field.focus({ preventScroll: true })
      field.select()
      if (!document.execCommand('copy')) throw new Error('Copy unavailable')
    } finally {
      field.remove()
      if (active instanceof HTMLElement) active.focus({ preventScroll: true })
    }
  }
}

export function CopyButton({
  text,
  onCopied,
  ...props
}: { text: string; onCopied?: () => void } & Omit<ButtonProps, 'children' | 'onClick'>) {
  const [status, setStatus] = useState<'idle' | 'done' | 'error'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const { t } = useTomoLocale()
  const label = status === 'done' ? t('已复制', 'Copied') : status === 'error' ? t('复制失败', 'Copy failed') : t('复制', 'Copy')
  return (
    <IconButton
      data-name="Copy"
      label={label}
      title={label}
      {...props}
      onClick={async () => {
        try {
          await copyText(text)
          setStatus('done')
          onCopied?.()
        } catch {
          setStatus('error')
        }
        clearTimeout(timer.current)
        timer.current = setTimeout(() => setStatus('idle'), 1800)
      }}
    >
      {status === 'done' ? <Check size={16} /> : status === 'error' ? <X size={16} /> : <Copy size={16} />}
      <span className="sr-only" aria-live="polite">
        {label}
      </span>
    </IconButton>
  )
}
export function CodeBlock({
  code,
  language,
  className,
  ...props
}: ComponentProps<'figure'> & { code: string; language?: ReactNode }) {
  return (
    <figure data-name="Code Block" className={cn('tomo-surface-inset overflow-hidden', className)} {...props}>
      <figcaption className="flex items-center justify-between px-3 py-1 text-[.9em] text-muted-foreground">
        {language}
        <CopyButton text={code} size="sm" />
      </figcaption>
      <pre data-name="Source" className="overflow-auto px-4 pb-4 font-mono">
        <code>{code}</code>
      </pre>
    </figure>
  )
}
