import { it, expect } from 'vitest'
import {
  MOTION_TEMPO,
  MOTION_PRESS_SCALE,
  MOTION_SPRING,
  MOTION_TIMINGS,
  MOTION_EASES,
  MOTION_TRANSITIONS,
  type MotionName,
} from './index.js'
it('retains the 0.9 tempo reference in ms, CSS and Motion units', () => {
  expect(MOTION_TEMPO).toBe(0.9)
  expect(MOTION_PRESS_SCALE).toBe(0.98)
  expect(MOTION_TIMINGS).toEqual({
    menu: 198,
    swap: 135,
    fade: 180,
    dismiss: 180,
    sheet: 360,
    check: 270,
    color: 180,
    reveal: 270,
    collapse: 252,
    dialog: 700,
    drawerOut: 144,
    press: 300,
  })
  for (const name of Object.keys(MOTION_TIMINGS) as MotionName[]) {
    const { duration, ease } = MOTION_TRANSITIONS[name]
    expect(duration).toBe(MOTION_TIMINGS[name] / 1000)
    const points = MOTION_EASES[name].split('(')[1].slice(0, -1).split(',').map(Number)
    if (typeof ease === 'function')
      points.forEach((value, index) => expect(ease(index / (points.length - 1))).toBeCloseTo(value, 8))
    else expect(ease).toEqual(points)
  }
  expect(MOTION_TRANSITIONS.menu.ease).toEqual([0.215, 0.61, 0.355, 1])
  expect(MOTION_EASES.press).toContain('1.0732')
  expect(MOTION_SPRING).toEqual({ type: 'spring', stiffness: 420, damping: 34 })
})
