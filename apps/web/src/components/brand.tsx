import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { useTomoAppearance } from '@tomo-design/ui'
import { friends } from './brand-kit'

export * from './brand-kit'

type Shape = 'circle' | 'square'
type Selection = { index: number; shape: Shape }
type FriendState = Selection & {
  preview: number
  select: (index: number) => void
  apply: (index: number, shape: Shape) => void
}
const FriendContext = createContext<FriendState | null>(null)

function readPreview(key?: string) {
  if (key) {
    try {
      const id = sessionStorage.getItem(key)
      return Math.max(0, friends.findIndex(friend => friend.id === id))
    } catch {
      // The standalone demo and restricted browsing contexts work entirely in memory.
    }
  }
  return 0
}

export function FriendProvider({ children, previewKey }: { children: ReactNode; previewKey?: string }) {
  const { ready, appearance } = useTomoAppearance()
  const [current, set] = useState<Selection>({ index: 0, shape: 'circle' })
  const [preview, select] = useState(() => readPreview(previewKey))
  // Count one actual theme change, even if a preset updates several axes.
  // Restoring saved settings on load must not advance the character.
  const theme = ready ? [appearance.look, appearance.mode, appearance.accent].join('/') : null
  const [previous, setPrevious] = useState(theme)
  if (previous !== theme) {
    setPrevious(theme)
    if (previous && theme) select((preview + 1) % friends.length)
  }
  useEffect(() => {
    if (!previewKey) return
    try {
      sessionStorage.setItem(previewKey, friends[preview].id)
    } catch {
      // Retain in-memory selection.
    }
  }, [previewKey, preview])

  return (
    <FriendContext.Provider value={{ ...current, preview, select, apply: (index, shape) => set({ index, shape }) }}>
      {children}
    </FriendContext.Provider>
  )
}

export function useFriend() {
  const value = useContext(FriendContext)
  if (!value) throw new Error('useFriend requires FriendProvider')
  return value
}
