'use client'
import { useTomoLocale } from '../provider/locale.js'
import type { ComponentProps, ReactNode } from 'react'
import { Field as F } from '@base-ui/react/field'
import { Input as BaseInput } from '@base-ui/react/input'
import { Checkbox as C } from '@base-ui/react/checkbox'
import { Switch as S } from '@base-ui/react/switch'
import { Slider as Range } from '@base-ui/react/slider'
import { useTomoMotion } from '@tomo-design/motion'
import { Check, Minus } from 'lucide-react'
import { cn, control, focus } from '../utils/cn.js'

type Styled<T> = Omit<T, 'className' | 'children'> & { className?: string }
export function Input({ className, ...props }: Styled<ComponentProps<typeof BaseInput>>) {
  return <BaseInput data-name="Input" className={cn(control, className)} {...props} />
}
export function InputGroup({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      role="group"
      data-name="Input Group"
      className={cn(
        'tomo-surface-control flex items-center gap-2 px-3 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-ring [&>input]:min-w-0 [&>input]:bg-transparent [&>input]:px-0 [&>input]:shadow-none [&>input]:outline-none [&>svg]:text-muted-foreground',
        className,
      )}
      {...props}
    />
  )
}
export function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <F.Control
      render={<textarea {...props} />}
      data-name="Textarea"
      className={cn(control, 'min-h-24 resize-y py-2', className)}
    />
  )
}
export function Label({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      data-name="Label"
      className={cn('inline-flex items-center gap-2 font-medium', className)}
      {...props}
    />
  )
}
export function Field({
  label,
  description,
  error,
  children,
  className,
  ...props
}: Styled<ComponentProps<typeof F.Root>> & {
  label?: ReactNode
  description?: ReactNode
  error?: ReactNode
  children: ReactNode
}) {
  return (
    <F.Root
      data-name="Field"
      invalid={error ? true : undefined}
      className={cn('grid gap-1.5', className)}
      {...props}
    >
      {label && (
        <F.Label data-name="Field Label" className="font-medium">
          {label}
        </F.Label>
      )}
      {children}
      {description && (
        <F.Description data-name="Field Hint" className="text-[.9em] text-muted-foreground">
          {description}
        </F.Description>
      )}
      {error && (
        <F.Error match={true} data-name="Field Error" className="text-[.9em] text-danger-text">
          {error}
        </F.Error>
      )}
    </F.Root>
  )
}
export function Checkbox({ className, indeterminate, ...props }: Styled<ComponentProps<typeof C.Root>>) {
  const Icon = indeterminate ? Minus : Check
  return (
    <C.Root
      data-name="Checkbox"
      indeterminate={indeterminate}
      className={cn(
        focus,
        'inline-flex size-[1.3em] shrink-0 cursor-pointer items-center justify-center rounded-[.38em] bg-surface text-on-feature shadow-[var(--shadow-control)] transition-colors duration-(--motion-check) ease-(--motion-check-ease) data-checked:bg-select data-indeterminate:bg-select',
        className,
      )}
      {...props}
    >
      <C.Indicator
        data-name="Check"
        className="inline-flex transition-[opacity,scale] duration-(--motion-check) ease-(--motion-check-ease) data-starting-style:scale-75 data-starting-style:opacity-0 data-ending-style:scale-75 data-ending-style:opacity-0"
      >
        <Icon aria-hidden size="1em" strokeWidth={3} />
      </C.Indicator>
    </C.Root>
  )
}
export function Switch({ className, ...props }: Styled<ComponentProps<typeof S.Root>>) {
  return (
    <S.Root
      data-name="Switch"
      className={cn(
        focus,
        'inline-flex h-[1.57em] w-[2.65em] shrink-0 cursor-pointer items-center rounded-full bg-track-strong p-[.21em] transition-colors duration-(--motion-check) ease-(--motion-check-ease) data-checked:bg-select',
        className,
      )}
      {...props}
    >
      <S.Thumb
        data-name="Switch Thumb"
        className="size-[1.15em] rounded-full bg-on-feature shadow-[var(--shadow-control)] transition-transform duration-(--motion-check) ease-(--motion-check-ease) data-checked:translate-x-[1.08em] rtl:data-checked:-translate-x-[1.08em]"
      />
    </S.Root>
  )
}
export type SliderProps<Value extends number | readonly number[] = number> = Styled<
  Range.Root.Props<Value>
> & {
  label?: string
  thumbLabels?: readonly string[]
  getAriaLabel?: Range.Thumb.Props['getAriaLabel']
  getAriaValueText?: Range.Thumb.Props['getAriaValueText']
}
export function Slider<Value extends number | readonly number[] = number>({
  className,
  label,
  thumbLabels,
  getAriaLabel,
  getAriaValueText,
  'aria-label': ariaLabel,
  ...props
}: SliderProps<Value>) {
  const { reduced } = useTomoMotion()
  const vertical = props.orientation === 'vertical'
  const raw = props.value ?? props.defaultValue
  const count = Array.isArray(raw) ? Math.max(1, raw.length) : 1
  const { t } = useTomoLocale()
  const baseLabel = ariaLabel ?? label ?? t('数值', 'Value')
  const thumbLabel = (index: number) => {
    if (thumbLabels?.[index]) return thumbLabels[index]
    if (count === 1) return baseLabel
    if (count === 2) return `${baseLabel} ${index === 0 ? t('最小值', 'Minimum') : t('最大值', 'Maximum')}`
    return `${baseLabel} ${index + 1}`
  }
  return (
    <Range.Root<Value>
      data-name="Slider"
      aria-label={count > 1 ? baseLabel : undefined}
      className={cn('data-disabled:opacity-50', vertical ? 'h-40 w-7' : 'w-full', className)}
      {...props}
    >
      <Range.Control
        className={cn(
          'group/track flex touch-none items-center justify-center',
          vertical ? 'h-full w-7' : 'h-7 w-full',
        )}
      >
        <Range.Track
          data-name="Track"
          className={cn(
            'rounded-full bg-track-strong group-hover/track:bg-[color-mix(in_oklab,var(--track-strong)_86%,var(--fg))]',
            !reduced && 'transition-colors duration-150',
            vertical ? 'h-full w-1.5' : 'h-1.5 w-full',
          )}
        >
          <Range.Indicator data-name="Fill" className="rounded-full bg-select" />
          {Array.from({ length: count }, (_, index) => (
            <Range.Thumb
              key={index}
              index={index}
              aria-label={getAriaLabel ? undefined : thumbLabel(index)}
              getAriaLabel={getAriaLabel}
              getAriaValueText={getAriaValueText}
              data-name={count === 1 ? 'Thumb' : `Thumb ${index + 1}`}
              className={(state) =>
                cn(
                  focus,
                  'size-5 cursor-grab rounded-full bg-on-feature shadow-[0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.16)] hover:shadow-[0_0_0_4px_var(--edge),0_0_0_1px_rgb(0_0_0/0.08),0_1px_3px_rgb(0_0_0/0.16)] data-dragging:cursor-grabbing',
                  !reduced &&
                    'transition-[scale,box-shadow] duration-(--motion-swap) ease-(--motion-swap-ease) hover:scale-[1.08]',
                  !reduced && state.dragging && state.activeThumbIndex === index && 'scale-[1.12]',
                )
              }
            />
          ))}
        </Range.Track>
      </Range.Control>
    </Range.Root>
  )
}
