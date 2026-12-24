'use client'
import { useEffect, useState } from 'react'
import { useTomoMotion } from '@tomo-design/motion'
import { cn } from '@tomo-design/ui'

export function useElapsed(active: boolean) {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (!active) return
    const start = Date.now()
    const timer = setInterval(() => setSeconds(Math.floor((Date.now() - start) / 1000)), 1000)
    return () => clearInterval(timer)
  }, [active])
  return active ? seconds : 0
}
export function clock(value: number) {
  const seconds = Math.max(0, Math.floor(value))
  return [Math.floor(seconds / 60), seconds % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
export function Ring({
  percent,
  size = 28,
  className,
}: {
  percent: number
  size?: number
  className?: string
}) {
  const { reduced } = useTomoMotion()
  return (
    <svg
      data-name="进度环"
      aria-hidden="true"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      className={cn('shrink-0 -rotate-90', className)}
      fill="none"
      strokeWidth="3.5"
    >
      <circle cx="16" cy="16" r="13" stroke="var(--track)" />
      <circle
        cx="16"
        cy="16"
        r="13"
        stroke="currentColor"
        pathLength={100}
        strokeDasharray="100"
        strokeDashoffset={100 - Math.max(0, Math.min(100, percent))}
        className={reduced ? undefined : 'transition-[stroke-dashoffset] duration-(--motion-reveal)'}
      />
    </svg>
  )
}
