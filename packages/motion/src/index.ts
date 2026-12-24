export * from './timing.js'
export * from './provider.js'
import { MOTION_TIMINGS, MOTION_EASES } from './timing.js'
import type { Easing } from 'motion/react'
export type MotionName = keyof typeof MOTION_TIMINGS
// Motion accepts bezier tuples or functions. Interpolate the original, evenly spaced linear() stops.
function toEase(css: string): Easing {
  const points = css
    .slice(css.indexOf('(') + 1, -1)
    .split(',')
    .map(Number)
  if (css.startsWith('cubic-bezier')) return [points[0], points[1], points[2], points[3]]
  return (progress: number) => {
    const x = Math.min(1, Math.max(0, progress)) * (points.length - 1)
    const i = Math.floor(x)
    return points[i] + ((points[i + 1] ?? points[i]) - points[i]) * (x - i)
  }
}
export const MOTION_TRANSITIONS = Object.fromEntries(
  (Object.keys(MOTION_TIMINGS) as MotionName[]).map((name) => [
    name,
    { duration: MOTION_TIMINGS[name] / 1000, ease: toEase(MOTION_EASES[name]) },
  ]),
) as Record<MotionName, { duration: number; ease: Easing }>
