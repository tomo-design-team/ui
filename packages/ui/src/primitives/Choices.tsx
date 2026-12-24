'use client'
import { useTomoLocale } from '../provider/locale.js'
import { useId, useState, type ReactNode } from 'react'
import { RadioGroup } from '@base-ui/react/radio-group'
import { Radio } from '@base-ui/react/radio'
import { Tabs as T } from '@base-ui/react/tabs'
import { Select as S } from '@base-ui/react/select'
import { Combobox as C } from '@base-ui/react/combobox'
import { motion } from 'motion/react'
import { MOTION_SPRING, useTomoMotion } from '@tomo-design/motion'
import { Check, ChevronDown } from 'lucide-react'
import { usePortalContainer } from '../provider/portal.js'
import { cn, control, focus, item, popup } from '../utils/cn.js'

export interface Choice {
  value: string
  label: string
  disabled?: boolean
}
export type Options = readonly (string | Choice)[]
function choices(options: Options) {
  return options.map((o) => (typeof o === 'string' ? { label: o, value: o } : o))
}
export interface ChoiceProps {
  options: Options
  label?: string
  'aria-label'?: string
  className?: string
  name?: string
  disabled?: boolean
  required?: boolean
  placeholder?: string
  value?: string | null
  defaultValue?: string | null
  onValueChange?: (value: string | null) => void
}
export function Select({
  options,
  label,
  placeholder: hint,
  className,
  'aria-label': aria,
  ...props
}: ChoiceProps) {
  const { t } = useTomoLocale()
  const placeholder = hint ?? t('请选择', 'Select an option')
  const items = choices(options),
    container = usePortalContainer()
  return (
    <S.Root<string> items={items} {...props}>
      <S.Trigger
        aria-label={aria ?? label ?? placeholder}
        data-name="Select"
        className={cn(control, 'flex items-center justify-between gap-3 text-left', className)}
      >
        <S.Value
          data-name="Selected Value"
          className="truncate data-placeholder:text-fg-subtle"
          placeholder={placeholder}
        />
        <S.Icon>
          <ChevronDown size={16} />
        </S.Icon>
      </S.Trigger>
      <S.Portal container={container}>
        <S.Positioner className="z-50" sideOffset={6} alignItemWithTrigger={false}>
          <S.Popup data-overlay="" data-name="Select Menu" className={cn(popup, 'min-w-(--anchor-width)')}>
            <S.List>
              {items.map((o) => (
                <S.Item
                  data-name={o.label}
                  key={o.value}
                  value={o.value}
                  disabled={o.disabled}
                  className={item}
                >
                  <S.ItemText>{o.label}</S.ItemText>
                  <S.ItemIndicator className="ml-auto">
                    <Check size={15} />
                  </S.ItemIndicator>
                </S.Item>
              ))}
            </S.List>
          </S.Popup>
        </S.Positioner>
      </S.Portal>
    </S.Root>
  )
}
export function Combobox({
  options,
  label,
  placeholder: hint,
  className,
  'aria-label': aria,
  ...props
}: ChoiceProps) {
  const { t } = useTomoLocale()
  const placeholder = hint ?? t('搜索选项', 'Search options')
  const items = choices(options),
    container = usePortalContainer()
  const lookup = new Map(items.map((o) => [o.value, o]))
  const name = (v: string) => lookup.get(v)?.label ?? v
  return (
    <C.Root<string> items={items.map((o) => o.value)} itemToStringLabel={name} {...props}>
      <C.InputGroup data-name="Combobox" className={cn('relative flex items-center', className)}>
        <C.Input
          data-name="Search"
          aria-label={aria ?? label ?? placeholder}
          placeholder={placeholder}
          className={cn(control, 'pr-9')}
        />
        <C.Trigger aria-label={t('展开选项', 'Show options')} className={cn(focus, 'absolute right-2 p-1')}>
          <ChevronDown size={16} />
        </C.Trigger>
      </C.InputGroup>
      <C.Portal container={container}>
        <C.Positioner sideOffset={6} className="z-50">
          <C.Popup data-overlay="" data-name="Results" className={cn(popup, 'w-(--anchor-width)')}>
            <C.Empty className="text-center text-muted-foreground not-empty:p-3">{t('没有匹配项', 'No matches')}</C.Empty>
            <C.List>
              {(value: string) => (
                <C.Item
                  key={value}
                  data-name={name(value)}
                  value={value}
                  disabled={lookup.get(value)?.disabled}
                  className={item}
                >
                  {name(value)}
                  <C.ItemIndicator className="ml-auto">
                    <Check size={15} />
                  </C.ItemIndicator>
                </C.Item>
              )}
            </C.List>
          </C.Popup>
        </C.Positioner>
      </C.Portal>
    </C.Root>
  )
}
interface SingleChoice {
  label?: string
  'aria-label'?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  className?: string
}
export interface TabItem {
  label: ReactNode
  value: string
  content?: ReactNode
  disabled?: boolean
}
export type TabsVariant = 'underline' | 'pill'
export function Tabs({
  items,
  variant = 'underline',
  label,
  className,
  value,
  defaultValue,
  onValueChange,
  'aria-label': aria,
}: SingleChoice & { items: readonly TabItem[]; variant?: TabsVariant }) {
  const fallback = defaultValue ?? items.find((i) => !i.disabled)?.value
  const [internal, setInternal] = useState<string | undefined>(fallback)
  const isControlled = value !== undefined
  const active = isControlled ? value : internal
  const { t } = useTomoLocale()
  const indicatorId = useId()
  const { reduced } = useTomoMotion()
  const pill = variant === 'pill'
  return (
    <T.Root
      data-name="Tabs"
      data-variant={variant}
      value={value}
      defaultValue={isControlled ? undefined : fallback}
      onValueChange={(v) => {
        if (typeof v === 'string') {
          if (!isControlled) setInternal(v)
          onValueChange?.(v)
        } else if (v === null && !isControlled) {
          setInternal(undefined)
        }
      }}
      className={className}
    >
      <T.List
        aria-label={aria ?? label ?? t('标签页', 'Tabs')}
        data-name="Tab List"
        className={
          pill
            ? 'relative inline-flex gap-0.5 rounded-full bg-muted dark:bg-subtle p-[3px]'
            : 'relative flex gap-4 border-b border-border-soft'
        }
      >
        {items.map((o) => (
          <T.Tab
            data-name={o.value}
            key={o.value}
            value={o.value}
            disabled={o.disabled}
            className={cn(
              focus,
              'relative cursor-pointer font-medium whitespace-nowrap text-muted-foreground transition-colors duration-(--motion-swap) data-active:text-foreground',
              pill ? 'inline-flex items-center justify-center rounded-full px-3.5 py-1.5' : 'px-1 py-2',
            )}
          >
            {active === o.value && (
              <motion.span
                aria-hidden="true"
                data-name="Active Indicator"
                layoutId={indicatorId}
                transition={reduced ? { duration: 0 } : MOTION_SPRING}
                className={
                  pill
                    ? 'pointer-events-none absolute inset-0 rounded-full bg-surface dark:bg-raised shadow-[var(--shadow-btn-secondary)]'
                    : 'pointer-events-none absolute inset-x-0 bottom-0 h-0.5 rounded-full bg-select'
                }
              />
            )}
            <span className="relative z-10 inline-flex items-center justify-center gap-1.5">{o.label}</span>
          </T.Tab>
        ))}
      </T.List>
      {items.map(
        (o) =>
          o.content != null && (
            <T.Panel data-name="Tab Content" key={o.value} value={o.value} className={cn(focus, 'pt-4')}>
              {o.content}
            </T.Panel>
          ),
      )}
    </T.Root>
  )
}
export function SegmentedControl({
  options,
  label,
  className,
  value,
  defaultValue,
  onValueChange,
  'aria-label': aria,
  ...props
}: SingleChoice & { options: Options; name?: string; disabled?: boolean }) {
  const items = choices(options)
  const fallback = defaultValue ?? items.find((o) => !o.disabled)?.value
  const [internal, setInternal] = useState<string | undefined>(fallback)
  const isControlled = value !== undefined
  const active = isControlled ? value : (internal ?? fallback)
  const { t } = useTomoLocale()
  const indicatorId = useId()
  const { reduced } = useTomoMotion()
  return (
    <RadioGroup<string>
      data-name="Segmented Control"
      aria-label={aria ?? label ?? t('切换视图', 'Switch view')}
      value={value}
      defaultValue={isControlled ? undefined : fallback}
      onValueChange={(next) => {
        if (!isControlled) setInternal(next)
        onValueChange?.(next)
      }}
      className={cn('inline-flex gap-0.5 rounded-full bg-muted dark:bg-subtle p-[3px]', className)}
      {...props}
    >
      {items.map((o) => (
        <Radio.Root
          key={o.value}
          value={o.value}
          disabled={o.disabled}
          data-name={o.label}
          className={cn(
            focus,
            'relative flex flex-1 cursor-pointer items-center justify-center rounded-full px-3 py-1.5 font-medium whitespace-nowrap text-muted-foreground transition-colors duration-(--motion-swap) data-checked:text-foreground',
          )}
        >
          {active === o.value && (
            <motion.span
              aria-hidden="true"
              data-name="Active Indicator"
              layoutId={indicatorId}
              transition={reduced ? { duration: 0 } : MOTION_SPRING}
              className="pointer-events-none absolute inset-0 rounded-full bg-surface dark:bg-raised shadow-[var(--shadow-btn-secondary)]"
            />
          )}
          <span className="relative z-10 inline-flex items-center justify-center gap-1.5">{o.label}</span>
        </Radio.Root>
      ))}
    </RadioGroup>
  )
}
