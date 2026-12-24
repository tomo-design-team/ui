'use client'
import {
  createContext,
  useContext,
  useState,
  useRef,
  useLayoutEffect,
  useMemo,
  useCallback,
  type ReactNode,
  type CSSProperties,
} from 'react'
import {
  BACKDROP_PRESETS,
  DEFAULT_APPEARANCE,
  normalizeAppearance,
  resolveAppearanceVars,
  type AppearanceConfig,
  type BackdropPreset,
} from '@tomo-design/tokens'
import { TomoMotionProvider } from '@tomo-design/motion'
import { ToastProvider } from '../primitives/Toast.js'
import { PortalContext } from './portal.js'
import { cn } from '../utils/cn.js'

type Patch = Partial<AppearanceConfig>
type Update = Patch | ((previous: AppearanceConfig) => Patch)
export interface TomoProviderProps {
  children: ReactNode
  appearance?: Patch
  defaultAppearance?: Patch
  onAppearanceChange?: (next: AppearanceConfig) => void
  target?: 'wrapper' | 'document'
  persist?: boolean
  storageKey?: string
  className?: string
  style?: CSSProperties
}
interface AppearanceState {
  /** True after persisted settings are restored, or immediately for controlled or in-memory providers. */
  ready: boolean
  appearance: AppearanceConfig
  setAppearance: (patch: Update) => void
  resetAppearance: () => void
  resolved: ReturnType<typeof resolveAppearanceVars>
}
const AppearanceContext = createContext<AppearanceState | null>(null)
function getBackdropPreset(backdrop: BackdropPreset) {
  return BACKDROP_PRESETS.find((preset) => preset.key === backdrop)
}
export function sanitizeStoredAppearance(
  raw: Partial<AppearanceConfig>,
  fallback: AppearanceConfig = DEFAULT_APPEARANCE,
): AppearanceConfig {
  const restored = normalizeAppearance(raw, fallback)
  const preset = getBackdropPreset(restored.backdrop)
  const isTinted = Boolean(preset?.css)
  const isDarkBackdrop = Boolean(preset?.dark)
  if (isTinted && isDarkBackdrop !== (restored.mode === 'dark')) {
    return { ...restored, backdrop: 'plain' }
  }
  return restored
}
export function applyAppearancePatch(
  previous: AppearanceConfig,
  patch: Partial<AppearanceConfig>,
): AppearanceConfig {
  const nextPatch: Partial<AppearanceConfig> = { ...patch }
  const hasBackdrop = patch.backdrop !== undefined
  const hasMode = patch.mode !== undefined

  if (hasBackdrop && !hasMode) {
    const preset = getBackdropPreset(patch.backdrop!)
    const isTinted = Boolean(preset?.css)
    const isDarkBackdrop = Boolean(preset?.dark)
    if (isTinted) {
      nextPatch.mode = isDarkBackdrop ? 'dark' : 'light'
    }
  } else if (hasMode && !hasBackdrop) {
    if (patch.mode === 'light' || patch.mode === 'dark') {
      const prevPreset = getBackdropPreset(previous.backdrop)
      const prevIsTinted = Boolean(prevPreset?.css)
      const prevIsDarkBackdrop = Boolean(prevPreset?.dark)
      if (prevIsTinted && prevIsDarkBackdrop !== (patch.mode === 'dark')) {
        nextPatch.backdrop = 'plain'
      }
    }
  }

  return normalizeAppearance(nextPatch, previous)
}
export function useTomoAppearance() {
  const context = useContext(AppearanceContext)
  if (!context) throw new Error('useTomoAppearance requires TomoProvider')
  return context
}
export function TomoProvider({
  children,
  appearance: controlled,
  defaultAppearance = DEFAULT_APPEARANCE,
  onAppearanceChange,
  target = 'wrapper',
  persist = false,
  storageKey = 'tomo-ui-appearance',
  className,
  style,
}: TomoProviderProps) {
  const initial = useRef(normalizeAppearance(defaultAppearance))
  const [local, setLocal] = useState(initial.current)
  const [loaded, setLoaded] = useState<string | null>(null)
  const wrapper = useRef<HTMLDivElement>(null)
  const appearance = useMemo(
    () => (controlled ? normalizeAppearance(controlled, initial.current) : local),
    [controlled, local],
  )
  // Merge consecutive patches in one React event before the next render.
  const current = useRef(appearance)
  useLayoutEffect(() => {
    current.current = appearance
  }, [appearance])
  const resolved = useMemo(() => resolveAppearanceVars(appearance), [appearance])
  const isControlled = controlled !== undefined
  useLayoutEffect(() => {
    if (!persist) {
      setLoaded(null)
      return
    }
    if (!isControlled) {
      try {
        const raw = localStorage.getItem(storageKey)
        const parsed = raw ? JSON.parse(raw) : null
        setLocal(
          parsed && typeof parsed === 'object'
            ? sanitizeStoredAppearance(parsed as Partial<AppearanceConfig>, initial.current)
            : initial.current,
        )
      } catch {
        /* Storage may be blocked. */
      }
    }
    setLoaded(storageKey)
  }, [persist, storageKey, isControlled])
  useLayoutEffect(() => {
    if (persist && loaded === storageKey) {
      try {
        localStorage.setItem(storageKey, JSON.stringify(appearance))
      } catch {
        /* Keep in-memory preferences. */
      }
    }
  }, [persist, loaded, storageKey, appearance])
  const setAppearance = useCallback(
    (update: Update) => {
      const previous = isControlled ? appearance : current.current
      const patch = typeof update === 'function' ? update(previous) : update
      const next = applyAppearancePatch(previous, patch)
      if (!isControlled) {
        current.current = next
        setLocal(next)
      }
      onAppearanceChange?.(next)
    },
    [appearance, isControlled, onAppearanceChange],
  )
  const ready = !persist || isControlled || loaded === storageKey
  const state = useMemo(
    () => ({ ready, appearance, resolved, setAppearance, resetAppearance: () => setAppearance(initial.current) }),
    [ready, appearance, resolved, setAppearance],
  )
  const dark = appearance.mode === 'dark'
  const vars = useMemo(() => ({ ...resolved.vars, '--tomo-stage': resolved.skyCss || 'none' }), [resolved])
  useLayoutEffect(() => {
    if (target !== 'document') return
    const root = document.documentElement
    const wasDark = root.classList.contains('dark')
    const attrs = Object.keys(resolved.dataAttrs).map((k) => [k, root.getAttribute(k)] as const)
    const previous = Object.keys(vars).map(
      (k) => [k, root.style.getPropertyValue(k), root.style.getPropertyPriority(k)] as const,
    )
    root.classList.toggle('dark', dark)
    for (const [k, v] of Object.entries(resolved.dataAttrs)) root.setAttribute(k, v)
    for (const [k, v] of Object.entries(vars)) root.style.setProperty(k, v)
    return () => {
      root.classList.toggle('dark', wasDark)
      for (const [k, v] of attrs)
        if (v === null) root.removeAttribute(k)
        else root.setAttribute(k, v)
      for (const [k, v, p] of previous)
        if (v) root.style.setProperty(k, v, p)
        else root.style.removeProperty(k)
    }
  }, [target, dark, resolved, vars])
  const content = (
    <TomoMotionProvider reduced={appearance.motion === 'reduced'}>
      <ToastProvider>{children}</ToastProvider>
    </TomoMotionProvider>
  )
  return (
    <AppearanceContext.Provider value={state}>
      <PortalContext.Provider value={target === 'wrapper' ? wrapper : undefined}>
        {target === 'wrapper' ? (
          <div
            ref={wrapper}
            data-name="Tomo"
            className={cn(dark && 'dark', className)}
            {...resolved.dataAttrs}
            style={{ ...vars, ...style } as CSSProperties}
          >
            {content}
          </div>
        ) : (
          content
        )}
      </PortalContext.Provider>
    </AppearanceContext.Provider>
  )
}
