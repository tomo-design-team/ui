import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'
export const cn = (...values: ClassValue[]) => twMerge(clsx(values))
export const focus =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-disabled:pointer-events-none data-disabled:opacity-50 disabled:pointer-events-none disabled:opacity-50'
export const control = cn(
  focus,
  'tomo-surface-control min-h-[2.57em] w-full px-3 text-foreground placeholder:text-fg-subtle aria-invalid:outline-2 aria-invalid:outline-danger transition-colors',
)
export const popup =
  'tomo-surface-floating tomo-popup max-h-[var(--available-height)] max-w-[var(--available-width)] overflow-auto p-1.5 text-foreground outline-none'
export const item =
  'flex min-h-[2.35em] cursor-default select-none items-center gap-2 rounded-item px-2.5 outline-none data-highlighted:bg-accent data-highlighted:text-accent-foreground data-disabled:opacity-50'
