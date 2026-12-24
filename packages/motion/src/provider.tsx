'use client'
import { createContext, useContext, type ReactNode } from 'react'
import { MotionConfig, useReducedMotion } from 'motion/react'
const ReducedContext = createContext(false)
export function TomoMotionProvider({
  children,
  reduced = false,
}: {
  children: ReactNode
  reduced?: boolean
}) {
  return (
    <ReducedContext.Provider value={reduced}>
      <MotionConfig reducedMotion={reduced ? 'always' : 'user'}>{children}</MotionConfig>
    </ReducedContext.Provider>
  )
}
export function useTomoMotion() {
  const forced = useContext(ReducedContext)
  const preferred = useReducedMotion()
  return { reduced: forced || Boolean(preferred) }
}
